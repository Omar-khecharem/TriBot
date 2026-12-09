package com.tribot.vision.controller;

import com.tribot.dto.DetectionResponse;
import com.tribot.model.ReviewStatus;
import com.tribot.model.WasteClass;
import com.tribot.vision.dto.VisionInferenceResponse;
import com.tribot.vision.dto.VisionPrediction;
import com.tribot.vision.exception.InferenceUnavailableException;
import com.tribot.vision.service.VisionService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(VisionController.class)
@AutoConfigureMockMvc(addFilters = false)
class VisionControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private VisionService visionService;

    @Test
    void inferReturnsPredictions() throws Exception {
        when(visionService.infer(any())).thenReturn(new VisionInferenceResponse(
                List.of(new VisionPrediction(WasteClass.PLASTIC, 0.93, "[1,2,3,4]")),
                0.12,
                640,
                480
        ));

        mockMvc.perform(multipart("/api/vision/infer").file(file()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.detections[0].classPredicted").value("PLASTIC"))
                .andExpect(jsonPath("$.detections[0].confidence").value(0.93))
                .andExpect(jsonPath("$.detections[0].bbox").value("[1,2,3,4]"))
                .andExpect(jsonPath("$.processingTime").value(0.12))
                .andExpect(jsonPath("$.imageWidth").value(640));
    }

    @Test
    void saveDetectionsReturnsCreatedRecords() throws Exception {
        when(visionService.saveDetections(any())).thenReturn(List.of(new DetectionResponse(
                1L,
                Instant.parse("2026-01-01T10:00:00Z"),
                "VIS-1",
                WasteClass.PLASTIC,
                0.93,
                "[1,2,3,4]",
                null,
                ReviewStatus.VALIDATED,
                WasteClass.PLASTIC,
                null
        )));

        mockMvc.perform(post("/api/vision/detections")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "detections": [
                                    {
                                      "classPredicted": "PLASTIC",
                                      "confidence": 0.93,
                                      "bbox": "[1,2,3,4]",
                                      "capturedAt": "2026-01-01T10:00:00Z"
                                    }
                                  ]
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$[0].trackingId").value("VIS-1"))
                .andExpect(jsonPath("$[0].classPredicted").value("PLASTIC"))
                .andExpect(jsonPath("$[0].confidence").value(0.93));
    }

    @Test
    void saveDetectionsRejectsEmptySelection() throws Exception {
        mockMvc.perform(post("/api/vision/detections")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"detections": []}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void inferReturns400WhenFileIsInvalid() throws Exception {
        when(visionService.infer(any()))
                .thenThrow(new IllegalArgumentException("Le fichier image est obligatoire"));

        mockMvc.perform(multipart("/api/vision/infer").file(file()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void inferReturns503WhenPythonServiceIsUnavailable() throws Exception {
        when(visionService.infer(any()))
                .thenThrow(new InferenceUnavailableException("down"));

        mockMvc.perform(multipart("/api/vision/infer").file(file()))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value(503));
    }

    @Test
    void inferReturns400WhenFilePartIsMissing() throws Exception {
        mockMvc.perform(multipart("/api/vision/infer"))
                .andExpect(status().isBadRequest());
    }

    private MockMultipartFile file() {
        return new MockMultipartFile("file", "waste.jpg", "image/jpeg", new byte[]{1, 2, 3});
    }
}
