package com.tribot.model;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;

public class Detection {

    private Long id;

    @NotNull
    private Instant timestamp;

    @NotBlank
    private String trackingId;

    @NotNull
    private WasteClass classPredicted;

    @NotNull
    @DecimalMin("0.0")
    @DecimalMax("1.0")
    private Double confidence;

    private String bbox;

    private String imageCropUrl;

    @NotNull
    private ReviewStatus reviewStatus;

    private WasteClass classConfirmed;

    public Detection() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Instant getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(Instant timestamp) {
        this.timestamp = timestamp;
    }

    public String getTrackingId() {
        return trackingId;
    }

    public void setTrackingId(String trackingId) {
        this.trackingId = trackingId;
    }

    public WasteClass getClassPredicted() {
        return classPredicted;
    }

    public void setClassPredicted(WasteClass classPredicted) {
        this.classPredicted = classPredicted;
    }

    public Double getConfidence() {
        return confidence;
    }

    public void setConfidence(Double confidence) {
        this.confidence = confidence;
    }

    public String getBbox() {
        return bbox;
    }

    public void setBbox(String bbox) {
        this.bbox = bbox;
    }

    public String getImageCropUrl() {
        return imageCropUrl;
    }

    public void setImageCropUrl(String imageCropUrl) {
        this.imageCropUrl = imageCropUrl;
    }

    public ReviewStatus getReviewStatus() {
        return reviewStatus;
    }

    public void setReviewStatus(ReviewStatus reviewStatus) {
        this.reviewStatus = reviewStatus;
    }

    public WasteClass getClassConfirmed() {
        return classConfirmed;
    }

    public void setClassConfirmed(WasteClass classConfirmed) {
        this.classConfirmed = classConfirmed;
    }
}
