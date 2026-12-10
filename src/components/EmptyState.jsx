// `action` is the one control that fills this view (e.g. a link to create the first nota).
export default function EmptyState({ title, children, action }) {
  return (
    <div className="rounded-card border border-dashed border-rule-2 p-8 text-center">
      <p className="font-display text-lg font-semibold text-ink">{title}</p>
      {children && <p className="mx-auto mt-2 text-ink-2">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
