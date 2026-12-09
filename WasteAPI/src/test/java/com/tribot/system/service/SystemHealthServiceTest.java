package com.tribot.system.service;

import com.tribot.repository.DetectionRepository;
import com.tribot.system.client.PythonHealthClient;
import com.tribot.system.client.PythonHealthProbe;
import com.tribot.system.client.PythonHealthResponse;
import com.tribot.system.dto.ComponentHealth;
import com.tribot.system.dto.HealthStatus;
import com.tribot.system.dto.SystemHealthResponse;
import com.tribot.vision.config.VisionProperties;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class SystemHealthServiceTest {

    private final DetectionRepository store = new DetectionRepository();
    private final PythonHealthClient pythonHealthClient = mock(PythonHealthClient.class);
    private final VisionProperties properties = new VisionProperties();
    private final SystemHealthService service =
            new SystemHealthService(store, pythonHealthClient, properties);

    @Test
    void reportsAllComponentsUpWhenPythonAndModelAreHealthy() {
        when(pythonHealthClient.check()).thenReturn(new PythonHealthProbe(
                true, 12, payload(true), null));

        SystemHealthResponse response = service.check();

        assertThat(response.status()).isEqualTo(HealthStatus.UP);
        assertThat(response.components()).hasSize(5);
        assertThat(component(response, "api").status()).isEqualTo(HealthStatus.UP);
        assertThat(component(response, "database").status()).isEqualTo(HealthStatus.UP);
        assertThat(component(response, "inference").status()).isEqualTo(HealthStatus.UP);
        assertThat(component(response, "model").status()).isEqualTo(HealthStatus.UP);
        assertThat(component(response, "communication").status()).isEqualTo(HealthStatus.UP);
    }

    @Test
    void reportsDownWhenPythonIsUnreachable() {
        when(pythonHealthClient.check()).thenReturn(new PythonHealthProbe(
                false, 3000, null, "connection refused"));

        SystemHealthResponse response = service.check();

        assertThat(response.status()).isEqualTo(HealthStatus.DOWN);
        assertThat(component(response, "inference").status()).isEqualTo(HealthStatus.DOWN);
        assertThat(component(response, "model").status()).isEqualTo(HealthStatus.DOWN);
        assertThat(component(response, "communication").status()).isEqualTo(HealthStatus.DOWN);
    }

    @Test
    void reportsDownWhenModelIsNotLoaded() {
        when(pythonHealthClient.check()).thenReturn(new PythonHealthProbe(
                true, 8, payload(false), null));

        SystemHealthResponse response = service.check();

        assertThat(component(response, "inference").status()).isEqualTo(HealthStatus.UP);
        assertThat(component(response, "model").status()).isEqualTo(HealthStatus.DOWN);
        assertThat(response.status()).isEqualTo(HealthStatus.DOWN);
    }

    private ComponentHealth component(SystemHealthResponse response, String id) {
        return response.components().stream()
                .filter(component -> component.id().equals(id))
                .findFirst()
                .orElseThrow();
    }

    private PythonHealthResponse payload(boolean modelLoaded) {
        return new PythonHealthResponse(
                "ok",
                "tribot-inference",
                "1.0.0",
                "2026-01-01T10:00:00Z",
                42.5,
                modelLoaded,
                "best.pt",
                "cpu",
                416,
                0.1,
                List.of("GLASS", "METAL", "PLASTIC")
        );
    }
}
