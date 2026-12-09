package com.tribot.repository;

import com.tribot.model.Detection;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DetectionJpaRepository extends JpaRepository<Detection, Long> {

    Optional<Detection> findByTrackingId(String trackingId);

    boolean existsByTrackingId(String trackingId);
}
