import axios from 'axios';
import type { ApiError } from '../types/detection';

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return 'The operations API took too long to respond. Try again in a moment.';
    }

    if (!error.response) {
      return 'Cannot reach the operations API. Confirm the backend is running on the configured address.';
    }

    const payload = error.response.data as ApiError | undefined;

    if (payload?.message) {
      return payload.message;
    }

    switch (error.response.status) {
      case 400:
        return 'The request was rejected. Check the submitted values and try again.';
      case 401:
        return 'Your session is no longer valid. Sign in again to continue.';
      case 403:
        return 'You do not have permission to perform this action.';
      case 404:
        return 'The requested detection could not be found. It may have been removed.';
      case 409:
        return 'This tracking ID is already registered in the system.';
      default:
        return 'The operations API returned an unexpected error.';
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Something unexpected happened. Please try again.';
}
