import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import EmptyState from '../components/EmptyState.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import { IconPlus, IconSearch } from '../components/Icons.jsx';
import Loading from '../components/Loading.jsx';
import Pagination from '../components/Pagination.jsx';
import Rupiah from '../components/Rupiah.jsx';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useOptions } from '../hooks/useOptions.js';
import { formatDate, HANDOVER_LABELS, unwrapList } from '../lib/format.js';

export default function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const status = searchParams.get('status') ?? '';
  const paymentStatus = searchParams.get('paymentStatus') ?? '';
  const handoverMethod = searchParams.get('handoverMethod') ?? '';
  const paymentType = searchParams.get('paymentType') ?? '';
  const dateFrom = searchParams.get('dateFrom') ?? '';
  const dateTo = searchParams.get('dateTo') ?? '';
  const sortBy = searchParams.get('sortBy') ?? 'createdAt';
  const sortOrder = searchParams.get('sortOrder') ?? 'desc';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [queryInput, setQueryInput] = useState(q);
  useEffect(() => {
    setQueryInput(q);
  }, [q]);

  const { options, labels, error: optionsError, reload: reloadOptions } = useOptions();

  const { data, loading, error, reload } = useFetch('/orders', {
    q: q || undefined,
    status: status || undefined,
    paymentStatus: paymentStatus || undefined,
    handoverMethod: handoverMethod || undefined,
    paymentType: paymentType || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    sortBy,
    sortOrder,
    page,
    pageSize: 10,
  });

  const orders = unwrapList(data, 'orders');
  const pagination = data?.pagination;
  const hasFilters = Boolean(q || status || paymentStatus || handoverMethod || paymentType || dateFrom || dateTo);

  function updateParams(updates) {
    const next = new URLSearchParams(searchParams);
    for (const [key, val] of Object.entries(updates)) {
      if (val === undefined || val === null || val === '') next.delete(key);
      else next.set(key, String(val));
    }
    setSearchParams(next);
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    updateParams({ q: queryInput.trim(), page: 1 });
  }

  function handleReset() {
    setQueryInput('');
    setSearchParams({});
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1>Daftar nota</h1>
          <p className="mt-1 text-ink-2">Cari kode nota, nama, atau nomor WA, lalu saring sesuai status dan tanggal.</p>
        </div>
        <Link to="/nota/baru" className="key key-primary w-full sm:w-auto">
          <IconPlus size={20} />
          <span>Buat nota baru</span>
        </Link>
      </div>

      {optionsError && <ErrorAlert error={optionsError} onRetry={reloadOptions} />}

      <search>
        <form onSubmit={handleSearchSubmit} className="panel space-y-4 p-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
            <div>
              <label htmlFor="orders-search" className="field-label">
                Cari nomor nota, nama, atau no. WA
              </label>
              <input
                id="orders-search"
                name="q"
                type="search"
                className="field field-compact"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Contoh: 123, Bu Ani, atau 0812"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="search"
              />
            </div>
            <div className="flex items-end">
              <button type="submit" className="key key-quiet w-full sm:w-auto">
                <IconSearch size={18} />
                <span>Cari</span>
              </button>
            </div>
            {hasFilters && (
              <div className="flex items-end">
                <button type="button" onClick={handleReset} className="key key-quiet w-full sm:w-auto">
                  Reset filter
                </button>
              </div>
            )}
          </div>

          <div className="grid gap-3 border-t border-rule pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="filter-status" className="field-label">
                Status cucian
              </label>
              <select
                id="filter-status"
                className="field field-compact"
                value={status}
                onChange={(e) => updateParams({ status: e.target.value, page: 1 })}
              >
                <option value="">Semua status</option>
                {(options?.orderStatuses ?? []).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-payment-status" className="field-label">
                Status bayar
              </label>
              <select
                id="filter-payment-status"
                className="field field-compact"
                value={paymentStatus}
                onChange={(e) => updateParams({ paymentStatus: e.target.value, page: 1 })}
              >
                <option value="">Semua status bayar</option>
                {(options?.paymentStatuses ?? []).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-handover" className="field-label">
                Metode serah
              </label>
              <select
                id="filter-handover"
                className="field field-compact"
                value={handoverMethod}
                onChange={(e) => updateParams({ handoverMethod: e.target.value, page: 1 })}
              >
                <option value="">Semua metode</option>
                {(options?.handoverMethods ?? []).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-payment-type" className="field-label">
                Tipe bayar
              </label>
              <select
                id="filter-payment-type"
                className="field field-compact"
                value={paymentType}
                onChange={(e) => updateParams({ paymentType: e.target.value, page: 1 })}
              >
                <option value="">Semua tipe</option>
                {(options?.paymentTypes ?? []).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-date-from" className="field-label">
                Dari tanggal
              </label>
              <input
                id="filter-date-from"
                type="date"
                className="field field-compact"
                value={dateFrom}
                onChange={(e) => updateParams({ dateFrom: e.target.value, page: 1 })}
              />
            </div>

            <div>
              <label htmlFor="filter-date-to" className="field-label">
                Sampai tanggal
              </label>
              <input
                id="filter-date-to"
                type="date"
                className="field field-compact"
                value={dateTo}
                onChange={(e) => updateParams({ dateTo: e.target.value, page: 1 })}
              />
            </div>

            <div>
              <label htmlFor="filter-sort-by" className="field-label">
                Urutkan berdasarkan
              </label>
              <select
                id="filter-sort-by"
                className="field field-compact"
                value={sortBy}
                onChange={(e) => updateParams({ sortBy: e.target.value, page: 1 })}
              >
                <option value="createdAt">Tanggal masuk</option>
                <option value="estimatedDoneAt">Estimasi selesai</option>
                <option value="total">Total tagihan</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-sort-order" className="field-label">
                Arah urutan
              </label>
              <select
                id="filter-sort-order"
                className="field field-compact"
                value={sortOrder}
                onChange={(e) => updateParams({ sortOrder: e.target.value, page: 1 })}
              >
                <option value="desc">Terbaru / terbesar</option>
                <option value="asc">Terlama / terkecil</option>
              </select>
            </div>
          </div>
        </form>
      </search>

      {error && <ErrorAlert error={error} onRetry={reload} />}

      {loading && !data ? (
        <Loading text="Memuat daftar nota..." />
      ) : orders.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'Tidak ada nota yang cocok' : 'Belum ada nota tercatat'}
          action={
            hasFilters ? (
              <button type="button" onClick={handleReset} className="key key-quiet">
                Hapus semua filter
              </button>
            ) : (
              <Link to="/nota/baru" className="key key-primary">
                Buat nota pertama
              </Link>
            )
          }
        >
          {hasFilters
            ? 'Coba ubah filter status, rentang tanggal, atau kata kunci pencarian.'
            : 'Nota yang dicatat akan tampil di sini bersama status dan totalnya.'}
        </EmptyState>
      ) : (
        <div className="panel overflow-hidden">
          <table className="data-table data-table-responsive">
            <thead>
              <tr>
                <th>Nota</th>
                <th>Pelanggan</th>
                <th>Status</th>
                <th>Bayar</th>
                <th>Serah</th>
                <th>Estimasi</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td data-primary="true" data-label="Nota">
                    <Link
                      to={`/nota/${order.id}`}
                      className="font-display text-lg font-semibold text-accent hover:underline num"
                    >
                      Nota #{order.id}
                    </Link>
                    <p className="text-sm text-muted">{formatDate(order.createdAt)}</p>
                  </td>
                  <td data-label="Pelanggan">
                    <span className="font-medium text-ink">{order.customer?.name ?? '-'}</span>
                  </td>
                  <td data-label="Status">
                    <OrderStatusBadge status={order.status} label={labels.orderStatus[order.status]} />
                  </td>
                  <td data-label="Bayar">
                    <PaymentStatusBadge status={order.paymentStatus} label={labels.paymentStatus[order.paymentStatus]} />
                  </td>
                  <td data-label="Serah" className="text-ink-2">
                    {labels.handoverMethod[order.handoverMethod] ?? HANDOVER_LABELS[order.handoverMethod]}
                  </td>
                  <td data-label="Estimasi" className="text-ink-2">
                    {formatDate(order.estimatedDoneAt)}
                  </td>
                  <td data-label="Total" className="font-display font-semibold text-ink">
                    <Rupiah amount={order.total} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination pagination={pagination} onPageChange={(nextPage) => updateParams({ page: nextPage })} />
    </section>
  );
}
