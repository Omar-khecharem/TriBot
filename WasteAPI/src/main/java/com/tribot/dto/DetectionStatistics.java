package com.tribot.dto;

public record DetectionStatistics(
        long totalDetections,
        long plasticCount,
        long metalCount,
        long glassCount,
        long pendingCount,
        double reviewConfidenceThreshold
) {
}
