import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '../api/client.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import { IconBag, IconBox, IconCheck, IconIron, IconPlus, IconTruck, IconWash } from '../components/Icons.jsx';
import Loading from '../components/Loading.jsx';
import OrderCard from '../components/OrderCard.jsx';
import Pagination from '../components/Pagination.jsx';
import Rupiah from '../components/Rupiah.jsx';
import WaButton from '../components/WaButton.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useOptions } from '../hooks/useOptions.js';
import { buildOrderDoneWaMessage, unwrapList, unwrapOrder } from '../lib/format.js';

const QUEUE_TABS = [
  {
    key: 'WASH',
    label: 'Cuci',
    Icon: IconWash,
    emptyTitle: 'Tidak ada cucian yang perlu dicuci',
    emptyText: 'Semua cucian baru yang perlu dicuci sudah masuk mesin atau selesai diproses.',
  },
  {
    key: 'IRON',
    label: 'Setrika',
    Icon: IconIron,
    emptyTitle: 'Tidak ada cucian yang perlu disetrika',
    emptyText: 'Belum ada cucian siap setrika untuk saat ini.',
  },
  {
    key: 'PACK',
    label: 'Packing',
    Icon: IconBox,
    emptyTitle: 'Tidak ada cucian yang perlu dikemas',
    emptyText: 'Cucian dari layanan yang perlu dikemas muncul di sini setelah dicuci atau disetrika.',
  },
  {
    key: 'FINISH',
    label: 'Selesai',
    Icon: IconCheck,
    emptyTitle: 'Tidak ada cucian yang siap diselesaikan',
    emptyText: 'Cucian yang sedang di tahap terakhir pengerjaan muncul di sini untuk ditandai selesai.',
  },
  {
    key: 'DELIVER',
    label: 'Antar',
    Icon: IconTruck,
    emptyTitle: 'Tidak ada cucian yang perlu diantar',
    emptyText: 'Cucian selesai dengan metode diantar akan muncul di sini.',
  },
  {
    key: 'PICKUP',
    label: 'Siap Diambil',
    Icon: IconBag,
    emptyTitle: 'Tidak ada cucian yang siap diambil',
    emptyText: 'Cucian selesai yang akan diambil pelanggan akan muncul di sini.',
  },
];

