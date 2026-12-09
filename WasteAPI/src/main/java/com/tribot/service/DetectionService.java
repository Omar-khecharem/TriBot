package com.tribot.service;

import com.tribot.config.ReviewProperties;
import com.tribot.dto.DetectionStatistics;
import com.tribot.exception.ResourceNotFoundException;
import com.tribot.model.Detection;
import com.tribot.model.ReviewStatus;
import com.tribot.model.WasteClass;
import com.tribot.repository.DetectionStore;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;

@Service
public class DetectionService {

    private final DetectionStore detectionRepository;
    private final ReviewProperties reviewProperties;

    public DetectionService(DetectionStore detectionRepository,
                            ReviewProperties reviewProperties) {
        this.detectionRepository = detectionRepository;
        this.reviewProperties = reviewProperties;
    }

    public Detection createDetection(Detection detection) {
        validateDetection(detection);
        if (detection.getTimestamp() == null) {
            detection.setTimestamp(Instant.now());
        }
        applyAutomaticReviewStatus(detection);
        return detectionRepository.create(detection);
    }

    public Detection updateDetection(Long id, Detection detection) {
        if (id == null) {
            throw new IllegalArgumentException("L'identifiant de la détection est obligatoire");
        }
        validateDetection(detection);
        Detection existing = detectionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Détection introuvable pour l'id " + id));

        detection.setId(id);
        if (detection.getTimestamp() == null) {
            detection.setTimestamp(existing.getTimestamp());
        }
        applyAutomaticReviewStatus(detection);
        return detectionRepository.update(detection);
    }

    public Detection reviewDetection(Long id, WasteClass classConfirmed, ReviewStatus reviewStatus) {
        if (reviewStatus == null) {
            throw new IllegalArgumentException("Le statut de revue est obligatoire");
        }
        Detection detection = getDetection(id);

        if (reviewStatus == ReviewStatus.VALIDATED) {
            WasteClass confirmed = classConfirmed != null ? classConfirmed : detection.getClassPredicted();
            if (confirmed == WasteClass.UNKNOWN) {
                throw new IllegalArgumentException(
                        "La classe confirmée ne peut pas être UNKNOWN lors d'une validation");
            }
            detection.setClassConfirmed(confirmed);
        } else {
            detection.setClassConfirmed(null);
        }

        detection.setReviewStatus(reviewStatus);
        detection.setReviewedAt(reviewStatus == ReviewStatus.PENDING ? null : Instant.now());
        return detectionRepository.update(detection);
    }

    public Detection getDetection(Long id) {
        return detectionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Détection introuvable pour l'id " + id));
    }

    public List<Detection> getAllDetections() {
        return detectionRepository.findAll();
    }

    public List<Detection> getDetections(WasteClass classPredicted, ReviewStatus reviewStatus) {
        return detectionRepository.findAll().stream()
                .filter(detection -> classPredicted == null || detection.getClassPredicted() == classPredicted)
                .filter(detection -> reviewStatus == null || detection.getReviewStatus() == reviewStatus)
                .toList();
    }

    public List<Detection> getReviewHistory(int limit) {
        if (limit < 1 || limit > 50) {
            throw new IllegalArgumentException("La limite doit être comprise entre 1 et 50");
        }
        return detectionRepository.findAll().stream()
                .filter(detection -> detection.getReviewedAt() != null)
                .sorted(Comparator.comparing(Detection::getReviewedAt).reversed())
                .limit(limit)
                .toList();
    }

    public void deleteDetection(Long id) {
        if (!detectionRepository.deleteById(id)) {
            throw new ResourceNotFoundException("Détection introuvable pour l'id " + id);
        }
    }

    public void deleteAllDetections() {
        detectionRepository.deleteAll();
    }

    public DetectionStatistics getGlobalStatistics() {
        List<Detection> detections = detectionRepository.findAll();
        long plastic = 0;
        long metal = 0;
        long glass = 0;
        long pending = 0;

        for (Detection detection : detections) {
            if (detection.getClassPredicted() == WasteClass.PLASTIC) {
                plastic++;
            } else if (detection.getClassPredicted() == WasteClass.METAL) {
                metal++;
            } else if (detection.getClassPredicted() == WasteClass.GLASS) {
                glass++;
            }

            if (detection.getReviewStatus() == ReviewStatus.PENDING) {
                pending++;
            }
        }

        return new DetectionStatistics(
                detections.size(),
                plastic,
                metal,
                glass,
                pending,
                reviewProperties.getConfidenceThreshold()
        );
    }

    private void applyAutomaticReviewStatus(Detection detection) {
        boolean requiresReview = detection.getClassPredicted() == WasteClass.UNKNOWN
                || detection.getConfidence() < reviewProperties.getConfidenceThreshold();

        if (requiresReview) {
            detection.setReviewStatus(ReviewStatus.PENDING);
            detection.setClassConfirmed(null);
            return;
        }

        if (detection.getReviewStatus() == null) {
            detection.setReviewStatus(ReviewStatus.VALIDATED);
        }
        if (detection.getReviewStatus() == ReviewStatus.VALIDATED && detection.getClassConfirmed() == null) {
            detection.setClassConfirmed(detection.getClassPredicted());
        }
    }

    private void validateDetection(Detection detection) {
        if (detection == null) {
            throw new IllegalArgumentException("La détection ne peut pas être nulle");
        }
        if (detection.getTrackingId() == null || detection.getTrackingId().isBlank()) {
            throw new IllegalArgumentException("Le trackingId est obligatoire");
        }
        if (detection.getClassPredicted() == null) {
            throw new IllegalArgumentException("La classe prédite est obligatoire");
        }
        if (detection.getConfidence() == null
                || detection.getConfidence() < 0.0
                || detection.getConfidence() > 1.0) {
            throw new IllegalArgumentException("La confiance doit être comprise entre 0.0 et 1.0");
        }
    }
}
