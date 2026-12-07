package com.tribot.vision.service;

import com.tribot.dto.DetectionResponse;
import com.tribot.model.Detection;
import com.tribot.model.WasteClass;
import com.tribot.service.DetectionService;
import com.tribot.vision.client.PythonInferenceClient;
import com.tribot.vision.dto.PythonDetection;
import com.tribot.vision.dto.PythonInferenceResponse;
import com.tribot.vision.dto.VisionInferenceResponse;
import com.tribot.vision.dto.VisionPrediction;
import com.tribot.vision.dto.VisionSaveItem;
import com.tribot.vision.dto.VisionSaveRequest;
import com.tribot.vision.exception.InferenceUnavailableException;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class VisionService {

    private static final DateTimeFormatter TRACKING_ID_TIME =
            DateTimeFormatter.ofPattern("yyyyMMddHHmmssSSS").withZone(ZoneOffset.UTC);

    private static final Pattern BBOX_PATTERN = Pattern.compile(
            "^\\[\\s*(-?\\d+)\\s*,\\s*(-?\\d+)\\s*,\\s*(-?\\d+)\\s*,\\s*(-?\\d+)\\s*\\]$");

    private final PythonInferenceClient inferenceClient;
    private final DetectionService detectionService;

    public VisionService(PythonInferenceClient inferenceClient,
                         DetectionService detectionService) {
        this.inferenceClient = inferenceClient;
        this.detectionService = detectionService;
    }

    public VisionInferenceResponse infer(MultipartFile file) {
        validateFile(file);

        PythonInferenceResponse pythonResponse = inferenceClient.detect(file);
        if (pythonResponse == null) {
            throw new InferenceUnavailableException(
                    "Le service d'inference a retourne une reponse vide");
        }

        List<PythonDetection> pythonDetections = pythonResponse.detections() == null
                ? List.of()
                : pythonResponse.detections();

        int imageWidth = pythonResponse.imageWidth();
        int imageHeight = pythonResponse.imageHeight();

        List<VisionPrediction> predictions = new ArrayList<>(pythonDetections.size());
        for (PythonDetection pythonDetection : pythonDetections) {
            predictions.add(toPrediction(pythonDetection, imageWidth, imageHeight));
        }

        return new VisionInferenceResponse(
                predictions,
                pythonResponse.processingTime(),
                imageWidth,
                imageHeight
        );
    }

    public List<DetectionResponse> saveDetections(VisionSaveRequest request) {
        if (request == null || request.detections() == null || request.detections().isEmpty()) {
            throw new IllegalArgumentException("Au moins une detection est requise");
        }

        List<DetectionResponse> saved = new ArrayList<>(request.detections().size());
        for (VisionSaveItem item : request.detections()) {
            Detection detection = new Detection();
            detection.setTrackingId(nextTrackingId());
            detection.setClassPredicted(item.classPredicted() == null
                    ? WasteClass.UNKNOWN
                    : item.classPredicted());
            detection.setConfidence(clampConfidence(item.confidence()));
            detection.setBbox(normalizeBbox(item.bbox(), 0, 0));
            detection.setTimestamp(item.timestamp());
            detection.setImageCropUrl(item.imageCropUrl());

            Detection created = detectionService.createDetection(detection);
            saved.add(DetectionResponse.from(created));
        }
        return saved;
    }

    private VisionPrediction toPrediction(PythonDetection pythonDetection,
                                          int imageWidth,
                                          int imageHeight) {
        return new VisionPrediction(
                toWasteClass(pythonDetection.classPredicted()),
                clampConfidence(pythonDetection.confidence()),
                normalizeBbox(pythonDetection.bbox(), imageWidth, imageHeight)
        );
    }

    private WasteClass toWasteClass(String predictedClass) {
        if (predictedClass == null || predictedClass.isBlank()) {
            return WasteClass.UNKNOWN;
        }
        try {
            return WasteClass.valueOf(predictedClass.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            return WasteClass.UNKNOWN;
        }
    }

    private double clampConfidence(Double confidence) {
        if (confidence == null || confidence.isNaN()) {
            return 0.0;
        }
        return Math.max(0.0, Math.min(1.0, confidence));
    }

    private String normalizeBbox(String bbox, int imageWidth, int imageHeight) {
        if (bbox == null || bbox.isBlank()) {
            return null;
        }

        Matcher matcher = BBOX_PATTERN.matcher(bbox.trim());
        if (!matcher.matches()) {
            return null;
        }

        try {
            int x1 = Integer.parseInt(matcher.group(1));
            int y1 = Integer.parseInt(matcher.group(2));
            int x2 = Integer.parseInt(matcher.group(3));
            int y2 = Integer.parseInt(matcher.group(4));

            int left = Math.min(x1, x2);
            int top = Math.min(y1, y2);
            int right = Math.max(x1, x2);
            int bottom = Math.max(y1, y2);

            if (imageWidth > 0) {
                left = Math.max(0, Math.min(left, imageWidth));
                right = Math.max(0, Math.min(right, imageWidth));
            }
            if (imageHeight > 0) {
                top = Math.max(0, Math.min(top, imageHeight));
                bottom = Math.max(0, Math.min(bottom, imageHeight));
            }

            return String.format(
                    Locale.ROOT,
                    "[%d,%d,%d,%d]",
                    left,
                    top,
                    right,
                    bottom
            );
        } catch (NumberFormatException exception) {
            return null;
        }
    }

    private String nextTrackingId() {
        return "VIS-" + TRACKING_ID_TIME.format(Instant.now()) + "-" + UUID.randomUUID();
    }

    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Le fichier image est obligatoire");
        }
        String contentType = file.getContentType();
        if (contentType != null
                && !contentType.isBlank()
                && !contentType.startsWith("image/")
                && !contentType.equals(MediaType.APPLICATION_OCTET_STREAM_VALUE)) {
            throw new IllegalArgumentException("Le fichier doit etre une image");
        }
    }
}
