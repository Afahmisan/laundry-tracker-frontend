import { Link, Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './AuthContext.jsx';
import Loading from '../components/Loading.jsx';

// Melindungi halaman: belum login ke /login; peran selain yang diminta melihat pesan tanpa akses.
// Otorisasi sebenarnya selalu ditegakkan backend (403).
export default function RequireAuth({ role }) {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) return <Loading text="Memeriksa sesi login..." />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role && user.role !== role) {
    return (
      <section className="panel mx-auto max-w-md space-y-4 p-6 text-center">
        <h1 className="mx-auto text-xl">Halaman khusus pemilik</h1>
        <p className="text-ink-2">Akun staf tidak memiliki akses ke halaman ini.</p>
        <Link to="/" className="key key-quiet">
          Kembali ke Kerja Hari Ini
        </Link>
      </section>
    );
  }
  return <Outlet />;
}
