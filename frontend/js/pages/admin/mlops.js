/**
 * SeMarket — pages/admin/mlops.js
 * MLOps Monitor — connected to backend API
 */

import { createLineChart, destroyChart } from '../../components/chart-wrapper.js';
import { renderDataTable } from '../../components/data-table.js';
import { formatDate } from '../../utils/format.js';
import { apiGet, apiPost } from '../../api.js';
import { showToast } from '../../components/toast.js';

export async function render(container) {
  let models = [];
  let activeModel = null;

  try {
    [models, activeModel] = await Promise.all([
      apiGet('/ml/models'),
      apiGet('/ml/active'),
    ]);
  } catch (e) {
    console.warn('MLOps error:', e.message);
  }

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-header__title">MLOps Monitor</h1>
        <p class="page-header__subtitle">Monitoring model ML dan data drift</p>
      </div>
      <button class="btn btn-primary" id="trigger-retrain">🔄 Trigger Retraining</button>
    </div>

    ${activeModel ? `
    <div class="model-info-card animate-fade-in stagger-1">
      <div class="model-info-item"><span class="model-info-label">MODEL</span><span class="model-info-value">${activeModel.model_type || 'Prophet'} ${activeModel.model_version}</span></div>
      <div class="model-info-item"><span class="model-info-label">MAPE</span><span class="model-info-value" style="color:var(--accent)">${activeModel.accuracy_score || '-'}%</span></div>
      <div class="model-info-item"><span class="model-info-label">TERAKHIR DILATIH</span><span class="model-info-value">${activeModel.last_retrained ? formatDate(activeModel.last_retrained) : '-'}</span></div>
      <div class="model-info-item"><span class="model-info-label">STATUS</span><span class="model-info-value"><span class="badge badge--${activeModel.accuracy_score < 10 ? 'success' : activeModel.accuracy_score < 15 ? 'warning' : 'danger'}">● ${activeModel.accuracy_score < 10 ? 'Healthy' : activeModel.accuracy_score < 15 ? 'Warning' : 'Drifting'}</span></span></div>
    </div>` : ''}

    <div class="forecast-chart-area animate-fade-in stagger-2" style="margin-top:var(--sp-6)">
      <div class="forecast-chart-area__header">
        <h3 class="forecast-chart-area__title">MAPE Over Time (Model Accuracy)</h3>
      </div>
      <div class="chart-container" style="height:280px"><canvas id="drift-chart"></canvas></div>
    </div>

    <div id="model-history" class="animate-fade-in stagger-3" style="margin-top:var(--sp-6)"></div>
  `;

  // Drift chart from model history
  if (models.length > 0) {
    const sorted = [...models].sort((a, b) => new Date(a.last_retrained || 0) - new Date(b.last_retrained || 0));
    createLineChart('drift-chart', {
      labels: sorted.map(m => m.model_version),
      datasets: [
        {
          label: 'MAPE (%)',
          data: sorted.map(m => m.accuracy_score || 0),
          borderColor: '#8B5CF6',
          backgroundColor: 'rgba(139,92,246,0.1)',
          fill: true,
          tension: 0.4,
          pointRadius: 6,
        },
        {
          label: 'Threshold (15%)',
          data: sorted.map(() => 15),
          borderColor: '#EF4444',
          borderDash: [8, 4],
          borderWidth: 2,
          pointRadius: 0,
          fill: false,
        },
      ],
      yLabel: 'MAPE (%)',
    });
  }

  // Model history table
  document.getElementById('model-history').innerHTML = renderDataTable({
    title: 'Riwayat Model',
    id: 'model-table',
    columns: [
      { key: 'model_version', label: 'Versi', render: v => `<strong>${v}</strong>` },
      { key: 'model_type', label: 'Tipe' },
      { key: 'accuracy_score', label: 'MAPE', render: v => v ? `${v}%` : '-' },
      { key: 'last_retrained', label: 'Dilatih', render: v => v ? formatDate(v) : '-' },
      { key: 'is_active', label: 'Status', render: v => v ? '<span class="badge badge--success">Active</span>' : '<span class="badge">Inactive</span>' },
    ],
    data: models,
  });

  // Trigger retraining
  document.getElementById('trigger-retrain')?.addEventListener('click', async () => {
    try {
      const result = await apiPost('/ml/retrain');
      showToast(result.message || 'Retraining started', 'success');
      setTimeout(() => location.reload(), 1500);
    } catch (e) { showToast(`Error: ${e.message}`, 'error'); }
  });

  return () => destroyChart('drift-chart');
}
