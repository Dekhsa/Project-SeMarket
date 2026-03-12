/**
 * SeMarket — pages/admin/dashboard.js
 * Admin Dashboard — connected to backend API
 */

import { renderStatCard } from '../../components/stat-card.js';
import { createDoughnutChart, destroyChart } from '../../components/chart-wrapper.js';
import { apiGet } from '../../api.js';

export async function render(container) {
  let usageStats = null;
  let scrapeLogs = [];
  let mlModel = null;

  try {
    [usageStats, scrapeLogs, mlModel] = await Promise.all([
      apiGet('/admin/usage-stats'),
      apiGet('/admin/scrape-logs?limit=10'),
      apiGet('/ml/active'),
    ]);
  } catch (e) {
    console.warn('Using partial data:', e.message);
    usageStats = usageStats || { total_users: 0, users_by_role: {}, scraping_success_rate: 0 };
    scrapeLogs = scrapeLogs || [];
    mlModel = mlModel || { model_version: '-', is_active: false };
  }

  const roleData = usageStats.users_by_role || {};

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-header__title">Admin Dashboard</h1>
        <p class="page-header__subtitle">Monitoring sistem dan ringkasan aktivitas</p>
      </div>
    </div>

    <div class="dashboard-grid dashboard-grid--stats">
      ${renderStatCard({ icon: 'users', label: 'Total Users', value: String(usageStats.total_users), trend: 'up', trendValue: `+${Math.max(usageStats.total_users - 5, 0)}`, delay: 1 })}
      ${renderStatCard({ icon: 'database', label: 'Scraping Success (24h)', value: `${usageStats.scraping_success_rate}%`, trend: usageStats.scraping_success_rate > 90 ? 'up' : 'neutral', trendValue: `${usageStats.scraping_success_rate > 90 ? '+' : ''}${(usageStats.scraping_success_rate - 90).toFixed(1)}%`, delay: 2 })}
      ${renderStatCard({ icon: 'cpu', label: 'Active ML Model', value: mlModel.model_version || '-', trend: 'neutral', trendValue: mlModel.is_active ? 'Stable' : 'Inactive', delay: 3 })}
      ${renderStatCard({ icon: 'activity', label: 'Alerts (7d)', value: String(scrapeLogs.filter(l => l.status === 'error').length), trend: 'down', trendValue: `-${Math.max(scrapeLogs.filter(l => l.status === 'error').length - 1, 0)}`, delay: 4 })}
    </div>

    <div class="dashboard-grid" style="margin-top:var(--sp-6)">
      <div class="glass-card animate-fade-in stagger-5" style="padding:var(--sp-6)">
        <h3 style="margin-bottom:var(--sp-4);font-family:var(--font-heading)">Distribusi User per Role</h3>
        <div style="height:260px;display:flex;justify-content:center"><canvas id="role-chart"></canvas></div>
      </div>
      <div class="glass-card animate-fade-in stagger-5" style="padding:var(--sp-6)">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:var(--sp-4)">
          <h3 style="font-family:var(--font-heading)">Aktivitas Terbaru</h3>
          <span class="badge badge--success">${scrapeLogs.length} events</span>
        </div>
        <div class="activity-log" style="max-height:260px;overflow-y:auto">
          ${scrapeLogs.map(log => {
    const icon = log.source === 'bi_pihps' ? '🏛️' : '🛒';
    const color = log.status === 'success' ? 'var(--success)' : 'var(--danger)';
    const time = new Date(log.created_at);
    const timeStr = time.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    return `<div class="activity-item" style="display:flex;gap:var(--sp-3);padding:var(--sp-3) 0;border-bottom:1px solid var(--border)">
              <span style="font-size:var(--fs-lg)">${icon}</span>
              <div style="flex:1">
                <div>${log.source === 'bi_pihps' ? 'Scraper BI PIHPS' : 'Scraper Tokopedia'}: <strong style="color:${color}">${log.status}</strong> — ${log.records_count} records</div>
                <div style="color:var(--text-secondary);font-size:var(--fs-sm)">${timeStr} · ${log.duration_ms}ms</div>
                ${log.error_message ? `<div style="color:var(--danger);font-size:var(--fs-xs)">${log.error_message}</div>` : ''}
              </div>
            </div>`;
  }).join('')}
        </div>
      </div>
    </div>
  `;

  createDoughnutChart('role-chart', {
    labels: ['Petani', 'UMKM', 'Admin'],
    datasets: [{
      data: [roleData.petani || 0, roleData.umkm || 0, roleData.admin || 0],
      backgroundColor: ['#10B981', '#F59E0B', '#8B5CF6'],
      borderWidth: 0,
    }],
  });

  return () => destroyChart('role-chart');
}
