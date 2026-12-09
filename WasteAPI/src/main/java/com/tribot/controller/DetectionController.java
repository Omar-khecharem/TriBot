package com.tribot.controller;

import com.tribot.dto.DetectionRequest;
import com.tribot.dto.DetectionResponse;
import com.tribot.dto.DetectionStatistics;
import com.tribot.dto.DetectionUpdateRequest;
import com.tribot.model.Detection;
import com.tribot.model.ReviewStatus;
import com.tribot.model.WasteClass;
import com.tribot.service.DetectionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/detections")
@Tag(name = "Détections", description = "Gestion et suivi des détections de déchets")
public class DetectionController {

    private final DetectionService detectionService;

    public DetectionController(DetectionService detectionService) {
        this.detectionService = detectionService;
    }

    @Operation(
            summary = "Lister les détections",
            description = "Retourne les détections avec filtrage optionnel par classe prédite et statut de revue."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Liste des détections retournée"),
            @ApiResponse(responseCode = "400", description = "Paramètre de filtrage invalide"),
            @ApiResponse(responseCode = "401", description = "Authentification requise")
    })
    @GetMapping
    public List<DetectionResponse> getDetections(
            @RequestParam(required = false) WasteClass classPredicted,
            @RequestParam(required = false) ReviewStatus reviewStatus) {
        return detectionService.getDetections(classPredicted, reviewStatus).stream()
                .map(DetectionResponse::from)
                .toList();
    }

    @Operation(
            summary = "Obtenir les statistiques globales",
            description = "Retourne le total des détections, les compteurs PLASTIC, METAL et GLASS, ainsi que le nombre de détections en attente."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Statistiques calculées"),
            @ApiResponse(responseCode = "401", description = "Authentification requise")
    })
    @GetMapping("/stats")
    public DetectionStatistics getGlobalStatistics() {
        return detectionService.getGlobalStatistics();
    }

    @Operation(
            summary = "Lister les décisions de revue récentes",
            description = "Retourne les dernières détections effectivement revues par un opérateur."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Historique des décisions retourné"),
            @ApiResponse(responseCode = "400", description = "Limite invalide"),
            @ApiResponse(responseCode = "401", description = "Authentification requise")
    })
    @GetMapping("/history")
    public List<DetectionResponse> getReviewHistory(
            @RequestParam(defaultValue = "8") int limit) {
        return detectionService.getReviewHistory(limit).stream()
                .map(DetectionResponse::from)
                .toList();
    }

    @Operation(
            summary = "Récupérer une détection",
            description = "Retourne la détection correspondant à l'identifiant fourni."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Détection trouvée"),
            @ApiResponse(responseCode = "401", description = "Authentification requise"),
            @ApiResponse(responseCode = "404", description = "Détection introuvable")
    })
    @GetMapping("/{id}")
    public DetectionResponse getDetection(@PathVariable Long id) {
        return DetectionResponse.from(detectionService.getDetection(id));
    }

    @Operation(
            summary = "Créer une détection",
            description = "Enregistre une nouvelle détection. Le statut de revue est déterminé automatiquement par le service."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Détection créée"),
            @ApiResponse(responseCode = "400", description = "Données invalides"),
            @ApiResponse(responseCode = "401", description = "Authentification requise"),
            @ApiResponse(responseCode = "409", description = "trackingId déjà utilisé")
    })
    @PostMapping
    public ResponseEntity<DetectionResponse> createDetection(@Valid @RequestBody DetectionRequest request) {
        Detection created = detectionService.createDetection(request.toDetection());
        DetectionResponse response = DetectionResponse.from(created);
        return ResponseEntity.created(URI.create("/api/detections/" + created.getId())).body(response);
    }

    @Operation(
            summary = "Valider ou corriger une détection",
            description = "Permet à un opérateur de valider, rejeter ou remettre en attente une détection et de confirmer sa classe."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Détection mise à jour"),
            @ApiResponse(responseCode = "400", description = "Données de revue invalides"),
            @ApiResponse(responseCode = "401", description = "Authentification requise"),
            @ApiResponse(responseCode = "404", description = "Détection introuvable")
    })
    @PutMapping("/{id}")
    public DetectionResponse updateDetection(@PathVariable Long id,
                                             @Valid @RequestBody DetectionUpdateRequest request) {
        Detection updated = detectionService.reviewDetection(id, request.classConfirmed(), request.reviewStatus());
        return DetectionResponse.from(updated);
    }

    @Operation(
            summary = "Supprimer l'historique",
            description = "Supprime définitivement toutes les détections et décisions de revue enregistrées."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Historique supprimé"),
            @ApiResponse(responseCode = "401", description = "Authentification requise")
    })
    @DeleteMapping
    public ResponseEntity<Void> deleteAllDetections() {
        detectionService.deleteAllDetections();
        return ResponseEntity.noContent().build();
    }

    @Operation(
            summary = "Supprimer une détection",
            description = "Supprime définitivement la détection correspondant à l'identifiant fourni."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Détection supprimée"),
            @ApiResponse(responseCode = "401", description = "Authentification requise"),
            @ApiResponse(responseCode = "404", description = "Détection introuvable")
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDetection(@PathVariable Long id) {
        detectionService.deleteDetection(id);
        return ResponseEntity.noContent().build();
    }
}
