package com.tribot.repository;

import com.tribot.exception.DuplicateTrackingIdException;
import com.tribot.exception.ResourceNotFoundException;
import com.tribot.model.Detection;
import com.tribot.model.ReviewStatus;
import com.tribot.model.WasteClass;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class DetectionRepositoryTest {

    private final DetectionRepository repository = new DetectionRepository();

    @Test
    void createAssignsUniqueIdentifiers() {
        Detection first = repository.create(detection("track-1", WasteClass.PLASTIC, 0.9));
        Detection second = repository.create(detection("track-2", WasteClass.METAL, 0.8));

        assertThat(first.getId()).isNotNull();
        assertThat(second.getId()).isNotNull().isNotEqualTo(first.getId());
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void createRejectsDuplicateTrackingId() {
        repository.create(detection("track-1", WasteClass.PLASTIC, 0.9));

        assertThatThrownBy(() -> repository.create(detection("track-1", WasteClass.METAL, 0.8)))
                .isInstanceOf(DuplicateTrackingIdException.class)
                .hasMessageContaining("track-1");
        assertThat(repository.count()).isEqualTo(1);
    }

    @Test
    void createGuaranteesTrackingIdUniquenessUnderConcurrency() throws Exception {
        int attempts = 20;
        ExecutorService executor = Executors.newFixedThreadPool(attempts);
        CountDownLatch ready = new CountDownLatch(attempts);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Boolean>> results = new ArrayList<>();

        for (int i = 0; i < attempts; i++) {
            results.add(executor.submit(() -> {
                ready.countDown();
                start.await();
                try {
                    repository.create(detection("same-track", WasteClass.PLASTIC, 0.9));
                    return true;
                } catch (DuplicateTrackingIdException exception) {
                    return false;
                }
            }));
        }

        assertThat(ready.await(5, TimeUnit.SECONDS)).isTrue();
        start.countDown();

        long successes = 0;
        for (Future<Boolean> result : results) {
            if (result.get(5, TimeUnit.SECONDS)) {
                successes++;
            }
        }
        executor.shutdownNow();

        assertThat(successes).isEqualTo(1);
        assertThat(repository.count()).isEqualTo(1);
    }

    @Test
    void findByIdAndFindByTrackingIdReturnStoredDetection() {
        Detection created = repository.create(detection("track-1", WasteClass.GLASS, 0.9));

        assertThat(repository.findById(created.getId()).orElseThrow()).isSameAs(created);
        assertThat(repository.findByTrackingId("track-1").orElseThrow()).isSameAs(created);
        assertThat(repository.existsByTrackingId("track-1")).isTrue();
        assertThat(repository.existsByTrackingId("unknown")).isFalse();
    }

    @Test
    void findAllReturnsAllStoredDetections() {
        Detection first = repository.create(detection("track-1", WasteClass.PLASTIC, 0.9));
        Detection second = repository.create(detection("track-2", WasteClass.GLASS, 0.8));

        assertThat(repository.findAll()).containsExactlyInAnyOrder(first, second);
    }

    @Test
    void updateReplacesStoredDetection() {
        Detection created = repository.create(detection("track-1", WasteClass.PLASTIC, 0.9));
        Detection replacement = detection("track-1", WasteClass.GLASS, 0.7);
        replacement.setId(created.getId());
        replacement.setReviewStatus(ReviewStatus.VALIDATED);

        Detection updated = repository.update(replacement);

        assertThat(updated).isSameAs(replacement);
        assertThat(repository.findById(created.getId()).orElseThrow()).isSameAs(replacement);
        assertThat(repository.findById(created.getId()).orElseThrow().getClassPredicted())
                .isEqualTo(WasteClass.GLASS);
    }

    @Test
    void updateRejectsUnknownDetection() {
        Detection detection = detection("track-1", WasteClass.PLASTIC, 0.9);
        detection.setId(999L);

        assertThatThrownBy(() -> repository.update(detection))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("999");
    }

    @Test
    void updateRejectsTrackingIdAlreadyUsedByAnotherDetection() {
        repository.create(detection("track-1", WasteClass.PLASTIC, 0.9));
        Detection second = repository.create(detection("track-2", WasteClass.METAL, 0.9));

        Detection replacement = detection("track-1", WasteClass.METAL, 0.9);
        replacement.setId(second.getId());

        assertThatThrownBy(() -> repository.update(replacement))
                .isInstanceOf(DuplicateTrackingIdException.class)
                .hasMessageContaining("track-1");
    }

    @Test
    void deleteByIdRemovesDetectionAndFreesTrackingId() {
        Detection created = repository.create(detection("track-1", WasteClass.PLASTIC, 0.9));

        assertThat(repository.deleteById(created.getId())).isTrue();
        assertThat(repository.findById(created.getId())).isEmpty();
        assertThat(repository.deleteById(created.getId())).isFalse();

        Detection recreated = repository.create(detection("track-1", WasteClass.PLASTIC, 0.9));
        assertThat(recreated.getId()).isNotEqualTo(created.getId());
        assertThat(repository.count()).isEqualTo(1);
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
