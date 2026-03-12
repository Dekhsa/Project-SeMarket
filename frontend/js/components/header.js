/**
 * SeMarket — components/header.js
 * Top header bar renderer
 */

import { getUsername, getRole } from '../store.js';
import { getCurrentPath, navigate } from '../router.js';
import { toggleSidebar, getIcon } from './sidebar.js';
import { capitalize } from '../utils/format.js';

const breadcrumbMap = {
  '/petani': ['Dashboard'],
  '/petani/forecast': ['Dashboard', 'Prediksi Harga'],
  '/petani/arbitrage': ['Dashboard', 'Arbitrase Regional'],
  '/petani/harvest': ['Dashboard', 'Rencana Panen'],
  '/umkm': ['Dashboard'],
  '/umkm/market-intel': ['Dashboard', 'Market Intel'],
  '/umkm/pricing': ['Dashboard', 'Posisi Harga'],
  '/umkm/competitors': ['Dashboard', 'Peta Kompetitor'],
  '/admin': ['Dashboard'],
  '/admin/system-health': ['Dashboard', 'System Health'],
  '/admin/mlops': ['Dashboard', 'MLOps Monitor'],
  '/admin/usage': ['Dashboard', 'Statistik Penggunaan'],
};

/**
 * Render header HTML
 */
export function renderHeader() {
  const username = getUsername();
  const role = getRole();
  const path = getCurrentPath();
  const crumbs = breadcrumbMap[path] || ['Dashboard'];
  const initials = username.substring(0, 2).toUpperCase();

  const breadcrumbHtml = crumbs.map((c, i) => {
    if (i === crumbs.length - 1) return `<span>${c}</span>`;
    return `${c} <span style="color:var(--text-tertiary)">/</span>`;
  }).join(' ');

  return `
    <header class="header" id="header">
      <div class="header__left">
        <button class="header__toggle" id="sidebar-toggle-btn" aria-label="Toggle sidebar">
          ${getIcon('menu')}
        </button>
        <div class="header__breadcrumb">
          ${capitalize(role)} ${breadcrumbHtml ? '/ ' + breadcrumbHtml : ''}
        </div>
      </div>
      <div class="header__right">
        <button class="header__notification" id="notification-btn" aria-label="Notifications">
          ${getIcon('bell')}
          <span class="header__notification-badge"></span>
        </button>
        <button class="header__user-menu" id="user-menu-btn">
          <div class="header__user-avatar">${initials}</div>
          <span class="header__user-name">${username}</span>
          ${getIcon('chevron-down')}
        </button>
      </div>
    </header>
  `;
}

import { logout } from '../store.js';

/**
 * Bind header events
 */
export function bindHeaderEvents() {
  const toggleBtn = document.getElementById('sidebar-toggle-btn');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', toggleSidebar);
  }

  const userBtn = document.getElementById('user-menu-btn');
  if (userBtn) {
    userBtn.addEventListener('click', () => {
      if (confirm('Apakah Anda yakin ingin keluar (logout)?')) {
        logout();
        navigate('/login');
      }
    });
  }
}
