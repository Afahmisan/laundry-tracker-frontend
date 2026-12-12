import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import { IconCopy } from '../components/Icons.jsx';
import Loading from '../components/Loading.jsx';
import PartProgress, { advanceableParts } from '../components/PartProgress.jsx';
import Rupiah from '../components/Rupiah.jsx';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge.jsx';
import StatusSteps from '../components/StatusSteps.jsx';
import WaButton from '../components/WaButton.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useOptions } from '../hooks/useOptions.js';
import {
  buildOrderCreatedWaMessage,
  buildOrderDoneWaMessage,
  buildTrackingUrl,
  formatDate,
  formatDateTime,
  formatQuantity,
  formatRupiah,
  HANDOVER_LABELS,
  LOG_ACTION_LABELS,
  PAYMENT_TYPE_LABELS,
  STATUS_LABELS,
  unwrapOrder,
} from '../lib/format.js';

// Uses API-provided route when present; otherwise reconstructs visible trail from logs and nextStatus without computing domain rules.
function getDisplayRoute(order) {
  if (Array.isArray(order.route) && order.route.length > 0) return order.route;
  const seen = ['DITERIMA'];
  const chronologicalLogs = [...(order.logs ?? [])].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
  for (const log of chronologicalLogs) {
    if (log.toStatus && !seen.includes(log.toStatus)) seen.push(log.toStatus);
  }
  if (order.status && !seen.includes(order.status)) seen.push(order.status);
  if (order.nextStatus && !seen.includes(order.nextStatus)) seen.push(order.nextStatus);
  return seen;
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { options, labels } = useOptions();
  const { data, loading, error, reload } = useFetch(`/orders/${id}`);

  // Key of the part being advanced ('single' for a one-part nota), or null.
  const [advancing, setAdvancing] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [actionNotice, setActionNotice] = useState(null);
  const [changingHandover, setChangingHandover] = useState(false);
  const [confirmHandover, setConfirmHandover] = useState(false);
  const [handoverBusy, setHandoverBusy] = useState(false);
  const [handoverError, setHandoverError] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [copied, setCopied] = useState(false);

  if (loading && !data) return <Loading text="Memuat detail nota..." />;

  if (error) {
    return (
      <section className="space-y-4">
        <Link to="/nota" className="inline-flex min-h-11 items-center text-accent hover:underline">
          Kembali ke daftar nota
        </Link>
        <ErrorAlert error={error} onRetry={reload} />
      </section>
    );
  }

  const order = unwrapOrder(data);
  if (!order) return null;

  const allowed = order.allowedActions ?? [];
  const canAdvance = allowed.includes('ADVANCE') && Boolean(order.nextStatus);
  const canHandover = allowed.includes('HANDOVER');
  const canEditItems = allowed.includes('EDIT_ITEMS');
  const canChangeHandover = allowed.includes('CHANGE_HANDOVER');
  const canDelete = allowed.includes('DELETE');

  const nextLabel = labels.orderStatus[order.nextStatus] ?? STATUS_LABELS[order.nextStatus] ?? order.nextStatus;
  const handoverChoices = options?.handoverMethods?.length
    ? options.handoverMethods
    : [
        { value: 'AMBIL', label: 'Ambil sendiri' },
        { value: 'ANTAR', label: 'Diantar' },
      ];
  const displayRoute = getDisplayRoute(order);
  const parts = order.parts ?? [];
  const isMixed = parts.length > 1;
  const partsToAdvance = new Set(advanceableParts(order).map((part) => part.key));
  const logs = order.logs ?? [];

  // part is omitted for a one-part nota; a mixed nota advances one part at a time.
  async function handleAdvance(part) {
    setAdvancing(part?.key ?? 'single');
    setActionError(null);
    setActionNotice(null);
    try {
      const res = await api(`/orders/${order.id}/advance`, {
        method: 'POST',
        body: part ? { fromStatus: part.status, part: part.key } : { fromStatus: order.status },
      });
      const updated = unwrapOrder(res);
      await reload({ silent: true });
      if (updated?.status === 'SELESAI') {
        setActionNotice('Cucian sudah selesai. Anda bisa langsung mengirim kabar lewat WA.');
      }
    } catch (err) {
      if (err.code === 'STATUS_CHANGED') {
        setActionError({ message: 'Status sudah berubah, data dimuat ulang.' });
        await reload({ silent: true });
      } else {
        setActionError(err);
      }
    } finally {
      setAdvancing(null);
    }
  }

  async function handleHandover() {
    setHandoverBusy(true);
    setHandoverError(null);
    try {
      await api(`/orders/${order.id}/handover`, { method: 'POST' });
      setConfirmHandover(false);
      setActionNotice('Serah terima berhasil dicatat.');
      await reload({ silent: true });
    } catch (err) {
      if (err.status === 409) {
        setConfirmHandover(false);
        setActionError({ message: err.message || 'Status nota sudah berubah, data dimuat ulang.' });
        await reload({ silent: true });
      } else {
        setHandoverError(err);
      }
    } finally {
      setHandoverBusy(false);
    }
  }

  async function handleHandoverMethodChange(nextMethod) {
    if (nextMethod === order.handoverMethod) return;
    setChangingHandover(true);
    setActionError(null);
    setActionNotice(null);
    try {
      await api(`/orders/${order.id}`, {
        method: 'PATCH',
        body: { handoverMethod: nextMethod },
      });
      setActionNotice(`Metode serah diubah ke ${labels.handoverMethod[nextMethod] ?? HANDOVER_LABELS[nextMethod]}.`);
      await reload({ silent: true });
    } catch (err) {
      setActionError(err);
    } finally {
      setChangingHandover(false);
    }
  }

  async function handleDelete() {
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await api(`/orders/${order.id}`, { method: 'DELETE' });
      navigate('/nota', { replace: true });
    } catch (err) {
      setDeleteError(err);
    } finally {
      setDeleteBusy(false);
    }
  }

  async function handleCopyTracking() {
    if (!order.trackingToken) return;
    try {
      await navigator.clipboard.writeText(buildTrackingUrl(order.trackingToken));
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/nota" className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
            Kembali ke daftar nota
          </Link>
          <h1 className="num">Nota #{order.id}</h1>
          <p className="mt-1 text-ink-2">Masuk {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <OrderStatusBadge status={order.status} label={labels.orderStatus[order.status]} />
          <PaymentStatusBadge status={order.paymentStatus} label={labels.paymentStatus[order.paymentStatus]} />
        </div>
      </div>

      {actionNotice && (
        <div role="status" className="rounded-input border border-success bg-success-wash p-4 font-medium text-success-ink">
          {actionNotice}
        </div>
      )}
      {actionError && <ErrorAlert error={actionError} />}

      <section aria-labelledby="order-steps-heading" className="panel space-y-4 p-5">
        <h2 id="order-steps-heading" className="text-xl">
          Tahap pengerjaan
        </h2>
        {isMixed ? (
          <>
            <p className="text-ink-2">
              Nota ini punya {parts.length} bagian dengan tahap berbeda. Siap diserahkan setelah semua bagian selesai.
            </p>
            <PartProgress
              parts={parts}
              labels={labels.orderStatus}
              renderAction={(part) =>
                partsToAdvance.has(part.key) && (
                  <button
                    type="button"
                    disabled={advancing !== null}
                    onClick={() => handleAdvance(part)}
                    className="key key-primary w-full sm:w-auto"
                  >
                    {advancing === part.key
                      ? 'Memperbarui...'
                      : `Lanjut: ${labels.orderStatus[part.nextStatus] ?? STATUS_LABELS[part.nextStatus] ?? part.nextStatus}`}
                  </button>
                )
              }
            />
          </>
        ) : (
          <StatusSteps route={displayRoute} currentStatus={order.status} labels={labels.orderStatus} />
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-rule pt-4">
          {canAdvance && (
            <button
              type="button"
              disabled={advancing !== null}
              onClick={() => handleAdvance()}
              className="key key-primary w-full sm:w-auto"
            >
              {advancing ? 'Memperbarui...' : `Lanjut: ${nextLabel}`}
            </button>
          )}

          {canHandover && (
            <button
              type="button"
              onClick={() => {
                setHandoverError(null);
                setConfirmHandover(true);
              }}
              className="key key-primary w-full sm:w-auto"
            >
              {order.customer?.paymentType === 'LANGSUNG'
                ? `Serahkan & terima ${formatRupiah(order.total)}`
                : 'Serahkan cucian'}
            </button>
          )}

          {order.status === 'SELESAI' && order.customer?.phone && (
            <WaButton
              phone={order.customer.phone}
              message={buildOrderDoneWaMessage(order)}
              label="Kirim WA: cucian selesai"
              className="w-full sm:w-auto"
            />
          )}

          {order.customer?.phone && (
            <WaButton
              phone={order.customer.phone}
              message={buildOrderCreatedWaMessage(order)}
              label="Kirim WA nota"
              className="w-full sm:w-auto"
            />
          )}

          {order.trackingToken && (
            <>
              <button type="button" onClick={handleCopyTracking} className="key key-quiet w-full sm:w-auto">
                <IconCopy size={18} />
                <span>{copied ? 'Tautan tersalin' : 'Salin tautan lacak'}</span>
              </button>
              <Link to={`/t/${order.trackingToken}`} className="key key-quiet w-full sm:w-auto">
                Buka nota digital
              </Link>
            </>
          )}

          {canEditItems && (
            <Link to={`/nota/${order.id}/ubah`} className="key key-quiet w-full sm:w-auto">
              Ubah item
            </Link>
          )}

          {canDelete && (
            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setConfirmDelete(true);
              }}
              className="key key-danger key-quiet w-full sm:w-auto sm:ml-auto"
            >
              Hapus nota
            </button>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="order-customer-heading" className="panel space-y-4 p-5">
          <h2 id="order-customer-heading" className="text-xl">
            Pelanggan dan pengantaran
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-muted">Pelanggan</dt>
              <dd className="mt-0.5">
                {order.customer?.id ? (
                  <Link
                    to={`/pelanggan/${order.customer.id}`}
                    className="font-display text-lg font-semibold text-accent hover:underline"
                  >
                    {order.customer.name}
                  </Link>
                ) : (
                  <span className="font-display text-lg font-semibold text-ink">{order.customer?.name ?? '-'}</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Nomor WA</dt>
              <dd className="mt-0.5 text-ink num">{order.customer?.phone ?? '-'}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Tipe bayar</dt>
              <dd className="mt-0.5 text-ink">
                {labels.paymentType[order.customer?.paymentType] ?? PAYMENT_TYPE_LABELS[order.customer?.paymentType] ?? '-'}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Estimasi selesai</dt>
              <dd className="mt-0.5 text-ink">{formatDate(order.estimatedDoneAt)}</dd>
            </div>
            {order.handedOverAt && (
              <div className="sm:col-span-2">
                <dt className="text-sm text-muted">Waktu serah terima</dt>
                <dd className="mt-0.5 text-ink">{formatDateTime(order.handedOverAt)}</dd>
              </div>
            )}
            <div className="sm:col-span-2">
              <dt className="text-sm text-muted">Alamat</dt>
              <dd className="mt-0.5 text-ink">{order.customer?.address || 'Belum ada alamat tersimpan'}</dd>
            </div>
          </dl>

          <div className="border-t border-rule pt-4">
            <p className="field-label">Metode serah terima</p>
            {canChangeHandover ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {handoverChoices.map((opt) => {
                  const active = order.handoverMethod === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={changingHandover}
                      aria-pressed={active}
                      onClick={() => handleHandoverMethodChange(opt.value)}
                      className={`min-h-12 rounded-input border px-3.5 py-2 font-display font-medium transition-colors ${
                        active
                          ? 'border-accent bg-accent-wash text-accent'
                          : 'border-rule-2 bg-key-face text-ink-2 hover:bg-paper-2'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-ink">
                {labels.handoverMethod[order.handoverMethod] ?? HANDOVER_LABELS[order.handoverMethod]}
              </p>
            )}
          </div>
        </section>

        <section aria-labelledby="order-items-heading" className="panel flex flex-col justify-between p-5">
          <div>
            <h2 id="order-items-heading" className="mb-3 text-xl">
              Rincian layanan
            </h2>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Layanan</th>
                  <th>Jumlah</th>
                  <th className="text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {(order.items ?? []).map((item, idx) => (
                  <tr key={item.id ?? idx}>
                    <td>
                      <p className="font-medium text-ink">{item.serviceName}</p>
                      <p className="text-sm text-muted">
                        <Rupiah amount={item.unitPrice} /> / {labels.unit[item.unit] ?? item.unit?.toLowerCase()}
                      </p>
                    </td>
                    <td className="num text-ink-2">{formatQuantity(item.quantity, item.unit)}</td>
                    <td className="text-right font-display font-semibold text-ink">
                      <Rupiah amount={item.subtotal} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-baseline justify-between border-t border-rule-2 pt-4">
            <span className="font-display text-lg font-medium text-ink-2">Total tagihan</span>
            <span className="font-display text-2xl font-semibold text-accent">
              <Rupiah amount={order.total} />
            </span>
          </div>
        </section>
      </div>

      <section aria-labelledby="order-logs-heading" className="panel space-y-4 p-5">
        <h2 id="order-logs-heading" className="text-xl">
          Riwayat perubahan
        </h2>
        {logs.length === 0 ? (
          <p className="text-ink-2">Belum ada riwayat tercatat.</p>
        ) : (
          <ol className="divide-y divide-rule">
            {logs.map((log) => (
              <li key={log.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between">
                <div>
                  <p className="font-display font-semibold text-ink">
                    {LOG_ACTION_LABELS[log.action] ?? log.action}
                    {log.fromStatus && log.toStatus
                      ? ` (${labels.orderStatus[log.fromStatus] ?? log.fromStatus} ke ${labels.orderStatus[log.toStatus] ?? log.toStatus})`
                      : ''}
                  </p>
                  {log.detail && <p className="text-sm text-ink-2">{log.detail}</p>}
                  {log.user?.name && <p className="text-sm text-muted">Oleh {log.user.name}</p>}
                </div>
                <time dateTime={log.createdAt} className="shrink-0 text-sm text-muted num">
                  {formatDateTime(log.createdAt)}
                </time>
              </li>
            ))}
          </ol>
        )}
      </section>

      <ConfirmDialog
        open={confirmHandover}
        title={`Serahkan Nota #${order.id}?`}
        confirmLabel={order.customer?.paymentType === 'LANGSUNG' ? 'Serahkan & terima bayar' : 'Ya, serahkan'}
        busy={handoverBusy}
        error={handoverError}
        onConfirm={handleHandover}
        onClose={() => setConfirmHandover(false)}
      >
        {order.customer?.paymentType === 'LANGSUNG' ? (
          <div className="rounded-input border border-accent-2 bg-accent-wash p-4 text-accent">
            <p className="text-sm font-medium">Total yang harus dibayar pelanggan</p>
            <p className="mt-1 font-display text-2xl font-semibold">
              <Rupiah amount={order.total} />
            </p>
            <p className="mt-1 text-sm text-accent-deep">
              Serah terima dan pelunasan dicatat bersamaan. Cucian tidak diserahkan sebelum pembayaran diterima.
            </p>
          </div>
        ) : (
          <p>
            Nota pelanggan bulanan sebesar <Rupiah amount={order.total} className="font-semibold text-ink" /> akan diserahkan dan masuk ke tagihan bulan berjalan.
          </p>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmDelete}
        title={`Hapus Nota #${order.id}?`}
        confirmLabel="Ya, hapus nota"
        danger
        busy={deleteBusy}
        error={deleteError}
        onConfirm={handleDelete}
        onClose={() => setConfirmDelete(false)}
      >
        <p>Nota yang masih berstatus Diterima ini akan dihapus permanen. Tindakan ini tercatat di log dan tidak bisa dibatalkan.</p>
      </ConfirmDialog>
    </section>
  );
}
