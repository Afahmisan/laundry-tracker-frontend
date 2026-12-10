import { Route, Routes } from 'react-router';
import RequireAuth from './auth/RequireAuth.jsx';
import Layout from './components/Layout.jsx';
import Placeholder from './components/Placeholder.jsx';
import LoginPage from './pages/LoginPage.jsx';

// Daftar route sesuai docs Phase 4 §9. Ganti <Placeholder> dengan halaman asli per issue.
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/t/:token" element={<Placeholder title="Lacak Cucian" issue={18} />} />

      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route index element={<Placeholder title="Kerja Hari Ini" issue={15} />} />
          <Route path="nota" element={<Placeholder title="Daftar Nota" issue={13} />} />
          <Route path="nota/baru" element={<Placeholder title="Nota Baru" issue={12} />} />
          <Route path="nota/:id" element={<Placeholder title="Detail Nota" issue={14} />} />
          <Route path="nota/:id/ubah" element={<Placeholder title="Ubah Nota" issue={14} />} />
          <Route path="pelanggan" element={<Placeholder title="Pelanggan" issue={11} />} />
          <Route path="pelanggan/:id" element={<Placeholder title="Detail Pelanggan" issue={11} />} />
          <Route path="dashboard" element={<Placeholder title="Dashboard" issue={19} />} />

          <Route element={<RequireAuth role="OWNER" />}>
            <Route path="layanan" element={<Placeholder title="Layanan" issue={20} />} />
            <Route path="tagihan" element={<Placeholder title="Tagihan Bulanan" issue={17} />} />
            <Route path="tagihan/:customerId" element={<Placeholder title="Detail Tagihan" issue={17} />} />
            <Route path="pengguna" element={<Placeholder title="Pengguna" issue={21} />} />
          </Route>

          <Route path="*" element={<p className="p-6 text-center text-ink-2">Halaman tidak ditemukan.</p>} />
        </Route>
      </Route>
    </Routes>
  );
}
