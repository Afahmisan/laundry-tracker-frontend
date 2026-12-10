import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';

const links = [
  { to: '/', label: 'Kerja Hari Ini', end: true },
  { to: '/nota', label: 'Nota' },
  { to: '/pelanggan', label: 'Pelanggan' },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/tagihan', label: 'Tagihan', owner: true },
  { to: '/layanan', label: 'Layanan', owner: true },
  { to: '/pengguna', label: 'Pengguna', owner: true },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const visible = links.filter((l) => !l.owner || user?.role === 'OWNER');

  return (
    <div className="mx-auto min-h-screen max-w-5xl">
      <header className="flex items-center justify-between gap-2 bg-sky-700 px-4 py-3 text-white">
        <span className="text-lg font-bold">Laundry Tracker</span>
        <div className="flex items-center gap-3 text-sm">
          <span>{user?.name}</span>
          <button type="button" onClick={logout} className="rounded-lg bg-sky-800 px-3 py-1">
            Keluar
          </button>
        </div>
      </header>
      <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-2">
        {visible.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className={({ isActive }) =>
              `whitespace-nowrap px-3 py-3 font-medium ${isActive ? 'border-b-2 border-sky-700 text-sky-700' : 'text-slate-600'}`
            }
          >
            {l.label}
          </NavLink>
        ))}
      </nav>
      <main className="p-4">
        <Outlet />
      </main>
    </div>
  );
}
