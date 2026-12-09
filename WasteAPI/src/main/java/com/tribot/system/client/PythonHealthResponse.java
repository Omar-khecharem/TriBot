package com.tribot.system.client;

import java.util.List;

public record PythonHealthResponse(
        String status,
        String service,
        String version,
        String checkedAt,
        Double uptimeSeconds,
        Boolean modelLoaded,
        String modelPath,
        String device,
        Integer imageSize,
        Double minConfidence,
        List<String> classes
) {
}
