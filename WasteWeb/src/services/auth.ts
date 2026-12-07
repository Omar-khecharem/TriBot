import axios from 'axios';
import { API_BASE_URL } from './api';

export async function verifyCredentials(username: string, password: string): Promise<void> {
  await axios.get(`${API_BASE_URL}/api/detections/stats`, {
    auth: { username, password },
    timeout: 12000,
    headers: { Accept: 'application/json' },
  });
}
