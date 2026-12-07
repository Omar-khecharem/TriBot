package com.tribot.vision.exception;

import org.springframework.http.HttpStatus;

public class InferenceRejectedException extends RuntimeException {

    private final HttpStatus status;

    public InferenceRejectedException(String message) {
        this(message, HttpStatus.BAD_REQUEST);
    }

    public InferenceRejectedException(String message, HttpStatus status) {
        super(message);
        this.status = status == null ? HttpStatus.BAD_REQUEST : status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
