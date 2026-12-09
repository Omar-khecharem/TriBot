package com.tribot.system.service;

import com.tribot.repository.DetectionStore;
import com.tribot.system.client.PythonHealthClient;
import com.tribot.system.client.PythonHealthProbe;
import com.tribot.system.client.PythonHealthResponse;
import com.tribot.system.dto.ComponentHealth;
import com.tribot.system.dto.HealthStatus;
import com.tribot.system.dto.SystemHealthResponse;
import com.tribot.vision.config.VisionProperties;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class SystemHealthService {

    private final DetectionStore detectionStore;
    private final PythonHealthClient pythonHealthClient;
    private final VisionProperties visionProperties;

    public SystemHealthService(DetectionStore detectionStore,
                               PythonHealthClient pythonHealthClient,
                               VisionProperties visionProperties) {
        this.detectionStore = detectionStore;
        this.pythonHealthClient = pythonHealthClient;
        this.visionProperties = visionProperties;
    }

    public SystemHealthResponse check() {
        Instant checkedAt = Instant.now();
        PythonHealthProbe probe = pythonHealthClient.check();

        List<ComponentHealth> components = new ArrayList<>();
        components.add(apiComponent(checkedAt));
        components.add(databaseComponent(checkedAt));
        components.add(inferenceComponent(checkedAt, probe));
        components.add(modelComponent(checkedAt, probe));
        components.add(communicationComponent(checkedAt, probe));

        return new SystemHealthResponse(overallStatus(components), checkedAt, components);
    }

    private ComponentHealth apiComponent(Instant checkedAt) {
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("service", "tribot-backend");
        details.put("javaVersion", System.getProperty("java.version", "unknown"));
        details.put("runtime", System.getProperty("java.runtime.version", "unknown"));

        return new ComponentHealth(
                "api",
                "Spring Boot API",
                HealthStatus.UP,
                checkedAt,
                null,
                null,
                details
        );
    }

    private ComponentHealth databaseComponent(Instant checkedAt) {
        long startedAt = System.nanoTime();
        Long records = null;
        String error = null;
        HealthStatus status = HealthStatus.UP;

        try {
            records = detectionStore.count();
        } catch (Exception exception) {
            status = HealthStatus.DOWN;
            error = readableMessage(exception);
        }

        Map<String, Object> details = new LinkedHashMap<>();
        details.put("database", "H2 file store");
        if (records != null) {
            details.put("records", records);
        }

        return new ComponentHealth(
                "database",
                "Detection store",
                status,
                checkedAt,
                elapsedMilliseconds(startedAt),
                error,
                details
        );
    }

    private ComponentHealth inferenceComponent(Instant checkedAt, PythonHealthProbe probe) {
        Map<String, Object> details = pythonDetails(probe);
        if (!probe.reachable()) {
            return new ComponentHealth(
                    "inference",
                    "FastAPI inference service",
                    HealthStatus.DOWN,
                    checkedAt,
                    probe.responseTimeMs(),
                    probe.error(),
                    details
            );
        }

        PythonHealthResponse payload = probe.payload();
        boolean reportedOk = payload != null
                && "ok".equalsIgnoreCase(payload.status());

        return new ComponentHealth(
                "inference",
                "FastAPI inference service",
                reportedOk ? HealthStatus.UP : HealthStatus.DEGRADED,
                checkedAt,
                probe.responseTimeMs(),
                reportedOk ? null : "Le service d'inférence a signalé un état dégradé",
                details
        );
    }

    private ComponentHealth modelComponent(Instant checkedAt, PythonHealthProbe probe) {
        Map<String, Object> details = pythonDetails(probe);
        if (!probe.reachable()) {
            return new ComponentHealth(
                    "model",
                    "YOLOv8 model",
                    HealthStatus.DOWN,
                    checkedAt,
                    null,
                    "Impossible de vérifier le modèle : service d'inférence injoignable",
                    details
            );
        }

        PythonHealthResponse payload = probe.payload();
        boolean loaded = payload != null && Boolean.TRUE.equals(payload.modelLoaded());

        return new ComponentHealth(
                "model",
                "YOLOv8 model",
                loaded ? HealthStatus.UP : HealthStatus.DOWN,
                checkedAt,
                null,
                loaded ? null : "Le modèle YOLOv8 n'est pas chargé",
                details
        );
    }

    private ComponentHealth communicationComponent(Instant checkedAt, PythonHealthProbe probe) {
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("baseUrl", visionProperties.getBaseUrl());
        details.put("endpoint", visionProperties.getHealthPath());

        return new ComponentHealth(
                "communication",
                "Backend to Python link",
                probe.reachable() ? HealthStatus.UP : HealthStatus.DOWN,
                checkedAt,
                probe.responseTimeMs(),
                probe.error(),
                details
        );
    }

    private Map<String, Object> pythonDetails(PythonHealthProbe probe) {
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("endpoint", visionProperties.getBaseUrl() + visionProperties.getHealthPath());

        PythonHealthResponse payload = probe.payload();
        if (payload == null) {
            return details;
        }

        details.put("service", payload.service());
        details.put("version", payload.version());
        details.put("reportedStatus", payload.status());
        details.put("remoteCheckedAt", payload.checkedAt());
        details.put("uptimeSeconds", payload.uptimeSeconds());
        details.put("modelLoaded", payload.modelLoaded());
        details.put("modelPath", payload.modelPath());
        details.put("device", payload.device());
        details.put("imageSize", payload.imageSize());
        details.put("minConfidence", payload.minConfidence());
        details.put("classes", payload.classes());
        return details;
    }

    private HealthStatus overallStatus(List<ComponentHealth> components) {
        if (components.stream().anyMatch(component -> component.status() == HealthStatus.DOWN)) {
            return HealthStatus.DOWN;
        }
        if (components.stream().anyMatch(component -> component.status() == HealthStatus.DEGRADED)) {
            return HealthStatus.DEGRADED;
        }
        return HealthStatus.UP;
    }

    private long elapsedMilliseconds(long startedAt) {
        return Math.max(0, (System.nanoTime() - startedAt) / 1_000_000);
    }

    private String readableMessage(Exception exception) {
        String message = exception.getMessage();
        return message == null || message.isBlank()
                ? exception.getClass().getSimpleName()
                : message;
    }
}
