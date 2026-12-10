import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '../api/client.js';
import CustomerForm from '../components/CustomerForm.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import FieldError from '../components/FieldError.jsx';
import { IconCheck, IconCopy, IconPlus } from '../components/Icons.jsx';
import Loading from '../components/Loading.jsx';
import OrderItemsEditor from '../components/OrderItemsEditor.jsx';
import Rupiah from '../components/Rupiah.jsx';
import WaButton from '../components/WaButton.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useOptions } from '../hooks/useOptions.js';
import {
  buildOrderCreatedWaMessage,
  buildTrackingUrl,
  formatDate,
  formatQuantity,
  HANDOVER_LABELS,
  PAYMENT_TYPE_LABELS,
  unwrapList,
  unwrapOrder,
} from '../lib/format.js';

function parseQty(raw) {
  const num = Number(String(raw ?? '').replace(',', '.'));
  return Number.isFinite(num) ? num : 0;
}

export default function NewOrderPage() {
  const [searchParams] = useSearchParams();
  const initialCustomerId = searchParams.get('customerId');

  const { options, labels } = useOptions();
  const {
    data: servicesData,
    loading: servicesLoading,
    error: servicesError,
    reload: reloadServices,
  } = useFetch('/services', { active: 'true' });

  const services = unwrapList(servicesData, 'services');

  const [customerQuery, setCustomerQuery] = useState('');
  const [customerResults, setCustomerResults] = useState([]);
  const [searchingCustomers, setSearchingCustomers] = useState(false);
  const [customerSearchError, setCustomerSearchError] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showNewCustomer, setShowNewCustomer] = useState(false);

  const [items, setItems] = useState([{ serviceId: '', quantity: '1' }]);
  const [handoverMethod, setHandoverMethod] = useState('AMBIL');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!initialCustomerId) return;
    let active = true;
    api(`/customers/${initialCustomerId}`)
      .then((res) => {
        if (!active) return;
        const customer = res?.customer ?? res?.data ?? res;
        if (customer?.id) setSelectedCustomer(customer);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialCustomerId]);

  useEffect(() => {
    if (selectedCustomer) return;
    let active = true;
    const timer = setTimeout(async () => {
      setSearchingCustomers(true);
      try {
        const res = await api('/customers', {
          query: { q: customerQuery.trim() || undefined, page: 1, pageSize: 6 },
        });
        if (!active) return;
        setCustomerResults(unwrapList(res, 'customers'));
        setCustomerSearchError(null);
      } catch (err) {
        if (active) setCustomerSearchError(err);
      } finally {
        if (active) setSearchingCustomers(false);
      }
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [customerQuery, selectedCustomer]);

  const serviceMap = new Map(services.map((s) => [String(s.id), s]));
  const estimatedTotal = items.reduce((sum, row) => {
    const svc = serviceMap.get(String(row.serviceId));
    const qty = parseQty(row.quantity);
    if (!svc || qty <= 0) return sum;
    return sum + Math.round(svc.price * qty);
  }, 0);

  const handoverChoices = options?.handoverMethods?.length
    ? options.handoverMethods
    : [
        { value: 'AMBIL', label: 'Ambil sendiri' },
        { value: 'ANTAR', label: 'Diantar' },
      ];

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    const payload = {
      customerId: selectedCustomer ? Number(selectedCustomer.id) : undefined,
      handoverMethod,
      items: items.map((row) => ({
        serviceId: row.serviceId ? Number(row.serviceId) : undefined,
        quantity: parseQty(row.quantity),
      })),
    };

    try {
      const res = await api('/orders', { method: 'POST', body: payload });
      const saved = unwrapOrder(res);
      setCreatedOrder({
        ...saved,
        customer: saved.customer ?? selectedCustomer,
      });
    } catch (err) {
      setSubmitError(err);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyLink() {
    if (!createdOrder?.trackingToken) return;
    try {
      await navigator.clipboard.writeText(buildTrackingUrl(createdOrder.trackingToken));
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  }

  function handleResetForNew() {
    setCreatedOrder(null);
    setSelectedCustomer(null);
    setCustomerQuery('');
    setItems([{ serviceId: '', quantity: '1' }]);
    setHandoverMethod('AMBIL');
    setSubmitError(null);
    setCopied(false);
  }

  if (createdOrder) {
    const trackingUrl = buildTrackingUrl(createdOrder.trackingToken);
    return (
      <section className="mx-auto max-w-2xl space-y-6">
        <div role="status" className="rounded-card border border-success bg-success-wash p-5 text-success-ink">
          <div className="flex items-center gap-2.5">
            <IconCheck size={24} />
            <h1 className="text-2xl text-success-ink">Nota #{createdOrder.id} tersimpan</h1>
          </div>
          <p className="mt-2">
            Total akhir dihitung server dan tautan nota digital sudah siap dikirim ke pelanggan lewat WA.
          </p>
        </div>

        <div className="panel divide-y divide-rule">
          <dl className="grid gap-3 p-5 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-muted">Pelanggan</dt>
              <dd className="font-display text-lg font-semibold text-ink">{createdOrder.customer?.name}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Metode serah</dt>
              <dd className="text-ink">
                {labels.handoverMethod[createdOrder.handoverMethod] ?? HANDOVER_LABELS[createdOrder.handoverMethod]}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Estimasi selesai</dt>
              <dd className="text-ink">{formatDate(createdOrder.estimatedDoneAt)}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Total akhir</dt>
              <dd className="font-display text-2xl font-semibold text-accent">
                <Rupiah amount={createdOrder.total} />
              </dd>
            </div>
          </dl>

          <div className="p-5">
            <h2 className="mb-3 text-lg">Rincian item</h2>
            <ul className="divide-y divide-rule">
              {(createdOrder.items ?? []).map((item, idx) => (
                <li key={item.id ?? idx} className="flex items-baseline justify-between gap-3 py-2">
                  <div>
                    <p className="font-medium text-ink">{item.serviceName}</p>
                    <p className="text-sm text-muted num">
                      {formatQuantity(item.quantity, item.unit)} x <Rupiah amount={item.unitPrice} />
                    </p>
                  </div>
                  <p className="font-display font-semibold text-ink">
                    <Rupiah amount={item.subtotal} />
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 p-5">
            <p className="text-sm text-muted">Tautan nota digital pelanggan</p>
            <p className="break-all rounded-input border border-rule bg-paper-2 px-3 py-2 text-sm text-ink">
              {trackingUrl}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <WaButton
                phone={createdOrder.customer?.phone}
                message={buildOrderCreatedWaMessage(createdOrder)}
                label="Kirim WA ke pelanggan"
                primary
                className="w-full sm:w-auto"
              />
              <button type="button" onClick={handleCopyLink} className="key key-quiet w-full sm:w-auto">
                <IconCopy size={18} />
                <span>{copied ? 'Tautan tersalin' : 'Salin tautan'}</span>
              </button>
              <Link to={`/nota/${createdOrder.id}`} className="key key-quiet w-full sm:w-auto">
                Lihat detail nota
              </Link>
              <button type="button" onClick={handleResetForNew} className="key key-quiet w-full sm:w-auto">
                Buat nota lagi
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link to="/nota" className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
          Kembali ke daftar nota
        </Link>
        <h1>Buat nota baru</h1>
        <p className="mt-1 text-ink-2">Pilih pelanggan, masukkan item cucian, lalu pilih metode serah terima.</p>
      </div>

      {servicesError && <ErrorAlert error={servicesError} onRetry={reloadServices} />}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {submitError && !Object.keys(submitError.fields ?? {}).length && <ErrorAlert error={submitError} />}

        <section aria-labelledby="section-customer" className="panel space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="section-customer" className="text-xl">
              1. Pelanggan
            </h2>
            {!selectedCustomer && (
              <button
                type="button"
                aria-expanded={showNewCustomer}
                onClick={() => setShowNewCustomer((prev) => !prev)}
                className="key key-quiet"
              >
                <IconPlus size={18} />
                <span>{showNewCustomer ? 'Tutup daftar baru' : 'Pelanggan baru'}</span>
              </button>
            )}
          </div>

          <FieldError id="order-customer-error" error={submitError} name="customerId" />

          {selectedCustomer ? (
            <div className="flex flex-wrap items-start justify-between gap-3 rounded-input border border-accent bg-accent-wash p-4">
              <div className="space-y-1">
                <p className="font-display text-lg font-semibold text-accent">{selectedCustomer.name}</p>
                <p className="text-sm text-ink num">{selectedCustomer.phone}</p>
                <p className="text-sm text-ink-2">
                  Tipe bayar: {labels.paymentType[selectedCustomer.paymentType] ?? PAYMENT_TYPE_LABELS[selectedCustomer.paymentType]}
                </p>
                <p className="text-sm text-ink-2">
                  Alamat: {selectedCustomer.address || 'Belum diisi'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedCustomer(null);
                  setShowNewCustomer(false);
                }}
                className="key key-quiet"
              >
                Ganti pelanggan
              </button>
            </div>
          ) : showNewCustomer ? (
            <div className="rounded-input border border-rule-2 bg-paper-2 p-4">
              <p className="mb-3 font-display font-semibold text-ink">Daftarkan pelanggan baru</p>
              <CustomerForm
                paymentTypes={options?.paymentTypes ?? []}
                submitLabel="Simpan & pilih pelanggan"
                onCancel={() => setShowNewCustomer(false)}
                onSaved={(saved) => {
                  setSelectedCustomer(saved);
                  setShowNewCustomer(false);
                }}
                onPickExisting={(existing) => {
                  setSelectedCustomer(existing);
                  setShowNewCustomer(false);
                }}
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label htmlFor="order-customer-search" className="field-label">
                  Cari nama atau nomor WA pelanggan
                </label>
                <input
                  id="order-customer-search"
                  type="search"
                  className="field"
                  value={customerQuery}
                  onChange={(e) => setCustomerQuery(e.target.value)}
                  placeholder="Ketik sebagian nama atau nomor WA"
                  autoCorrect="off"
                  spellCheck={false}
                />
              </div>

              {customerSearchError && <ErrorAlert error={customerSearchError} />}

              {searchingCustomers ? (
                <Loading text="Mencari pelanggan..." />
              ) : customerResults.length === 0 ? (
                <div className="rounded-input border border-dashed border-rule-2 p-4 text-center text-ink-2">
                  <p>Pelanggan tidak ditemukan.</p>
                  <button
                    type="button"
                    onClick={() => setShowNewCustomer(true)}
                    className="key key-quiet mt-3"
                  >
                    Daftarkan pelanggan baru
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-rule rounded-input border border-rule-2 bg-key-face">
                  {customerResults.map((customer) => (
                    <li key={customer.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedCustomer(customer)}
                        className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-paper-2"
                      >
                        <div className="min-w-0">
                          <p className="font-display font-semibold text-ink">{customer.name}</p>
                          <p className="text-sm text-ink-2 num">{customer.phone}</p>
                        </div>
                        <span className="shrink-0 rounded-input border border-rule-2 bg-paper-2 px-2.5 py-0.5 font-display text-sm text-ink-2">
                          {labels.paymentType[customer.paymentType] ?? PAYMENT_TYPE_LABELS[customer.paymentType]}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>

        <section aria-labelledby="section-items" className="panel space-y-4 p-5">
          <h2 id="section-items" className="text-xl">
            2. Item cucian
          </h2>
          {servicesLoading && !services.length ? (
            <Loading text="Memuat daftar layanan aktif..." />
          ) : (
            <OrderItemsEditor
              items={items}
              services={services}
              onChange={setItems}
              error={submitError}
              idPrefix="new-order-item"
            />
          )}
        </section>

        <section aria-labelledby="section-handover" className="panel space-y-4 p-5">
          <h2 id="section-handover" className="text-xl">
            3. Metode serah terima
          </h2>
          <fieldset className="space-y-2 border-0 p-0">
            <legend className="visually-hidden">Pilih metode serah terima</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {handoverChoices.map((opt) => {
                const checked = handoverMethod === opt.value;
                return (
                  <label
                    key={opt.value}
                    className={`flex min-h-13 items-center gap-3 rounded-input border px-4 py-3 font-display font-medium ${
                      checked ? 'border-accent bg-accent-wash text-accent' : 'border-rule-2 bg-key-face text-ink'
                    }`}
                  >
                    <input
                      type="radio"
                      name="handoverMethod"
                      value={opt.value}
                      checked={checked}
                      onChange={() => setHandoverMethod(opt.value)}
                      className="size-5 shrink-0"
                    />
                    <span>{opt.label}</span>
                  </label>
                );
              })}
            </div>
            <FieldError id="handover-error" error={submitError} name="handoverMethod" />
          </fieldset>

          {handoverMethod === 'ANTAR' && selectedCustomer && !selectedCustomer.address && (
            <div className="rounded-input border border-warn bg-warn-wash p-3.5 text-sm text-warn-ink">
              <p className="font-medium">
                Pelanggan ini belum punya alamat tersimpan. Pengantaran membutuhkan alamat pelanggan.
              </p>
              <Link
                to={`/pelanggan/${selectedCustomer.id}`}
                className="mt-2 inline-flex min-h-11 items-center font-display font-semibold text-accent underline"
              >
                Lengkapi alamat di halaman pelanggan
              </Link>
            </div>
          )}
        </section>

        <section className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-muted">Perkiraan total (dihitung ulang di server)</p>
            <p className="font-display text-2xl font-semibold text-ink">
              <Rupiah amount={estimatedTotal} />
            </p>
          </div>
          <button
            type="submit"
            disabled={submitting || servicesLoading}
            className="key key-primary w-full sm:w-auto"
          >
            {submitting ? 'Menyimpan nota...' : 'Simpan nota'}
          </button>
        </section>
      </form>
    </section>
  );
}
