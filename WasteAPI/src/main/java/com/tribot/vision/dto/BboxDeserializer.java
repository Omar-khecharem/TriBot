package com.tribot.vision.dto;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonToken;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;
import com.fasterxml.jackson.databind.JsonNode;

import java.io.IOException;
import java.util.Locale;

/**
 * Accepts both the canonical string form "[x1,y1,x2,y2]" and the legacy
 * object form {"x1":...,"y1":...,"x2":...,"y2":...}.
 */
public class BboxDeserializer extends JsonDeserializer<String> {

    @Override
    public String deserialize(JsonParser parser, DeserializationContext context)
            throws IOException {
        if (parser.currentToken() == JsonToken.VALUE_STRING) {
            return parser.getText();
        }

        if (parser.currentToken() == JsonToken.START_OBJECT) {
            JsonNode node = parser.getCodec().readTree(parser);
            int x1 = node.path("x1").asInt(0);
            int y1 = node.path("y1").asInt(0);
            int x2 = node.path("x2").asInt(0);
            int y2 = node.path("y2").asInt(0);
            return String.format(
                    Locale.ROOT,
                    "[%d,%d,%d,%d]",
                    Math.min(x1, x2),
                    Math.min(y1, y2),
                    Math.max(x1, x2),
                    Math.max(y1, y2)
            );
        }

        return null;
    }
}
