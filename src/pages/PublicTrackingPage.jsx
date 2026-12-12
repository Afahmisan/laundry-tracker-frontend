import { useParams } from 'react-router';
import ErrorAlert from '../components/ErrorAlert.jsx';
import { IconPrinter } from '../components/Icons.jsx';
import Loading from '../components/Loading.jsx';
import PartProgress from '../components/PartProgress.jsx';
import Rupiah from '../components/Rupiah.jsx';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge.jsx';
import StatusSteps from '../components/StatusSteps.jsx';
import { useFetch } from '../hooks/useFetch.js';
import {
  formatDate,
  formatDateTime,
  formatQuantity,
  formatRupiah,
  HANDOVER_LABELS,
  PAYMENT_STATUS_LABELS,
  STATUS_LABELS,
  unwrapOrder,
} from '../lib/format.js';

// Printed copy only: a black-and-white cashier receipt, so "Simpan PDF" reads like the slip
// handed over the counter. The screen layout above stays as is.
function Receipt({ order }) {
  return (
    <article className="receipt print-only">
      <header className="receipt-head">
        <img src="/logo-mark.png" alt="" width="64" height="64" className="receipt-logo" />
        <p className="receipt-brand">FAFE Laundry</p>
        <p>Nota digital</p>
      </header>

      <hr />
      <p className="receipt-strong">Nota #{order.id}</p>
      <p>Masuk: {formatDateTime(order.createdAt)}</p>
      <p>Atas nama: {order.customerName ?? 'Pelanggan'}</p>
      <hr />

      <ul className="receipt-items">
        {(order.items ?? []).map((item, idx) => (
          <li key={item.id ?? idx}>
            <p>{item.serviceName}</p>
            <p className="receipt-row">
              <span>
                {formatQuantity(item.quantity, item.unit)} x {formatRupiah(item.unitPrice)}
              </span>
              <span>{formatRupiah(item.subtotal)}</span>
            </p>
          </li>
        ))}
      </ul>

      <hr />
      <p className="receipt-row receipt-strong receipt-total">
        <span>Total</span>
        <span>{formatRupiah(order.total)}</span>
      </p>
      <hr />

      <p className="receipt-row">
        <span>Pembayaran</span>
        <span>{PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}</span>
      </p>
      <p className="receipt-row">
        <span>Status cucian</span>
        <span>{STATUS_LABELS[order.status] ?? order.status}</span>
      </p>
      <p className="receipt-row">
        <span>Metode serah</span>
        <span>{HANDOVER_LABELS[order.handoverMethod] ?? order.handoverMethod}</span>
      </p>
      <p className="receipt-row">
        <span>Estimasi selesai</span>
        <span>{formatDate(order.estimatedDoneAt)}</span>
      </p>

      <hr />
      <footer className="receipt-foot">
        <p>Terima kasih.</p>
        <p>Cek status cucian di:</p>
        <p className="receipt-link">{window.location.href}</p>
      </footer>
    </article>
  );
}

export default function PublicTrackingPage() {
  const { token } = useParams();
  const { data, loading, error, reload } = useFetch(`/public/orders/${token}`);

  const order = unwrapOrder(data);

  return (
    <div className="min-h-screen bg-paper px-4 py-6 print:min-h-0 print:bg-transparent print:p-0">
      {order && <Receipt order={order} />}
      <header className="no-print mx-auto mb-6 flex max-w-2xl items-center justify-between gap-3 border-b border-rule pb-4">
        <div className="flex items-center gap-3">
          <img
            src="/logo-mark.png"
            alt="Logo FAFE Laundry"
            width="44"
            height="44"
            fetchPriority="high"
            className="size-11 rounded-input object-cover"
          />
          <div>
            <p className="font-display text-lg font-semibold text-accent">FAFE Laundry</p>
            <p className="text-sm text-ink-2">Nota digital dan status cucian</p>
          </div>
        </div>

        {order && (
          <div className="no-print flex flex-wrap gap-2">
            <button type="button" onClick={() => window.print()} className="key key-primary key-quiet">
              <IconPrinter size={18} />
              <span>Simpan PDF</span>
            </button>
          </div>
        )}
      </header>

      <main className="no-print mx-auto max-w-2xl space-y-6">
        {loading && !data ? (
          <Loading text="Memuat status cucian..." />
        ) : error?.status === 404 ? (
          <section className="panel space-y-3 p-6 text-center">
            <h1 className="mx-auto text-2xl">Nota tidak ditemukan</h1>
            <p className="mx-auto text-ink-2">
              Nota tidak ditemukan. Periksa kembali tautan dari WA.
            </p>
          </section>
        ) : error ? (
          <ErrorAlert error={error} onRetry={reload} />
        ) : order ? (
          <>
            <section className="panel space-y-4 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-rule pb-4">
                <div>
                  <h1 className="num">Nota #{order.id}</h1>
                  <p className="mt-1 text-ink-2">Atas nama {order.customerName ?? 'Pelanggan'}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <OrderStatusBadge status={order.status} />
                  <PaymentStatusBadge status={order.paymentStatus} />
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="text-lg">Posisi cucian saat ini</h2>
                {(order.parts ?? []).length > 1 ? (
                  <>
                    <p className="text-ink-2">
                      Cucian Anda dikerjakan dalam {order.parts.length} bagian. Siap diambil atau diantar setelah semua bagian selesai.
                    </p>
                    <PartProgress parts={order.parts} />
                  </>
                ) : (
                  <StatusSteps route={order.route ?? []} currentStatus={order.status} />
                )}
              </div>

              <dl className="grid gap-3 border-t border-rule pt-4 sm:grid-cols-3">
                <div>
                  <dt className="text-sm text-muted">Tanggal masuk</dt>
                  <dd className="mt-0.5 text-ink">{formatDateTime(order.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted">Estimasi selesai</dt>
                  <dd className="mt-0.5 font-display font-semibold text-ink">{formatDate(order.estimatedDoneAt)}</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted">Metode serah</dt>
                  <dd className="mt-0.5 text-ink">{HANDOVER_LABELS[order.handoverMethod] ?? order.handoverMethod}</dd>
                </div>
              </dl>
            </section>

            <section aria-labelledby="public-items-heading" className="panel p-5">
              <h2 id="public-items-heading" className="mb-3 text-xl">
                Rincian nota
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
                          <Rupiah amount={item.unitPrice} /> / {String(item.unit ?? '').toLowerCase()}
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

              <div className="mt-4 flex items-baseline justify-between border-t border-rule-2 pt-4">
                <span className="font-display text-lg font-medium text-ink-2">Total tagihan</span>
                <span className="font-display text-2xl font-semibold text-accent">
                  <Rupiah amount={order.total} />
                </span>
              </div>
            </section>

            <div className="no-print flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">
                Simpan tautan ini atau tekan Simpan PDF sebagai salinan nota Anda.
              </p>
              <button type="button" onClick={() => reload()} className="key key-quiet">
                Muat ulang status
              </button>
            </div>
          </>
        ) : null}
      </main>
    </div>
  );
}
