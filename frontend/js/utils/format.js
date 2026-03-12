/**
 * SeMarket — utils/format.js
 * Formatting helpers
 */

/**
 * Format number as Rupiah currency
 * @param {number} amount
 * @returns {string}
 */
export function formatRupiah(amount) {
    if (amount == null || isNaN(amount)) return 'Rp -';
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

/**
 * Format number with thousands separator
 * @param {number} num
 * @returns {string}
 */
export function formatNumber(num) {
    if (num == null || isNaN(num)) return '-';
    return new Intl.NumberFormat('id-ID').format(num);
}

/**
 * Format a percentage
 * @param {number} value
 * @param {number} decimals
 * @returns {string}
 */
export function formatPercent(value, decimals = 1) {
    if (value == null || isNaN(value)) return '-';
    return `${value.toFixed(decimals)}%`;
}

/**
 * Format date to Indonesian locale
 * @param {string|Date} date
 * @param {object} options
 * @returns {string}
 */
export function formatDate(date, options = {}) {
    if (!date) return '-';
    const d = new Date(date);
    const defaults = { year: 'numeric', month: 'short', day: 'numeric' };
    return d.toLocaleDateString('id-ID', { ...defaults, ...options });
}

/**
 * Format date and time
 * @param {string|Date} date
 * @returns {string}
 */
export function formatDateTime(date) {
    if (!date) return '-';
    const d = new Date(date);
    return d.toLocaleDateString('id-ID', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

/**
 * Relative time (e.g., "5 menit lalu")
 * @param {string|Date} date
 * @returns {string}
 */
export function timeAgo(date) {
    if (!date) return '-';
    const now = new Date();
    const d = new Date(date);
    const diff = Math.floor((now - d) / 1000);

    if (diff < 60) return 'Baru saja';
    if (diff < 3600) return `${Math.floor(diff / 60)} menit lalu`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`;
    if (diff < 604800) return `${Math.floor(diff / 86400)} hari lalu`;
    return formatDate(date);
}

/**
 * Truncate text with ellipsis
 * @param {string} text
 * @param {number} maxLen
 * @returns {string}
 */
export function truncate(text, maxLen = 50) {
    if (!text) return '';
    return text.length > maxLen ? text.slice(0, maxLen) + '...' : text;
}

/**
 * Capitalize first letter
 * @param {string} str
 * @returns {string}
 */
export function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
}
