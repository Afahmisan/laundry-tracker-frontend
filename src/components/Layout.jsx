import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';

const links = [
  { to: '/', label: 'Kerja hari ini', end: true },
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
    <div className="min-h-screen bg-paper">
      <header className="border-b border-rule bg-key-face">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2">
          <NavLink to="/" className="flex min-h-11 items-center gap-2.5 no-underline">
            <img src="/logo-mark.png" alt="" width="40" height="40" className="size-10 rounded-input object-cover" />
            <span className="font-display text-lg font-semibold text-accent">FAFE Laundry</span>
          </NavLink>
          <div className="flex items-center gap-3">
            <span className="hidden text-ink-2 sm:inline">{user?.name}</span>
            <button type="button" onClick={logout} className="key key-quiet">
              Keluar
            </button>
          </div>
        </div>
        <nav aria-label="Menu utama" className="mx-auto max-w-5xl overflow-x-auto px-2">
          <ul className="flex gap-1">
            {visible.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    `flex min-h-12 items-center whitespace-nowrap border-b-2 px-3 font-display font-medium no-underline ${
                      isActive ? 'border-accent text-accent' : 'border-transparent text-ink-2 hover:text-ink'
                    }`
                  }
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
