export default function ResumenPage() {
  return (
    <main className="min-h-screen bg-cora-card px-6 py-4">
      <header className="rounded-t-2xl bg-cora-background p-5 text-white">
        <h1 className="text-5xl font-bold">Resumen del turno</h1>
      </header>

      <section className="flex flex-col items-center py-10">
        <div className="relative flex h-36 w-36 items-center justify-center rounded-full border-[12px] border-slate-200">
          <span className="text-4xl font-bold text-slate-300">0%</span>
        </div>
        <p className="mt-5 text-3xl text-cora-textSecondary">0 de 3 zonas completadas</p>
      </section>

      <div className="fixed bottom-6 left-6 right-6 cora-card bg-cora-primary p-5 text-white">
        <p className="text-lg tracking-wide text-white/90">EFICIENCIA PROMEDIO</p>
        <p className="text-6xl font-bold">0.55 min/m²</p>
      </div>
    </main>
  );
}

