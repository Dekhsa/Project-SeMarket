/**
 * SeMarket — router.js
 * Hash-based SPA router with role guards
 */

import { isLoggedIn, getRole } from './store.js';

const routes = {};
let currentCleanup = null;

/**
 * Register a route
 * @param {string} path - Hash path (e.g. '/login', '/petani')
 * @param {object} config - { render, roles?, title? }
 */
export function route(path, config) {
    routes[path] = config;
}

/**
 * Navigate to a hash path
 * @param {string} path
 */
export function navigate(path) {
    window.location.hash = '#' + path;
}

/**
 * Get current hash path
 */
export function getCurrentPath() {
    const hash = window.location.hash.slice(1) || '/login';
    return hash;
}

/**
 * Find matching route for a given path
 */
function findRoute(path) {
    // Exact match first
    if (routes[path]) return { route: routes[path], params: {} };

    // No match
    return null;
}

/**
 * Resolve the route with role guards
 */
async function resolveRoute() {
    const path = getCurrentPath();
    const loggedIn = isLoggedIn();
    const role = getRole();

    // Public routes
    const publicPaths = ['/login', '/register'];

    // If not logged in and trying to access protected route
    if (!loggedIn && !publicPaths.includes(path)) {
        navigate('/login');
        return;
    }

    // If logged in and on auth pages, redirect to dashboard
    if (loggedIn && publicPaths.includes(path)) {
        navigate('/' + role);
        return;
    }

    // Role guard: check if the user can access this path
    if (loggedIn && !publicPaths.includes(path)) {
        const pathRole = path.split('/')[1]; // e.g. 'petani', 'umkm', 'admin'
        if (pathRole !== role) {
            navigate('/' + role);
            return;
        }
    }

    // Find the route
    const match = findRoute(path);

    if (!match) {
        // 404 - redirect to appropriate page
        if (loggedIn) {
            navigate('/' + role);
        } else {
            navigate('/login');
        }
        return;
    }

    // Clean up previous page
    if (currentCleanup && typeof currentCleanup === 'function') {
        currentCleanup();
        currentCleanup = null;
    }

    // Update document title
    const title = match.route.title || 'SeMarket';
    document.title = `${title} — SeMarket`;

    // Set role theme on body
    if (loggedIn && role) {
        document.body.setAttribute('data-role', role);
    } else {
        document.body.removeAttribute('data-role');
    }

    // Render the page
    const app = document.getElementById('app');

    // Add page transition
    app.style.opacity = '0';

    // Small delay for transition
    await new Promise(r => setTimeout(r, 50));

    const cleanup = await match.route.render(app);
    currentCleanup = cleanup;

    // Fade in
    requestAnimationFrame(() => {
        app.style.transition = 'opacity 200ms ease-out';
        app.style.opacity = '1';
    });
}

/**
 * Initialize the router
 */
export function initRouter() {
    window.addEventListener('hashchange', resolveRoute);
    resolveRoute();
}
