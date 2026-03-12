# SeMarket (Smart Economic Market) 🌾🛒

**SeMarket** adalah platform *single source of truth* untuk ekosistem pangan dan intelijen kompetitif UMKM di Indonesia. Aplikasi ini menghubungkan hulu (Petani) dan hilir (UMKM), serta menyediakan pemantauan harga dan prediksi menggunakan model Machine Learning (Prophet).

Aplikasi web ini dibangun dengan arsitektur modern berfokus pada **performa**, **fungsionalitas tinggi**, dan **pengalaman pengguna tingkat lanjut (glassmorphism UI/UX)**.

---

## ✨ Fitur Utama

- **Dashboard Peran Spesifik:** 3 tipe tampilan untuk *Petani*, *UMKM*, dan *Admin*.
- **Integrasi Harga Pangan Real-time:** Pengumpulan harga harian (scraping) dari BI PIHPS berdasarkan provinsi dan komoditas.
- **Market Intelligence:** Scraping data pasar dari *marketplace* (Tokopedia) untuk memberikan wawasan harga kompetitor dan *positioning* harga UMKM.
- **Prediksi Harga Machine Learning (ML):** Forecasting harga komoditas pangan hingga 180 hari ke depan memakai model Time-Series **Prophet**, disertai fitur *Harvest Planner* (Rencana Panen) bagi petani.
- **Regional Arbitrase:** Alat kalkulasi margin pengiriman komoditas antar wilayah (visualisasi via Peta Interaktif Leaflet.js).
- **Sistem Autentikasi JWT & RBAC:** Mekanisme *Login* dan Pendaftaran terenkripsi `bcrypt` dengan akses *Role-Based Access Control*.
- **Admin & MLOps System Health:** Halaman khusus bagi Admin untuk memonitor trafik, tingkat keberhasilan scraper scraper harian, dan degradasi/akurasi model ML (Data Drift).

---

## 🛠️ Stack Teknologi Terkini

### Frontend
- **Framework:** Vanilla JavaScript + Vite Bundler.
- **Styling:** Custom CSS Vanilla (Native CSS Variables, Glassmorphism Aesthetics, Dark Theme).
- **Komponen Ekstra:** Chart.js (Grafik & Tren), Leaflet.js (Peta spasial interaktif).

### Backend
- **Framework:** FastAPI (Python) – *High performance API*.
- **Database:** SQLite dengan SQLAlchemy ORM Asinkron (bisa dinaikkan langsung ke PostgreSQL/MySQL).
- **Autentikasi:** Python-JOSE (JWT) + Bcrypt.
- **Web Scraping:** `httpx` dipadukan dengan API GraphQL reverse-engineering.
- **Machine Learning Services:** Pandas + Prophet (dilatih via *Background Task Threads*).

---

## 🚀 Panduan Instalasi di Komputer Lokal

Pastikan Anda sudah menginstall perangkat lunak berikut sebelum memulai:
- **Node.js** (Minimal versi 18.x)
- **Python** (Minimal versi 3.10.x atau 3.12.x direkomendasikan).

### 1. Kloning Repositori

```bash
git clone https://github.com/your-username/project-semarket.git
cd project-semarket
```

*(Jika anda baru saja men-download zip file, ekstrak foldernya dan buka terminal dari dalam folder tersebut `Project-SeMarket`).*

### 2. Konfigurasi Backend (FastAPI)

Jalankan perintah berikut pada terminal pertama:

```bash
# Pindah ke direktori backend
cd backend

# (Opsional) Buat virtual environment
python -m venv venv
# Aktifkan venv di Windows (Command Prompt): venv\Scripts\activate.bat
# Aktifkan venv di Windows (PowerShell): .\venv\Scripts\Activate.ps1
# Aktifkan venv di Mac/Linux: source venv/bin/activate

# Install semua dependensi Python (termasuk FastAPI, SQLAlchemy, Prophet, dll)
pip install -r requirements.txt

# Menjalankan Database Seeder (Membuat data dummy dan 6000++ rekaman harga)
python seed.py

# Jalankan server backend (Development mode)
python -m uvicorn main:app --reload --port 8000
```

> **Catatan Instalasi ML (Prophet):** Penginstalan module `prophet` di Windows terkadang membutuhkan *C++ Build Tools*. Jika Anda menemui error saat instalasi deps, pastikan menginstall *Microsoft C++ Build Tools* terlebih dahulu.

### 3. Konfigurasi Frontend (Vite UI)

Buka jendela terminal baru (terminal kedua) lalu ketik:

```bash
# Pindah ke direktori frontend
cd frontend

# Install semua paket Node.js yang dibutuhkan
npm install

# Jalankan server frontend Vue/Vite proxy
npm run dev
```

### 4. Buka Aplikasi

Setelah *backend* dan *frontend* menyala bersamaan:
1. Akses UI Web di: `http://localhost:5173`
2. Akses Dokumentasi Swagger API di: `http://localhost:8000/docs`

> ***Penting***: Frontend memiliki konfigurasi *Proxy Vite* yang mengalihkan secara otomatis rute `/api` dari localhost:5173 ke backend localhost:8000 agar tidak terkendala isu CORS.

### Akun Demo untuk Uji Coba

Anda bisa menggunakan salah satu dari pasangan login berikut berdasarkan role-nya:
- **Petani:** Username: `petani_demo` | Password: `password123`
- **UMKM:** Username: `umkm_demo` | Password: `password123`
- **Admin:** Username: `admin_demo` | Password: `admin123`

---

## 🗂️ Struktur Folder Proyek

```
/
├─ backend/
│  ├─ models/           # Definisi tabel Database SQLAlchemy (User, Harga, Market Intel, dll)
│  ├─ routers/          # FastAPI Routing Endpoints
│  ├─ schemas/          # Data Validation Schema (Pydantic Models)
│  ├─ scrapers/         # Modul Fetcher/Scraper Eksternal (BI PIHPS, Tokopedia)
│  ├─ services/         # Layer Logika Bisnis & Machine Learning Training (prophet)
│  ├─ database.py       # Pengaturan Asynchronous Database
│  ├─ main.py           # Konfigurasi Pusat FastAPI & Middlewares
│  └─ seed.py           # Pembuat/Pengisi Data Database Awal 
│
└─ frontend/
   ├─ css/              # System Desain, Color Tokens, Utilities
   ├─ js/
   │  ├─ components/    # Komponen Reusable JS (Stat Card, Tabel, Peta, dll)
   │  ├─ pages/         # Spesifik Logic Konten Per-halaman (Login, Dashboard Pelaku, dsb)
   │  ├─ api.js         # Pembungkus Request API sentris (Token Injection)
   │  ├─ router.js      # Navigasi Single Page App
   │  └─ store.js       # State Management Sederhana
   ├─ index.html        # HTML Root Container Web
   └─ vite.config.js    # Konfigurasi Bundler & HTTP Proxy
```

---

## Kontributor

Diciptakan dan diprogram dengan ❤️ untuk memajukan transformasi digitalisasi pasar di Indonesia.
