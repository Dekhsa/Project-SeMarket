/**
 * SeMarket — components/chart-wrapper.js
 * Chart.js helper wrapper
 */

import Chart from 'chart.js/auto';

// Global dark theme defaults
Chart.defaults.color = '#94A3B8';
Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.06)';
Chart.defaults.font.family = "'Inter', system-ui, sans-serif";

/**
 * Create a Chart.js instance
 * @param {string} canvasId - Canvas element ID
 * @param {object} config - Chart.js config
 * @returns {Chart}
 */
export function createChart(canvasId, config) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) {
        console.warn(`Canvas #${canvasId} not found`);
        return null;
    }

    // Destroy existing chart on this canvas if any
    const existing = Chart.getChart(canvas);
    if (existing) existing.destroy();

    return new Chart(canvas, config);
}

/**
 * Create a line chart
 */
export function createLineChart(canvasId, { labels, datasets, yLabel = '', xLabel = '' }) {
    return createChart(canvasId, {
        type: 'line',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                legend: {
                    display: datasets.length > 1,
                    position: 'top',
                    labels: { usePointStyle: true, padding: 16 },
                },
                tooltip: {
                    backgroundColor: 'rgba(17, 24, 39, 0.95)',
                    padding: 12,
                    cornerRadius: 8,
                    titleFont: { size: 13 },
                    bodyFont: { size: 12 },
                },
            },
            scales: {
                x: {
                    title: { display: !!xLabel, text: xLabel },
                    grid: { display: false },
                },
                y: {
                    title: { display: !!yLabel, text: yLabel },
                    grid: { color: 'rgba(255, 255, 255, 0.04)' },
                },
            },
        },
    });
}

/**
 * Create a bar chart
 */
export function createBarChart(canvasId, { labels, datasets, horizontal = false, yLabel = '' }) {
    return createChart(canvasId, {
        type: 'bar',
        data: { labels, datasets },
        options: {
            indexAxis: horizontal ? 'y' : 'x',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: datasets.length > 1,
                    position: 'top',
                    labels: { usePointStyle: true, padding: 16 },
                },
                tooltip: {
                    backgroundColor: 'rgba(17, 24, 39, 0.95)',
                    padding: 12,
                    cornerRadius: 8,
                },
            },
            scales: {
                x: {
                    grid: { display: false },
                },
                y: {
                    title: { display: !!yLabel, text: yLabel },
                    grid: { color: 'rgba(255, 255, 255, 0.04)' },
                },
            },
        },
    });
}

/**
 * Create a doughnut chart
 */
export function createDoughnutChart(canvasId, { labels, data, colors }) {
    return createChart(canvasId, {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{
                data,
                backgroundColor: colors,
                borderWidth: 0,
                hoverOffset: 6,
            }],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '70%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { usePointStyle: true, padding: 16 },
                },
                tooltip: {
                    backgroundColor: 'rgba(17, 24, 39, 0.95)',
                    padding: 12,
                    cornerRadius: 8,
                },
            },
        },
    });
}

/**
 * Destroy a chart by canvasId
 */
export function destroyChart(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (canvas) {
        const chart = Chart.getChart(canvas);
        if (chart) chart.destroy();
    }
}
