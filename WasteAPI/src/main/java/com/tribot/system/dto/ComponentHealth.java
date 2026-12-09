package com.tribot.system.dto;

import java.time.Instant;
import java.util.Map;

public record ComponentHealth(
        String id,
        String name,
        HealthStatus status,
        Instant checkedAt,
        Long responseTimeMs,
        String error,
        Map<String, Object> details
) {
}
