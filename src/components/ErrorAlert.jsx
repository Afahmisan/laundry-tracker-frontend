export default function ErrorAlert({ error, onRetry }) {
  if (!error) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-input border border-error bg-error-wash p-4 text-error">
      <span className="font-medium">{error.message ?? 'Terjadi kesalahan. Coba lagi.'}</span>
      {onRetry && (
        <button type="button" onClick={() => onRetry()} className="key key-quiet">
          Coba lagi
        </button>
      )}
    </div>
  );
}
