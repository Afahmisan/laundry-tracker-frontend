import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import Loading from '../components/Loading.jsx';
import RevenueChart from '../components/RevenueChart.jsx';
import Rupiah from '../components/Rupiah.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useOptions } from '../hooks/useOptions.js';
import { usePolling } from '../hooks/usePolling.js';
import {
  currentJakartaDate,
  currentJakartaMonthRange,
  formatTime,
  getJakartaParts,
  STATUS_LABELS,
  unwrapList,
} from '../lib/format.js';

const STATUS_ORDER = ['DITERIMA', 'DICUCI', 'DISETRIKA', 'DIKEMAS', 'SELESAI', 'DIAMBIL', 'DIANTAR'];
const QUEUE_ITEMS = [
  { key: 'WASH', label: 'Perlu dicuci' },
  { key: 'IRON', label: 'Perlu disetrika' },
  { key: 'PACK', label: 'Perlu dikemas' },
  { key: 'FINISH', label: 'Siap diselesaikan' },
  { key: 'DELIVER', label: 'Siap diantar' },
  { key: 'PICKUP', label: 'Siap diambil' },
];

function buildDailySeries(payments) {
  const byDay = new Map();
  for (const payment of payments) {
    if (!payment?.createdAt) continue;
    const { year, month, day } = getJakartaParts(new Date(payment.createdAt));
    const dateKey = `${year}-${month}-${day}`;
    byDay.set(dateKey, (byDay.get(dateKey) ?? 0) + Number(payment.amount ?? 0));
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, amount]) => ({ date, amount }));
}

