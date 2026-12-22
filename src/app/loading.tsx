export default function MemuatHalaman() {
  return (
    <main aria-busy="true" className="mx-auto w-[calc(100%-2rem)] max-w-3xl py-6">
      <p role="status" className="mb-4 font-semibold text-sekunder">Memuat halaman…</p>
      <div aria-hidden="true" className="grid gap-3 sm:grid-cols-2">
        <div className="h-24 rounded-kartu bg-brand-100" />
        <div className="h-24 rounded-kartu bg-brand-100" />
      </div>
    </main>
  );
}
