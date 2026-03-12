/**
 * SeMarket — pages/umkm/dashboard.js
 * UMKM Dashboard — connected to backend API
 */

import { renderStatCard } from '../../components/stat-card.js';
import { createBarChart, destroyChart } from '../../components/chart-wrapper.js';
import { formatRupiah } from '../../utils/format.js';
import { apiGet } from '../../api.js';

export async function render(container) {
  let topCategories = [];
  try {
    topCategories = await apiGet('/market-intel/top-categories');
  } catch (e) {
    console.warn('Using demo data:', e.message);
    topCategories = [
      { category: 'sambal', total_products: 10, avg_price: 34500, total_sold: 15760 },
      { category: 'keripik', total_products: 8, avg_price: 19500, total_sold: 22480 },
      { category: 'bumbu', total_products: 6, avg_price: 15833, total_sold: 15900 },
      { category: 'kopi', total_products: 5, avg_price: 70000, total_sold: 7930 },
      { category: 'frozen food', total_products: 5, avg_price: 35400, total_sold: 10700 },
    ];
  }

  const totalProducts = topCategories.reduce((a, c) => a + c.total_products, 0);
  const avgPrice = topCategories.length > 0 ? Math.round(topCategories.reduce((a, c) => a + c.avg_price, 0) / topCategories.length) : 0;
  const totalSold = topCategories.reduce((a, c) => a + c.total_sold, 0);

  let pricingRec = null;
  try { pricingRec = await apiGet('/market-intel/pricing-recommendation?category=sambal'); } catch { }

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-header__title">Dashboard UMKM</h1>
        <p class="page-header__subtitle">Intelijen pasar dan analisis kompetitif</p>
      </div>
    </div>

    <div class="dashboard-grid dashboard-grid--stats">
      ${renderStatCard({ icon: 'tag', label: 'Rata-rata Harga Kompetitor', value: formatRupiah(pricingRec?.avg_competitor_price || avgPrice), trend: 'neutral', trendValue: `${totalProducts} produk`, delay: 1 })}
      ${renderStatCard({ icon: 'trending-up', label: 'Trending Kategori', value: topCategories[0]?.category?.charAt(0).toUpperCase() + topCategories[0]?.category?.slice(1) || '-', trend: 'up', trendValue: `${topCategories[0]?.total_sold?.toLocaleString('id-ID') || 0} terjual`, delay: 2 })}
      ${renderStatCard({ icon: 'shopping-bag', label: 'Total Terjual (Semua)', value: totalSold.toLocaleString('id-ID'), trend: 'up', trendValue: `${topCategories.length} kategori`, delay: 3 })}
    </div>

    <div class="dashboard-grid" style="margin-top:var(--sp-6)">
      <div class="forecast-chart-area full-width animate-fade-in stagger-4">
        <div class="forecast-chart-area__header">
          <h3 class="forecast-chart-area__title">Top Kategori berdasarkan Volume Penjualan</h3>
        </div>
        <div class="chart-container" style="height:300px"><canvas id="category-chart"></canvas></div>
      </div>
    </div>

    <div class="dashboard-grid" style="margin-top:var(--sp-6)">
      <div class="full-width">
        <h3 style="margin-bottom:var(--sp-4);font-family:var(--font-heading);font-weight:var(--fw-semibold)">Akses Cepat</h3>
        <div class="quick-links">
          <a href="#/umkm/market-intel" class="quick-link">🔍 Market Intel</a>
          <a href="#/umkm/pricing" class="quick-link">💰 Posisi Harga</a>
          <a href="#/umkm/competitors" class="quick-link">📍 Peta Kompetitor</a>
        </div>
      </div>
    </div>
  `;

  createBarChart('category-chart', {
    labels: topCategories.map(c => c.category.charAt(0).toUpperCase() + c.category.slice(1)),
    datasets: [{
      label: 'Total Terjual',
      data: topCategories.map(c => c.total_sold),
      backgroundColor: ['#F59E0B', '#FBBF24', '#FCD34D', '#FDE68A', '#FEF3C7'],
      borderRadius: 8,
    }],
    yLabel: 'Jumlah Terjual',
  });

  return () => destroyChart('category-chart');
}