export default function TodayWorkPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') ?? 'WASH';
  const activeTab = QUEUE_TABS.some((t) => t.key === rawTab) ? rawTab : 'WASH';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const tabRefs = useRef([]);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [doneOrder, setDoneOrder] = useState(null);
  const [handoverTarget, setHandoverTarget] = useState(null);
  const [handoverBusy, setHandoverBusy] = useState(false);
  const [handoverError, setHandoverError] = useState(null);

  const { labels } = useOptions();
  const {
    data: dashboardData,
    reload: reloadDashboard,
  } = useFetch('/dashboard');

  const {
    data: ordersData,
    loading,
    error,
    reload: reloadOrders,
  } = useFetch('/orders', {
    queue: activeTab,
    sortBy: 'createdAt',
    sortOrder: 'asc',
    page,
    pageSize: 20,
  });

  const queues = dashboardData?.queues ?? {};
  const orders = unwrapList(ordersData, 'orders');
  const pagination = ordersData?.pagination;
  const activeMeta = QUEUE_TABS.find((t) => t.key === activeTab) ?? QUEUE_TABS[0];

  function selectTab(tabKey) {
    setActionError(null);
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabKey);
    next.delete('page');
    setSearchParams(next);
  }

  function handleTabKeyDown(e, index) {
    let nextIndex = null;
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % QUEUE_TABS.length;
    else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + QUEUE_TABS.length) % QUEUE_TABS.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = QUEUE_TABS.length - 1;
    if (nextIndex !== null) {
      e.preventDefault();
      tabRefs.current[nextIndex]?.focus();
      selectTab(QUEUE_TABS[nextIndex].key);
    }
  }

  async function refreshAll() {
    await Promise.all([reloadOrders({ silent: true }), reloadDashboard({ silent: true })]);
  }

  // part is set when a mixed nota advances one of its parts.
  async function handleAdvance(order, part) {
    setBusyId(order.id);
    setActionError(null);
    setDoneOrder(null);
    try {
      const res = await api(`/orders/${order.id}/advance`, {
        method: 'POST',
        body: part ? { fromStatus: part.status, part: part.key } : { fromStatus: order.status },
      });
      const updated = unwrapOrder(res);
      if (updated?.status === 'SELESAI') {
        setDoneOrder({ ...order, ...updated });
      }
      await refreshAll();
    } catch (err) {
      if (err.code === 'STATUS_CHANGED') {
        setActionError({ message: 'Status nota sudah berubah di perangkat lain. Daftar dimuat ulang.' });
        await refreshAll();
      } else {
        setActionError(err);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmHandover() {
    if (!handoverTarget) return;
    setHandoverBusy(true);
    setHandoverError(null);
    try {
      await api(`/orders/${handoverTarget.id}/handover`, { method: 'POST' });
      setHandoverTarget(null);
      await refreshAll();
    } catch (err) {
      if (err.status === 409) {
        setHandoverTarget(null);
        setActionError({ message: err.message || 'Status nota sudah berubah. Daftar dimuat ulang.' });
        await refreshAll();
      } else {
        setHandoverError(err);
      }
    } finally {
      setHandoverBusy(false);
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1>Kerja hari ini</h1>
          <p className="mt-1 text-ink-2">Urut dari cucian paling lama masuk agar dikerjakan lebih dulu.</p>
        </div>
        <Link to="/nota/baru" className="key key-primary w-full sm:w-auto">
          <IconPlus size={20} />
          <span>Buat nota baru</span>
        </Link>
      </div>

      <div
        role="tablist"
        aria-label="Antrean kerja harian"
        className="flex overflow-x-auto border-b border-rule-2 bg-key-face rounded-t-card"
      >
        {QUEUE_TABS.map((tab, index) => {
          const selected = tab.key === activeTab;
          const count = queues[tab.key];
          const Icon = tab.Icon;

          return (
            <button
              key={tab.key}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={`queue-tab-${tab.key}`}
              type="button"
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectTab(tab.key)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
              className="tab-btn"
            >
              <Icon size={18} />
              <span>{tab.label}</span>
              {typeof count === 'number' && (
                <span
                  className={`inline-flex min-w-6 items-center justify-center rounded-pill px-2 py-0.5 text-sm font-semibold num ${
                    selected ? 'bg-accent text-accent-ink' : 'bg-paper-3 text-ink-2'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {doneOrder && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-success bg-success-wash p-4 text-success-ink"
        >
          <div>
            <p className="font-display font-semibold">
              Nota #{doneOrder.id} ({doneOrder.customer?.name ?? 'Pelanggan'}) sudah selesai.
            </p>
            <p className="text-sm">Kirim kabar ke pelanggan lewat WA sekarang.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {doneOrder.customer?.phone && (
              <WaButton
                phone={doneOrder.customer.phone}
                message={buildOrderDoneWaMessage(doneOrder)}
                label="Kirim WA: cucian selesai"
                primary
              />
            )}
            <button type="button" onClick={() => setDoneOrder(null)} className="key key-quiet">
              Tutup
            </button>
          </div>
        </div>
      )}

      {actionError && <ErrorAlert error={actionError} />}
      {error && <ErrorAlert error={error} onRetry={reloadOrders} />}

      <div role="tabpanel" aria-labelledby={`queue-tab-${activeTab}`} className="space-y-4">
        {loading && !ordersData ? (
          <Loading text={`Memuat antrean ${activeMeta.label.toLowerCase()}...`} />
        ) : orders.length === 0 ? (
          <EmptyState
            title={activeMeta.emptyTitle}
            action={
              <Link to="/nota/baru" className="key key-quiet">
                Buat nota baru
              </Link>
            }
          >
            {activeMeta.emptyText}
          </EmptyState>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                labels={labels}
                busy={busyId === order.id}
                showAddress={activeTab === 'DELIVER'}
                onAdvance={handleAdvance}
                onHandover={(target) => {
                  setHandoverError(null);
                  setHandoverTarget(target);
                }}
              />
            ))}
          </div>
        )}

        <Pagination
          pagination={pagination}
          onPageChange={(nextPage) => {
            const next = new URLSearchParams(searchParams);
            next.set('page', String(nextPage));
            setSearchParams(next);
          }}
        />
      </div>

      <ConfirmDialog
        open={Boolean(handoverTarget)}
        title={handoverTarget ? `Serahkan Nota #${handoverTarget.id}?` : 'Serahkan cucian?'}
        confirmLabel={
          handoverTarget?.customer?.paymentType === 'LANGSUNG'
            ? 'Ya, serahkan & lunasi'
            : 'Ya, serahkan'
        }
        busy={handoverBusy}
        error={handoverError}
        onConfirm={handleConfirmHandover}
        onClose={() => {
          setHandoverTarget(null);
          setHandoverError(null);
        }}
      >
        {handoverTarget && (
          <>
            <p>
              Pelanggan: <strong className="text-ink">{handoverTarget.customer?.name}</strong>
            </p>
            {handoverTarget.customer?.paymentType === 'LANGSUNG' ? (
              <div className="rounded-input border border-accent-2 bg-accent-wash p-4 text-accent">
                <p className="text-sm font-medium">Total yang harus dibayar sekarang</p>
                <p className="mt-1 font-display text-2xl font-semibold">
                  <Rupiah amount={handoverTarget.total} />
                </p>
                <p className="mt-1 text-sm text-accent-deep">
                  Pastikan uang sudah diterima sebelum menekan tombol konfirmasi. Status nota langsung berubah menjadi Lunas.
                </p>
              </div>
            ) : (
              <div className="rounded-input border border-rule-2 bg-paper-2 p-4 text-ink-2">
                <p className="font-medium text-ink">Pelanggan bulanan</p>
                <p className="mt-1 text-sm">
                  Nota sebesar <Rupiah amount={handoverTarget.total} className="font-semibold text-ink" /> tetap berstatus Belum lunas dan masuk ke tagihan bulan ini.
                </p>
              </div>
            )}
          </>
        )}
      </ConfirmDialog>
    </section>
  );
}
