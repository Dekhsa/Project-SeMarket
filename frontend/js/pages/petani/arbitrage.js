/**
 * SeMarket — pages/petani/arbitrage.js
 * Regional Arbitrage — connected to backend API
 */

import { createMap, addMarkers, destroyMap } from '../../components/map-view.js';
import { renderDataTable } from '../../components/data-table.js';
import { formatRupiah } from '../../utils/format.js';
import { apiGet } from '../../api.js';

// Province coordinates for map
const PROV_COORDS = {
  '31': { lat: -6.2088, lng: 106.8456 }, '32': { lat: -6.9039, lng: 107.6186 },
  '33': { lat: -7.1509, lng: 110.1403 }, '34': { lat: -7.7956, lng: 110.3695 },
  '35': { lat: -7.5361, lng: 112.2384 }, '36': { lat: -6.4058, lng: 106.0640 },
  '51': { lat: -8.4095, lng: 115.1889 }, '12': { lat: 2.1154, lng: 99.5451 },
  '13': { lat: -0.7399, lng: 100.8000 }, '73': { lat: -3.6688, lng: 119.9741 },
};

export async function render(container) {
  // Fetch comparison data
  let provinces = [];
  try {
    const commodities = await apiGet('/prices/commodities');
    const defaultCom = commodities.length > 0 ? commodities.find(c => c.commodity_id === '11') || commodities[0] : { commodity_id: '11' };
    provinces = await apiGet(`/prices/comparison?commodity_id=${defaultCom.commodity_id}`);
  } catch (e) {
    console.warn('Using demo data:', e.message);
    provinces = [
      { province_id: '31', province_name: 'DKI Jakarta', price: 62000 },
      { province_id: '32', province_name: 'Jawa Barat', price: 55000 },
      { province_id: '33', province_name: 'Jawa Tengah', price: 48000 },
      { province_id: '35', province_name: 'Jawa Timur', price: 45000 },
      { province_id: '36', province_name: 'Banten', price: 58000 },
      { province_id: '51', province_name: 'Bali', price: 52000 },
      { province_id: '34', province_name: 'DI Yogyakarta', price: 47000 },
      { province_id: '12', province_name: 'Sumatera Utara', price: 60000 },
      { province_id: '13', province_name: 'Sumatera Barat', price: 56000 },
      { province_id: '73', province_name: 'Sulawesi Selatan', price: 50000 },
    ];
  }

  provinces.sort((a, b) => b.price - a.price);
  const highest = provinces[0] || { price: 0, province_name: '-' };
  const lowest = provinces[provinces.length - 1] || { price: 0, province_name: '-' };
  const margin = highest.price - lowest.price;

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-header__title">Arbitrase Regional</h1>
        <p class="page-header__subtitle">Perbandingan harga komoditas antar provinsi</p>
      </div>
    </div>

    <div class="margin-highlight animate-fade-in">
      <div>
        <div class="margin-highlight__label">Margin Potensial (Tertinggi vs Terendah)</div>
        <div style="font-size: var(--fs-xs); color: var(--text-tertiary); margin-top:2px">
          ${highest.province_name} → ${lowest.province_name}
        </div>
      </div>
      <div class="margin-highlight__value">${formatRupiah(margin)}/kg</div>
    </div>

    <div class="arbitrage-section">
      <div class="arbitrage-map" id="arb-map-container">
        <div id="arb-map" style="width:100%; height:100%; min-height:400px;"></div>
      </div>
      <div>
        ${renderDataTable({
    title: 'Ranking Harga per Provinsi',
    id: 'arb-table',
    columns: [
      { key: 'rank', label: '#' },
      { key: 'province_name', label: 'Provinsi' },
      { key: 'price', label: 'Harga (Rp/kg)', render: (v) => formatRupiah(v) },
      {
        key: 'diff', label: 'vs Terendah', render: (v, row) => {
          const diff = row.price - lowest.price;
          return `<span class="${diff > 0 ? 'text-success' : ''}">${diff > 0 ? '+' : ''}${formatRupiah(diff)}</span>`;
        }
      },
    ],
    data: provinces.map((p, i) => ({ ...p, rank: i + 1 })),
  })}
      </div>
    </div>
  `;

  let mapInstance = null;
  setTimeout(() => {
    mapInstance = createMap('arb-map', { center: [-2.5, 118], zoom: 5 });
    if (mapInstance) {
      const markers = provinces
        .filter(p => PROV_COORDS[p.province_id])
        .map(p => ({
          lat: PROV_COORDS[p.province_id].lat,
          lng: PROV_COORDS[p.province_id].lng,
          popup: `<strong>${p.province_name}</strong><br/>Harga: ${formatRupiah(p.price)}/kg`,
        }));
      addMarkers(mapInstance, markers, '#10B981');
    }
  }, 100);

  return () => { if (mapInstance) destroyMap(mapInstance); };
}
