/**
 * SeMarket — components/data-table.js
 * Reusable data table component
 */

/**
 * Render a data table
 * @param {object} config
 * @param {string} config.title - Table title
 * @param {Array<{key:string, label:string, sortable?:boolean, render?:function}>} config.columns
 * @param {Array<object>} config.data
 * @param {string} config.id - Unique table ID
 * @param {string} config.emptyMessage - Shown when data is empty  
 * @returns {string}
 */
export function renderDataTable({ title, columns, data, id = 'data-table', emptyMessage = 'Belum ada data' }) {
    const headerCells = columns.map(col =>
        `<th data-key="${col.key}" ${col.sortable !== false ? 'class="sortable"' : ''}>${col.label}</th>`
    ).join('');

    const rows = data.length > 0
        ? data.map((row, i) => {
            const cells = columns.map(col => {
                const value = col.render ? col.render(row[col.key], row) : (row[col.key] ?? '-');
                return `<td>${value}</td>`;
            }).join('');
            return `<tr>${cells}</tr>`;
        }).join('')
        : `<tr><td colspan="${columns.length}" style="text-align:center;padding:var(--sp-8);color:var(--text-tertiary)">${emptyMessage}</td></tr>`;

    return `
    <div class="data-table-wrap animate-fade-in" id="${id}">
      ${title ? `
        <div class="data-table-wrap__header">
          <h3 class="data-table-wrap__title">${title}</h3>
        </div>
      ` : ''}
      <div class="data-table-scroll">
        <table class="data-table">
          <thead><tr>${headerCells}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>
  `;
}

/**
 * Initialize sortable table behavior
 */
export function initTableSort(tableId) {
    const table = document.getElementById(tableId);
    if (!table) return;

    const headers = table.querySelectorAll('th.sortable');
    headers.forEach(th => {
        th.addEventListener('click', () => {
            const key = th.dataset.key;
            const tbody = table.querySelector('tbody');
            const rows = Array.from(tbody.querySelectorAll('tr'));

            const asc = !th.classList.contains('sorted-asc');

            // Clear all sort indicators
            headers.forEach(h => h.classList.remove('sorted', 'sorted-asc', 'sorted-desc'));
            th.classList.add('sorted', asc ? 'sorted-asc' : 'sorted-desc');

            // Sort rows
            rows.sort((a, b) => {
                const colIdx = Array.from(th.parentNode.children).indexOf(th);
                const aVal = a.children[colIdx]?.textContent.trim() || '';
                const bVal = b.children[colIdx]?.textContent.trim() || '';

                // Try numeric sort
                const aNum = parseFloat(aVal.replace(/[^\d.-]/g, ''));
                const bNum = parseFloat(bVal.replace(/[^\d.-]/g, ''));

                if (!isNaN(aNum) && !isNaN(bNum)) {
                    return asc ? aNum - bNum : bNum - aNum;
                }

                return asc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
            });

            rows.forEach(row => tbody.appendChild(row));
        });
    });
}
