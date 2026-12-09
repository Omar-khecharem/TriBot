package com.tribot.dto;

import com.tribot.model.Detection;
import com.tribot.model.ReviewStatus;
import com.tribot.model.WasteClass;

import java.time.Instant;

public record DetectionResponse(
        Long id,
        Instant timestamp,
        String trackingId,
        WasteClass classPredicted,
        Double confidence,
        String bbox,
        String imageCropUrl,
        ReviewStatus reviewStatus,
        WasteClass classConfirmed,
        Instant reviewedAt
) {

    public static DetectionResponse from(Detection detection) {
        return new DetectionResponse(
                detection.getId(),
                detection.getTimestamp(),
                detection.getTrackingId(),
                detection.getClassPredicted(),
                detection.getConfidence(),
                detection.getBbox(),
                detection.getImageCropUrl(),
                detection.getReviewStatus(),
                detection.getClassConfirmed(),
                detection.getReviewedAt()
        );
    }
}
