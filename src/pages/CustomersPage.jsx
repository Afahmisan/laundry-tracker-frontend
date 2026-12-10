import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import CustomerForm from '../components/CustomerForm.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import { IconPlus, IconSearch } from '../components/Icons.jsx';
import Loading from '../components/Loading.jsx';
import Pagination from '../components/Pagination.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useOptions } from '../hooks/useOptions.js';
import { PAYMENT_TYPE_LABELS, unwrapList } from '../lib/format.js';

export default function CustomersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const paymentType = searchParams.get('paymentType') ?? '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [queryInput, setQueryInput] = useState(q);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    setQueryInput(q);
  }, [q]);

  const { options, labels } = useOptions();
  const { data, loading, error, reload } = useFetch('/customers', {
    q: q || undefined,
    paymentType: paymentType || undefined,
    page,
    pageSize: 10,
  });

  const customers = unwrapList(data, 'customers');
  const pagination = data?.pagination;
  const hasFilters = Boolean(q || paymentType);

  function updateParams(updates) {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (v === undefined || v === null || v === '') next.delete(k);
      else next.set(k, String(v));
    }
    setSearchParams(next);
  }

  function handleSearch(e) {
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
          <h1>Pelanggan</h1>
          <p className="mt-1 text-ink-2">Cari berdasarkan nama atau nomor WA, atau daftarkan pelanggan baru.</p>
        </div>
        <button
          type="button"
          aria-expanded={showCreate}
          onClick={() => setShowCreate((prev) => !prev)}
          className="key key-primary w-full sm:w-auto"
        >
          <IconPlus size={20} />
          <span>{showCreate ? 'Tutup formulir' : 'Tambah pelanggan'}</span>
        </button>
      </div>

      {showCreate && (
        <section aria-labelledby="new-customer-heading" className="panel p-5">
          <h2 id="new-customer-heading" className="mb-4 text-xl">
            Daftarkan pelanggan baru
          </h2>
          <CustomerForm
            paymentTypes={options?.paymentTypes ?? []}
            submitLabel="Simpan pelanggan"
            onCancel={() => setShowCreate(false)}
            onSaved={() => {
              setShowCreate(false);
              reload();
            }}
          />
        </section>
      )}

      <search>
        <form onSubmit={handleSearch} className="panel grid gap-3 p-4 sm:grid-cols-[1fr_auto_auto]">
          <div>
            <label htmlFor="customer-search" className="field-label">
              Cari nama atau nomor WA
            </label>
            <input
              id="customer-search"
              name="q"
              type="search"
              className="field field-compact"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Ketik nama atau nomor WA"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
            />
          </div>

          <div>
            <label htmlFor="customer-payment-type" className="field-label">
              Tipe bayar
            </label>
            <select
              id="customer-payment-type"
              name="paymentType"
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

          <div className="flex items-end gap-2">
            <button type="submit" className="key key-quiet w-full sm:w-auto">
              <IconSearch size={18} />
              <span>Cari</span>
            </button>
            {hasFilters && (
              <button type="button" onClick={handleReset} className="key key-quiet">
                Reset
              </button>
            )}
          </div>
        </form>
      </search>

      {error && <ErrorAlert error={error} onRetry={reload} />}

      {loading && !data ? (
        <Loading text="Memuat daftar pelanggan..." />
      ) : customers.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'Pelanggan tidak ditemukan' : 'Belum ada pelanggan terdaftar'}
          action={
            hasFilters ? (
              <button type="button" onClick={handleReset} className="key key-quiet">
                Tampilkan semua pelanggan
              </button>
            ) : (
              <button type="button" onClick={() => setShowCreate(true)} className="key key-primary">
                Tambah pelanggan pertama
              </button>
            )
          }
        >
          {hasFilters
            ? 'Coba kata kunci lain atau ubah filter tipe bayar.'
            : 'Daftarkan pelanggan lebih dulu sebelum membuat nota cucian.'}
        </EmptyState>
      ) : (
        <div className="panel overflow-hidden">
          <table className="data-table data-table-responsive">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Nomor WA</th>
                <th>Tipe bayar</th>
                <th>Alamat</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td data-primary="true" data-label="Nama">
                    <Link
                      to={`/pelanggan/${customer.id}`}
                      className="font-display text-lg font-semibold text-accent hover:underline"
                    >
                      {customer.name}
                    </Link>
                  </td>
                  <td data-label="Nomor WA" className="num text-ink-2">
                    {customer.phone}
                  </td>
                  <td data-label="Tipe bayar">
                    <span
                      className={`inline-flex rounded-input border px-2.5 py-0.5 font-display text-sm font-medium ${
                        customer.paymentType === 'BULANAN'
                          ? 'border-accent-2 bg-accent-wash text-accent'
                          : 'border-rule-2 bg-paper-2 text-ink-2'
                      }`}
                    >
                      {labels.paymentType[customer.paymentType] ?? PAYMENT_TYPE_LABELS[customer.paymentType] ?? customer.paymentType}
                    </span>
                  </td>
                  <td data-label="Alamat" className="text-ink-2">
                    {customer.address || 'Belum diisi'}
                  </td>
                  <td data-actions="true" data-label="Aksi">
                    <div className="flex flex-wrap gap-2">
                      <Link to={`/pelanggan/${customer.id}`} className="key key-quiet">
                        Detail
                      </Link>
                      <Link to={`/nota/baru?customerId=${customer.id}`} className="key key-quiet">
                        Buat nota
                      </Link>
                    </div>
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
