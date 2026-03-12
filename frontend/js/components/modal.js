/**
 * SeMarket — components/modal.js
 * Modal dialog component
 */

/**
 * Show a modal dialog
 * @param {object} config
 * @param {string} config.title
 * @param {string} config.body - HTML content
 * @param {Array<{label: string, className?: string, onClick: function}>} config.actions
 * @returns {function} Close function
 */
export function showModal({ title, body, actions = [] }) {
    // Remove any existing modal
    closeModal();

    const actionsHtml = actions.map((a, i) =>
        `<button class="${a.className || 'btn btn-secondary'}" id="modal-action-${i}">${a.label}</button>`
    ).join('');

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'modal-overlay';
    overlay.innerHTML = `
    <div class="modal">
      <div class="modal__header">
        <h3 class="modal__title">${title}</h3>
        <button class="btn-icon btn-ghost" id="modal-close-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
      <div class="modal__body">${body}</div>
      ${actionsHtml ? `<div class="modal__footer">${actionsHtml}</div>` : ''}
    </div>
  `;

    document.body.appendChild(overlay);

    // Bind close
    document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModal();
    });

    // Bind actions
    actions.forEach((a, i) => {
        document.getElementById(`modal-action-${i}`)?.addEventListener('click', () => {
            a.onClick();
            closeModal();
        });
    });

    // ESC to close
    const escHandler = (e) => {
        if (e.key === 'Escape') {
            closeModal();
            document.removeEventListener('keydown', escHandler);
        }
    };
    document.addEventListener('keydown', escHandler);

    return closeModal;
}

/**
 * Close the currently open modal
 */
export function closeModal() {
    const overlay = document.getElementById('modal-overlay');
    if (overlay) overlay.remove();
}
