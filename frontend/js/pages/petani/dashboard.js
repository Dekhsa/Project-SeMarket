/**
 * SeMarket — pages/petani/dashboard.js
 * Petani Dashboard — connected to backend API
 */

import { renderStatCard } from '../../components/stat-card.js';
import { createLineChart, destroyChart } from '../../components/chart-wrapper.js';
import { formatRupiah } from '../../utils/format.js';
import { apiGet } from '../../api.js';

// Fallback demo data
const DEMO_PRICES = {
  labels: ['7 Mar', '8 Mar', '9 Mar', '10 Mar', '11 Mar', '12 Mar', '13 Mar'],
  cabai: [52000, 54000, 53500, 56000, 55000, 57500, 58000],
  bawang: [32000, 31500, 33000, 34000, 33500, 35000, 34500],
  beras: [13500, 13500, 13600, 13700, 13650, 13800, 13750],
};

export async function render(container) {
  // Try to fetch from API
  let latestPrices = null;
  try {
    latestPrices = await apiGet('/prices/latest');
  } catch (e) {
    console.warn('Using demo data:', e.message);
  }

  // Build stat cards from API data or demo
  let statCards = '';
  if (latestPrices && latestPrices.length > 0) {
    const top3 = latestPrices.slice(0, 3);
    statCards = top3.map((p, i) => renderStatCard({
      icon: 'trending-up',
      label: `${p.commodity_name} (Rata-rata)`,
      value: formatRupiah(Math.round(p.avg_price)),
      trend: 'neutral',
      trendValue: `${p.num_provinces} provinsi`,
      delay: i + 1,
    })).join('');
  } else {
    statCards = [
      renderStatCard({ icon: 'trending-up', label: 'Harga Cabai Hari Ini', value: formatRupiah(58000), trend: 'up', trendValue: '+4.5%', delay: 1 }),
      renderStatCard({ icon: 'trending-up', label: 'Harga Bawang Hari Ini', value: formatRupiah(34500), trend: 'up', trendValue: '+1.5%', delay: 2 }),
      renderStatCard({ icon: 'bar-chart-3', label: 'Harga Beras Hari Ini', value: formatRupiah(13750), trend: 'neutral', trendValue: '-0.4%', delay: 3 }),
    ].join('');
  }

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-header__title">Dashboard Petani</h1>
        <p class="page-header__subtitle">Ringkasan harga komoditas dan prediksi terkini</p>
      </div>
    </div>

    <div class="dashboard-grid dashboard-grid--stats">${statCards}</div>

    <div class="dashboard-grid" style="margin-top: var(--sp-6)">
      <div class="forecast-chart-area full-width animate-fade-in stagger-4">
        <div class="forecast-chart-area__header">
          <h3 class="forecast-chart-area__title">Tren Harga 7 Hari Terakhir</h3>
        </div>
        <div class="chart-container" style="height: 320px">
          <canvas id="price-trend-chart"></canvas>
        </div>
      </div>
    </div>

    <div class="dashboard-grid" style="margin-top: var(--sp-6)">
      <div class="full-width">
        <h3 style="margin-bottom: var(--sp-4); font-family: var(--font-heading); font-weight: var(--fw-semibold)">Akses Cepat</h3>
        <div class="quick-links">
          <a href="#/petani/forecast" class="quick-link">📈 Prediksi Harga</a>
          <a href="#/petani/arbitrage" class="quick-link">🗺️ Arbitrase Regional</a>
          <a href="#/petani/harvest" class="quick-link">🌾 Rencana Panen</a>
        </div>
      </div>
    </div>
  `;

  // Fetch chart data from API
  let chartDatasets = [];
  try {
    const commodities = [
      { id: '11', name: 'Cabai Merah', color: '#10B981' },
      { id: '9', name: 'Bawang Merah', color: '#F59E0B' },
      { id: '1', name: 'Beras', color: '#3B82F6' },
    ];
    const labels = [];
    for (const com of commodities) {
      const history = await apiGet(`/prices/history?commodity_id=${com.id}&days=7`);
      if (history.length > 0) {
        if (labels.length === 0) {
          history.forEach(h => {
            const d = new Date(h.date_observed);
            labels.push(`${d.getDate()} ${d.toLocaleString('id-ID', { month: 'short' })}`);
          });
        }
        // Average across provinces per day
        const grouped = {};
        history.forEach(h => {
          if (!grouped[h.date_observed]) grouped[h.date_observed] = [];
          grouped[h.date_observed].push(h.price);
        });
        const avgPrices = Object.values(grouped).map(prices =>
          Math.round(prices.reduce((a, b) => a + b, 0) / prices.length)
        );
        chartDatasets.push({
          label: `${com.name} (Rp/kg)`,
          data: avgPrices,
          borderColor: com.color,
          backgroundColor: com.color + '1A',
          fill: true,
          tension: 0.4,
        });
      }
    }
    if (labels.length > 0) {
      createLineChart('price-trend-chart', {
        labels: [...new Set(labels)].slice(0, 7),
        datasets: chartDatasets,
        yLabel: 'Harga (Rp/kg)',
      });
    } else {
      throw new Error('No data');
    }
  } catch {
    // Fallback to demo chart
    createLineChart('price-trend-chart', {
      labels: DEMO_PRICES.labels,
      datasets: [
        { label: 'Cabai Merah', data: DEMO_PRICES.cabai, borderColor: '#10B981', backgroundColor: 'rgba(16,185,129,0.1)', fill: true, tension: 0.4 },
        { label: 'Bawang Merah', data: DEMO_PRICES.bawang, borderColor: '#F59E0B', backgroundColor: 'rgba(245,158,11,0.1)', fill: true, tension: 0.4 },
        { label: 'Beras', data: DEMO_PRICES.beras, borderColor: '#3B82F6', backgroundColor: 'rgba(59,130,246,0.1)', fill: true, tension: 0.4 },
      ],
      yLabel: 'Harga (Rp/kg)',
    });
  }

  return () => destroyChart('price-trend-chart');
}
