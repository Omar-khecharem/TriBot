package com.tribot.repository;

import com.tribot.model.Detection;

import java.util.List;
import java.util.Optional;

public interface DetectionStore {

    Detection create(Detection detection);

    Detection update(Detection detection);

    boolean deleteById(Long id);

    void deleteAll();

    Optional<Detection> findById(Long id);

    Optional<Detection> findByTrackingId(String trackingId);

    List<Detection> findAll();

    boolean existsByTrackingId(String trackingId);

    long count();
}
