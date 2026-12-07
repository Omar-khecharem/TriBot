package com.tribot.exception;

public class DuplicateTrackingIdException extends RuntimeException {

    public DuplicateTrackingIdException(String trackingId) {
        super("Une détection avec le trackingId '" + trackingId + "' existe déjà");
    }
}
