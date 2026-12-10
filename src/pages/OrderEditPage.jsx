import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import ErrorAlert from '../components/ErrorAlert.jsx';
import FieldError from '../components/FieldError.jsx';
import Loading from '../components/Loading.jsx';
import OrderItemsEditor from '../components/OrderItemsEditor.jsx';
import Rupiah from '../components/Rupiah.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useOptions } from '../hooks/useOptions.js';
import { unwrapList, unwrapOrder } from '../lib/format.js';

function parseQty(raw) {
  const num = Number(String(raw ?? '').replace(',', '.'));
  return Number.isFinite(num) ? num : 0;
}

export default function OrderEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { options } = useOptions();
  const { data: orderData, loading: orderLoading, error: orderError, reload: reloadOrder } = useFetch(`/orders/${id}`);
  const {
    data: servicesData,
    loading: servicesLoading,
    error: servicesError,
    reload: reloadServices,
  } = useFetch('/services', { active: 'true' });

  const order = unwrapOrder(orderData);
  const activeServices = unwrapList(servicesData, 'services');

  const [items, setItems] = useState([]);
  const [handoverMethod, setHandoverMethod] = useState('AMBIL');
  const [initialized, setInitialized] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  useEffect(() => {
    if (!order || initialized) return;
    setItems(
      (order.items ?? []).map((item) => ({
        serviceId: String(item.serviceId),
        quantity: String(item.quantity),
      })),
    );
    setHandoverMethod(order.handoverMethod ?? 'AMBIL');
    setInitialized(true);
  }, [order, initialized]);

  if ((orderLoading && !orderData) || (servicesLoading && !servicesData)) {
    return <Loading text="Memuat data nota..." />;
  }

  if (orderError) {
    return (
      <section className="space-y-4">
        <Link to={`/nota/${id}`} className="inline-flex min-h-11 items-center text-accent hover:underline">
          Kembali ke detail nota
        </Link>
        <ErrorAlert error={orderError} onRetry={reloadOrder} />
      </section>
    );
  }

  if (!order) return null;

  const canEdit = (order.allowedActions ?? []).includes('EDIT_ITEMS');
  if (!canEdit) {
    return (
      <section className="panel mx-auto max-w-lg space-y-4 p-6">
        <h1 className="text-xl">Nota #{order.id} tidak bisa diubah</h1>
        <p className="text-ink-2">
          Isi nota hanya bisa diubah selama status masih Diterima.
        </p>
        <Link to={`/nota/${order.id}`} className="key key-quiet">
          Kembali ke detail nota
        </Link>
      </section>
    );
  }

  // Keep any archived service already attached to this order visible in the dropdown.
  const serviceList = [...activeServices];
  const existingIds = new Set(serviceList.map((s) => String(s.id)));
  for (const item of order.items ?? []) {
    if (!existingIds.has(String(item.serviceId))) {
      serviceList.push({
        id: item.serviceId,
        name: `${item.serviceName} (nonaktif)`,
        unit: item.unit,
        price: item.unitPrice,
      });
      existingIds.add(String(item.serviceId));
    }
  }

  const serviceMap = new Map(serviceList.map((s) => [String(s.id), s]));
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
    try {
      await api(`/orders/${order.id}`, {
        method: 'PATCH',
        body: {
          handoverMethod,
          items: items.map((row) => ({
            serviceId: row.serviceId ? Number(row.serviceId) : undefined,
            quantity: parseQty(row.quantity),
          })),
        },
      });
      navigate(`/nota/${order.id}`, { replace: true });
    } catch (err) {
      setSubmitError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link to={`/nota/${order.id}`} className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
          Kembali ke detail Nota #{order.id}
        </Link>
        <h1 className="num">Ubah Nota #{order.id}</h1>
        <p className="mt-1 text-ink-2">Pelanggan: {order.customer?.name ?? '-'}</p>
      </div>

      {servicesError && <ErrorAlert error={servicesError} onRetry={reloadServices} />}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {submitError && !Object.keys(submitError.fields ?? {}).length && <ErrorAlert error={submitError} />}

        <section aria-labelledby="edit-items-heading" className="panel space-y-4 p-5">
          <h2 id="edit-items-heading" className="text-xl">
            Item cucian
          </h2>
          <OrderItemsEditor
            items={items}
            services={serviceList}
            onChange={setItems}
            error={submitError}
            idPrefix="edit-order-item"
          />
        </section>

        <section aria-labelledby="edit-handover-heading" className="panel space-y-4 p-5">
          <h2 id="edit-handover-heading" className="text-xl">
            Metode serah terima
          </h2>
          <fieldset className="space-y-2 border-0 p-0">
            <legend className="visually-hidden">Metode serah terima</legend>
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
            <FieldError id="edit-handover-error" error={submitError} name="handoverMethod" />
          </fieldset>
        </section>

        <section className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-muted">Perkiraan total baru</p>
            <p className="font-display text-2xl font-semibold text-ink">
              <Rupiah amount={estimatedTotal} />
            </p>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Link to={`/nota/${order.id}`} className="key key-quiet w-full sm:w-auto">
              Batal
            </Link>
            <button type="submit" disabled={submitting} className="key key-primary w-full sm:w-auto">
              {submitting ? 'Menyimpan...' : 'Simpan perubahan'}
            </button>
          </div>
        </section>
      </form>
    </section>
  );
}
