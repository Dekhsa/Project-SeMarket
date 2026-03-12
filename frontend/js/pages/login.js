/**
 * SeMarket — pages/login.js
 * Login page — integrated with backend API
 */

import { setState } from '../store.js';
import { navigate } from '../router.js';
import { showToast } from '../components/toast.js';
import { apiPost } from '../api.js';

export async function render(container) {
  container.innerHTML = `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-brand">
          <div class="auth-brand__logo">S</div>
          <h1 class="auth-brand__name">SeMarket</h1>
          <p class="auth-brand__tagline">Smart Economic Market</p>
        </div>

        <div class="role-tabs" id="role-tabs">
          <button class="role-tab active" data-role="petani">🌾 Petani</button>
          <button class="role-tab" data-role="umkm">🏪 UMKM</button>
          <button class="role-tab" data-role="admin">⚙️ Admin</button>
        </div>

        <div class="auth-error" id="auth-error"></div>

        <form class="auth-form" id="login-form" autocomplete="off">
          <div class="form-group">
            <label class="form-label" for="username">Username</label>
            <div class="form-input-icon-wrap">
              <svg class="form-input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              <input type="text" class="form-input" id="username" placeholder="Masukkan username" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="password">Password</label>
            <div class="form-input-icon-wrap">
              <svg class="form-input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              <input type="password" class="form-input" id="password" placeholder="Masukkan password" required />
              <button type="button" class="password-toggle" id="pw-toggle">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-lg" id="login-btn">Masuk</button>
        </form>

        <div class="auth-footer">
          Belum punya akun? <a href="#/register">Daftar Akun Baru</a>
        </div>
      </div>
    </div>
  `;

  let selectedRole = 'petani';

  // Role tab switching
  const roleTabs = container.querySelectorAll('.role-tab');
  roleTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      roleTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      selectedRole = tab.dataset.role;
      document.body.setAttribute('data-role', selectedRole);
    });
  });

  document.body.setAttribute('data-role', 'petani');

  // Password toggle
  const pwToggle = document.getElementById('pw-toggle');
  const pwInput = document.getElementById('password');
  pwToggle?.addEventListener('click', () => {
    pwInput.type = pwInput.type === 'password' ? 'text' : 'password';
  });

  // Form submit — call real backend API
  const form = document.getElementById('login-form');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('login-btn');
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    if (!username || !password) {
      showError('Harap isi semua field');
      return;
    }

    btn.textContent = 'Memproses...';
    btn.disabled = true;

    try {
      const data = await apiPost('/auth/login', {
        username,
        password,
        role: selectedRole,
      });

      // Store token and user info
      setState({
        user: data.user,
        token: data.access_token,
      });

      showToast(`Selamat datang, ${data.user.full_name || data.user.username}!`, 'success');
      navigate('/' + data.user.role);
    } catch (err) {
      showError(err.message || 'Login gagal');
      btn.textContent = 'Masuk';
      btn.disabled = false;
    }
  });

  function showError(msg) {
    const errorEl = document.getElementById('auth-error');
    if (errorEl) {
      errorEl.textContent = msg;
      errorEl.classList.add('visible');
      setTimeout(() => errorEl.classList.remove('visible'), 3000);
    }
  }
}
