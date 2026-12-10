import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import FieldError from '../components/FieldError.jsx';
import { IconEye, IconEyeOff } from '../components/Icons.jsx';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(username.trim(), password);
      navigate(location.state?.from ?? '/', { replace: true });
    } catch (err) {
      setError(err);
      const first = ['username', 'password'].find((f) => err.fields?.[f]) ?? 'username';
      requestAnimationFrame(() => document.getElementById(first)?.focus());
    } finally {
      setSubmitting(false);
    }
  }

  const fieldErrors = error?.fields ?? {};

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3">
          <img
            src="/logo.png"
            alt="Logo FAFE Laundry"
            width="160"
            height="160"
            fetchPriority="high"
            className="size-40 rounded-card"
          />
          <h1 className="text-center">Masuk untuk mulai kerja</h1>
        </div>

        <form onSubmit={handleSubmit} noValidate className="panel space-y-5 p-5">
          {error && !Object.keys(fieldErrors).length && <ErrorAlert error={error} />}
          <div>
            <label htmlFor="username" className="field-label">
              Username
            </label>
            <input
              id="username"
              name="username"
              className="field"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              aria-invalid={Boolean(fieldErrors.username)}
              aria-describedby="username-error"
            />
            <FieldError id="username-error" error={error} name="username" />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor="password" className="field-label mb-0">
                Password
              </label>
              <button
                type="button"
                aria-pressed={showPassword}
                onClick={() => setShowPassword((prev) => !prev)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-input px-2 text-sm font-medium text-accent hover:bg-accent-wash"
              >
                {showPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                <span>{showPassword ? 'Sembunyikan' : 'Lihat'}</span>
              </button>
            </div>
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              className="field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              enterKeyHint="done"
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby="password-error"
            />
            <FieldError id="password-error" error={error} name="password" />
          </div>
          <button type="submit" disabled={submitting} className="key key-primary w-full">
            {submitting ? 'Memeriksa...' : 'Masuk'}
          </button>
        </form>
        <p className="mt-4 text-center text-muted">Lupa password? Minta pemilik untuk menggantinya.</p>
      </div>
    </main>
  );
}
