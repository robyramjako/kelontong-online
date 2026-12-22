const langkah = ["Keranjang", "Checkout", "Status"] as const;

export function LangkahBelanja({ aktif }: { aktif: (typeof langkah)[number] }) {
  return (
    <nav aria-label="Langkah belanja">
      <ol className="grid w-full max-w-[28.375rem] grid-cols-3 rounded-kontrol border border-garis bg-permukaan p-0.5 text-center text-xs text-sekunder sm:text-sm">
        {langkah.map((nama) => (
          <li key={nama} aria-current={nama === aktif ? "step" : undefined}
            className={`rounded-kontrol px-1 py-1.5 ${nama === aktif ? "bg-brand-100 font-bold text-brand-900" : ""}`}>
            {nama}
          </li>
        ))}
      </ol>
    </nav>
  );
}
