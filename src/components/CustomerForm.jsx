import { useId, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import ErrorAlert from './ErrorAlert.jsx';
import FieldError from './FieldError.jsx';

export default function CustomerForm({
  initial = null,
  paymentTypes = [],
  submitLabel = 'Simpan pelanggan',
  onSaved,
  onCancel,
  onPickExisting,
}) {
  const isEdit = Boolean(initial?.id);
  const idPrefix = useId();
  const [name, setName] = useState(initial?.name ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [address, setAddress] = useState(initial?.address ?? '');
  const [paymentType, setPaymentType] = useState(initial?.paymentType ?? paymentTypes[0]?.value ?? 'LANGSUNG');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const choices = paymentTypes.length
    ? paymentTypes
    : [
        { value: 'LANGSUNG', label: 'Langsung' },
        { value: 'BULANAN', label: 'Bulanan' },
      ];

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const body = {
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim() || null,
      paymentType,
    };

    try {
      const res = isEdit
        ? await api(`/customers/${initial.id}`, { method: 'PATCH', body })
        : await api('/customers', { method: 'POST', body });
      const saved = res?.customer ?? res?.data ?? res;
      onSaved?.(saved);
    } catch (err) {
      setError(err);
      const first = ['name', 'phone', 'address', 'paymentType'].find((f) => err.fields?.[f]);
      if (first) requestAnimationFrame(() => document.getElementById(`${idPrefix}-${first}`)?.focus());
    } finally {
      setSubmitting(false);
    }
  }

  const fieldErrors = error?.fields ?? {};
  const existingCustomer =
    error?.code === 'PHONE_TAKEN'
      ? (error.extra?.customer ??
        error.extra?.existingCustomer ??
        (error.extra?.customerId ? { id: error.extra.customerId, name: error.extra.customerName } : null))
      : null;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && error.code === 'PHONE_TAKEN' ? (
        <div role="alert" className="space-y-3 rounded-input border border-error bg-error-wash p-4 text-error">
          <p className="font-medium">
            {error.message || 'Nomor WA ini sudah terdaftar.'}
            {existingCustomer?.name ? ` (${existingCustomer.name})` : ''}
          </p>
          <div className="flex flex-wrap gap-2">
            {existingCustomer && onPickExisting && (
              <button
                type="button"
                onClick={() => onPickExisting(existingCustomer)}
                className="key key-primary key-quiet"
              >
                Pakai pelanggan ini
              </button>
            )}
            {existingCustomer?.id && (
              <Link to={`/pelanggan/${existingCustomer.id}`} className="key key-quiet">
                Lihat data {existingCustomer.name ?? `#${existingCustomer.id}`}
              </Link>
            )}
          </div>
        </div>
      ) : (
        error && !Object.keys(fieldErrors).length && <ErrorAlert error={error} />
      )}

      <div>
        <label htmlFor={`${idPrefix}-name`} className="field-label">
          Nama pelanggan (wajib)
        </label>
        <input
          id={`${idPrefix}-name`}
          name="name"
          type="text"
          className="field"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          placeholder="Nama lengkap atau panggilan"
          required
          aria-invalid={Boolean(fieldErrors.name)}
          aria-describedby={`${idPrefix}-name-error`}
        />
        <FieldError id={`${idPrefix}-name-error`} error={error} name="name" />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-phone`} className="field-label">
          Nomor WA (wajib)
        </label>
        <input
          id={`${idPrefix}-phone`}
          name="phone"
          type="tel"
          inputMode="tel"
          className="field"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          autoComplete="tel"
          placeholder="081234567890"
          required
          aria-invalid={Boolean(fieldErrors.phone)}
          aria-describedby={`${idPrefix}-phone-help ${idPrefix}-phone-error`}
        />
        <p id={`${idPrefix}-phone-help`} className="mt-1 text-sm text-muted">
          Boleh diawali 08 atau 628, sistem akan merapikannya otomatis.
        </p>
        <FieldError id={`${idPrefix}-phone-error`} error={error} name="phone" />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-address`} className="field-label">
          Alamat (opsional)
        </label>
        <textarea
          id={`${idPrefix}-address`}
          name="address"
          className="field"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          autoComplete="street-address"
          placeholder="Jalan, nomor rumah, atau patokan"
          aria-invalid={Boolean(fieldErrors.address)}
          aria-describedby={`${idPrefix}-address-help ${idPrefix}-address-error`}
        />
        <p id={`${idPrefix}-address-help`} className="mt-1 text-sm text-muted">
          Diperlukan jika cucian akan diantar staf.
        </p>
        <FieldError id={`${idPrefix}-address-error`} error={error} name="address" />
      </div>

      <fieldset className="space-y-2 border-0 p-0">
        <legend className="field-label">Tipe bayar (wajib)</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {choices.map((opt) => {
            const checked = paymentType === opt.value;
            return (
              <label
                key={opt.value}
                className={`flex min-h-12 items-center gap-3 rounded-input border px-3.5 py-2.5 font-display font-medium ${
                  checked ? 'border-accent bg-accent-wash text-accent' : 'border-rule-2 bg-key-face text-ink'
                }`}
              >
                <input
                  type="radio"
                  name={`${idPrefix}-paymentType`}
                  value={opt.value}
                  checked={checked}
                  onChange={() => setPaymentType(opt.value)}
                  className="size-5 shrink-0"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>
        <FieldError id={`${idPrefix}-paymentType-error`} error={error} name="paymentType" />
      </fieldset>

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <button type="button" disabled={submitting} onClick={onCancel} className="key key-quiet w-full sm:w-auto">
            Batal
          </button>
        )}
        <button type="submit" disabled={submitting} className="key key-primary w-full sm:w-auto">
          {submitting ? 'Menyimpan...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
