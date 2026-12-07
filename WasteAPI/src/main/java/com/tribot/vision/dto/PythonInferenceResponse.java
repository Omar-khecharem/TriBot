package com.tribot.vision.dto;

import java.util.List;

public record PythonInferenceResponse(
        List<PythonDetection> detections,
        double processingTime,
        int imageWidth,
        int imageHeight
) {
}
