# Laundry Tracker — Frontend

Frontend React untuk Laundry Tracker. **README utama** (analisis, ERD, kontribusi, screenshot, bukti uji) dan seluruh dokumentasi ada di repo backend `laundry-tracker-backend` _(isi tautan GitHub)_.

**Stack:** React · React Router · Tailwind CSS v4 · Vite · Fetch API

## Cara Menjalankan

1. Jalankan backend lebih dulu, di `http://localhost:3000`.
2. Jalankan frontend:

```bash
npm install
npm run dev     # http://localhost:5173
```

Vite meneruskan `/api` ke `localhost:3000`, jadi tidak perlu `.env` maupun pengaturan CORS. Untuk membuka dari HP di Wi-Fi yang sama, pakai `http://<IP-laptop>:5173`.

## Struktur

```
src/
  api/client.js     satu pembungkus fetch → ApiError { status, code, message, fields }
  auth/             AuthContext (login/logout/me), RequireAuth (cek login & peran)
  hooks/            useFetch (data/loading/error/reload), usePolling (refresh dashboard)
  components/       Layout, Loading, EmptyState, ErrorAlert, FieldError, ...
  pages/            satu file per halaman (route ada di App.jsx)
```

**Aturan:**
- Tombol aksi nota mengikuti `allowedActions` dari API. Frontend tidak menghitung aturan bisnis sendiri.
- Isi dropdown diambil dari `/api/options` dan `/api/services`.
- Setiap halaman menampilkan kondisi memuat, data kosong, dan error.
