/**
 * SeMarket — pages/register.js
 * Registration page — integrated with backend API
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
          <h1 class="auth-brand__name">Daftar Akun</h1>
          <p class="auth-brand__tagline">Buat akun SeMarket baru</p>
        </div>

        <div class="role-tabs" id="role-tabs-reg">
          <button class="role-tab active" data-role="petani">🌾 Petani</button>
          <button class="role-tab" data-role="umkm">🏪 UMKM</button>
        </div>

        <div class="auth-error" id="reg-error"></div>

        <form class="auth-form" id="register-form" autocomplete="off">
          <div class="form-group">
            <label class="form-label" for="reg-fullname">Nama Lengkap</label>
            <div class="form-input-icon-wrap">
              <svg class="form-input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              <input type="text" class="form-input" id="reg-fullname" placeholder="Nama lengkap" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="reg-username">Username</label>
            <div class="form-input-icon-wrap">
              <svg class="form-input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/></svg>
              <input type="text" class="form-input" id="reg-username" placeholder="Pilih username" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="reg-password">Password</label>
            <div class="form-input-icon-wrap">
              <svg class="form-input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              <input type="password" class="form-input" id="reg-password" placeholder="Buat password" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="reg-confirm">Konfirmasi Password</label>
            <div class="form-input-icon-wrap">
              <svg class="form-input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              <input type="password" class="form-input" id="reg-confirm" placeholder="Ulangi password" required />
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-lg" id="reg-btn">Daftar</button>
        </form>

        <div class="auth-footer">
          Sudah punya akun? <a href="#/login">Masuk</a>
        </div>
      </div>
    </div>
  `;

  let selectedRole = 'petani';

  const roleTabs = container.querySelectorAll('#role-tabs-reg .role-tab');
  roleTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      roleTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      selectedRole = tab.dataset.role;
      document.body.setAttribute('data-role', selectedRole);
    });
  });
  document.body.setAttribute('data-role', 'petani');

  const form = document.getElementById('register-form');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('reg-btn');
    const fullname = document.getElementById('reg-fullname').value.trim();
    const username = document.getElementById('reg-username').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirm = document.getElementById('reg-confirm').value;

    if (!fullname || !username || !password || !confirm) {
      showError('Harap isi semua field'); return;
    }
    if (password !== confirm) {
      showError('Password tidak cocok'); return;
    }
    if (password.length < 6) {
      showError('Password minimal 6 karakter'); return;
    }

    btn.textContent = 'Memproses...';
    btn.disabled = true;

    try {
      const data = await apiPost('/auth/register', {
        username,
        full_name: fullname,
        password,
        role: selectedRole,
      });

      setState({
        user: data.user,
        token: data.access_token,
      });

      showToast('Akun berhasil dibuat!', 'success');
      navigate('/' + data.user.role);
    } catch (err) {
      showError(err.message || 'Registrasi gagal');
      btn.textContent = 'Daftar';
      btn.disabled = false;
    }
  });

  function showError(msg) {
    const el = document.getElementById('reg-error');
    if (el) {
      el.textContent = msg;
      el.classList.add('visible');
      setTimeout(() => el.classList.remove('visible'), 3000);
    }
  }
}
