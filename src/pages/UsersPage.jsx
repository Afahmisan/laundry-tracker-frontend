import { useState } from 'react';
import { api } from '../api/client.js';
import EmptyState from '../components/EmptyState.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import FieldError from '../components/FieldError.jsx';
import { IconEye, IconEyeOff } from '../components/Icons.jsx';
import Loading from '../components/Loading.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { ROLE_LABELS, unwrapList } from '../lib/format.js';

export default function UsersPage() {
  const { data, loading, error, reload } = useFetch('/users');
  const users = unwrapList(data, 'users');

  const [targetUser, setTargetUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  function openPasswordForm(user) {
    setTargetUser(user);
    setNewPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setFormError(null);
    setSuccessMessage(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!targetUser) return;

    if (newPassword !== confirmPassword) {
      setFormError({
        message: 'Konfirmasi password tidak sama.',
        fields: { confirmPassword: 'Ketik ulang password yang sama persis.' },
      });
      requestAnimationFrame(() => document.getElementById('confirm-password')?.focus());
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await api(`/users/${targetUser.id}/password`, {
        method: 'PATCH',
        body: { newPassword },
      });
      setSuccessMessage(`Password untuk ${targetUser.name} (${targetUser.username}) berhasil diganti.`);
      setTargetUser(null);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setFormError(err);
      if (err.fields?.newPassword) {
        requestAnimationFrame(() => document.getElementById('new-password')?.focus());
      }
    } finally {
      setSubmitting(false);
    }
  }

  const fieldErrors = formError?.fields ?? {};

  return (
    <section className="space-y-6">
      <div>
        <h1>Pengguna dan password</h1>
        <p className="mt-1 text-ink-2">Hanya pemilik yang dapat melihat daftar akun dan mengganti password.</p>
      </div>

      {successMessage && (
        <div role="status" className="rounded-input border border-success bg-success-wash p-4 font-medium text-success-ink">
          {successMessage}
        </div>
      )}

      {targetUser && (
        <section aria-labelledby="change-password-heading" className="panel space-y-4 p-5">
          <h2 id="change-password-heading" className="text-xl">
            Ganti password: {targetUser.name} ({targetUser.username})
          </h2>

          <form onSubmit={handleSubmit} noValidate className="max-w-md space-y-4">
            {formError && !Object.keys(fieldErrors).length && <ErrorAlert error={formError} />}

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label htmlFor="new-password" className="field-label mb-0">
                  Password baru (wajib)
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
                id="new-password"
                name="newPassword"
                type={showPassword ? 'text' : 'password'}
                className="field"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                aria-invalid={Boolean(fieldErrors.newPassword)}
                aria-describedby="new-password-help new-password-error"
              />
              <p id="new-password-help" className="mt-1 text-sm text-muted">
                Minimal 8 karakter.
              </p>
              <FieldError id="new-password-error" error={formError} name="newPassword" />
            </div>

            <div>
              <label htmlFor="confirm-password" className="field-label">
                Ulangi password baru (wajib)
              </label>
              <input
                id="confirm-password"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                className="field"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby="confirm-password-error"
              />
              <FieldError id="confirm-password-error" error={formError} name="confirmPassword" />
            </div>

            <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setTargetUser(null)}
                className="key key-quiet w-full sm:w-auto"
              >
                Batal
              </button>
              <button type="submit" disabled={submitting} className="key key-primary w-full sm:w-auto">
                {submitting ? 'Menyimpan...' : 'Simpan password baru'}
              </button>
            </div>
          </form>
        </section>
      )}

      {error && <ErrorAlert error={error} onRetry={reload} />}

      {loading && !data ? (
        <Loading text="Memuat daftar pengguna..." />
      ) : users.length === 0 ? (
        <EmptyState title="Belum ada akun terdaftar">
          Jalankan seed database di backend untuk membuat akun pemilik dan staf awal.
        </EmptyState>
      ) : (
        <div className="panel overflow-hidden">
          <table className="data-table data-table-responsive">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Username</th>
                <th>Peran</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {users.map((account) => (
                <tr key={account.id}>
                  <td data-primary="true" data-label="Nama">
                    <span className="font-display text-lg font-semibold text-ink">{account.name}</span>
                  </td>
                  <td data-label="Username" className="text-ink-2">
                    {account.username}
                  </td>
                  <td data-label="Peran">
                    <span
                      className={`inline-flex rounded-input border px-2.5 py-0.5 font-display text-sm font-medium ${
                        account.role === 'OWNER'
                          ? 'border-accent-2 bg-accent-wash text-accent'
                          : 'border-rule-2 bg-paper-2 text-ink-2'
                      }`}
                    >
                      {ROLE_LABELS[account.role] ?? account.role}
                    </span>
                  </td>
                  <td data-label="Status">
                    <span
                      className={`inline-flex rounded-input border px-2.5 py-0.5 font-display text-sm font-medium ${
                        account.active === false
                          ? 'border-rule-2 bg-paper-2 text-muted'
                          : 'border-success bg-success-wash text-success-ink'
                      }`}
                    >
                      {account.active === false ? 'Nonaktif' : 'Aktif'}
                    </span>
                  </td>
                  <td data-actions="true" data-label="Aksi">
                    <button
                      type="button"
                      onClick={() => openPasswordForm(account)}
                      className="key key-quiet"
                    >
                      Ganti password
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
