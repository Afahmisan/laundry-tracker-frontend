import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';
import { ROLE_LABELS } from '../lib/format.js';
import { IconPlus } from './Icons.jsx';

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
  const roleLabel = ROLE_LABELS[user?.role] ?? user?.role ?? '';

  return (
    <div className="min-h-screen bg-paper">
      <header className="no-print border-b border-rule bg-key-face">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-2.5">
          <NavLink to="/" aria-label="Beranda FAFE Laundry" className="flex min-h-11 items-center gap-2.5 no-underline">
            <img src="/logo-mark.png" alt="" width="40" height="40" className="size-10 rounded-input object-cover" />
            <span className="font-display text-lg font-semibold text-accent">FAFE Laundry</span>
          </NavLink>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/nota/baru" className="key key-quiet hidden sm:inline-flex">
              <IconPlus size={18} />
              <span>Nota baru</span>
            </Link>
            <div className="hidden text-right text-sm leading-tight md:block">
              <p className="font-display font-medium text-ink">{user?.name}</p>
              {roleLabel !== user?.name && <p className="text-muted">{roleLabel}</p>}
            </div>
            <button type="button" onClick={logout} className="key key-quiet">
              Keluar
            </button>
          </div>
        </div>
        <nav aria-label="Menu utama" className="mx-auto max-w-5xl overflow-x-auto border-t border-rule px-2">
          <ul className="flex gap-1">
            {visible.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    `relative flex min-h-12 items-center whitespace-nowrap px-3 font-display font-medium no-underline transition-colors ${
                      isActive
                        ? 'bg-accent-wash text-accent after:absolute after:inset-x-0 after:bottom-0 after:border-b-[3px] after:border-accent'
                        : 'text-ink-2 hover:bg-paper-2 hover:text-ink'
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
