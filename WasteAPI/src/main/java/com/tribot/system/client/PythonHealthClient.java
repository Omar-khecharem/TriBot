package com.tribot.system.client;

import com.tribot.vision.config.VisionProperties;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Component
public class PythonHealthClient {

    private final RestClient restClient;
    private final VisionProperties properties;

    public PythonHealthClient(@Qualifier("visionHealthRestClient") RestClient restClient,
                              VisionProperties properties) {
        this.restClient = restClient;
        this.properties = properties;
    }

    public PythonHealthProbe check() {
        long startedAt = System.nanoTime();
        try {
            PythonHealthResponse response = restClient.get()
                    .uri(properties.getHealthPath())
                    .retrieve()
                    .body(PythonHealthResponse.class);

            long elapsedMs = elapsedMilliseconds(startedAt);
            if (response == null) {
                return new PythonHealthProbe(
                        false,
                        elapsedMs,
                        null,
                        "Le service d'inférence a retourné une réponse vide"
                );
            }
            return new PythonHealthProbe(true, elapsedMs, response, null);
        } catch (RestClientException exception) {
            return new PythonHealthProbe(
                    false,
                    elapsedMilliseconds(startedAt),
                    null,
                    readableMessage(exception)
            );
        }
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