export default function DashboardPage() {
  const { user } = useAuth();
  const isOwner = user?.role === 'OWNER';
  const [searchParams, setSearchParams] = useSearchParams();
  const defaultRange = useMemo(() => currentJakartaMonthRange(), []);

  const dateFrom = searchParams.get('dateFrom') ?? defaultRange.dateFrom;
  const dateTo = searchParams.get('dateTo') ?? defaultRange.dateTo;

  const { labels } = useOptions();
  const { data, loading, error, reload } = useFetch('/dashboard', {
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  });

  const [lastUpdated, setLastUpdated] = useState(null);
  const [payments, setPayments] = useState([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);

  const loadPayments = useCallback(
    async ({ silent = false } = {}) => {
      if (!isOwner) return;
      if (!silent) setPaymentsLoading(true);
      try {
        const res = await api('/payments', {
          query: {
            dateFrom: dateFrom || undefined,
            dateTo: dateTo || undefined,
            page: 1,
            pageSize: 50,
          },
        });
        setPayments(unwrapList(res, 'payments'));
      } catch {
        // Revenue chart stays non-blocking when /payments is empty or unavailable.
      } finally {
        setPaymentsLoading(false);
      }
    },
    [isOwner, dateFrom, dateTo],
  );

  useEffect(() => {
    if (data) setLastUpdated(new Date());
  }, [data]);

  useEffect(() => {
    if (isOwner && !Array.isArray(data?.money?.dailyRevenue)) {
      loadPayments();
    }
  }, [isOwner, data?.money?.dailyRevenue, loadPayments]);

  const refreshAll = useCallback(async () => {
    await reload({ silent: true });
    if (isOwner && !Array.isArray(data?.money?.dailyRevenue)) {
      await loadPayments({ silent: true });
    }
    setLastUpdated(new Date());
  }, [reload, isOwner, data?.money?.dailyRevenue, loadPayments]);

  usePolling(refreshAll, 30000);

  function setRange(nextFrom, nextTo) {
    const next = new URLSearchParams();
    if (nextFrom) next.set('dateFrom', nextFrom);
    if (nextTo) next.set('dateTo', nextTo);
    setSearchParams(next);
  }

  const dashboard = data?.data ?? data;
  const ordersByStatus = dashboard?.ordersByStatus ?? {};
  const queues = dashboard?.queues ?? {};
  const money = isOwner ? dashboard?.money : null;
  const totalOrdersInRange = STATUS_ORDER.reduce((sum, key) => sum + Number(ordersByStatus[key] ?? 0), 0);

  const revenueSeries = useMemo(() => {
    if (Array.isArray(money?.dailyRevenue)) return money.dailyRevenue;
    return buildDailySeries(payments);
  }, [money?.dailyRevenue, payments]);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1>Dashboard operasional</h1>
          <p className="mt-1 text-ink-2">
            Diperbarui otomatis setiap 30 detik dan saat tab aktif kembali.
            {lastUpdated ? ` Terakhir diperbarui pukul ${formatTime(lastUpdated)} WIB.` : ''}
          </p>
        </div>
        <button type="button" onClick={refreshAll} className="key key-quiet w-full sm:w-auto">
          Perbarui sekarang
        </button>
      </div>

      <search>
        <div className="panel grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto]">
          <div>
            <label htmlFor="dash-date-from" className="field-label">
              Dari tanggal
            </label>
            <input
              id="dash-date-from"
              type="date"
              className="field field-compact"
              value={dateFrom}
              onChange={(e) => setRange(e.target.value, dateTo)}
            />
          </div>
          <div>
            <label htmlFor="dash-date-to" className="field-label">
              Sampai tanggal
            </label>
            <input
              id="dash-date-to"
              type="date"
              className="field field-compact"
              value={dateTo}
              onChange={(e) => setRange(dateFrom, e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <button
              type="button"
              onClick={() => {
                const today = currentJakartaDate();
                setRange(today, today);
              }}
              className="key key-quiet"
            >
              Hari ini
            </button>
            <button
              type="button"
              onClick={() => {
                const range = currentJakartaMonthRange();
                setRange(range.dateFrom, range.dateTo);
              }}
              className="key key-quiet"
            >
              Bulan ini
            </button>
          </div>
        </div>
      </search>

      {error && <ErrorAlert error={error} onRetry={reload} />}

      {loading && !dashboard ? (
        <Loading text="Memuat ringkasan dashboard..." />
      ) : dashboard ? (
        <>
          <section aria-labelledby="dash-queues-heading" className="panel p-5">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="dash-queues-heading" className="text-xl">
                Antrean kerja saat ini
              </h2>
              <p className="text-sm text-ink-2 num">
                Nota masuk hari ini: <strong className="text-ink">{dashboard.ordersToday ?? 0}</strong>
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 border-t border-rule pt-4 sm:grid-cols-3 lg:grid-cols-6">
              {QUEUE_ITEMS.map((item) => (
                <Link
                  key={item.key}
                  to={`/?tab=${item.key}`}
                  className="rounded-input border border-rule bg-paper-2 p-3.5 no-underline transition-colors hover:border-accent hover:bg-accent-wash"
                >
                  <p className="text-sm text-ink-2">{item.label}</p>
                  <p className="mt-1 font-display text-3xl font-semibold text-accent num">
                    {queues[item.key] ?? 0}
                  </p>
                </Link>
              ))}
            </div>
          </section>

          <section aria-labelledby="dash-status-heading" className="panel p-5">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="dash-status-heading" className="text-xl">
                Nota per status pada rentang tanggal
              </h2>
              <p className="text-sm text-ink-2 num">
                Total seluruh nota: <strong className="text-ink">{totalOrdersInRange}</strong>
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 border-t border-rule pt-4 sm:grid-cols-3 lg:grid-cols-6">
              {STATUS_ORDER.map((statusKey) => {
                const qs = new URLSearchParams({ status: statusKey });
                if (dateFrom) qs.set('dateFrom', dateFrom);
                if (dateTo) qs.set('dateTo', dateTo);
                return (
                  <Link
                    key={statusKey}
                    to={`/nota?${qs.toString()}`}
                    className="rounded-input border border-rule p-3 no-underline transition-colors hover:border-accent hover:bg-paper-2"
                  >
                    <p className="text-sm text-ink-2">
                      {labels.orderStatus[statusKey] ?? STATUS_LABELS[statusKey]}
                    </p>
                    <p className="mt-1 font-display text-2xl font-semibold text-ink num">
                      {ordersByStatus[statusKey] ?? 0}
                    </p>
                  </Link>
                );
              })}
            </div>
          </section>

          {isOwner && money && (
            <>
              <section aria-labelledby="dash-money-heading" className="panel p-5">
                <h2 id="dash-money-heading" className="mb-4 text-xl">
                  Ringkasan keuangan pemilik
                </h2>
                <dl className="grid gap-4 border-t border-rule pt-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="space-y-1">
                    <dt className="text-sm text-muted">Uang diterima hari ini</dt>
                    <dd className="font-display text-2xl font-semibold text-ink">
                      <Rupiah amount={money.receivedToday} />
                    </dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-sm text-muted">Uang diterima pada rentang ini</dt>
                    <dd className="font-display text-2xl font-semibold text-ink">
                      <Rupiah amount={money.receivedInRange} />
                    </dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-sm text-muted">Tagihan bulanan belum lunas</dt>
                    <dd className="font-display text-2xl font-semibold text-ink">
                      <Link to="/tagihan?period=ALL" className="underline decoration-rule-2 underline-offset-4 hover:decoration-ink">
                        <Rupiah amount={money.unpaidMonthly} />
                      </Link>
                    </dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-sm text-muted">Pelanggan lewat tempo</dt>
                    <dd
                      className={`font-display text-2xl font-semibold num ${
                        money.overdueCustomers > 0 ? 'text-error' : 'text-ink'
                      }`}
                    >
                      <Link to="/tagihan?period=ALL&overdue=true" className="underline decoration-rule-2 underline-offset-4 hover:decoration-current">
                        {money.overdueCustomers ?? 0} pelanggan
                      </Link>
                    </dd>
                  </div>
                </dl>
              </section>

              <section aria-labelledby="dash-revenue-chart-heading" className="panel space-y-3 p-5">
                <div>
                  <h2 id="dash-revenue-chart-heading" className="text-xl">
                    Pendapatan harian dalam rentang terpilih
                  </h2>
                  <p className="mt-1 text-sm text-ink-2">
                    Menampilkan jumlah uang masuk per hari berdasarkan pembayaran yang tercatat.
                  </p>
                </div>
                <RevenueChart series={revenueSeries} loading={paymentsLoading} />
              </section>
            </>
          )}
        </>
      ) : null}
    </section>
  );
}
