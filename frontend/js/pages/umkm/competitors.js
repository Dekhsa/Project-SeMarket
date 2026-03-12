/**
 * SeMarket — pages/umkm/competitors.js
 * Competitor Map — connected to backend API
 */

import { createMap, addMarkers, destroyMap } from '../../components/map-view.js';
import { formatRupiah } from '../../utils/format.js';
import { apiGet } from '../../api.js';

// City coordinates for map
const CITY_COORDS = {
  'Jakarta': { lat: -6.2088, lng: 106.8456 },
  'Bandung': { lat: -6.9175, lng: 107.6191 },
  'Surabaya': { lat: -7.2575, lng: 112.7521 },
  'Semarang': { lat: -6.9666, lng: 110.4196 },
  'Solo': { lat: -7.5755, lng: 110.8243 },
  'Yogyakarta': { lat: -7.7972, lng: 110.3688 },
  'Denpasar': { lat: -8.6705, lng: 115.2126 },
  'Medan': { lat: 3.5952, lng: 98.6722 },
  'Padang': { lat: -0.9471, lng: 100.4172 },
  'Makassar': { lat: -5.1477, lng: 119.4327 },
  'Banjarmasin': { lat: -3.3186, lng: 114.5944 },
};

export async function render(container) {
  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-header__title">Peta Kompetitor</h1>
        <p class="page-header__subtitle">Lokasi dan analisis toko kompetitor</p>
      </div>
    </div>

    <div class="forecast-filters animate-fade-in stagger-1">
      <div class="filter-bar">
        <div class="filter-item" style="flex:2">
          <input type="text" class="form-input" id="comp-keyword" placeholder="Keyword produk..." value="sambal" />
        </div>
        <button class="btn btn-primary" id="comp-search">Cari Kompetitor</button>
      </div>
    </div>

    <div class="competitor-layout animate-fade-in stagger-2" style="margin-top:var(--sp-6);display:grid;grid-template-columns:1fr 350px;gap:var(--sp-6)">
      <div class="glass-card" style="padding:0;overflow:hidden">
        <div id="comp-map" style="width:100%;height:500px;"></div>
      </div>
      <div id="comp-list" class="competitor-panel" style="max-height:500px;overflow-y:auto"></div>
    </div>
  `;

  let mapInstance = null;

  async function loadCompetitors() {
    const keyword = document.getElementById('comp-keyword')?.value.trim() || 'sambal';
    const listEl = document.getElementById('comp-list');
    listEl.innerHTML = '<div class="loading-skeleton" style="height:100px"></div>';

    try {
      const competitors = await apiGet(`/market-intel/competitors?keyword=${encodeURIComponent(keyword)}`);

      if (competitors.length === 0) {
        listEl.innerHTML = '<div class="empty-state"><p>Tidak ada data kompetitor.</p></div>';
        return;
      }

      listEl.innerHTML = competitors.map(c => `
        <div class="glass-card competitor-item" style="padding:var(--sp-4);margin-bottom:var(--sp-3)">
          <h4 style="margin-bottom:var(--sp-1)">${c.shop_name}</h4>
          <p style="color:var(--text-secondary);font-size:var(--fs-sm)">📍 ${c.shop_city}</p>
          <div style="display:flex;gap:var(--sp-4);margin-top:var(--sp-2)">
            <span>💰 Avg: ${formatRupiah(Math.round(c.avg_price))}</span>
            <span>📦 ${c.total_products} produk</span>
            <span>⭐ ${c.avg_rating.toFixed(1)}</span>
          </div>
        </div>
      `).join('');

      // Update map
      if (mapInstance) destroyMap(mapInstance);
      setTimeout(() => {
        mapInstance = createMap('comp-map', { center: [-2.5, 118], zoom: 5 });
        if (mapInstance) {
          const markers = competitors
            .filter(c => CITY_COORDS[c.shop_city])
            .map(c => ({
              lat: CITY_COORDS[c.shop_city].lat,
              lng: CITY_COORDS[c.shop_city].lng,
              popup: `<strong>${c.shop_name}</strong><br/>📍 ${c.shop_city}<br/>💰 ${formatRupiah(Math.round(c.avg_price))}<br/>⭐ ${c.avg_rating.toFixed(1)}`,
            }));
          addMarkers(mapInstance, markers, '#F59E0B');
        }
      }, 100);
    } catch (e) {
      listEl.innerHTML = `<div class="empty-state"><p>Error: ${e.message}</p></div>`;
    }
  }

  document.getElementById('comp-search')?.addEventListener('click', loadCompetitors);
  document.getElementById('comp-keyword')?.addEventListener('keydown', e => { if (e.key === 'Enter') loadCompetitors(); });

  // Initial map
  setTimeout(() => {
    mapInstance = createMap('comp-map', { center: [-2.5, 118], zoom: 5 });
    loadCompetitors();
  }, 100);

  return () => { if (mapInstance) destroyMap(mapInstance); };
}
