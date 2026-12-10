// Menampilkan pesan error dari API (ApiError.message), dengan tombol coba lagi opsional.
export default function ErrorAlert({ error, onRetry }) {
  if (!error) return null;
  return (
    <div role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-red-50 p-4 text-red-700">
      <span>{error.message ?? 'Terjadi kesalahan'}</span>
      {onRetry && (
        <button type="button" onClick={() => onRetry()} className="rounded-lg bg-white px-3 py-1 font-medium shadow-sm">
          Coba lagi
        </button>
      )}
    </div>
  );
}
