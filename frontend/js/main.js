/**
 * SeMarket — main.js
 * Application entry point
 */

import { route, initRouter } from './router.js';
import { withLayout } from './auth.js';

// --- Auth Pages (no layout shell) ---
import * as loginPage from './pages/login.js';
import * as registerPage from './pages/register.js';

// --- Petani Pages ---
import * as petaniDashboard from './pages/petani/dashboard.js';
import * as petaniForecast from './pages/petani/forecast.js';
import * as petaniArbitrage from './pages/petani/arbitrage.js';
import * as petaniHarvest from './pages/petani/harvest.js';

// --- UMKM Pages ---
import * as umkmDashboard from './pages/umkm/dashboard.js';
import * as umkmMarketIntel from './pages/umkm/market-intel.js';
import * as umkmPricing from './pages/umkm/pricing.js';
import * as umkmCompetitors from './pages/umkm/competitors.js';

// --- Admin Pages ---
import * as adminDashboard from './pages/admin/dashboard.js';
import * as adminSystemHealth from './pages/admin/system-health.js';
import * as adminMlops from './pages/admin/mlops.js';
import * as adminUsage from './pages/admin/usage.js';

// =============================================
// Register Routes
// =============================================

// Auth routes (public, no layout shell)
route('/login', {
    title: 'Masuk',
    render: loginPage.render,
});

route('/register', {
    title: 'Daftar',
    render: registerPage.render,
});

// Petani routes
route('/petani', {
    title: 'Dashboard Petani',
    roles: ['petani'],
    render: withLayout(petaniDashboard.render),
});

route('/petani/forecast', {
    title: 'Prediksi Harga',
    roles: ['petani'],
    render: withLayout(petaniForecast.render),
});

route('/petani/arbitrage', {
    title: 'Arbitrase Regional',
    roles: ['petani'],
    render: withLayout(petaniArbitrage.render),
});

route('/petani/harvest', {
    title: 'Rencana Panen',
    roles: ['petani'],
    render: withLayout(petaniHarvest.render),
});

// UMKM routes
route('/umkm', {
    title: 'Dashboard UMKM',
    roles: ['umkm'],
    render: withLayout(umkmDashboard.render),
});

route('/umkm/market-intel', {
    title: 'Market Intel',
    roles: ['umkm'],
    render: withLayout(umkmMarketIntel.render),
});

route('/umkm/pricing', {
    title: 'Posisi Harga',
    roles: ['umkm'],
    render: withLayout(umkmPricing.render),
});

route('/umkm/competitors', {
    title: 'Peta Kompetitor',
    roles: ['umkm'],
    render: withLayout(umkmCompetitors.render),
});

// Admin routes
route('/admin', {
    title: 'Admin Dashboard',
    roles: ['admin'],
    render: withLayout(adminDashboard.render),
});

route('/admin/system-health', {
    title: 'System Health',
    roles: ['admin'],
    render: withLayout(adminSystemHealth.render),
});

route('/admin/mlops', {
    title: 'MLOps Monitor',
    roles: ['admin'],
    render: withLayout(adminMlops.render),
});

route('/admin/usage', {
    title: 'Statistik Penggunaan',
    roles: ['admin'],
    render: withLayout(adminUsage.render),
});

// =============================================
// Initialize App
// =============================================

document.addEventListener('DOMContentLoaded', () => {
    initRouter();
    console.log('%c🚀 SeMarket v1.0 — Ready', 'color: #10B981; font-size: 14px; font-weight: bold');
});
