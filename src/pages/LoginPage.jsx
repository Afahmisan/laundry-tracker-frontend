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
    } finally {
      setSubmitting(false);
    }
  }

  const input = 'mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 text-lg';

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center p-6">
      <h1 className="mb-6 text-center text-2xl font-bold">Laundry Tracker</h1>
      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl bg-white p-6 shadow" noValidate>
        {error && !Object.keys(error.fields).length && <ErrorAlert error={error} />}
        <label className="block">
          <span className="font-medium">Username</span>
          <input className={input} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
          <FieldError error={error} name="username" />
        </label>
        <label className="block">
          <span className="font-medium">Password</span>
          <input
            className={input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
          <FieldError error={error} name="password" />
        </label>
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-sky-700 py-3 text-lg font-semibold text-white disabled:opacity-60"
        >
          {submitting ? 'Memproses...' : 'Masuk'}
        </button>
      </form>
    </main>
  );
}
