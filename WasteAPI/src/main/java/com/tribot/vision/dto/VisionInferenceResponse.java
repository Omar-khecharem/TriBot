package com.tribot.vision.dto;

import java.util.List;

public record VisionInferenceResponse(
        List<VisionPrediction> detections,
        double processingTime,
        int imageWidth,
        int imageHeight
) {
}
