import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import FieldError from '../components/FieldError.jsx';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(username, password);
      navigate(location.state?.from ?? '/', { replace: true });
    } catch (err) {
      setError(err);
      // The disabled submit button drops focus, so hand it to the first field the API rejected.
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
          {/* The logo file carries a stray caption along its top edge; the inset crop hides it. */}
          <img
            src="/logo.png"
            alt="Logo FAFE Laundry"
            width="128"
            height="128"
            className="size-32 rounded-card object-cover [clip-path:inset(3%_round_8px)]"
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
              className="field"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              aria-invalid={Boolean(fieldErrors.username)}
              aria-describedby="username-error"
            />
            <FieldError id="username-error" error={error} name="username" />
          </div>
          <div>
            <label htmlFor="password" className="field-label">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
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
