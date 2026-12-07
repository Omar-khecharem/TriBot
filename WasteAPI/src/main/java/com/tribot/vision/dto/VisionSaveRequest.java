package com.tribot.vision.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record VisionSaveRequest(
        @NotEmpty(message = "Au moins une detection est requise")
        @Size(max = 100, message = "Une sauvegarde est limitee a 100 detections")
        @Valid
        List<VisionSaveItem> detections
) {
}
