/**
 * SeMarket — pages/umkm/market-intel.js
 * Market Intelligence — connected to backend API
 */

import { renderDataTable } from '../../components/data-table.js';
import { formatRupiah } from '../../utils/format.js';
import { apiGet } from '../../api.js';

export async function render(container) {
  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-header__title">Market Intelligence</h1>
        <p class="page-header__subtitle">Analisis top produk dari marketplace</p>
      </div>
    </div>

    <div class="market-intel-filters animate-fade-in stagger-1">
      <div class="filter-bar">
        <div class="filter-item" style="flex:2">
          <div class="form-input-icon-wrap">
            <svg class="form-input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input type="text" class="form-input" id="mi-search" placeholder="Cari produk (misal: sambal, keripik, bumbu...)" value="sambal" />
          </div>
        </div>
        <div class="filter-item">
          <select id="mi-tier" class="form-input">
            <option value="">Semua Tier</option>
            <option value="Official Store">Official Store</option>
            <option value="Power Merchant">Power Merchant</option>
            <option value="Regular">Regular</option>
          </select>
        </div>
        <div class="filter-item">
          <select id="mi-sort" class="form-input">
            <option value="sold_count">Terjual Terbanyak</option>
            <option value="price">Harga Termurah</option>
            <option value="rating">Rating Tertinggi</option>
          </select>
        </div>
        <button class="btn btn-primary" id="mi-search-btn">Cari</button>
      </div>
    </div>

    <div class="view-toggle animate-fade-in stagger-2">
      <button class="view-btn active" data-view="table">📋 Tabel</button>
      <button class="view-btn" data-view="grid">📦 Grid</button>
    </div>

    <div id="mi-results" class="animate-fade-in stagger-3"></div>
    <div id="mi-stats" class="animate-fade-in stagger-4" style="margin-top:var(--sp-4)"></div>
  `;

  let currentView = 'table';

  async function doSearch() {
    const keyword = document.getElementById('mi-search')?.value.trim() || 'sambal';
    const tier = document.getElementById('mi-tier')?.value || '';
    const sort = document.getElementById('mi-sort')?.value || 'sold_count';
    const resultsEl = document.getElementById('mi-results');
    const statsEl = document.getElementById('mi-stats');

    resultsEl.innerHTML = '<div class="loading-skeleton" style="height:200px"></div>';

    try {
      const tierParam = tier ? `&tier=${encodeURIComponent(tier)}` : '';
      const data = await apiGet(`/market-intel/search?keyword=${encodeURIComponent(keyword)}&sort_by=${sort}${tierParam}&page_size=50`);

      if (data.products.length === 0) {
        resultsEl.innerHTML = '<div class="empty-state"><p>Tidak ada produk ditemukan untuk keyword ini.</p></div>';
        statsEl.innerHTML = '';
        return;
      }

      statsEl.innerHTML = `<p style="color:var(--text-secondary)">Menampilkan <strong>${data.products.length}</strong> dari ${data.total} produk untuk "<strong>${data.keyword}</strong>"</p>`;

      if (currentView === 'table') {
        resultsEl.innerHTML = renderDataTable({
          id: 'mi-table',
          columns: [
            { key: 'product_name', label: 'Produk', render: v => `<span style="max-width:300px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${v}</span>` },
            { key: 'price', label: 'Harga', render: v => `<strong>${formatRupiah(v)}</strong>` },
            { key: 'sold_count', label: 'Terjual', render: v => v.toLocaleString('id-ID') },
            { key: 'rating', label: 'Rating', render: v => v ? `⭐ ${v.toFixed(1)}` : '-' },
            { key: 'shop_tier', label: 'Tier', render: v => `<span class="badge badge--${v === 'Official Store' ? 'success' : v === 'Power Merchant' ? 'warning' : 'info'}">${v || 'Regular'}</span>` },
            { key: 'shop_city', label: 'Kota' },
          ],
          data: data.products,
        });
      } else {
        resultsEl.innerHTML = `<div class="mi-grid">${data.products.map(p => `
          <div class="mi-card glass-card">
            <h4 class="mi-card__name">${p.product_name}</h4>
            <div class="mi-card__price">${formatRupiah(p.price)}</div>
            <div class="mi-card__meta">
              <span>📦 ${p.sold_count.toLocaleString('id-ID')} terjual</span>
              <span>⭐ ${p.rating?.toFixed(1) || '-'}</span>
            </div>
            <div class="mi-card__shop">
              <span class="badge badge--${p.shop_tier === 'Official Store' ? 'success' : 'warning'}">${p.shop_tier || 'Regular'}</span>
              <span style="color:var(--text-secondary)">${p.shop_city || ''}</span>
            </div>
          </div>
        `).join('')}</div>`;
      }
    } catch (e) {
      resultsEl.innerHTML = `<div class="empty-state"><p>Error: ${e.message}</p></div>`;
    }
  }

  document.getElementById('mi-search-btn')?.addEventListener('click', doSearch);
  document.getElementById('mi-search')?.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });
  document.getElementById('mi-tier')?.addEventListener('change', doSearch);
  document.getElementById('mi-sort')?.addEventListener('change', doSearch);

  container.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentView = btn.dataset.view;
      doSearch();
    });
  });

  await doSearch();
}
