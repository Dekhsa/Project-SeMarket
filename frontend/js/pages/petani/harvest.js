/**
 * SeMarket — pages/petani/harvest.js
 * Harvest Planner — connected to backend API
 */

import { createBarChart, destroyChart } from '../../components/chart-wrapper.js';
import { formatRupiah } from '../../utils/format.js';
import { apiGet } from '../../api.js';

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export async function render(container) {
  let commodities = [];
  try {
    commodities = await apiGet('/prices/commodities');
  } catch {
    commodities = [
      { commodity_id: '11', commodity_name: 'Cabai Merah' },
      { commodity_id: '9', commodity_name: 'Bawang Merah' },
      { commodity_id: '1', commodity_name: 'Beras' },
    ];
  }

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-header__title">Rencana Panen</h1>
        <p class="page-header__subtitle">Rekomendasi jadwal tanam berdasarkan prediksi harga</p>
      </div>
    </div>

    <div class="harvest-planner animate-fade-in stagger-1">
      <div class="harvest-planner__inputs">
        <div class="filter-item">
          <label class="form-label">Komoditas</label>
          <select id="harvest-commodity" class="form-input">
            ${commodities.map(c => `<option value="${c.commodity_id}">${c.commodity_name}</option>`).join('')}
          </select>
        </div>
        <div class="filter-item">
          <label class="form-label">Target Bulan Panen</label>
          <select id="harvest-month" class="form-input">
            ${MONTHS.map((m, i) => `<option value="${i}" ${i === new Date().getMonth() + 2 ? 'selected' : ''}>${m}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-primary" id="harvest-calc">Hitung Rekomendasi</button>
      </div>
    </div>

    <div id="harvest-result" class="harvest-recommendation animate-fade-in stagger-2" style="margin-top:var(--sp-6)"></div>

    <div class="forecast-chart-area animate-fade-in stagger-3" style="margin-top:var(--sp-6)">
      <div class="forecast-chart-area__header">
        <h3 class="forecast-chart-area__title">Prediksi Harga per Bulan</h3>
      </div>
      <div class="chart-container" style="height: 300px"><canvas id="harvest-chart"></canvas></div>
    </div>
  `;

  async function calculate() {
    const comId = document.getElementById('harvest-commodity').value;
    const monthIdx = parseInt(document.getElementById('harvest-month').value);
    const comName = commodities.find(c => c.commodity_id === comId)?.commodity_name || 'Komoditas';

    try {
      const forecast = await apiGet(`/prices/forecast?commodity_id=${comId}&months=6`);
      const monthlyPrices = {};

      forecast.forEach(f => {
        const d = new Date(f.date);
        const m = d.getMonth();
        if (!monthlyPrices[m]) monthlyPrices[m] = [];
        monthlyPrices[m].push(f.predicted_price);
      });

      const monthAvgs = {};
      Object.keys(monthlyPrices).forEach(m => {
        const prices = monthlyPrices[m];
        monthAvgs[m] = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);
      });

      const targetPrice = monthAvgs[monthIdx] || 55000;
      const currentMonth = new Date().getMonth();
      const currentPrice = monthAvgs[currentMonth] || 50000;
      const diff = targetPrice - currentPrice;
      const isGood = diff > 0;

      const resultEl = document.getElementById('harvest-result');
      resultEl.innerHTML = `
        <div class="glass-card" style="padding: var(--sp-6)">
          <h3 style="margin-bottom: var(--sp-4)">📋 Rekomendasi untuk ${comName}</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:var(--sp-4)">
            <div><span class="model-info-label">PREDIKSI HARGA BULAN ${MONTHS[monthIdx].toUpperCase()}</span><br/><span style="font-size:var(--fs-2xl);font-weight:var(--fw-bold);color:var(--accent)">${formatRupiah(targetPrice)}</span></div>
            <div><span class="model-info-label">HARGA SAAT INI</span><br/><span style="font-size:var(--fs-2xl);font-weight:var(--fw-bold)">${formatRupiah(currentPrice)}</span></div>
            <div><span class="model-info-label">SELISIH</span><br/><span style="font-size:var(--fs-2xl);font-weight:var(--fw-bold);color:${isGood ? 'var(--success)' : 'var(--danger)'}">${diff > 0 ? '+' : ''}${formatRupiah(Math.abs(diff))}</span></div>
            <div><span class="model-info-label">REKOMENDASI</span><br/><span class="badge ${isGood ? 'badge--success' : 'badge--danger'}" style="font-size:var(--fs-base);padding:var(--sp-2) var(--sp-4)">${isGood ? '✅ Tanam Sekarang' : '⏸️ Tunda Penanaman'}</span></div>
          </div>
        </div>
      `;

      // Bar chart
      destroyChart('harvest-chart');
      const labels = Object.keys(monthAvgs).sort((a, b) => a - b).map(m => MONTHS[m]?.substring(0, 3) || m);
      const prices = Object.keys(monthAvgs).sort((a, b) => a - b).map(m => monthAvgs[m]);
      const colors = Object.keys(monthAvgs).sort((a, b) => a - b).map(m => parseInt(m) === monthIdx ? '#10B981' : 'rgba(16,185,129,0.3)');

      createBarChart('harvest-chart', {
        labels,
        datasets: [{
          label: `Prediksi ${comName} (Rp/kg)`,
          data: prices,
          backgroundColor: colors,
          borderRadius: 8,
        }],
        yLabel: 'Harga (Rp/kg)',
      });
    } catch (e) {
      console.warn('Harvest calc error:', e.message);
      document.getElementById('harvest-result').innerHTML = `<div class="glass-card" style="padding:var(--sp-6)"><p>Gagal menghitung. Data belum tersedia.</p></div>`;
    }
  }

  document.getElementById('harvest-calc')?.addEventListener('click', calculate);
  await calculate();

  return () => destroyChart('harvest-chart');
}
