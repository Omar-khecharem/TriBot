package com.tribot.vision.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;

public record PythonDetection(
        @JsonAlias("predictedClass") String classPredicted,
        Double confidence,
        @JsonDeserialize(using = BboxDeserializer.class) String bbox
) {
}
