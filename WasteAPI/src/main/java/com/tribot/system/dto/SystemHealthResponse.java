package com.tribot.system.dto;

import java.time.Instant;
import java.util.List;

public record SystemHealthResponse(
        HealthStatus status,
        Instant checkedAt,
        List<ComponentHealth> components
) {
}
