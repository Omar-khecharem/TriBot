package com.tribot.service;

import com.tribot.config.ReviewProperties;
import com.tribot.dto.DetectionStatistics;
import com.tribot.exception.DuplicateTrackingIdException;
import com.tribot.exception.ResourceNotFoundException;
import com.tribot.model.Detection;
import com.tribot.model.ReviewStatus;
import com.tribot.model.WasteClass;
import com.tribot.repository.DetectionRepository;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class DetectionServiceTest {

    private final DetectionRepository repository = new DetectionRepository();
    private final ReviewProperties reviewProperties = new ReviewProperties();
    private final DetectionService service = new DetectionService(repository, reviewProperties);

    @Test
    void createForcesPendingWhenConfidenceIsBelowThreshold() {
        Detection created = service.createDetection(detection("track-1", WasteClass.PLASTIC, 0.59));

        assertThat(created.getId()).isNotNull();
        assertThat(created.getTimestamp()).isNotNull();
        assertThat(created.getReviewStatus()).isEqualTo(ReviewStatus.PENDING);
        assertThat(created.getClassConfirmed()).isNull();
    }

    @Test
    void createForcesPendingWhenClassIsUnknownEvenWithHighConfidence() {
        Detection created = service.createDetection(detection("track-1", WasteClass.UNKNOWN, 0.99));

        assertThat(created.getReviewStatus()).isEqualTo(ReviewStatus.PENDING);
        assertThat(created.getClassConfirmed()).isNull();
    }

    @Test
    void createAutoValidatesWhenConfidenceEqualsThresholdAndClassIsKnown() {
        Detection created = service.createDetection(detection("track-1", WasteClass.PLASTIC, 0.60));

        assertThat(created.getReviewStatus()).isEqualTo(ReviewStatus.VALIDATED);
        assertThat(created.getClassConfirmed()).isEqualTo(WasteClass.PLASTIC);
    }

    @Test
    void createAutoValidatesConfidentKnownClass() {
        Detection created = service.createDetection(detection("track-1", WasteClass.METAL, 0.95));

        assertThat(created.getReviewStatus()).isEqualTo(ReviewStatus.VALIDATED);
        assertThat(created.getClassConfirmed()).isEqualTo(WasteClass.METAL);
    }

    @Test
    void createPreservesExplicitReviewStatusForConfidentDetection() {
        Detection detection = detection("track-1", WasteClass.GLASS, 0.90);
        detection.setReviewStatus(ReviewStatus.REJECTED);

        Detection created = service.createDetection(detection);

        assertThat(created.getReviewStatus()).isEqualTo(ReviewStatus.REJECTED);
        assertThat(created.getClassConfirmed()).isNull();
    }

    @Test
    void createRejectsDuplicateTrackingId() {
        service.createDetection(detection("track-1", WasteClass.PLASTIC, 0.9));

        assertThatThrownBy(() -> service.createDetection(detection("track-1", WasteClass.METAL, 0.8)))
                .isInstanceOf(DuplicateTrackingIdException.class)
                .hasMessageContaining("track-1");
    }

    @Test
    void createRejectsInvalidData() {
        assertThatThrownBy(() -> service.createDetection(detection(" ", WasteClass.PLASTIC, 0.9)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("trackingId");

        assertThatThrownBy(() -> service.createDetection(detection("track-1", WasteClass.PLASTIC, 1.2)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("confiance");
    }

    @Test
    void updateAppliesBusinessRulesAndKeepsTimestampWhenMissing() {
        Detection created = service.createDetection(detection("track-1", WasteClass.PLASTIC, 0.9));
        Instant originalTimestamp = created.getTimestamp();

        Detection replacement = detection("track-1", WasteClass.PLASTIC, 0.3);
        Detection updated = service.updateDetection(created.getId(), replacement);

        assertThat(updated.getTimestamp()).isEqualTo(originalTimestamp);
        assertThat(updated.getReviewStatus()).isEqualTo(ReviewStatus.PENDING);
        assertThat(updated.getClassConfirmed()).isNull();
    }

    @Test
    void updateThrowsWhenDetectionDoesNotExist() {
        Detection replacement = detection("track-1", WasteClass.PLASTIC, 0.9);

        assertThatThrownBy(() -> service.updateDetection(999L, replacement))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("999");
    }

    @Test
    void deleteRemovesDetectionAndSecondDeleteFails() {
        Detection created = service.createDetection(detection("track-1", WasteClass.GLASS, 0.9));

        service.deleteDetection(created.getId());

        assertThat(service.getAllDetections()).isEmpty();
        assertThatThrownBy(() -> service.deleteDetection(created.getId()))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void getDetectionThrowsWhenNotFound() {
        assertThatThrownBy(() -> service.getDetection(42L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("42");
    }

    @Test
    void getGlobalStatisticsCountsClassesAndPendingDetections() {
        service.createDetection(detection("track-1", WasteClass.PLASTIC, 0.95));
        service.createDetection(detection("track-2", WasteClass.METAL, 0.95));
        service.createDetection(detection("track-3", WasteClass.GLASS, 0.95));
        service.createDetection(detection("track-4", WasteClass.UNKNOWN, 0.99));
        service.createDetection(detection("track-5", WasteClass.PLASTIC, 0.40));

        Detection pendingPlastic = detection("track-6", WasteClass.PLASTIC, 0.95);
        pendingPlastic.setReviewStatus(ReviewStatus.PENDING);
        service.createDetection(pendingPlastic);

        DetectionStatistics statistics = service.getGlobalStatistics();

        assertThat(statistics.totalDetections()).isEqualTo(6);
        assertThat(statistics.plasticCount()).isEqualTo(3);
        assertThat(statistics.metalCount()).isEqualTo(1);
        assertThat(statistics.glassCount()).isEqualTo(1);
        assertThat(statistics.pendingCount()).isEqualTo(3);
        assertThat(statistics.reviewConfidenceThreshold()).isEqualTo(0.60);
    }

    @Test
    void usesConfiguredReviewConfidenceThreshold() {
        ReviewProperties customProperties = new ReviewProperties();
        customProperties.setConfidenceThreshold(0.80);
        DetectionService customService =
                new DetectionService(new DetectionRepository(), customProperties);

        Detection below = customService.createDetection(
                detection("track-1", WasteClass.PLASTIC, 0.79));
        Detection atThreshold = customService.createDetection(
                detection("track-2", WasteClass.PLASTIC, 0.80));

        assertThat(below.getReviewStatus()).isEqualTo(ReviewStatus.PENDING);
        assertThat(atThreshold.getReviewStatus()).isEqualTo(ReviewStatus.VALIDATED);
        assertThat(customService.getGlobalStatistics().reviewConfidenceThreshold())
                .isEqualTo(0.80);
    }

    @Test
    void reviewDetectionAllowsOperatorToValidatePendingDetection() {
        Detection created = service.createDetection(detection("track-1", WasteClass.PLASTIC, 0.40));
        assertThat(created.getReviewStatus()).isEqualTo(ReviewStatus.PENDING);

        Detection reviewed = service.reviewDetection(created.getId(), WasteClass.METAL, ReviewStatus.VALIDATED);

        assertThat(reviewed.getReviewStatus()).isEqualTo(ReviewStatus.VALIDATED);
        assertThat(reviewed.getClassConfirmed()).isEqualTo(WasteClass.METAL);
    }

    @Test
    void reviewDetectionRejectsUnknownConfirmedClassOnValidation() {
        Detection created = service.createDetection(detection("track-1", WasteClass.UNKNOWN, 0.40));

        assertThatThrownBy(() -> service.reviewDetection(created.getId(), null, ReviewStatus.VALIDATED))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("UNKNOWN");
    }

    @Test
    void reviewDetectionClearsConfirmedClassWhenRejected() {
        Detection created = service.createDetection(detection("track-1", WasteClass.PLASTIC, 0.95));

        Detection reviewed = service.reviewDetection(created.getId(), WasteClass.PLASTIC, ReviewStatus.REJECTED);

        assertThat(reviewed.getReviewStatus()).isEqualTo(ReviewStatus.REJECTED);
        assertThat(reviewed.getClassConfirmed()).isNull();
    }

    @Test
    void reviewDetectionThrowsWhenDetectionDoesNotExist() {
        assertThatThrownBy(() -> service.reviewDetection(999L, WasteClass.PLASTIC, ReviewStatus.VALIDATED))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("999");
    }

    @Test
    void reviewDetectionRecordsDecisionTimeAndHistory() {
        Detection created = service.createDetection(detection("track-1", WasteClass.PLASTIC, 0.40));

        Detection reviewed = service.reviewDetection(created.getId(), WasteClass.METAL, ReviewStatus.VALIDATED);

        assertThat(reviewed.getReviewedAt()).isNotNull();
        assertThat(service.getReviewHistory(5)).containsExactly(reviewed);
    }

    @Test
    void reviewDetectionClearsDecisionTimeWhenReturnedToPending() {
        Detection created = service.createDetection(detection("track-1", WasteClass.PLASTIC, 0.40));
        service.reviewDetection(created.getId(), WasteClass.PLASTIC, ReviewStatus.VALIDATED);

        Detection pending = service.reviewDetection(created.getId(), null, ReviewStatus.PENDING);

        assertThat(pending.getReviewedAt()).isNull();
        assertThat(service.getReviewHistory(5)).isEmpty();
    }

    @Test
    void getReviewHistoryRejectsInvalidLimit() {
        assertThatThrownBy(() -> service.getReviewHistory(0))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("limite");
    }

    @Test
    void getDetectionsFiltersByClassAndStatus() {
        Detection plasticPending = service.createDetection(detection("track-1", WasteClass.PLASTIC, 0.40));
        service.createDetection(detection("track-2", WasteClass.METAL, 0.95));
        Detection glassPending = service.createDetection(detection("track-3", WasteClass.GLASS, 0.40));
        Detection plasticValidated = service.createDetection(detection("track-4", WasteClass.PLASTIC, 0.95));

        assertThat(service.getDetections(WasteClass.PLASTIC, null))
                .containsExactlyInAnyOrder(plasticPending, plasticValidated);
        assertThat(service.getDetections(null, ReviewStatus.PENDING))
                .containsExactlyInAnyOrder(plasticPending, glassPending);
        assertThat(service.getDetections(WasteClass.PLASTIC, ReviewStatus.VALIDATED))
                .containsExactly(plasticValidated);
        assertThat(service.getDetections(null, null)).hasSize(4);
    }

    private Detection detection(String trackingId, WasteClass wasteClass, double confidence) {
        Detection detection = new Detection();
        detection.setTrackingId(trackingId);
        detection.setClassPredicted(wasteClass);
        detection.setConfidence(confidence);
        detection.setBbox("[0,0,100,100]");
        detection.setImageCropUrl("http://localhost/crops/" + trackingId + ".jpg");
        return detection;
    }
}
