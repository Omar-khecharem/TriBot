package com.tribot.vision.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

@ConfigurationProperties(prefix = "tribot.vision")
public class VisionProperties {

    private String baseUrl = "http://localhost:8000";
    private String detectPath = "/api/inference/detect";
    private String healthPath = "/health";
    private Duration connectTimeout = Duration.ofSeconds(2);
    private Duration readTimeout = Duration.ofSeconds(30);
    private Duration healthReadTimeout = Duration.ofSeconds(3);

    public String getBaseUrl() {
        return baseUrl;
    }

    public void setBaseUrl(String baseUrl) {
        this.baseUrl = baseUrl;
    }

    public String getDetectPath() {
        return detectPath;
    }

    public void setDetectPath(String detectPath) {
        this.detectPath = detectPath;
    }

    public String getHealthPath() {
        return healthPath;
    }

    public void setHealthPath(String healthPath) {
        this.healthPath = healthPath;
    }

    public Duration getConnectTimeout() {
        return connectTimeout;
    }

    public void setConnectTimeout(Duration connectTimeout) {
        this.connectTimeout = connectTimeout;
    }

    public Duration getReadTimeout() {
        return readTimeout;
    }

    public void setReadTimeout(Duration readTimeout) {
        this.readTimeout = readTimeout;
    }

    public Duration getHealthReadTimeout() {
        return healthReadTimeout;
    }

    public void setHealthReadTimeout(Duration healthReadTimeout) {
        this.healthReadTimeout = healthReadTimeout;
    }
}
