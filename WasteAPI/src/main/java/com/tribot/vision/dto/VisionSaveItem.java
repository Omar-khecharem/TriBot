package com.tribot.vision.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.tribot.model.WasteClass;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public record VisionSaveItem(
        @NotNull(message = "La classe predite est obligatoire")
        WasteClass classPredicted,

        @NotNull(message = "La confiance est obligatoire")
        @DecimalMin(value = "0.0", message = "La confiance doit etre superieure ou egale a 0.0")
        @DecimalMax(value = "1.0", message = "La confiance doit etre inferieure ou egale a 1.0")
        Double confidence,

        @Size(max = 255, message = "La bbox ne doit pas depasser 255 caracteres")
        String bbox,

        @JsonAlias("capturedAt")
        Instant timestamp,

        @Size(max = 200_000, message = "L'image recadree ne doit pas depasser 200000 caracteres")
        String imageCropUrl
) {
}
