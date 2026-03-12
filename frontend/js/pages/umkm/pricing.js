/**
 * SeMarket — pages/umkm/pricing.js
 * Price Positioning — connected to backend API
 */

import { createBarChart, destroyChart } from '../../components/chart-wrapper.js';
import { formatRupiah } from '../../utils/format.js';
import { apiGet } from '../../api.js';

const CATEGORIES = ['sambal', 'keripik', 'bumbu', 'kopi', 'frozen food'];

export async function render(container) {
  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-header__title">Posisi Harga</h1>
        <p class="page-header__subtitle">Rekomendasi harga jual berdasarkan analisis pasar</p>
      </div>
    </div>

    <div class="forecast-filters animate-fade-in stagger-1">
      <div class="filter-bar">
        <div class="filter-item">
          <select id="pricing-category" class="form-input">
            ${CATEGORIES.map(c => `<option value="${c}">${c.charAt(0).toUpperCase() + c.slice(1)}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-primary" id="pricing-calc">Analisis</button>
      </div>
    </div>

    <div id="pricing-result" class="animate-fade-in stagger-2" style="margin-top:var(--sp-6)"></div>

    <div class="forecast-chart-area animate-fade-in stagger-3" style="margin-top:var(--sp-6)">
      <div class="forecast-chart-area__header">
        <h3 class="forecast-chart-area__title">Perbandingan Harga Pasar</h3>
      </div>
      <div class="chart-container" style="height:300px"><canvas id="pricing-chart"></canvas></div>
    </div>

    <div class="glass-card animate-fade-in stagger-4" style="margin-top:var(--sp-6);padding:var(--sp-6)">
      <h3 style="margin-bottom:var(--sp-4)">💡 Simulasi Margin</h3>
      <div style="display:flex;gap:var(--sp-4);align-items:end;flex-wrap:wrap">
        <div>
          <label class="form-label">Harga Jual Anda (Rp)</label>
          <input type="number" class="form-input" id="sim-price" value="45000" style="max-width:200px"/>
        </div>
        <div>
          <label class="form-label">HPP/Biaya Produksi (Rp)</label>
          <input type="number" class="form-input" id="sim-hpp" value="22000" style="max-width:200px"/>
        </div>
        <button class="btn btn-primary" id="sim-calc">Hitung</button>
        <div id="sim-result" style="font-size:var(--fs-lg);font-weight:var(--fw-bold)"></div>
      </div>
    </div>
  `;

  async function loadPricing() {
    const category = document.getElementById('pricing-category').value;
    const resultEl = document.getElementById('pricing-result');

    try {
      const rec = await apiGet(`/market-intel/pricing-recommendation?category=${encodeURIComponent(category)}`);

      resultEl.innerHTML = `
        <div class="dashboard-grid dashboard-grid--stats">
          <div class="stat-card"><div class="stat-card__content">
            <div class="stat-card__label">Rata-rata Kompetitor</div>
            <div class="stat-card__value">${formatRupiah(Math.round(rec.avg_competitor_price))}</div>
          </div></div>
          <div class="stat-card"><div class="stat-card__content">
            <div class="stat-card__label">Range Harga</div>
            <div class="stat-card__value">${formatRupiah(rec.min_price)} - ${formatRupiah(rec.max_price)}</div>
          </div></div>
          <div class="stat-card"><div class="stat-card__content">
            <div class="stat-card__label">Harga Rekomendasi</div>
            <div class="stat-card__value" style="color:var(--accent)">${formatRupiah(rec.recommended_price)}</div>
          </div></div>
          <div class="stat-card"><div class="stat-card__content">
            <div class="stat-card__label">Est. Margin</div>
            <div class="stat-card__value" style="color:var(--success)">${rec.estimated_margin_percent}%</div>
          </div></div>
        </div>
      `;

      destroyChart('pricing-chart');
      createBarChart('pricing-chart', {
        labels: ['Termurah', 'Rata-rata', 'Rekomendasi', 'Termahal'],
        datasets: [{
          label: `Harga ${category} (Rp)`,
          data: [rec.min_price, Math.round(rec.avg_competitor_price), rec.recommended_price, rec.max_price],
          backgroundColor: ['rgba(245,158,11,0.3)', '#F59E0B', '#10B981', 'rgba(245,158,11,0.3)'],
          borderRadius: 8,
        }],
        yLabel: 'Harga (Rp)',
      });

      // Update simulation defaults
      document.getElementById('sim-price').value = rec.recommended_price;
      document.getElementById('sim-hpp').value = Math.round(rec.recommended_price * 0.55);
    } catch (e) {
      resultEl.innerHTML = `<p style="color:var(--text-secondary)">Data belum tersedia untuk kategori ini.</p>`;
    }
  }

  document.getElementById('pricing-calc')?.addEventListener('click', loadPricing);
  document.getElementById('pricing-category')?.addEventListener('change', loadPricing);

  document.getElementById('sim-calc')?.addEventListener('click', () => {
    const price = parseInt(document.getElementById('sim-price').value) || 0;
    const hpp = parseInt(document.getElementById('sim-hpp').value) || 0;
    const margin = price > 0 ? ((price - hpp) / price * 100).toFixed(1) : 0;
    const profit = price - hpp;
    document.getElementById('sim-result').innerHTML = `Margin: <span style="color:${profit > 0 ? 'var(--success)' : 'var(--danger)'}">${margin}%</span> (${formatRupiah(profit)}/qty)`;
  });

  await loadPricing();
  return () => destroyChart('pricing-chart');
}
