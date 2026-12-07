package com.tribot.dto;

import com.tribot.model.ReviewStatus;
import com.tribot.model.WasteClass;
import jakarta.validation.constraints.NotNull;

public record DetectionUpdateRequest(
        @NotNull(message = "Le statut de revue est obligatoire")
        ReviewStatus reviewStatus,

        WasteClass classConfirmed
) {
}
