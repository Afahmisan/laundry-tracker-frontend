// Penanda halaman yang belum dikerjakan. Hapus saat halaman diimplementasikan.
export default function Placeholder({ title, issue }) {
  return (
    <section>
      <h1 className="mb-2 text-2xl font-bold">{title}</h1>
      <p className="text-slate-500">Belum dikerjakan (issue #{issue}).</p>
    </section>
  );
}
