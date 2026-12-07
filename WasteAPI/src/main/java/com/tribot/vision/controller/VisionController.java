package com.tribot.vision.controller;

import com.tribot.dto.DetectionResponse;
import com.tribot.vision.dto.VisionInferenceResponse;
import com.tribot.vision.dto.VisionSaveRequest;
import com.tribot.vision.service.VisionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/vision")
@Tag(name = "Vision", description = "Inference d'images via le service Python YOLOv8")
public class VisionController {

    private final VisionService visionService;

    public VisionController(VisionService visionService) {
        this.visionService = visionService;
    }

    @Operation(
            summary = "Analyser une image",
            description = "Transmet l'image au service d'inference Python et retourne les predictions sans les enregistrer."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Predictions retournees"),
            @ApiResponse(responseCode = "400", description = "Image invalide"),
            @ApiResponse(responseCode = "401", description = "Authentification requise"),
            @ApiResponse(responseCode = "503", description = "Service d'inference indisponible")
    })
    @PostMapping(value = "/infer", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public VisionInferenceResponse infer(
            @RequestPart(value = "file", required = false) MultipartFile file) {
        if (file == null) {
            throw new IllegalArgumentException("Le fichier image est obligatoire");
        }
        return visionService.infer(file);
    }

    @Operation(
            summary = "Sauvegarder des detections",
            description = "Enregistre les predictions selectionnees par l'operateur et genere leurs identifiants de suivi."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Detections enregistrees"),
            @ApiResponse(responseCode = "400", description = "Donnees invalides"),
            @ApiResponse(responseCode = "401", description = "Authentification requise")
    })
    @PostMapping("/detections")
    public ResponseEntity<List<DetectionResponse>> saveDetections(
            @Valid @RequestBody VisionSaveRequest request) {
        List<DetectionResponse> saved = visionService.saveDetections(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }
}
