package com.tribot.system.client;

public record PythonHealthProbe(
        boolean reachable,
        long responseTimeMs,
        PythonHealthResponse payload,
        String error
) {
}
