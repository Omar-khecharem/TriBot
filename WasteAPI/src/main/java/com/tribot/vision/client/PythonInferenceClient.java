package com.tribot.vision.client;

import com.tribot.vision.config.VisionProperties;
import com.tribot.vision.dto.PythonInferenceResponse;
import com.tribot.vision.exception.InferenceRejectedException;
import com.tribot.vision.exception.InferenceUnavailableException;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.InvalidMediaTypeException;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.multipart.MultipartFile;

@Component
public class PythonInferenceClient {

    private final RestClient restClient;
    private final VisionProperties properties;

    public PythonInferenceClient(@Qualifier("visionRestClient") RestClient restClient,
                                 VisionProperties properties) {
        this.restClient = restClient;
        this.properties = properties;
    }

    public PythonInferenceResponse detect(MultipartFile file) {
        MultipartBodyBuilder body = new MultipartBodyBuilder();
        body.part("file", file.getResource())
                .filename(resolveFilename(file))
                .contentType(resolveContentType(file));

        try {
            PythonInferenceResponse response = restClient.post()
                    .uri(properties.getDetectPath())
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body.build())
                    .retrieve()
                    .onStatus(HttpStatusCode::is4xxClientError, (request, result) -> {
                        int statusCode = result.getStatusCode().value();
                        throw new InferenceRejectedException(
                                "Le service d'inférence a rejeté l'image (HTTP "
                                        + statusCode + ")",
                                HttpStatus.resolve(statusCode)
                        );
                    })
                    .onStatus(HttpStatusCode::is5xxServerError, (request, result) -> {
                        throw new InferenceUnavailableException(
                                "Le service d'inférence est indisponible (HTTP "
                                        + result.getStatusCode().value() + ")");
                    })
                    .body(PythonInferenceResponse.class);

            if (response == null) {
                throw new InferenceUnavailableException(
                        "Le service d'inférence a retourné une réponse vide");
            }
            return response;
        } catch (RestClientException exception) {
            throw new InferenceUnavailableException(
                    "Impossible de joindre le service d'inférence", exception);
        }
    }

    private String resolveFilename(MultipartFile file) {
        String filename = file.getOriginalFilename();
        return filename == null || filename.isBlank() ? "upload" : filename;
    }

    private MediaType resolveContentType(MultipartFile file) {
        String contentType = file.getContentType();
        if (contentType == null || contentType.isBlank()) {
            return MediaType.APPLICATION_OCTET_STREAM;
        }
        try {
            return MediaType.parseMediaType(contentType);
        } catch (InvalidMediaTypeException exception) {
            return MediaType.APPLICATION_OCTET_STREAM;
        }
    }
}
