package com.tribot.repository;

import com.tribot.exception.DuplicateTrackingIdException;
import com.tribot.exception.ResourceNotFoundException;
import com.tribot.model.Detection;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Repository
public class JpaDetectionStore implements DetectionStore {

    private final DetectionJpaRepository jpaRepository;

    public JpaDetectionStore(DetectionJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    @Transactional
    public Detection create(Detection detection) {
        if (jpaRepository.existsByTrackingId(detection.getTrackingId())) {
            throw new DuplicateTrackingIdException(detection.getTrackingId());
        }

        try {
            return jpaRepository.save(detection);
        } catch (DataIntegrityViolationException exception) {
            throw new DuplicateTrackingIdException(detection.getTrackingId());
        }
    }

    @Override
    @Transactional
    public Detection update(Detection detection) {
        Long id = detection.getId();
        Detection existing = id == null
                ? null
                : jpaRepository.findById(id).orElse(null);

        if (existing == null) {
            throw new ResourceNotFoundException("Detection introuvable pour l'id " + id);
        }

        String currentTrackingId = existing.getTrackingId();
        String newTrackingId = detection.getTrackingId();
        if (!Objects.equals(currentTrackingId, newTrackingId)) {
            Optional<Detection> owner = jpaRepository.findByTrackingId(newTrackingId);
            if (owner.isPresent() && !Objects.equals(owner.get().getId(), id)) {
                throw new DuplicateTrackingIdException(newTrackingId);
            }
        }

        try {
            return jpaRepository.save(detection);
        } catch (DataIntegrityViolationException exception) {
            throw new DuplicateTrackingIdException(newTrackingId);
        }
    }

    @Override
    @Transactional
    public boolean deleteById(Long id) {
        if (id == null || !jpaRepository.existsById(id)) {
            return false;
        }

        jpaRepository.deleteById(id);
        return true;
    }

    @Override
    @Transactional
    public void deleteAll() {
        jpaRepository.deleteAllInBatch();
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Detection> findById(Long id) {
        return id == null ? Optional.empty() : jpaRepository.findById(id);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Detection> findByTrackingId(String trackingId) {
        return jpaRepository.findByTrackingId(trackingId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Detection> findAll() {
        return jpaRepository.findAll(Sort.by(Sort.Direction.DESC, "timestamp"));
    }

    @Override
    @Transactional(readOnly = true)
    public boolean existsByTrackingId(String trackingId) {
        return jpaRepository.existsByTrackingId(trackingId);
    }

    @Override
    @Transactional(readOnly = true)
    public long count() {
        return jpaRepository.count();
    }
}
