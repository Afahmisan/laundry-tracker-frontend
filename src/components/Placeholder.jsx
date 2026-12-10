// TODO: replace each use with the real page from the issue number it carries (docs/05-development-plan.md).
export default function Placeholder({ title, issue }) {
  return (
    <section>
      <h1 className="mb-3">{title}</h1>
      <p className="text-ink-2">Halaman ini masih dibuat (issue #{issue}).</p>
    </section>
  );
}
