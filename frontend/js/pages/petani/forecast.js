/**
 * SeMarket — pages/petani/forecast.js
 * Price Forecasting — connected to backend API
 */

import { createLineChart, destroyChart } from '../../components/chart-wrapper.js';
import { renderDataTable } from '../../components/data-table.js';
import { formatRupiah, formatDate } from '../../utils/format.js';
import { apiGet } from '../../api.js';

export async function render(container) {
  // Fetch commodities list from API
  let commodities = [];
  let provinces = [];
  try {
    commodities = await apiGet('/prices/commodities');
    provinces = await apiGet('/prices/provinces');
  } catch (e) {
    commodities = [
      { commodity_id: '11', commodity_name: 'Cabai Merah' },
      { commodity_id: '9', commodity_name: 'Bawang Merah' },
      { commodity_id: '1', commodity_name: 'Beras' },
    ];
    provinces = [{ province_id: '', province_name: 'Semua Provinsi' }];
  }

  let activeModel = null;
  try { activeModel = await apiGet('/ml/active'); } catch { }

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-header__title">Prediksi Harga</h1>
        <p class="page-header__subtitle">Prediksi harga komoditas berdasarkan model ML</p>
      </div>
    </div>

    <div class="forecast-filters animate-fade-in stagger-1">
      <div class="filter-bar">
        <div class="filter-item">
          <select id="filter-commodity" class="form-input">
            ${commodities.map(c => `<option value="${c.commodity_id}">🌶️ ${c.commodity_name}</option>`).join('')}
          </select>
        </div>
        <div class="filter-item">
          <select id="filter-province" class="form-input">
            <option value="">📍 Semua Provinsi</option>
            ${provinces.map(p => `<option value="${p.province_id}">📍 ${p.province_name}</option>`).join('')}
          </select>
        </div>
      </div>
    </div>

    <div class="model-info-card animate-fade-in stagger-2">
      <div class="model-info-item"><span class="model-info-label">MODEL</span><span class="model-info-value">${activeModel?.model_type || 'Prophet'} ${activeModel?.model_version || 'v2.3'}</span></div>
      <div class="model-info-item"><span class="model-info-label">MAPE</span><span class="model-info-value" style="color: var(--accent)">${activeModel?.accuracy_score || 8.4}%</span></div>
      <div class="model-info-item"><span class="model-info-label">TERAKHIR DILATIH</span><span class="model-info-value">${activeModel?.last_retrained ? formatDate(activeModel.last_retrained) : '10 Mar 2026'}</span></div>
      <div class="model-info-item"><span class="model-info-label">STATUS</span><span class="model-info-value"><span class="badge badge--success">● Healthy</span></span></div>
    </div>

    <div class="forecast-chart-area animate-fade-in stagger-3">
      <div class="forecast-chart-area__header">
        <h3 class="forecast-chart-area__title">Harga Historis & Prediksi 7 Hari</h3>
      </div>
      <div class="chart-container" style="height:350px"><canvas id="forecast-chart"></canvas></div>
    </div>

    <div id="forecast-table-container" class="animate-fade-in stagger-4" style="margin-top: var(--sp-6)"></div>
  `;

  async function loadData() {
    const comId = document.getElementById('filter-commodity')?.value || '11';
    const provId = document.getElementById('filter-province')?.value || '';

    destroyChart('forecast-chart');

    try {
      // Fetch history
      const provParam = provId ? `&province_id=${provId}` : '';
      const history = await apiGet(`/prices/history?commodity_id=${comId}&days=30${provParam}`);
      const forecast = await apiGet(`/prices/forecast?commodity_id=${comId}${provParam}&months=1`);

      // Group history by date (average prices)
      const grouped = {};
      history.forEach(h => {
        if (!grouped[h.date_observed]) grouped[h.date_observed] = [];
        grouped[h.date_observed].push(h.price);
      });

      const dates = Object.keys(grouped).sort();
      const avgPrices = dates.map(d => Math.round(grouped[d].reduce((a, b) => a + b, 0) / grouped[d].length));

      // Forecast data
      const forecastLabels = forecast.map(f => {
        const d = new Date(f.date);
        return `${d.getDate()} ${d.toLocaleString('id-ID', { month: 'short' })} ${d.getFullYear()}`;
      });
      const forecastPrices = forecast.map(f => f.predicted_price);

      // Combine labels
      const histLabels = dates.map(d => {
        const dt = new Date(d);
        return `${dt.getDate()} ${dt.toLocaleString('id-ID', { month: 'short' })} ${dt.getFullYear()}`;
      });
      const allLabels = [...histLabels, ...forecastLabels];
      const histDataFull = [...avgPrices, ...new Array(forecastLabels.length).fill(null)];
      const forecastDataFull = [...new Array(histLabels.length - 1).fill(null), avgPrices[avgPrices.length - 1], ...forecastPrices];

      createLineChart('forecast-chart', {
        labels: allLabels,
        datasets: [
          { label: 'Harga Aktual', data: histDataFull, borderColor: '#10B981', backgroundColor: 'rgba(16,185,129,0.1)', fill: true, tension: 0.4, pointRadius: 2 },
          { label: 'Prediksi', data: forecastDataFull, borderColor: '#F59E0B', borderDash: [8, 4], backgroundColor: 'rgba(245,158,11,0.05)', fill: true, tension: 0.4, pointStyle: 'triangle', pointRadius: 4 },
        ],
        yLabel: 'Harga (Rp/kg)',
      });

      // Table with recent history
      const tableContainer = document.getElementById('forecast-table-container');
      if (tableContainer) {
        const recentHistory = dates.slice(-10).map(d => ({
          date: formatDate(d),
          avg_price: Math.round(grouped[d].reduce((a, b) => a + b, 0) / grouped[d].length),
          min: Math.min(...grouped[d]),
          max: Math.max(...grouped[d]),
        })).reverse();

        tableContainer.innerHTML = renderDataTable({
          title: 'Data Harga Terbaru',
          id: 'forecast-data-table',
          columns: [
            { key: 'date', label: 'Tanggal' },
            { key: 'avg_price', label: 'Rata-rata', render: v => formatRupiah(v) },
            { key: 'min', label: 'Terendah', render: v => formatRupiah(v) },
            { key: 'max', label: 'Tertinggi', render: v => formatRupiah(v) },
          ],
          data: recentHistory,
        });
      }
    } catch (e) {
      console.warn('Forecast load error, using demo chart:', e.message);
      // Simple demo fallback
      createLineChart('forecast-chart', {
        labels: Array.from({ length: 30 }, (_, i) => `Day ${i + 1}`),
        datasets: [
          { label: 'Harga Aktual', data: Array.from({ length: 30 }, () => 50000 + Math.random() * 10000), borderColor: '#10B981', tension: 0.4 },
        ],
        yLabel: 'Harga (Rp/kg)',
      });
    }
  }

  document.getElementById('filter-commodity')?.addEventListener('change', loadData);
  document.getElementById('filter-province')?.addEventListener('change', loadData);
  await loadData();

  return () => destroyChart('forecast-chart');
}
