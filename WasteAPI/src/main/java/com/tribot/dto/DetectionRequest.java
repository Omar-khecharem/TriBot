package com.tribot.dto;

import com.tribot.model.Detection;
import com.tribot.model.WasteClass;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record DetectionRequest(
        @NotBlank(message = "Le trackingId est obligatoire")
        @Size(max = 64, message = "Le trackingId ne doit pas dépasser 64 caractères")
        String trackingId,

        @NotNull(message = "La classe prédite est obligatoire")
        WasteClass classPredicted,

        @NotNull(message = "La confiance est obligatoire")
        @DecimalMin(value = "0.0", message = "La confiance doit être supérieure ou égale à 0.0")
        @DecimalMax(value = "1.0", message = "La confiance doit être inférieure ou égale à 1.0")
        Double confidence,

        @Size(max = 255, message = "La bbox ne doit pas dépasser 255 caractères")
        String bbox,

        @Size(max = 200_000, message = "L'image recadrée ne doit pas dépasser 200000 caractères")
        String imageCropUrl
) {

    public Detection toDetection() {
        Detection detection = new Detection();
        detection.setTrackingId(trackingId);
        detection.setClassPredicted(classPredicted);
        detection.setConfidence(confidence);
        detection.setBbox(bbox);
        detection.setImageCropUrl(imageCropUrl);
        return detection;
    }
}
