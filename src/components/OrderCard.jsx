import { Link } from 'react-router';
import {
  buildOrderDoneWaMessage,
  formatDate,
  formatDateTime,
  formatQuantity,
  HANDOVER_LABELS,
  PAYMENT_TYPE_LABELS,
  STATUS_LABELS,
} from '../lib/format.js';
import { advanceableParts } from './PartProgress.jsx';
import Rupiah from './Rupiah.jsx';
import { OrderStatusBadge, PaymentStatusBadge } from './StatusBadge.jsx';
import WaButton from './WaButton.jsx';

export default function OrderCard({
  order,
  labels,
  busy = false,
  showAddress = false,
  onAdvance,
  onHandover,
}) {
  const allowed = order.allowedActions ?? [];
  const canAdvance = allowed.includes('ADVANCE') && Boolean(order.nextStatus);
  const canHandover = allowed.includes('HANDOVER');
  const nextLabel = labels?.orderStatus?.[order.nextStatus] ?? STATUS_LABELS[order.nextStatus] ?? order.nextStatus;
  const paymentType = order.customer?.paymentType;
  const handoverText = labels?.handoverMethod?.[order.handoverMethod] ?? HANDOVER_LABELS[order.handoverMethod] ?? order.handoverMethod;
  const items = order.items ?? [];
  const parts = order.parts ?? [];
  const isMixed = parts.length > 1;
  const statusText = (status) => labels?.orderStatus?.[status] ?? STATUS_LABELS[status] ?? status;

  return (
    <article className="panel p-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-rule pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <Link
              to={`/nota/${order.id}`}
              className="font-display text-xl font-semibold text-accent underline-offset-4 hover:underline num"
            >
              Nota #{order.id}
            </Link>
            <span className="font-display text-lg font-medium text-ink">
              {order.customer?.name ?? 'Pelanggan'}
            </span>
          </div>
          <p className="mt-1 text-sm text-ink-2">
            Masuk {formatDateTime(order.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} label={labels?.orderStatus?.[order.status]} />
          <PaymentStatusBadge status={order.paymentStatus} label={labels?.paymentStatus?.[order.paymentStatus]} />
        </div>
      </div>

      <div className="space-y-2 py-3">
        {items.length > 0 && (
          <ul className="space-y-1 text-ink">
            {items.map((item, idx) => (
              <li key={item.id ?? `${item.serviceId}-${idx}`} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0">{item.serviceName}</span>
                <span className="shrink-0 text-ink-2 num">{formatQuantity(item.quantity, item.unit)}</span>
              </li>
            ))}
          </ul>
        )}

        {isMixed && (
          <ul aria-label="Bagian nota" className="space-y-2 rounded-input bg-paper-2 px-3 py-2.5">
            {parts.map((part) => (
              <li key={part.key} className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 font-medium text-ink">{part.label}</span>
                <OrderStatusBadge status={part.status} label={labels?.orderStatus?.[part.status]} />
              </li>
            ))}
          </ul>
        )}

        <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-2 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-muted">Total</dt>
            <dd className="font-display text-md font-semibold text-ink">
              <Rupiah amount={order.total} />
            </dd>
          </div>
          <div>
            <dt className="text-muted">Metode serah</dt>
            <dd className="text-ink">{handoverText}</dd>
          </div>
          <div>
            <dt className="text-muted">Tipe bayar</dt>
            <dd className="text-ink">
              {labels?.paymentType?.[paymentType] ?? PAYMENT_TYPE_LABELS[paymentType] ?? '-'}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Estimasi selesai</dt>
            <dd className="text-ink">{formatDate(order.estimatedDoneAt)}</dd>
          </div>
        </dl>

        {showAddress && (
          <div className="rounded-input bg-paper-2 px-3 py-2 text-sm text-ink">
            <span className="font-display font-medium text-ink-2">Alamat antar: </span>
            <span>{order.customer?.address || 'Belum ada alamat tersimpan'}</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-rule pt-3">
        {canAdvance && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onAdvance?.(order)}
            className="key key-primary w-full sm:w-auto"
          >
            {busy ? 'Menyimpan...' : `Lanjut: ${nextLabel}`}
          </button>
        )}

        {isMixed &&
          advanceableParts(order).map((part) => (
            <button
              key={part.key}
              type="button"
              disabled={busy}
              onClick={() => onAdvance?.(order, part)}
              className="key key-primary w-full sm:w-auto"
            >
              {busy ? 'Menyimpan...' : `Lanjut ${part.label}: ${statusText(part.nextStatus)}`}
            </button>
          ))}

        {canHandover && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onHandover?.(order)}
            className="key key-primary w-full sm:w-auto"
          >
            {paymentType === 'LANGSUNG' ? 'Serahkan & lunasi' : 'Serahkan'}
          </button>
        )}

        {order.status === 'SELESAI' && order.customer?.phone && (
          <WaButton
            phone={order.customer.phone}
            message={buildOrderDoneWaMessage(order)}
            label="Kirim WA: selesai"
            className="w-full sm:w-auto"
          />
        )}

        <Link to={`/nota/${order.id}`} className="key key-quiet w-full sm:w-auto sm:ml-auto">
          Lihat detail
        </Link>
      </div>
    </article>
  );
}
