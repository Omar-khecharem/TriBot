package com.tribot.repository;

import com.tribot.exception.DuplicateTrackingIdException;
import com.tribot.exception.ResourceNotFoundException;
import com.tribot.model.Detection;

import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

/**
 * In-memory implementation kept as a fast test double for unit tests.
 * Production persistence is provided by {@link JpaDetectionStore}.
 */
public class DetectionRepository implements DetectionStore {

    private final ConcurrentHashMap<Long, Detection> detections = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Long> trackingIdIndex = new ConcurrentHashMap<>();
    private final AtomicLong idSequence = new AtomicLong();

    public synchronized Detection create(Detection detection) {
        String trackingId = detection.getTrackingId();
        long id = idSequence.incrementAndGet();
        Long existingId = trackingIdIndex.putIfAbsent(trackingId, id);
        if (existingId != null) {
            throw new DuplicateTrackingIdException(trackingId);
        }

        detection.setId(id);
        detections.put(id, detection);
        return detection;
    }

    public synchronized Detection update(Detection detection) {
        Long id = detection.getId();
        Detection existing = id == null ? null : detections.get(id);
        if (existing == null) {
            throw new ResourceNotFoundException("Détection introuvable pour l'id " + id);
        }

        String currentTrackingId = existing.getTrackingId();
        String newTrackingId = detection.getTrackingId();
        if (!Objects.equals(currentTrackingId, newTrackingId)) {
            Long ownerId = trackingIdIndex.putIfAbsent(newTrackingId, id);
            if (ownerId != null && !ownerId.equals(id)) {
                throw new DuplicateTrackingIdException(newTrackingId);
            }
            trackingIdIndex.remove(currentTrackingId, id);
        }

        detections.put(id, detection);
        return detection;
    }

    public synchronized boolean deleteById(Long id) {
        Detection removed = detections.remove(id);
        if (removed == null) {
            return false;
        }
        trackingIdIndex.remove(removed.getTrackingId(), id);
        return true;
    }

    public synchronized void deleteAll() {
        detections.clear();
        trackingIdIndex.clear();
    }

    public Optional<Detection> findById(Long id) {
        return Optional.ofNullable(detections.get(id));
    }

    public Optional<Detection> findByTrackingId(String trackingId) {
        Long id = trackingIdIndex.get(trackingId);
        return id == null ? Optional.empty() : findById(id);
    }

    public List<Detection> findAll() {
        return List.copyOf(detections.values());
    }

    public boolean existsByTrackingId(String trackingId) {
        return trackingIdIndex.containsKey(trackingId);
    }

    public long count() {
        return detections.size();
    }
}
