/**
 * SeMarket — api.js
 * Fetch wrapper for backend API calls
 */

import { getState, logout } from './store.js';
import { navigate } from './router.js';

const BASE_URL = '/api'; // Will be proxied in dev

/**
 * Make an authenticated API request
 */
export async function apiFetch(endpoint, options = {}) {
    const { token } = getState();

    const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
    };

    try {
        const response = await fetch(`${BASE_URL}${endpoint}`, {
            ...options,
            headers,
        });

        if (response.status === 401) {
            logout();
            navigate('/login');
            throw new Error('Session expired');
        }

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.detail || `HTTP ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error(`API Error [${endpoint}]:`, error);
        throw error;
    }
}

export function apiGet(endpoint) {
    return apiFetch(endpoint, { method: 'GET' });
}

export function apiPost(endpoint, body) {
    return apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
    });
}

export function apiPut(endpoint, body) {
    return apiFetch(endpoint, {
        method: 'PUT',
        body: JSON.stringify(body),
    });
}

export function apiDelete(endpoint) {
    return apiFetch(endpoint, { method: 'DELETE' });
}
