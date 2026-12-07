package com.tribot.vision.dto;

import com.tribot.model.WasteClass;

public record VisionPrediction(
        WasteClass classPredicted,
        double confidence,
        String bbox
) {
}
