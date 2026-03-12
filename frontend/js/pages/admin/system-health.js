/**
 * SeMarket — pages/admin/system-health.js
 * System Health — connected to backend API
 */

import { createLineChart, destroyChart } from '../../components/chart-wrapper.js';
import { renderDataTable } from '../../components/data-table.js';
import { apiGet, apiPost } from '../../api.js';
import { showToast } from '../../components/toast.js';

export async function render(container) {
  let healthData = [];
  let scrapeLogs = [];

  try {
    [healthData, scrapeLogs] = await Promise.all([
      apiGet('/admin/system-health'),
      apiGet('/admin/scrape-logs?limit=30'),
    ]);
  } catch (e) {
    console.warn('System health error:', e.message);
  }

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-header__title">System Health</h1>
        <p class="page-header__subtitle">Monitoring status API dan scraper</p>
      </div>
      <div style="display:flex;gap:var(--sp-3)">
        <button class="btn btn-primary" id="run-pihps">▶ Run BI PIHPS</button>
        <button class="btn btn-primary" id="run-toko">▶ Run Tokopedia</button>
      </div>
    </div>

    <div class="dashboard-grid dashboard-grid--stats" style="margin-bottom:var(--sp-6)">
      ${healthData.map((s, i) => `
        <div class="health-card glass-card animate-fade-in stagger-${i + 1}" style="padding:var(--sp-5)">
          <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:var(--sp-3)">
            <h4>${s.name}</h4>
            <span class="badge badge--${s.status === 'up' ? 'success' : s.status === 'degraded' ? 'warning' : 'danger'}">${s.status.toUpperCase()}</span>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--sp-3)">
            <div><span class="model-info-label">LATENCY</span><br/><strong>${s.latency_ms || '-'}ms</strong></div>
            <div><span class="model-info-label">UPTIME</span><br/><strong>${s.uptime_percent || 0}%</strong></div>
          </div>
          ${s.last_success ? `<div style="margin-top:var(--sp-2);font-size:var(--fs-xs);color:var(--text-secondary)">Last success: ${new Date(s.last_success).toLocaleString('id-ID')}</div>` : ''}
        </div>
      `).join('')}
    </div>

    <div class="forecast-chart-area animate-fade-in stagger-4" style="margin-bottom:var(--sp-6)">
      <div class="forecast-chart-area__header">
        <h3 class="forecast-chart-area__title">Uptime & Success Rate (30 Hari)</h3>
      </div>
      <div class="chart-container" style="height:250px"><canvas id="uptime-chart"></canvas></div>
    </div>

    <div id="error-log-table" class="animate-fade-in stagger-5"></div>
  `;

  // Uptime chart from scrape logs
  if (scrapeLogs.length > 0) {
    const logsByDay = {};
    scrapeLogs.forEach(log => {
      const day = new Date(log.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
      if (!logsByDay[day]) logsByDay[day] = { success: 0, total: 0 };
      logsByDay[day].total++;
      if (log.status === 'success') logsByDay[day].success++;
    });

    const days = Object.keys(logsByDay);
    const rates = days.map(d => Math.round(logsByDay[d].success / logsByDay[d].total * 100));

    createLineChart('uptime-chart', {
      labels: days,
      datasets: [{
        label: 'Success Rate (%)',
        data: rates,
        borderColor: '#8B5CF6',
        backgroundColor: 'rgba(139,92,246,0.1)',
        fill: true,
        tension: 0.4,
      }],
      yLabel: '%',
    });
  }

  // Error log table
  const errorLogs = scrapeLogs.filter(l => l.error_message);
  document.getElementById('error-log-table').innerHTML = renderDataTable({
    title: 'Error Log',
    id: 'err-log',
    columns: [
      { key: 'created_at', label: 'Timestamp', render: v => new Date(v).toLocaleString('id-ID') },
      { key: 'source', label: 'Source', render: v => `<span class="badge">${v}</span>` },
      { key: 'error_message', label: 'Error Message' },
      { key: 'duration_ms', label: 'Duration', render: v => `${v}ms` },
    ],
    data: errorLogs.length > 0 ? errorLogs : [{ created_at: new Date().toISOString(), source: '-', error_message: 'No errors recorded', duration_ms: 0 }],
  });

  // Manual scraper triggers
  document.getElementById('run-pihps')?.addEventListener('click', async () => {
    try {
      const result = await apiPost('/admin/scraper/run?source=bi_pihps');
      showToast(result.message || 'BI PIHPS scraper started', 'success');
    } catch (e) { showToast(`Error: ${e.message}`, 'error'); }
  });

  document.getElementById('run-toko')?.addEventListener('click', async () => {
    try {
      const result = await apiPost('/admin/scraper/run?source=tokopedia');
      showToast(result.message || 'Tokopedia scraper started', 'success');
    } catch (e) { showToast(`Error: ${e.message}`, 'error'); }
  });

  return () => destroyChart('uptime-chart');
}
