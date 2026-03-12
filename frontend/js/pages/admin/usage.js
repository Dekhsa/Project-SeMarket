/**
 * SeMarket — pages/admin/usage.js
 * Usage Statistics — connected to backend API
 */

import { createBarChart, destroyChart } from '../../components/chart-wrapper.js';
import { renderDataTable } from '../../components/data-table.js';
import { apiGet } from '../../api.js';

export async function render(container) {
  let usageStats = null;
  let scrapeLogs = [];

  try {
    [usageStats, scrapeLogs] = await Promise.all([
      apiGet('/admin/usage-stats'),
      apiGet('/admin/scrape-logs?limit=50'),
    ]);
  } catch (e) {
    console.warn('Usage stats error:', e.message);
    usageStats = { total_users: 0, users_by_role: {}, top_keywords: [], top_commodities: [], scraping_success_rate: 0 };
  }

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-header__title">Statistik Penggunaan</h1>
        <p class="page-header__subtitle">Top keyword, komoditas, dan log aktivitas</p>
      </div>
    </div>

    <div class="dashboard-grid" style="grid-template-columns:1fr 1fr">
      <div class="forecast-chart-area animate-fade-in stagger-1">
        <div class="forecast-chart-area__header">
          <h3 class="forecast-chart-area__title">Top Keyword (Market Intel)</h3>
        </div>
        <div class="chart-container" style="height:280px"><canvas id="keyword-chart"></canvas></div>
      </div>

      <div class="forecast-chart-area animate-fade-in stagger-2">
        <div class="forecast-chart-area__header">
          <h3 class="forecast-chart-area__title">Top Komoditas (PIHPS)</h3>
        </div>
        <div class="chart-container" style="height:280px"><canvas id="commodity-chart"></canvas></div>
      </div>
    </div>

    <div id="query-log" class="animate-fade-in stagger-3" style="margin-top:var(--sp-6)"></div>
  `;

  // Keywords chart
  const keywords = usageStats.top_keywords || [];
  if (keywords.length > 0) {
    createBarChart('keyword-chart', {
      labels: keywords.map(k => k.keyword?.charAt(0).toUpperCase() + k.keyword?.slice(1)),
      datasets: [{
        label: 'Query Count',
        data: keywords.map(k => k.count),
        backgroundColor: '#8B5CF6',
        borderRadius: 8,
      }],
      yLabel: 'Count',
      indexAxis: 'y',
    });
  }

  // Commodities chart
  const commodities = usageStats.top_commodities || [];
  if (commodities.length > 0) {
    createBarChart('commodity-chart', {
      labels: commodities.map(c => c.name),
      datasets: [{
        label: 'Data Points',
        data: commodities.map(c => c.count),
        backgroundColor: '#10B981',
        borderRadius: 8,
      }],
      yLabel: 'Count',
      indexAxis: 'y',
    });
  }

  // Query log table
  document.getElementById('query-log').innerHTML = renderDataTable({
    title: 'Scraping Activity Log',
    id: 'activity-log-table',
    columns: [
      { key: 'created_at', label: 'Timestamp', render: v => new Date(v).toLocaleString('id-ID') },
      { key: 'source', label: 'Source', render: v => `<span class="badge badge--${v === 'bi_pihps' ? 'info' : 'warning'}">${v}</span>` },
      { key: 'status', label: 'Status', render: v => `<span class="badge badge--${v === 'success' ? 'success' : 'danger'}">${v}</span>` },
      { key: 'records_count', label: 'Records' },
      { key: 'duration_ms', label: 'Duration', render: v => `${v}ms` },
    ],
    data: scrapeLogs,
  });

  return () => {
    destroyChart('keyword-chart');
    destroyChart('commodity-chart');
  };
}
