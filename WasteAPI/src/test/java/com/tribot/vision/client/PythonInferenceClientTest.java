package com.tribot.vision.client;

import com.tribot.vision.config.VisionProperties;
import com.tribot.vision.dto.PythonInferenceResponse;
import com.tribot.vision.exception.InferenceRejectedException;
import com.tribot.vision.exception.InferenceUnavailableException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class PythonInferenceClientTest {

    private static final String ENDPOINT = "http://python.test/api/inference/detect";

    private MockRestServiceServer server;
    private PythonInferenceClient client;

    @BeforeEach
    void setUp() {
        VisionProperties properties = new VisionProperties();
        properties.setBaseUrl("http://python.test");
        properties.setDetectPath("/api/inference/detect");

        RestClient.Builder builder = RestClient.builder().baseUrl("http://python.test");
        server = MockRestServiceServer.bindTo(builder).build();
        client = new PythonInferenceClient(builder.build(), properties);
    }

    @Test
    void detectForwardsMultipartAndDeserializesResponse() {
        server.expect(requestTo(ENDPOINT))
                .andExpect(method(HttpMethod.POST))
                .andExpect(content().contentTypeCompatibleWith(MediaType.MULTIPART_FORM_DATA))
                .andRespond(withSuccess("""
                        {
                          "detections": [
                            {
                              "predictedClass": "PLASTIC",
                              "confidence": 0.93,
                              "bbox": {"x1": 1, "y1": 2, "x2": 3, "y2": 4}
                            }
                          ],
                          "processingTime": 0.12,
                          "imageWidth": 640,
                          "imageHeight": 480
                        }
                        """, MediaType.APPLICATION_JSON));

        PythonInferenceResponse response = client.detect(file());

        server.verify();
        assertThat(response.detections()).hasSize(1);
        assertThat(response.detections().get(0).classPredicted()).isEqualTo("PLASTIC");
        assertThat(response.detections().get(0).bbox()).isEqualTo("[1,2,3,4]");
        assertThat(response.processingTime()).isEqualTo(0.12);
        assertThat(response.imageWidth()).isEqualTo(640);
        assertThat(response.imageHeight()).isEqualTo(480);
    }

    @Test
    void detectThrowsWhenPythonReturnsServerError() {
        server.expect(requestTo(ENDPOINT))
                .andRespond(withStatus(HttpStatus.BAD_GATEWAY));

        assertThatThrownBy(() -> client.detect(file()))
                .isInstanceOf(InferenceUnavailableException.class);
    }

    @Test
    void detectThrowsWhenPythonRejectsRequest() {
        server.expect(requestTo(ENDPOINT))
                .andRespond(withStatus(HttpStatus.BAD_REQUEST));

        assertThatThrownBy(() -> client.detect(file()))
                .isInstanceOf(InferenceRejectedException.class);
    }

    @Test
    void detectThrowsWhenConnectionFails() {
        server.expect(requestTo(ENDPOINT))
                .andRespond(request -> {
                    throw new IOException("connection refused");
                });

        assertThatThrownBy(() -> client.detect(file()))
                .isInstanceOf(InferenceUnavailableException.class);
    }

    private MockMultipartFile file() {
        return new MockMultipartFile("file", "waste.jpg", "image/jpeg", new byte[]{1, 2, 3});
    }
}
