/**
 * SeMarket — js/auth.js
 * Layout shell wrapper for authenticated pages
 */

import { renderSidebar, bindSidebarEvents } from './components/sidebar.js';
import { renderHeader, bindHeaderEvents } from './components/header.js';

/**
 * Wrap a page renderer in the authenticated layout shell
 * @param {function} pageRender - Page render function(mainContent)
 * @returns {function} Combined render function
 */
export function withLayout(pageRender) {
    return async function (container) {
        container.innerHTML = `
      <div class="app-shell" id="app-shell">
        ${renderSidebar()}
        <div class="main-area">
          ${renderHeader()}
          <main class="main-content" id="main-content">
            <div class="page-loading">
              <div class="skeleton skeleton--card" style="height:80px;margin-bottom:16px"></div>
              <div class="skeleton skeleton--card" style="height:300px"></div>
            </div>
          </main>
        </div>
      </div>
    `;

        // Bind layout events
        bindSidebarEvents();
        bindHeaderEvents();

        // Render page content into main area
        const mainContent = document.getElementById('main-content');
        const cleanup = await pageRender(mainContent);

        // Return combined cleanup
        return () => {
            if (typeof cleanup === 'function') cleanup();
        };
    };
}
