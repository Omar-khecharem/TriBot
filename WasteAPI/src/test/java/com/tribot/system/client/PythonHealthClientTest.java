package com.tribot.system.client;

import com.tribot.vision.config.VisionProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class PythonHealthClientTest {

    private static final String ENDPOINT = "http://python.test/health";

    private MockRestServiceServer server;
    private PythonHealthClient client;

    @BeforeEach
    void setUp() {
        VisionProperties properties = new VisionProperties();
        properties.setBaseUrl("http://python.test");
        properties.setHealthPath("/health");

        RestClient.Builder builder = RestClient.builder().baseUrl("http://python.test");
        server = MockRestServiceServer.bindTo(builder).build();
        client = new PythonHealthClient(builder.build(), properties);
    }

    @Test
    void checkDeserializesHealthPayload() {
        server.expect(requestTo(ENDPOINT))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withSuccess("""
                        {
                          "status": "ok",
                          "service": "tribot-inference",
                          "version": "1.0.0",
                          "checkedAt": "2026-01-01T10:00:00Z",
                          "uptimeSeconds": 42.5,
                          "modelLoaded": true,
                          "modelPath": "best.pt",
                          "device": "cpu",
                          "imageSize": 416,
                          "minConfidence": 0.1,
                          "classes": ["GLASS", "METAL", "PLASTIC"]
                        }
                        """, MediaType.APPLICATION_JSON));

        PythonHealthProbe probe = client.check();

        server.verify();
        assertThat(probe.reachable()).isTrue();
        assertThat(probe.error()).isNull();
        assertThat(probe.payload()).isNotNull();
        assertThat(probe.payload().modelLoaded()).isTrue();
        assertThat(probe.payload().device()).isEqualTo("cpu");
    }

    @Test
    void checkReportsUnreachableService() {
        server.expect(requestTo(ENDPOINT))
                .andRespond(request -> {
                    throw new IOException("connection refused");
                });

        PythonHealthProbe probe = client.check();

        assertThat(probe.reachable()).isFalse();
        assertThat(probe.payload()).isNull();
        assertThat(probe.error()).contains("connection refused");
    }
}
