package com.tribot.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Lob;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;

@Entity
@Table(
        name = "detections",
        uniqueConstraints = @UniqueConstraint(name = "uk_detections_tracking_id", columnNames = "tracking_id")
)
public class Detection {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @Column(name = "captured_at", nullable = false)
    private Instant timestamp;

    @NotBlank
    @Column(name = "tracking_id", nullable = false, length = 128)
    private String trackingId;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "class_predicted", nullable = false, length = 16)
    private WasteClass classPredicted;

    @NotNull
    @DecimalMin("0.0")
    @DecimalMax("1.0")
    @Column(nullable = false)
    private Double confidence;

    @Column(length = 255)
    private String bbox;

    @Lob
    @Column(name = "image_crop_url")
    private String imageCropUrl;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "review_status", nullable = false, length = 16)
    private ReviewStatus reviewStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "class_confirmed", length = 16)
    private WasteClass classConfirmed;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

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

    public Instant getReviewedAt() {
        return reviewedAt;
    }

    public void setReviewedAt(Instant reviewedAt) {
        this.reviewedAt = reviewedAt;
    }
}
