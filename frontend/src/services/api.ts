import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080';

export const DATA_CHANGED_EVENT = 'tribot:data-changed';
export const UNAUTHORIZED_EVENT = 'tribot:unauthorized';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
  },
});

export function setAuthHeader(username: string, password: string): void {
  api.defaults.auth = { username, password };
}

export function clearAuthHeader(): void {
  delete api.defaults.auth;
}

export function notifyDataChanged(): void {
  window.dispatchEvent(new Event(DATA_CHANGED_EVENT));
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  },
);
