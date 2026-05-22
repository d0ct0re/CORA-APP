import Link from "next/link";

export default function ZonaCompletadaPage({ params }: { params: { id: string } }) {
  return (
    <main className="min-h-screen bg-white px-6 py-8">
      <div className="mx-auto flex h-40 w-40 items-center justify-center rounded-full bg-cora-primary text-8xl text-white">✓</div>
      <h1 className="mt-8 text-center text-6xl font-bold text-cora-textPrimary">¡Zona completada!</h1>
      <p className="text-center text-3xl text-cora-textSecondary">{params.id.replace("_", " ")}</p>

      <div className="mt-6 rounded-3xl bg-cora-primary p-6 text-center text-white">
        <p className="text-xl tracking-widest">TIEMPO TOTAL</p>
        <p className="text-7xl font-bold">00:00:18</p>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4">
        <div className="rounded-3xl bg-amber-50 p-6 text-center">
          <p className="text-5xl">📷</p>
          <p className="mt-2 text-4xl font-semibold text-cora-textPrimary">Antes</p>
        </div>
        <div className="rounded-3xl bg-emerald-50 p-6 text-center">
          <p className="text-5xl">📷</p>
          <p className="mt-2 text-4xl font-semibold text-cora-textPrimary">Después</p>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-slate-200 p-4 text-center">
        <p className="text-2xl text-cora-textSecondary">Eficiencia</p>
        <p className="text-6xl font-bold text-cora-primary">0.01 min/m²</p>
      </div>

      <Link
        href="/dashboard"
        className="mt-7 block rounded-2xl border-2 border-cora-primary py-4 text-center text-4xl font-semibold text-cora-primary"
      >
        ← Volver al turno
      </Link>
    </main>
  );
}

