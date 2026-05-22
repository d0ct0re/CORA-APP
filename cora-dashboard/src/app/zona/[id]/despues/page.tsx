import Link from "next/link";

export default function ZonaDespuesPage({ params }: { params: { id: string } }) {
  return (
    <main className="min-h-screen bg-white px-6 py-8">
      <h1 className="text-6xl font-bold text-cora-textPrimary">Foto final</h1>
      <p className="text-3xl text-cora-textSecondary">{params.id.replace("_", " ")}</p>

      <div className="mt-6 flex h-72 items-center justify-center rounded-3xl bg-emerald-100 text-center">
        <div>
          <p className="text-7xl text-cora-success">✓</p>
          <p className="mt-2 text-4xl font-semibold text-cora-textPrimary">Foto capturada</p>
        </div>
      </div>

      <h2 className="mt-8 text-5xl font-bold text-cora-textPrimary">¿El área quedó limpia?</h2>
      <p className="mt-3 text-6xl">⭐ ⭐ ⭐ ⭐ ⭐</p>

      <div className="mt-12 space-y-4">
        <Link
          href={`/zona/${params.id}/completada`}
          className="block rounded-2xl bg-cora-primary py-4 text-center text-4xl font-semibold text-white"
        >
          ✓ Confirmar y guardar
        </Link>
        <Link
          href={`/zona/${params.id}/progreso`}
          className="block rounded-2xl border border-slate-200 py-4 text-center text-4xl font-semibold text-slate-500"
        >
          ↺ Retomar foto
        </Link>
      </div>
    </main>
  );
}

