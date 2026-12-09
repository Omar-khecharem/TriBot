package com.tribot.vision.service;

import com.tribot.config.ReviewProperties;
import com.tribot.dto.DetectionResponse;
import com.tribot.model.ReviewStatus;
import com.tribot.model.WasteClass;
import com.tribot.repository.DetectionRepository;
import com.tribot.service.DetectionService;
import com.tribot.vision.client.PythonInferenceClient;
import com.tribot.vision.dto.PythonDetection;
import com.tribot.vision.dto.PythonInferenceResponse;
import com.tribot.vision.dto.VisionInferenceResponse;
import com.tribot.vision.dto.VisionPrediction;
import com.tribot.vision.dto.VisionSaveItem;
import com.tribot.vision.dto.VisionSaveRequest;
import com.tribot.vision.exception.InferenceUnavailableException;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class VisionServiceTest {

    private final PythonInferenceClient client = mock(PythonInferenceClient.class);
    private final DetectionRepository repository = new DetectionRepository();
    private final DetectionService detectionService =
            new DetectionService(repository, new ReviewProperties());
    private final VisionService service = new VisionService(client, detectionService);

    @Test
    void mapsLowercaseClassAndFormatsBoundingBoxWithoutPersisting() {
        when(client.detect(any())).thenReturn(response(
                new PythonDetection("glass", 0.92, "[10,20,30,40]")
        ));

        VisionInferenceResponse result = service.infer(file());

        assertThat(result.detections()).hasSize(1);
        VisionPrediction prediction = result.detections().get(0);
        assertThat(prediction.classPredicted()).isEqualTo(WasteClass.GLASS);
        assertThat(prediction.confidence()).isEqualTo(0.92);
        assertThat(prediction.bbox()).isEqualTo("[10,20,30,40]");
        assertThat(result.processingTime()).isEqualTo(0.05);
        assertThat(result.imageWidth()).isEqualTo(640);
        assertThat(result.imageHeight()).isEqualTo(480);
        assertThat(repository.count()).isZero();
    }

    @Test
    void saveDetectionsCreatesUniqueTrackedRecords() {
        Instant capturedAt = Instant.parse("2026-01-01T10:00:00Z");

        List<DetectionResponse> saved = service.saveDetections(new VisionSaveRequest(List.of(
                new VisionSaveItem(WasteClass.METAL, 0.95, "[1,1,2,2]", capturedAt, null),
                new VisionSaveItem(WasteClass.METAL, 0.96, "[3,3,4,4]", capturedAt, null)
        )));

        assertThat(saved).hasSize(2);
        assertThat(saved).extracting(DetectionResponse::trackingId)
                .allMatch(trackingId -> trackingId.startsWith("VIS-"));
        assertThat(saved.get(0).trackingId()).isNotEqualTo(saved.get(1).trackingId());
        assertThat(saved).extracting(DetectionResponse::timestamp).containsOnly(capturedAt);
        assertThat(saved).extracting(DetectionResponse::confidence)
                .containsExactly(0.95, 0.96);
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void lowConfidenceAndUnknownClassRequireReviewWhenSaved() {
        List<DetectionResponse> saved = service.saveDetections(new VisionSaveRequest(List.of(
                new VisionSaveItem(WasteClass.PLASTIC, 0.40, null, null, null),
                new VisionSaveItem(WasteClass.UNKNOWN, 0.99, null, null, null)
        )));

        assertThat(saved)
                .extracting(DetectionResponse::reviewStatus)
                .containsOnly(ReviewStatus.PENDING);
        assertThat(saved)
                .extracting(DetectionResponse::classPredicted)
                .containsExactly(WasteClass.PLASTIC, WasteClass.UNKNOWN);
        assertThat(saved)
                .allSatisfy(detection -> assertThat(detection.classConfirmed()).isNull());
    }

    @Test
    void clampsConfidenceAndNormalizesBoundingBox() {
        when(client.detect(any())).thenReturn(response(
                new PythonDetection("metal", 1.5, "[30,40,10,20]")
        ));

        VisionInferenceResponse result = service.infer(file());

        VisionPrediction prediction = result.detections().get(0);
        assertThat(prediction.confidence()).isEqualTo(1.0);
        assertThat(prediction.bbox()).isEqualTo("[10,20,30,40]");
    }

    @Test
    void normalizesSavedBoundingBoxAndClampsConfidence() {
        List<DetectionResponse> saved = service.saveDetections(new VisionSaveRequest(List.of(
                new VisionSaveItem(WasteClass.METAL, 1.5, "[30,40,10,20]", null, null)
        )));

        DetectionResponse detection = saved.get(0);
        assertThat(detection.confidence()).isEqualTo(1.0);
        assertThat(detection.bbox()).isEqualTo("[10,20,30,40]");
    }

    @Test
    void handlesEmptyDetections() {
        when(client.detect(any()))
                .thenReturn(new PythonInferenceResponse(List.of(), 0.01, 320, 240));

        VisionInferenceResponse result = service.infer(file());

        assertThat(result.detections()).isEmpty();
        assertThat(result.imageWidth()).isEqualTo(320);
        assertThat(result.imageHeight()).isEqualTo(240);
    }

    @Test
    void propagatesInferenceUnavailable() {
        when(client.detect(any())).thenThrow(new InferenceUnavailableException("down"));

        assertThatThrownBy(() -> service.infer(file()))
                .isInstanceOf(InferenceUnavailableException.class);
    }

    @Test
    void rejectsEmptyFileBeforeCallingPython() {
        MockMultipartFile empty =
                new MockMultipartFile("file", "waste.jpg", "image/jpeg", new byte[0]);

        assertThatThrownBy(() -> service.infer(empty))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("obligatoire");
    }

    @Test
    void rejectsEmptySaveRequest() {
        assertThatThrownBy(() -> service.saveDetections(new VisionSaveRequest(List.of())))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("requise");
    }

    private PythonInferenceResponse response(PythonDetection... detections) {
        return new PythonInferenceResponse(List.of(detections), 0.05, 640, 480);
    }

    private MockMultipartFile file() {
        return new MockMultipartFile("file", "waste.jpg", "image/jpeg", new byte[]{1, 2, 3});
    }
}
