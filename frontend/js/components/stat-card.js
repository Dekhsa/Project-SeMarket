/**
 * SeMarket — components/stat-card.js
 * Reusable stat card component
 */

import { getIcon } from './sidebar.js';

/**
 * Render a stat card
 * @param {object} config
 * @param {string} config.icon - Icon name
 * @param {string} config.label - Card label
 * @param {string} config.value - Display value
 * @param {'up'|'down'|'neutral'} config.trend - Trend direction
 * @param {string} config.trendValue - Trend display e.g. "+5.2%"
 * @param {number} config.delay - Animation delay index
 * @returns {string}
 */
export function renderStatCard({ icon, label, value, trend = 'neutral', trendValue = '', delay = 0 }) {
    const trendIcons = {
        up: getIcon('arrow-up-right'),
        down: getIcon('arrow-down-right'),
        neutral: getIcon('minus'),
    };

    return `
    <div class="stat-card animate-fade-in stagger-${delay}">
      <div class="stat-card__header">
        <div class="stat-card__icon">${getIcon(icon)}</div>
        ${trendValue ? `
          <div class="stat-card__trend stat-card__trend--${trend}">
            ${trendIcons[trend] || ''}
            ${trendValue}
          </div>
        ` : ''}
      </div>
      <div class="stat-card__value">${value}</div>
      <div class="stat-card__label">${label}</div>
    </div>
  `;
}
