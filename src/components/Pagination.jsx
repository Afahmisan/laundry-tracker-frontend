export default function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages, totalItems } = pagination;

  return (
    <nav aria-label="Navigasi halaman" className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4">
      <p className="text-sm text-ink-2 num">
        Halaman {page} dari {totalPages} ({totalItems} data)
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="key key-quiet"
        >
          Sebelumnya
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="key key-quiet"
        >
          Berikutnya
        </button>
      </div>
    </nav>
  );
}
