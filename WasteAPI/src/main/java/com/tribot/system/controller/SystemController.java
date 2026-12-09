package com.tribot.system.controller;

import com.tribot.system.dto.SystemHealthResponse;
import com.tribot.system.service.SystemHealthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/system")
@Tag(name = "Système", description = "Observabilité et santé des services TriBot")
public class SystemController {

    private final SystemHealthService systemHealthService;

    public SystemController(SystemHealthService systemHealthService) {
        this.systemHealthService = systemHealthService;
    }

    @Operation(
            summary = "Vérifier la santé du système",
            description = "Interroge l'API, le stockage H2, le service Python, le modèle YOLOv8 et la liaison backend vers Python."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "État des composants retourné"),
            @ApiResponse(responseCode = "401", description = "Authentification requise")
    })
    @GetMapping("/health")
    public SystemHealthResponse getSystemHealth() {
        return systemHealthService.check();
    }
}
