import { useState } from 'react';
import { api } from '../api/client.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import FieldError from '../components/FieldError.jsx';
import { IconEye, IconEyeOff, IconPlus } from '../components/Icons.jsx';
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

  const [createOpen, setCreateOpen] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [staffUsername, setStaffUsername] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffConfirmPassword, setStaffConfirmPassword] = useState('');
  const [showStaffPassword, setShowStaffPassword] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await api(`/users/${deleteTarget.id}`, { method: 'DELETE' });
      if (targetUser?.id === deleteTarget.id) setTargetUser(null);
      setSuccessMessage(`Akun staf ${deleteTarget.name} (${deleteTarget.username}) berhasil dihapus.`);
      setDeleteTarget(null);
      await reload({ silent: true });
    } catch (err) {
      setDeleteError(err);
    } finally {
      setDeleting(false);
    }
  }

  function openCreateForm() {
    setTargetUser(null);
    setFormError(null);
    setSuccessMessage(null);
    setCreateError(null);
    setStaffName('');
    setStaffUsername('');
    setStaffPassword('');
    setStaffConfirmPassword('');
    setShowStaffPassword(false);
    setCreateOpen((prev) => !prev);
  }

  function openPasswordForm(user) {
    setCreateOpen(false);
    setCreateError(null);
    setTargetUser(user);
    setNewPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setFormError(null);
    setSuccessMessage(null);
  }

  async function handleCreateStaff(e) {
    e.preventDefault();
    if (staffPassword !== staffConfirmPassword) {
      setCreateError({
        message: 'Konfirmasi password tidak sama.',
        fields: { confirmPassword: 'Ketik ulang password yang sama persis.' },
      });
      requestAnimationFrame(() => document.getElementById('staff-confirm-password')?.focus());
      return;
    }

    setCreating(true);
    setCreateError(null);
    try {
      const res = await api('/users', {
        method: 'POST',
        body: {
          name: staffName.trim(),
          username: staffUsername.trim(),
          password: staffPassword,
        },
      });
      const created = res?.user ?? res?.data?.user ?? res;
      setSuccessMessage(`Akun staf ${created?.name ?? staffName.trim()} (${created?.username ?? staffUsername.trim().toLowerCase()}) berhasil dibuat.`);
      setCreateOpen(false);
      setStaffName('');
      setStaffUsername('');
      setStaffPassword('');
      setStaffConfirmPassword('');
      await reload({ silent: true });
    } catch (err) {
      setCreateError(err);
      const first = ['name', 'username', 'password'].find((f) => err.fields?.[f]);
      if (first) requestAnimationFrame(() => document.getElementById(`staff-${first}`)?.focus());
    } finally {
      setCreating(false);
    }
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
  const createFieldErrors = createError?.fields ?? {};

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1>Pengguna dan password</h1>
          <p className="mt-1 text-ink-2">
            Hanya pemilik yang dapat melihat daftar akun, menambah akun staf, dan mengganti password.
          </p>
        </div>
        <button type="button" onClick={openCreateForm} className="key key-primary w-full sm:w-auto">
          <IconPlus size={20} />
          <span>{createOpen ? 'Tutup form staf' : 'Tambah akun staf'}</span>
        </button>
      </div>

      {successMessage && (
        <div role="status" className="rounded-input border border-success bg-success-wash p-4 font-medium text-success-ink">
          {successMessage}
        </div>
      )}

      {createOpen && (
        <section aria-labelledby="create-staff-heading" className="panel space-y-4 p-5">
          <h2 id="create-staff-heading" className="text-xl">
            Tambah akun staf baru
          </h2>

          <form onSubmit={handleCreateStaff} noValidate className="max-w-md space-y-4">
            {createError && !Object.keys(createFieldErrors).length && <ErrorAlert error={createError} />}

            <div>
              <label htmlFor="staff-name" className="field-label">
                Nama lengkap staf (wajib)
              </label>
              <input
                id="staff-name"
                name="name"
                type="text"
                className="field"
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="Contoh: Sari"
                aria-invalid={Boolean(createFieldErrors.name)}
                aria-describedby="staff-name-error"
              />
              <FieldError id="staff-name-error" error={createError} name="name" />
            </div>

            <div>
              <label htmlFor="staff-username" className="field-label">
                Username login (wajib)
              </label>
              <input
                id="staff-username"
                name="username"
                type="text"
                className="field"
                value={staffUsername}
                onChange={(e) => setStaffUsername(e.target.value)}
                placeholder="Contoh: sari"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-invalid={Boolean(createFieldErrors.username)}
                aria-describedby="staff-username-help staff-username-error"
              />
              <p id="staff-username-help" className="mt-1 text-sm text-muted">
                Huruf kecil, angka, titik, garis bawah, atau strip (3-32 karakter).
              </p>
              <FieldError id="staff-username-error" error={createError} name="username" />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label htmlFor="staff-password" className="field-label mb-0">
                  Password awal (wajib)
                </label>
                <button
                  type="button"
                  aria-pressed={showStaffPassword}
                  onClick={() => setShowStaffPassword((prev) => !prev)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-input px-2 text-sm font-medium text-accent hover:bg-accent-wash"
                >
                  {showStaffPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                  <span>{showStaffPassword ? 'Sembunyikan' : 'Lihat'}</span>
                </button>
              </div>
              <input
                id="staff-password"
                name="password"
                type={showStaffPassword ? 'text' : 'password'}
                className="field"
                value={staffPassword}
                onChange={(e) => setStaffPassword(e.target.value)}
                autoComplete="new-password"
                aria-invalid={Boolean(createFieldErrors.password)}
                aria-describedby="staff-password-help staff-password-error"
              />
              <p id="staff-password-help" className="mt-1 text-sm text-muted">
                Minimal 8 karakter.
              </p>
              <FieldError id="staff-password-error" error={createError} name="password" />
            </div>

            <div>
              <label htmlFor="staff-confirm-password" className="field-label">
                Ulangi password (wajib)
              </label>
              <input
                id="staff-confirm-password"
                name="confirmPassword"
                type={showStaffPassword ? 'text' : 'password'}
                className="field"
                value={staffConfirmPassword}
                onChange={(e) => setStaffConfirmPassword(e.target.value)}
                autoComplete="new-password"
                aria-invalid={Boolean(createFieldErrors.confirmPassword)}
                aria-describedby="staff-confirm-password-error"
              />
              <FieldError id="staff-confirm-password-error" error={createError} name="confirmPassword" />
            </div>

            <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row">
              <button
                type="button"
                disabled={creating}
                onClick={() => setCreateOpen(false)}
                className="key key-quiet w-full sm:w-auto"
              >
                Batal
              </button>
              <button type="submit" disabled={creating} className="key key-primary w-full sm:w-auto">
                {creating ? 'Menyimpan...' : 'Buat akun staf'}
              </button>
            </div>
          </form>
        </section>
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
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openPasswordForm(account)}
                        className="key key-quiet"
                      >
                        Ganti password
                      </button>
                      {account.role !== 'OWNER' && (
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError(null);
                            setSuccessMessage(null);
                            setDeleteTarget(account);
                          }}
                          className="key key-quiet key-danger"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Hapus akun staf ${deleteTarget?.name ?? ''}?`}
        confirmLabel="Ya, hapus akun"
        danger
        busy={deleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError(null);
        }}
      >
        <p>
          Akun dengan username <strong>{deleteTarget?.username}</strong> akan dihapus permanen.
        </p>
        <p className="text-sm text-muted">
          Catatan: akun staf yang sudah memiliki riwayat nota, pembayaran, atau log aktivitas tidak dapat dihapus.
        </p>
      </ConfirmDialog>
    </section>
  );
}
