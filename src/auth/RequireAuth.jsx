import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './AuthContext.jsx';
import Loading from '../components/Loading.jsx';

// Melindungi halaman: belum login → /login. Jika `role` diisi, peran lain melihat pesan tanpa akses.
// Ini hanya untuk tampilan; hak akses sebenarnya ditegakkan backend (403).
export default function RequireAuth({ role }) {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) return <Loading />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role && user.role !== role) {
    return <p className="p-6 text-center text-ink-2">Halaman ini hanya bisa dibuka pemilik.</p>;
  }
  return <Outlet />;
}
