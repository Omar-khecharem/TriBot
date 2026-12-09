package com.tribot.controller;

import com.tribot.dto.DetectionStatistics;
import com.tribot.exception.DuplicateTrackingIdException;
import com.tribot.exception.ResourceNotFoundException;
import com.tribot.model.Detection;
import com.tribot.model.ReviewStatus;
import com.tribot.model.WasteClass;
import com.tribot.service.DetectionService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(DetectionController.class)
@AutoConfigureMockMvc(addFilters = false)
class DetectionControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private DetectionService detectionService;

    @Test
    void getDetectionsReturnsAllDetections() throws Exception {
        when(detectionService.getDetections(null, null)).thenReturn(List.of(
                detection(1L, "TRK-1", WasteClass.PLASTIC, 0.95,
                        ReviewStatus.VALIDATED, WasteClass.PLASTIC)
        ));

        mockMvc.perform(get("/api/detections"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].trackingId").value("TRK-1"))
                .andExpect(jsonPath("$[0].classPredicted").value("PLASTIC"))
                .andExpect(jsonPath("$[0].reviewStatus").value("VALIDATED"));
    }

    @Test
    void getDetectionsForwardsFiltersToService() throws Exception {
        when(detectionService.getDetections(WasteClass.PLASTIC, ReviewStatus.PENDING))
                .thenReturn(List.of(detection(1L, "TRK-1", WasteClass.PLASTIC, 0.40,
                        ReviewStatus.PENDING, null)));

        mockMvc.perform(get("/api/detections")
                        .param("classPredicted", "PLASTIC")
                        .param("reviewStatus", "PENDING"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].reviewStatus").value("PENDING"));

        verify(detectionService).getDetections(WasteClass.PLASTIC, ReviewStatus.PENDING);
    }

    @Test
    void getDetectionReturnsDetection() throws Exception {
        when(detectionService.getDetection(1L)).thenReturn(
                detection(1L, "TRK-1", WasteClass.GLASS, 0.88,
                        ReviewStatus.VALIDATED, WasteClass.GLASS)
        );

        mockMvc.perform(get("/api/detections/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.trackingId").value("TRK-1"))
                .andExpect(jsonPath("$.classConfirmed").value("GLASS"));
    }

    @Test
    void getReviewHistoryReturnsRecentDecisions() throws Exception {
        Detection reviewed = detection(1L, "TRK-1", WasteClass.PLASTIC, 0.40,
                ReviewStatus.VALIDATED, WasteClass.METAL);
        reviewed.setReviewedAt(Instant.parse("2026-01-02T10:00:00Z"));
        when(detectionService.getReviewHistory(8)).thenReturn(List.of(reviewed));

        mockMvc.perform(get("/api/detections/history"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].reviewedAt").value("2026-01-02T10:00:00Z"));
    }

    @Test
    void getReviewHistoryForwardsLimit() throws Exception {
        when(detectionService.getReviewHistory(5)).thenReturn(List.of());

        mockMvc.perform(get("/api/detections/history").param("limit", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        verify(detectionService).getReviewHistory(5);
    }

    @Test
    void getDetectionReturns404WhenNotFound() throws Exception {
        when(detectionService.getDetection(99L))
                .thenThrow(new ResourceNotFoundException("Détection introuvable pour l'id 99"));

        mockMvc.perform(get("/api/detections/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.message").value("Détection introuvable pour l'id 99"))
                .andExpect(jsonPath("$.path").value("/api/detections/99"));
    }

    @Test
    void getGlobalStatisticsReturnsStats() throws Exception {
        when(detectionService.getGlobalStatistics())
                .thenReturn(new DetectionStatistics(10, 4, 3, 2, 1, 0.60));

        mockMvc.perform(get("/api/detections/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalDetections").value(10))
                .andExpect(jsonPath("$.plasticCount").value(4))
                .andExpect(jsonPath("$.metalCount").value(3))
                .andExpect(jsonPath("$.glassCount").value(2))
                .andExpect(jsonPath("$.pendingCount").value(1))
                .andExpect(jsonPath("$.reviewConfidenceThreshold").value(0.60));
    }

    @Test
    void createDetectionReturns201WithLocationHeader() throws Exception {
        when(detectionService.createDetection(any(Detection.class))).thenAnswer(invocation -> {
            Detection detection = invocation.getArgument(0);
            detection.setId(7L);
            detection.setTimestamp(Instant.parse("2026-01-01T10:00:00Z"));
            detection.setReviewStatus(ReviewStatus.PENDING);
            return detection;
        });

        mockMvc.perform(post("/api/detections")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "trackingId": "TRK-1",
                                  "classPredicted": "PLASTIC",
                                  "confidence": 0.55,
                                  "bbox": "[0,0,100,100]",
                                  "imageCropUrl": "http://localhost/crop.jpg"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/detections/7"))
                .andExpect(jsonPath("$.id").value(7))
                .andExpect(jsonPath("$.trackingId").value("TRK-1"))
                .andExpect(jsonPath("$.reviewStatus").value("PENDING"));

        verify(detectionService).createDetection(any(Detection.class));
    }

    @Test
    void createDetectionReturns400WhenPayloadIsInvalid() throws Exception {
        mockMvc.perform(post("/api/detections")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "trackingId": "",
                                  "classPredicted": "PLASTIC",
                                  "confidence": 1.5
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message").isNotEmpty())
                .andExpect(jsonPath("$.path").value("/api/detections"));

        verifyNoInteractions(detectionService);
    }

    @Test
    void createDetectionReturns409WhenTrackingIdAlreadyExists() throws Exception {
        when(detectionService.createDetection(any(Detection.class)))
                .thenThrow(new DuplicateTrackingIdException("TRK-1"));

        mockMvc.perform(post("/api/detections")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "trackingId": "TRK-1",
                                  "classPredicted": "PLASTIC",
                                  "confidence": 0.90
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void updateDetectionReturnsReviewedDetection() throws Exception {
        when(detectionService.reviewDetection(1L, WasteClass.METAL, ReviewStatus.VALIDATED))
                .thenReturn(detection(1L, "TRK-1", WasteClass.PLASTIC, 0.40,
                        ReviewStatus.VALIDATED, WasteClass.METAL));

        mockMvc.perform(put("/api/detections/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "reviewStatus": "VALIDATED",
                                  "classConfirmed": "METAL"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reviewStatus").value("VALIDATED"))
                .andExpect(jsonPath("$.classConfirmed").value("METAL"));

        verify(detectionService).reviewDetection(1L, WasteClass.METAL, ReviewStatus.VALIDATED);
    }

    @Test
    void updateDetectionReturns400WhenReviewStatusIsMissing() throws Exception {
        mockMvc.perform(put("/api/detections/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "classConfirmed": "METAL"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").isNotEmpty());

        verifyNoInteractions(detectionService);
    }

    @Test
    void updateDetectionReturns404WhenNotFound() throws Exception {
        when(detectionService.reviewDetection(99L, WasteClass.METAL, ReviewStatus.VALIDATED))
                .thenThrow(new ResourceNotFoundException("Détection introuvable pour l'id 99"));

        mockMvc.perform(put("/api/detections/99")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "reviewStatus": "VALIDATED",
                                  "classConfirmed": "METAL"
                                }
                                """))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("Détection introuvable pour l'id 99"));
    }

    @Test
    void deleteDetectionReturns204() throws Exception {
        mockMvc.perform(delete("/api/detections/1"))
                .andExpect(status().isNoContent());

        verify(detectionService).deleteDetection(1L);
    }

    @Test
    void deleteDetectionReturns404WhenNotFound() throws Exception {
        doThrow(new ResourceNotFoundException("Détection introuvable pour l'id 99"))
                .when(detectionService).deleteDetection(99L);

        mockMvc.perform(delete("/api/detections/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void getDetectionsReturns400WhenFilterIsInvalid() throws Exception {
        mockMvc.perform(get("/api/detections").param("classPredicted", "CARDBOARD"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"));
    }

    @Test
    void createDetectionReturns400WhenJsonIsMalformed() throws Exception {
        mockMvc.perform(post("/api/detections")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{not-json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Corps de requête invalide"));
    }

    private Detection detection(Long id,
                                String trackingId,
                                WasteClass wasteClass,
                                double confidence,
                                ReviewStatus reviewStatus,
                                WasteClass classConfirmed) {
        Detection detection = new Detection();
        detection.setId(id);
        detection.setTimestamp(Instant.parse("2026-01-01T10:00:00Z"));
        detection.setTrackingId(trackingId);
        detection.setClassPredicted(wasteClass);
        detection.setConfidence(confidence);
        detection.setBbox("[0,0,100,100]");
        detection.setImageCropUrl("http://localhost/crops/" + trackingId + ".jpg");
        detection.setReviewStatus(reviewStatus);
        detection.setClassConfirmed(classConfirmed);
        return detection;
    }
}
