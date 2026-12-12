import { useId, useState } from 'react';
import { api } from '../api/client.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import FieldError from '../components/FieldError.jsx';
import { IconPlus } from '../components/Icons.jsx';
import Loading from '../components/Loading.jsx';
import Rupiah from '../components/Rupiah.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useOptions } from '../hooks/useOptions.js';
import { UNIT_LABELS, unwrapList } from '../lib/format.js';

function ServiceForm({ initial = null, units = [], onSaved, onCancel }) {
  const isEdit = Boolean(initial?.id);
  const idPrefix = useId();
  const [name, setName] = useState(initial?.name ?? '');
  const [unit, setUnit] = useState(initial?.unit ?? units[0]?.value ?? 'KG');
  const [price, setPrice] = useState(initial?.price !== undefined ? String(initial.price) : '');
  const [needsWash, setNeedsWash] = useState(initial?.needsWash ?? true);
  const [needsIron, setNeedsIron] = useState(initial?.needsIron ?? true);
  const [needsPacking, setNeedsPacking] = useState(initial?.needsPacking ?? false);
  const [active, setActive] = useState(initial?.active ?? true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const unitChoices = units.length
    ? units
    : [
        { value: 'KG', label: 'Kilogram (kg)' },
        { value: 'PCS', label: 'Satuan (pcs)' },
      ];

  async function handleSubmit(e) {
    e.preventDefault();
    if (!needsWash && !needsIron) {
      setError({
        message: 'Pilih minimal satu tahap pengerjaan.',
        fields: { needsWash: 'Centang minimal salah satu: perlu cuci atau perlu setrika.' },
      });
      return;
    }

    setSubmitting(true);
    setError(null);
    const numericPrice = Number(String(price).replace(/\D/g, ''));
    const body = {
      name: name.trim(),
      unit,
      price: price.trim() === '' ? 0 : numericPrice,
      needsWash,
      needsIron,
      // Ironed laundry is packed while ironing, so packing only applies without ironing.
      needsPacking: !needsIron && needsPacking,
      ...(isEdit ? { active } : {}),
    };

    try {
      if (isEdit) {
        await api(`/services/${initial.id}`, { method: 'PATCH', body });
      } else {
        await api('/services', { method: 'POST', body });
      }
      onSaved?.();
    } catch (err) {
      setError(err);
      const first = ['name', 'unit', 'price', 'needsWash', 'needsIron'].find((f) => err.fields?.[f]);
      if (first) requestAnimationFrame(() => document.getElementById(`${idPrefix}-${first}`)?.focus());
    } finally {
      setSubmitting(false);
    }
  }

  const fieldErrors = error?.fields ?? {};

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && !Object.keys(fieldErrors).length && <ErrorAlert error={error} />}

      <div>
        <label htmlFor={`${idPrefix}-name`} className="field-label">
          Nama layanan (wajib)
        </label>
        <input
          id={`${idPrefix}-name`}
          name="name"
          type="text"
          className="field"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Contoh: Cuci + Setrika"
          required
          aria-invalid={Boolean(fieldErrors.name)}
          aria-describedby={`${idPrefix}-name-error`}
        />
        <FieldError id={`${idPrefix}-name-error`} error={error} name="name" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset className="space-y-2 border-0 p-0">
          <legend className="field-label">Satuan (wajib)</legend>
          <div className="grid grid-cols-2 gap-2">
            {unitChoices.map((opt) => {
              const checked = unit === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex min-h-12 items-center gap-2.5 rounded-input border px-3 py-2 font-display font-medium ${
                    checked ? 'border-accent bg-accent-wash text-accent' : 'border-rule-2 bg-key-face text-ink'
                  }`}
                >
                  <input
                    id={checked ? `${idPrefix}-unit` : undefined}
                    type="radio"
                    name={`${idPrefix}-unit`}
                    value={opt.value}
                    checked={checked}
                    onChange={() => setUnit(opt.value)}
                    className="size-5 shrink-0"
                  />
                  <span>{opt.label}</span>
                </label>
              );
            })}
          </div>
          <FieldError id={`${idPrefix}-unit-error`} error={error} name="unit" />
        </fieldset>

        <div>
          <label htmlFor={`${idPrefix}-price`} className="field-label">
            Harga per satuan dalam rupiah (wajib)
          </label>
          <input
            id={`${idPrefix}-price`}
            name="price"
            type="text"
            inputMode="numeric"
            className="field num"
            value={price}
            onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ''))}
            placeholder="8000"
            required
            aria-invalid={Boolean(fieldErrors.price)}
            aria-describedby={`${idPrefix}-price-help ${idPrefix}-price-error`}
          />
          <p id={`${idPrefix}-price-help`} className="mt-1 text-sm text-muted">
            Perubahan harga tidak mengubah nota lama yang sudah dibuat.
          </p>
          <FieldError id={`${idPrefix}-price-error`} error={error} name="price" />
        </div>
      </div>

      <fieldset className="space-y-2 border-0 p-0">
        <legend className="field-label">Tahap yang dilewati (minimal satu)</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <label
            htmlFor={`${idPrefix}-needsWash`}
            className={`flex min-h-12 items-center gap-3 rounded-input border px-3.5 py-2.5 font-display font-medium ${
              needsWash ? 'border-accent bg-accent-wash text-accent' : 'border-rule-2 bg-key-face text-ink'
            }`}
          >
            <input
              id={`${idPrefix}-needsWash`}
              type="checkbox"
              checked={needsWash}
              onChange={(e) => setNeedsWash(e.target.checked)}
              className="size-5 shrink-0"
            />
            <span>Perlu dicuci</span>
          </label>
          <label
            htmlFor={`${idPrefix}-needsIron`}
            className={`flex min-h-12 items-center gap-3 rounded-input border px-3.5 py-2.5 font-display font-medium ${
              needsIron ? 'border-accent bg-accent-wash text-accent' : 'border-rule-2 bg-key-face text-ink'
            }`}
          >
            <input
              id={`${idPrefix}-needsIron`}
              type="checkbox"
              checked={needsIron}
              onChange={(e) => setNeedsIron(e.target.checked)}
              className="size-5 shrink-0"
            />
            <span>Perlu disetrika</span>
          </label>
        </div>
        <label
          htmlFor={`${idPrefix}-needsPacking`}
          className={`flex min-h-12 items-center gap-3 rounded-input border px-3.5 py-2.5 font-display font-medium ${
            needsIron
              ? 'border-rule bg-paper-2 text-muted'
              : needsPacking
                ? 'border-accent bg-accent-wash text-accent'
                : 'border-rule-2 bg-key-face text-ink'
          }`}
        >
          <input
            id={`${idPrefix}-needsPacking`}
            type="checkbox"
            checked={!needsIron && needsPacking}
            disabled={needsIron}
            onChange={(e) => setNeedsPacking(e.target.checked)}
            aria-describedby={`${idPrefix}-needsPacking-help`}
            className="size-5 shrink-0"
          />
          <span>Perlu dikemas tersendiri setelah dicuci</span>
        </label>
        <p id={`${idPrefix}-needsPacking-help`} className="text-sm text-muted">
          {needsIron
            ? 'Cucian yang disetrika langsung dikemas saat disetrika, jadi tidak perlu tahap packing.'
            : 'Contoh: karpet, sepatu, boneka. Nota akan melewati tahap Dikemas sebelum selesai.'}
        </p>
        <FieldError id={`${idPrefix}-needsWash-error`} error={error} name="needsWash" />
        <FieldError id={`${idPrefix}-needsIron-error`} error={error} name="needsIron" />
      </fieldset>

      {isEdit && (
        <label
          htmlFor={`${idPrefix}-active`}
          className="flex min-h-12 items-center gap-3 rounded-input border border-rule-2 bg-paper-2 px-3.5 py-2.5 font-display font-medium text-ink"
        >
          <input
            id={`${idPrefix}-active`}
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="size-5 shrink-0"
          />
          <span>Layanan aktif (muncul di formulir buat nota)</span>
        </label>
      )}

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <button type="button" disabled={submitting} onClick={onCancel} className="key key-quiet w-full sm:w-auto">
          Batal
        </button>
        <button type="submit" disabled={submitting} className="key key-primary w-full sm:w-auto">
          {submitting ? 'Menyimpan...' : isEdit ? 'Simpan perubahan' : 'Tambah layanan'}
        </button>
      </div>
    </form>
  );
}

export default function ServicesPage() {
  const { options, labels } = useOptions();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formState, setFormState] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const activeQuery = statusFilter === 'active' ? 'true' : statusFilter === 'inactive' ? 'false' : undefined;
  const { data, loading, error, reload } = useFetch('/services', { active: activeQuery });
  const allServices = unwrapList(data, 'services');

  const services = search.trim()
    ? allServices.filter((s) => s.name.toLowerCase().includes(search.trim().toLowerCase()))
    : allServices;

  async function handleToggleActive(service) {
    setTogglingId(service.id);
    setActionError(null);
    try {
      await api(`/services/${service.id}`, {
        method: 'PATCH',
        body: { active: !service.active },
      });
      await reload({ silent: true });
    } catch (err) {
      setActionError(err);
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await api(`/services/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      await reload({ silent: true });
    } catch (err) {
      setDeleteError(err);
    } finally {
      setDeleteBusy(false);
    }
  }

  async function handleDeactivateInstead() {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await api(`/services/${deleteTarget.id}`, { method: 'PATCH', body: { active: false } });
      setDeleteTarget(null);
      await reload({ silent: true });
    } catch (err) {
      setDeleteError(err);
    } finally {
      setDeleteBusy(false);
    }
  }

  const isInUseError = deleteError?.code === 'SERVICE_IN_USE' || deleteError?.code === 'IN_USE' || deleteError?.status === 409;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1>Daftar layanan dan harga</h1>
          <p className="mt-1 text-ink-2">Kelola jenis layanan, satuan, harga, dan rute pengerjaan cucian.</p>
        </div>
        <button
          type="button"
          onClick={() => setFormState(formState?.mode === 'create' ? null : { mode: 'create', service: null })}
          className="key key-primary w-full sm:w-auto"
        >
          <IconPlus size={20} />
          <span>{formState?.mode === 'create' ? 'Tutup formulir' : 'Tambah layanan'}</span>
        </button>
      </div>

      {formState && (
        <section aria-labelledby="service-form-heading" className="panel p-5">
          <h2 id="service-form-heading" className="mb-4 text-xl">
            {formState.mode === 'edit' ? `Ubah layanan: ${formState.service.name}` : 'Tambah layanan baru'}
          </h2>
          <ServiceForm
            key={formState.service?.id ?? 'new'}
            initial={formState.service}
            units={options?.units ?? []}
            onCancel={() => setFormState(null)}
            onSaved={() => {
              setFormState(null);
              reload();
            }}
          />
        </section>
      )}

      <search>
        <div className="panel grid gap-3 p-4 sm:grid-cols-[1fr_auto]">
          <div>
            <label htmlFor="service-search" className="field-label">
              Cari nama layanan
            </label>
            <input
              id="service-search"
              type="search"
              className="field field-compact"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Contoh: karpet, bedcover, setrika"
              autoCorrect="off"
              spellCheck={false}
            />
          </div>
          <div>
            <label htmlFor="service-status-filter" className="field-label">
              Status layanan
            </label>
            <select
              id="service-status-filter"
              className="field field-compact"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">Semua</option>
              <option value="active">Aktif saja</option>
              <option value="inactive">Nonaktif saja</option>
            </select>
          </div>
        </div>
      </search>

      {actionError && <ErrorAlert error={actionError} />}
      {error && <ErrorAlert error={error} onRetry={reload} />}

      {loading && !data ? (
        <Loading text="Memuat daftar layanan..." />
      ) : services.length === 0 ? (
        <EmptyState
          title="Belum ada layanan yang cocok"
          action={
            search || statusFilter !== 'all' ? (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                }}
                className="key key-quiet"
              >
                Tampilkan semua layanan
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setFormState({ mode: 'create', service: null })}
                className="key key-primary"
              >
                Tambah layanan pertama
              </button>
            )
          }
        >
          Tambahkan jenis layanan laundry agar dapat dipilih pada formulir nota.
        </EmptyState>
      ) : (
        <div className="panel overflow-hidden">
          <table className="data-table data-table-responsive">
            <thead>
              <tr>
                <th>Layanan</th>
                <th>Harga</th>
                <th>Cuci</th>
                <th>Setrika</th>
                <th>Packing</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {services.map((service) => (
                <tr key={service.id}>
                  <td data-primary="true" data-label="Layanan">
                    <span className="font-display text-lg font-semibold text-ink">{service.name}</span>
                  </td>
                  <td data-label="Harga" className="font-display font-semibold text-ink">
                    <Rupiah amount={service.price} />
                    <span className="text-sm font-normal text-muted">
                      /{labels.unit[service.unit] ?? UNIT_LABELS[service.unit] ?? service.unit}
                    </span>
                  </td>
                  <td data-label="Perlu cuci">{service.needsWash ? 'Ya' : 'Tidak'}</td>
                  <td data-label="Perlu setrika">{service.needsIron ? 'Ya' : 'Tidak'}</td>
                  <td data-label="Perlu packing">{service.needsPacking && !service.needsIron ? 'Ya' : 'Tidak'}</td>
                  <td data-label="Status">
                    <span
                      className={`inline-flex rounded-input border px-2.5 py-0.5 font-display text-sm font-medium ${
                        service.active
                          ? 'border-success bg-success-wash text-success-ink'
                          : 'border-rule-2 bg-paper-2 text-muted'
                      }`}
                    >
                      {service.active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td data-actions="true" data-label="Aksi">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setFormState({ mode: 'edit', service })}
                        className="key key-quiet"
                      >
                        Ubah
                      </button>
                      <button
                        type="button"
                        disabled={togglingId === service.id}
                        onClick={() => handleToggleActive(service)}
                        className="key key-quiet"
                      >
                        {service.active ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteTarget(service);
                        }}
                        className="key key-danger key-quiet"
                      >
                        Hapus
                      </button>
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
        title={deleteTarget ? `Hapus layanan "${deleteTarget.name}"?` : 'Hapus layanan?'}
        confirmLabel="Ya, hapus"
        danger
        busy={deleteBusy}
        error={isInUseError ? null : deleteError}
        onConfirm={handleDeleteConfirm}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError(null);
        }}
      >
        <p>Layanan yang belum pernah dipakai di nota bisa dihapus permanen.</p>
        {isInUseError && (
          <div role="alert" className="space-y-3 rounded-input border border-warn bg-warn-wash p-4 text-warn-ink">
            <p className="font-medium">
              {deleteError?.message || 'Layanan ini sudah dipakai di nota.'} Nonaktifkan saja agar tidak bisa dipilih pada nota baru.
            </p>
            {deleteTarget?.active && (
              <button
                type="button"
                disabled={deleteBusy}
                onClick={handleDeactivateInstead}
                className="key key-primary key-quiet"
              >
                {deleteBusy ? 'Menonaktifkan...' : 'Nonaktifkan layanan ini'}
              </button>
            )}
          </div>
        )}
      </ConfirmDialog>
    </section>
  );
}
