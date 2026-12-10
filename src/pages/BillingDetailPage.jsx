import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { api } from '../api/client.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import Loading from '../components/Loading.jsx';
import Rupiah from '../components/Rupiah.jsx';
import { PaymentStatusBadge } from '../components/StatusBadge.jsx';
import WaButton from '../components/WaButton.jsx';
import { useFetch } from '../hooks/useFetch.js';
import {
  buildOverdueWaMessage,
  currentJakartaPeriod,
  formatDate,
  formatPeriodLabel,
  formatRupiah,
} from '../lib/format.js';

export default function BillingDetailPage() {
  const { customerId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const period = searchParams.get('period') || currentJakartaPeriod();

  const { data, loading, error, reload } = useFetch(`/billing/${customerId}`, { period });

  const orders = Array.isArray(data) ? data : (data?.orders ?? data?.data ?? []);
  const customer = data?.customer ?? orders[0]?.customer ?? null;
  const dueDate = data?.dueDate;
  const isOverdue = Boolean(data?.isOverdue);

  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [settling, setSettling] = useState(false);
  const [settleError, setSettleError] = useState(null);
  const [conflictAlert, setConflictAlert] = useState(null);
  const [successNotice, setSuccessNotice] = useState(null);

  const orderIdsKey = orders.map((o) => o.id).join(',');
  useEffect(() => {
    setSelectedIds(orders.map((o) => o.id));
  }, [orderIdsKey]);

  const selectedOrders = orders.filter((o) => selectedIds.includes(o.id));
  const selectedTotal = selectedOrders.reduce((sum, o) => sum + Number(o.total ?? 0), 0);
  const allAmount = orders.reduce((sum, o) => sum + Number(o.total ?? 0), 0);

  function toggleOrder(orderId) {
    setSelectedIds((prev) => (prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]));
  }

  function handlePeriodChange(nextPeriod) {
    setSuccessNotice(null);
    setConflictAlert(null);
    setSearchParams({ period: nextPeriod || currentJakartaPeriod() });
  }

  async function handleConfirmSettle() {
    if (!selectedIds.length) return;
    setSettling(true);
    setSettleError(null);
    setConflictAlert(null);
    try {
      const res = await api('/payments', {
        method: 'POST',
        body: {
          customerId: Number(customerId),
          period,
          orderIds: selectedIds,
        },
      });
      const payment = res?.payment ?? res?.data?.payment ?? res;
      const paidAmount = payment?.amount ?? selectedTotal;
      setConfirmOpen(false);
      setSuccessNotice(
        `Pelunasan ${selectedIds.length} nota sebesar ${formatRupiah(paidAmount)} berhasil dicatat.`,
      );
      await reload({ silent: true });
    } catch (err) {
      if (err.status === 409) {
        const badIds = err.extra?.orderIds;
        const suffix = Array.isArray(badIds) && badIds.length ? ` (Nota: ${badIds.map((x) => `#${x}`).join(', ')})` : '';
        setConfirmOpen(false);
        setConflictAlert({ message: `${err.message || 'Sebagian nota tidak bisa dilunasi.'}${suffix}` });
        await reload({ silent: true });
      } else {
        setSettleError(err);
      }
    } finally {
      setSettling(false);
    }
  }

  if (loading && !data) return <Loading text="Memuat rincian tagihan pelanggan..." />;

  if (error) {
    return (
      <section className="space-y-4">
        <Link to={`/tagihan?period=${encodeURIComponent(period)}`} className="inline-flex min-h-11 items-center text-accent hover:underline">
          Kembali ke daftar tagihan
        </Link>
        <ErrorAlert error={error} onRetry={reload} />
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to={`/tagihan?period=${encodeURIComponent(period)}`}
            className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline"
          >
            Kembali ke daftar tagihan
          </Link>
          <h1>{customer?.name ?? `Pelanggan #${customerId}`}</h1>
          <p className="mt-1 text-ink-2">
            Tagihan periode {formatPeriodLabel(period)}
            {dueDate ? `, jatuh tempo ${formatDate(dueDate)}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2">
          <div>
            <label htmlFor="detail-billing-period" className="visually-hidden">
              Pilih periode bulan
            </label>
            <input
              id="detail-billing-period"
              type="month"
              className="field field-compact"
              value={period}
              onChange={(e) => handlePeriodChange(e.target.value)}
            />
          </div>
          {isOverdue && orders.length > 0 && customer?.phone && (
            <WaButton
              phone={customer.phone}
              message={buildOverdueWaMessage({
                customer,
                period,
                orderCount: orders.length,
                amount: allAmount,
                dueDate,
              })}
              label="Ingatkan via WA"
            />
          )}
        </div>
      </div>

      {successNotice && (
        <div role="status" className="rounded-input border border-success bg-success-wash p-4 font-medium text-success-ink">
          {successNotice}
        </div>
      )}
      {conflictAlert && <ErrorAlert error={conflictAlert} />}

      {orders.length === 0 ? (
        <EmptyState
          title={`Tidak ada nota belum lunas untuk ${formatPeriodLabel(period)}`}
          action={
            <Link to={`/tagihan?period=${encodeURIComponent(period)}`} className="key key-quiet">
              Kembali ke daftar tagihan
            </Link>
          }
        >
          Semua nota yang sudah diserahkan pada periode ini telah lunas, atau belum ada nota yang selesai diserahkan.
        </EmptyState>
      ) : (
        <>
          <div className="panel divide-y divide-rule">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-display font-semibold text-ink num">
                  {selectedIds.length} dari {orders.length} nota dipilih
                </p>
                {isOverdue && <PaymentStatusBadge status="BELUM_LUNAS" overdue />}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedIds(orders.map((o) => o.id))}
                  disabled={selectedIds.length === orders.length}
                  className="key key-quiet"
                >
                  Pilih semua
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  disabled={selectedIds.length === 0}
                  className="key key-quiet"
                >
                  Kosongkan
                </button>
              </div>
            </div>

            <ul className="divide-y divide-rule">
              {orders.map((order) => {
                const checked = selectedIds.includes(order.id);
                return (
                  <li key={order.id} className={checked ? 'bg-accent-wash/40' : ''}>
                    <label className="flex min-h-16 items-start gap-3.5 px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOrder(order.id)}
                        className="mt-1 size-5 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-display text-lg font-semibold text-ink num">
                            Nota #{order.id}
                          </span>
                          <span className="font-display text-lg font-semibold text-accent">
                            <Rupiah amount={order.total} />
                          </span>
                        </div>
                        <p className="mt-0.5 text-sm text-ink-2">
                          Masuk {formatDate(order.createdAt)}
                          {order.handedOverAt ? `, diserahkan ${formatDate(order.handedOverAt)}` : ''}
                        </p>
                        <Link
                          to={`/nota/${order.id}`}
                          className="mt-1 inline-flex text-sm font-medium text-accent underline"
                        >
                          Lihat rincian nota
                        </Link>
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>

            <div className="flex flex-col gap-4 bg-paper-2 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-muted">Total yang akan dilunasi ({selectedIds.length} nota)</p>
                <p className="font-display text-2xl font-semibold text-ink">
                  <Rupiah amount={selectedTotal} />
                </p>
              </div>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => {
                  setSettleError(null);
                  setConfirmOpen(true);
                }}
                className="key key-primary w-full sm:w-auto"
              >
                Lunasi {selectedIds.length} nota ({formatRupiah(selectedTotal)})
              </button>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Konfirmasi pelunasan bulanan"
        confirmLabel="Ya, lunasi sekarang"
        busy={settling}
        error={settleError}
        onConfirm={handleConfirmSettle}
        onClose={() => setConfirmOpen(false)}
      >
        <p>
          Pelanggan: <strong className="text-ink">{customer?.name ?? `#${customerId}`}</strong>
        </p>
        <div className="rounded-input border border-accent-2 bg-accent-wash p-4 text-accent">
          <p className="text-sm font-medium">
            {selectedIds.length} nota periode {formatPeriodLabel(period)}
          </p>
          <p className="mt-1 font-display text-2xl font-semibold">
            <Rupiah amount={selectedTotal} />
          </p>
          <p className="mt-1 text-sm text-accent-deep">
            Semua nota terpilih akan diubah menjadi Lunas dalam satu transaksi. Nota yang tidak dicentang tetap berada di daftar tagihan.
          </p>
        </div>
      </ConfirmDialog>
    </section>
  );
}
