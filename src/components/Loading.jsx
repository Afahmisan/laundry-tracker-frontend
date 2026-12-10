export default function Loading({ text = 'Memuat data...' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 p-8 text-ink-2">
      <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-rule-2 border-t-accent" />
      {text}
    </div>
  );
}
