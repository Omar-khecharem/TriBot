package com.tribot.vision.exception;

import com.tribot.dto.ApiError;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Instant;

@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
public class VisionExceptionHandler {

    @ExceptionHandler(InferenceUnavailableException.class)
    public ResponseEntity<ApiError> handleUnavailable(InferenceUnavailableException exception,
                                                      HttpServletRequest request) {
        return buildResponse(HttpStatus.SERVICE_UNAVAILABLE, exception.getMessage(), request);
    }

    @ExceptionHandler(InferenceRejectedException.class)
    public ResponseEntity<ApiError> handleRejected(InferenceRejectedException exception,
                                                   HttpServletRequest request) {
        return buildResponse(exception.getStatus(), exception.getMessage(), request);
    }

    private ResponseEntity<ApiError> buildResponse(HttpStatus status,
                                                   String message,
                                                   HttpServletRequest request) {
        ApiError apiError = new ApiError(
                Instant.now(),
                status.value(),
                status.getReasonPhrase(),
                message,
                request.getRequestURI()
        );
        return ResponseEntity.status(status).body(apiError);
    }
}
