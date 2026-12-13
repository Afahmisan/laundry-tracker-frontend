import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import EmptyState from '../components/EmptyState.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import { IconSearch } from '../components/Icons.jsx';
import Loading from '../components/Loading.jsx';
import Pagination from '../components/Pagination.jsx';
import Rupiah from '../components/Rupiah.jsx';
import { PaymentStatusBadge } from '../components/StatusBadge.jsx';
import WaButton from '../components/WaButton.jsx';
import { useFetch } from '../hooks/useFetch.js';
import {
  buildOverdueWaMessage,
  currentJakartaPeriod,
  formatDate,
  formatPeriodDueDate,
  formatPeriodLabel,
  unwrapList,
} from '../lib/format.js';

export default function BillingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const period = searchParams.get('period') || currentJakartaPeriod();
  const overdueOnly = searchParams.get('overdue') === 'true';
  const q = searchParams.get('q') ?? '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [queryInput, setQueryInput] = useState(q);
  useEffect(() => {
    setQueryInput(q);
  }, [q]);

  const { data, loading, error, reload } = useFetch('/billing', {
    period,
    overdue: overdueOnly ? 'true' : undefined,
    q: q || undefined,
    page,
    pageSize: 10,
  });

  const bills = unwrapList(data, 'billing');
  const pagination = data?.pagination;
  const isAllPeriods = period === 'ALL';
  const hasExtraFilters = Boolean(overdueOnly || q);

  function updateParams(updates) {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (v === undefined || v === null || v === '' || v === false) next.delete(k);
      else next.set(k, String(v));
    }
    setSearchParams(next);
  }

  function handleSearch(e) {
    e.preventDefault();
    updateParams({ q: queryInput.trim(), page: 1 });
  }

  return (
    <section className="space-y-6">
      <div>
        <h1>Tagihan bulanan</h1>
        <p className="mt-1 text-ink-2">
          {isAllPeriods
            ? overdueOnly
              ? 'Menampilkan semua tagihan lewat tempo dari seluruh periode.'
              : 'Menampilkan semua tagihan belum lunas dari seluruh periode.'
            : `Periode ${formatPeriodLabel(period)}. Batas bayar tagihan periode ini: ${formatPeriodDueDate(period)}.`}
        </p>
      </div>

      <search>
        <form onSubmit={handleSearch} className="panel grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[auto_auto_1fr_auto_auto]">
          <div>
            <label htmlFor="billing-period" className="field-label">
              Periode bulan
            </label>
            <input
              id="billing-period"
              type="month"
              className="field field-compact"
              value={isAllPeriods ? '' : period}
              onChange={(e) => updateParams({ period: e.target.value || 'ALL', page: 1 })}
            />
          </div>

          <div className="flex items-end">
            <label
              htmlFor="billing-all-periods"
              className={`flex min-h-11 w-full items-center gap-2.5 rounded-input border px-3 py-2 font-display text-sm font-medium ${
                isAllPeriods ? 'border-accent bg-accent-wash text-accent' : 'border-rule-2 bg-key-face text-ink'
              }`}
            >
              <input
                id="billing-all-periods"
                type="checkbox"
                checked={isAllPeriods}
                onChange={(e) =>
                  updateParams({
                    period: e.target.checked ? 'ALL' : currentJakartaPeriod(),
                    overdue: e.target.checked ? (overdueOnly ? 'true' : '') : '',
                    page: 1,
                  })
                }
                className="size-5 shrink-0"
              />
              <span>Semua bulan</span>
            </label>
          </div>

          <div>
            <label htmlFor="billing-search" className="field-label">
              Cari pelanggan
            </label>
            <input
              id="billing-search"
              type="search"
              className="field field-compact"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Nama atau nomor WA"
              autoCorrect="off"
              spellCheck={false}
            />
          </div>

          <div className="flex items-end">
            <label
              htmlFor="billing-overdue"
              className={`flex min-h-11 w-full items-center gap-2.5 rounded-input border px-3 py-2 font-display text-sm font-medium ${
                overdueOnly ? 'border-error bg-error-wash text-error' : 'border-rule-2 bg-key-face text-ink'
              }`}
            >
              <input
                id="billing-overdue"
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => {
                  const checked = e.target.checked;
                  updateParams({
                    overdue: checked ? 'true' : '',
                    period: checked ? 'ALL' : period,
                    page: 1,
                  });
                }}
                className="size-5 shrink-0"
              />
              <span>Lewat tempo saja</span>
            </label>
          </div>

          <div className="flex items-end gap-2">
            <button type="submit" className="key key-quiet w-full sm:w-auto">
              <IconSearch size={18} />
              <span>Cari</span>
            </button>
          </div>
        </form>
      </search>

      {error && <ErrorAlert error={error} onRetry={reload} />}

      {loading && !data ? (
        <Loading text="Memuat daftar tagihan bulanan..." />
      ) : bills.length === 0 ? (
        <EmptyState
          title={
            hasExtraFilters
              ? 'Tidak ada tagihan yang cocok'
              : isAllPeriods
                ? 'Tidak ada tagihan belum lunas'
                : `Tidak ada tagihan belum lunas pada ${formatPeriodLabel(period)}`
          }
          action={
            hasExtraFilters ? (
              <button
                type="button"
                onClick={() => {
                  setQueryInput('');
                  updateParams({ q: '', overdue: '', page: 1 });
                }}
                className="key key-quiet"
              >
                {isAllPeriods ? 'Tampilkan semua tagihan' : 'Tampilkan semua tagihan bulan ini'}
              </button>
            ) : null
          }
        >
          {hasExtraFilters
            ? 'Coba hapus kata kunci atau matikan filter lewat tempo.'
            : 'Tagihan muncul otomatis saat nota pelanggan bulanan sudah diserahkan dan belum dilunasi.'}
        </EmptyState>
      ) : (
        <div className="panel overflow-hidden">
          <table className="data-table data-table-responsive">
            <thead>
              <tr>
                <th>Pelanggan</th>
                <th>Periode</th>
                <th>Jumlah nota</th>
                <th>Total tagihan</th>
                <th>Jatuh tempo</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {bills.map((bill) => {
                const customer = bill.customer ?? {};
                const billPeriod = bill.period ?? period;
                return (
                  <tr key={`${customer.id}-${billPeriod}`}>
                    <td data-primary="true" data-label="Pelanggan">
                      <Link
                        to={`/tagihan/${customer.id}?period=${encodeURIComponent(billPeriod)}`}
                        className="font-display text-lg font-semibold text-accent hover:underline"
                      >
                        {customer.name ?? 'Pelanggan'}
                      </Link>
                      {customer.phone && <p className="text-sm text-muted num">{customer.phone}</p>}
                    </td>
                    <td data-label="Periode" className="text-ink-2">
                      {formatPeriodLabel(billPeriod)}
                    </td>
                    <td data-label="Jumlah nota" className="num text-ink">
                      {bill.orderCount} nota
                    </td>
                    <td data-label="Total tagihan" className="font-display text-lg font-semibold text-ink">
                      <Rupiah amount={bill.amount} />
                    </td>
                    <td data-label="Jatuh tempo" className="text-ink-2">
                      {formatDate(bill.dueDate)}
                    </td>
                    <td data-label="Status">
                      <PaymentStatusBadge status="BELUM_LUNAS" overdue={Boolean(bill.isOverdue)} />
                    </td>
                    <td data-actions="true" data-label="Aksi">
                      <div className="flex flex-wrap gap-2">
                        <Link
                          to={`/tagihan/${customer.id}?period=${encodeURIComponent(billPeriod)}`}
                          className="key key-primary key-quiet"
                        >
                          Lihat & lunasi
                        </Link>
                        {bill.isOverdue && customer.phone && (
                          <WaButton
                            phone={customer.phone}
                            message={buildOverdueWaMessage({ ...bill, period: billPeriod })}
                            label="Ingatkan via WA"
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination pagination={pagination} onPageChange={(nextPage) => updateParams({ page: nextPage })} />
    </section>
  );
}
