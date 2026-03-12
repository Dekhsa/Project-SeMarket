/**
 * SeMarket — store.js
 * Simple reactive state management
 */

const STATE_KEY = 'semarket_state';

const defaultState = {
    user: null,       // { id, username, role }
    token: null,
    sidebarCollapsed: false,
};

function loadState() {
    try {
        const saved = localStorage.getItem(STATE_KEY);
        if (saved) {
            return { ...defaultState, ...JSON.parse(saved) };
        }
    } catch (e) {
        console.warn('Failed to load state:', e);
    }
    return { ...defaultState };
}

const state = loadState();
const listeners = new Set();

function saveState() {
    try {
        localStorage.setItem(STATE_KEY, JSON.stringify({
            user: state.user,
            token: state.token,
            sidebarCollapsed: state.sidebarCollapsed,
        }));
    } catch (e) {
        console.warn('Failed to save state:', e);
    }
}

export function getState() {
    return state;
}

export function setState(partial) {
    Object.assign(state, partial);
    saveState();
    listeners.forEach(fn => fn(state));
}

export function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

export function isLoggedIn() {
    return !!(state.user && state.token);
}

export function getRole() {
    return state.user?.role || null;
}

export function getUsername() {
    return state.user?.username || 'User';
}

export function logout() {
    setState({ user: null, token: null });
}
