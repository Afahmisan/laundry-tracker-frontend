import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import CustomerForm from '../components/CustomerForm.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import Loading from '../components/Loading.jsx';
import Rupiah from '../components/Rupiah.jsx';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge.jsx';
import WaButton from '../components/WaButton.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useOptions } from '../hooks/useOptions.js';
import { formatDate, PAYMENT_TYPE_LABELS } from '../lib/format.js';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { options, labels } = useOptions();
  const { data, loading, error, reload } = useFetch(`/customers/${id}`);

  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  if (loading && !data) return <Loading text="Memuat data pelanggan..." />;

  if (error) {
    return (
      <section className="space-y-4">
        <Link to="/pelanggan" className="inline-flex min-h-11 items-center text-accent hover:underline">
          Kembali ke daftar pelanggan
        </Link>
        <ErrorAlert error={error} onRetry={reload} />
      </section>
    );
  }

  const customer = data?.customer ?? data?.data ?? data;
  if (!customer) return null;

  const orderCount = customer.orderCount ?? data?.summary?.orderCount ?? customer.summary?.orderCount ?? customer._count?.orders ?? 0;
  const unpaidTotal = customer.unpaidTotal ?? data?.summary?.unpaidTotal ?? customer.summary?.unpaidTotal ?? 0;
  const recentOrders = customer.orders ?? data?.orders ?? [];
  const paymentTypeText = labels.paymentType[customer.paymentType] ?? PAYMENT_TYPE_LABELS[customer.paymentType] ?? customer.paymentType;
  const isOwner = user?.role === 'OWNER';

  async function handleDelete() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await api(`/customers/${id}`, { method: 'DELETE' });
      navigate('/pelanggan', { replace: true });
    } catch (err) {
      setDeleteError(err);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/pelanggan" className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
            Kembali ke daftar pelanggan
          </Link>
          <h1>{customer.name}</h1>
        </div>
        <Link to={`/nota/baru?customerId=${customer.id}`} className="key key-primary w-full sm:w-auto">
          Buat nota baru
        </Link>
      </div>

      {editing ? (
        <section aria-labelledby="edit-customer-heading" className="panel p-5">
          <h2 id="edit-customer-heading" className="mb-4 text-xl">
            Ubah data pelanggan
          </h2>
          <CustomerForm
            initial={customer}
            paymentTypes={options?.paymentTypes ?? []}
            submitLabel="Simpan perubahan"
            onCancel={() => setEditing(false)}
            onSaved={() => {
              setEditing(false);
              reload();
            }}
          />
        </section>
      ) : (
        <div className="panel divide-y divide-rule">
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <div>
              <p className="text-sm text-muted">Jumlah nota</p>
              <p className="mt-1 font-display text-3xl font-semibold text-ink num">{orderCount}</p>
            </div>
            <div>
              <p className="text-sm text-muted">Total belum lunas</p>
              <p className={`mt-1 font-display text-3xl font-semibold ${unpaidTotal > 0 ? 'text-warn-ink' : 'text-ink'}`}>
                <Rupiah amount={unpaidTotal} />
              </p>
            </div>
          </div>

          <dl className="grid gap-4 p-5 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-muted">Nomor WA</dt>
              <dd className="mt-0.5 text-lg text-ink num">{customer.phone}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Tipe bayar</dt>
              <dd className="mt-0.5 text-lg text-ink">{paymentTypeText}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-sm text-muted">Alamat</dt>
              <dd className="mt-0.5 text-ink">{customer.address || 'Belum ada alamat tersimpan'}</dd>
            </div>
          </dl>

          <div className="flex flex-wrap gap-2 p-5">
            <button type="button" onClick={() => setEditing(true)} className="key key-quiet">
              Ubah data
            </button>
            <WaButton
              phone={customer.phone}
              message={`Halo ${customer.name}, ini pesan dari FAFE Laundry.`}
              label="Hubungi via WA"
            />
            <Link to={`/nota?q=${encodeURIComponent(customer.phone)}`} className="key key-quiet">
              Lihat daftar nota
            </Link>
            {isOwner && customer.paymentType === 'BULANAN' && (
              <Link to={`/tagihan/${customer.id}`} className="key key-quiet">
                Lihat tagihan bulanan
              </Link>
            )}
            {isOwner && (
              <button
                type="button"
                onClick={() => {
                  setDeleteError(null);
                  setConfirmDelete(true);
                }}
                className="key key-danger key-quiet sm:ml-auto"
              >
                Hapus pelanggan
              </button>
            )}
          </div>
        </div>
      )}

      {recentOrders.length > 0 && (
        <section className="space-y-3">
          <h2>Riwayat nota terbaru</h2>
          <div className="panel overflow-hidden">
            <table className="data-table data-table-responsive">
              <thead>
                <tr>
                  <th>Nota</th>
                  <th>Masuk</th>
                  <th>Status</th>
                  <th>Bayar</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td data-primary="true" data-label="Nota">
                      <Link to={`/nota/${order.id}`} className="font-display font-semibold text-accent hover:underline num">
                        Nota #{order.id}
                      </Link>
                    </td>
                    <td data-label="Masuk" className="text-ink-2">
                      {formatDate(order.createdAt)}
                    </td>
                    <td data-label="Status">
                      <OrderStatusBadge status={order.status} label={labels.orderStatus[order.status]} />
                    </td>
                    <td data-label="Bayar">
                      <PaymentStatusBadge status={order.paymentStatus} label={labels.paymentStatus[order.paymentStatus]} />
                    </td>
                    <td data-label="Total" className="font-display font-semibold">
                      <Rupiah amount={order.total} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Hapus pelanggan ini?"
        confirmLabel="Ya, hapus"
        danger
        busy={deleting}
        error={deleteError}
        onConfirm={handleDelete}
        onClose={() => setConfirmDelete(false)}
      >
        <p>
          Data pelanggan <strong className="text-ink">{customer.name}</strong> akan dihapus permanen. Pelanggan yang sudah memiliki nota tidak bisa dihapus.
        </p>
      </ConfirmDialog>
    </section>
  );
}
