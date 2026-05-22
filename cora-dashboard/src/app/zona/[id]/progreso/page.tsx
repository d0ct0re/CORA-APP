import Link from "next/link";

export default function ZonaProgresoPage({ params }: { params: { id: string } }) {
  return (
    <main className="min-h-screen bg-cora-background px-6 py-8 text-white">
      <section className="text-center">
        <h1 className="text-6xl font-bold">{params.id.replace("_", " ")}</h1>
        <p className="mt-2 text-3xl text-slate-400">Limpieza en curso</p>
        <p className="mt-20 font-mono text-8xl font-bold text-cora-primary">00:00:00</p>
        <p className="mt-4 text-2xl tracking-widest text-slate-400">• CRONÓMETRO ACTIVO</p>
      </section>

      <div className="mt-14 grid grid-cols-2 gap-y-3 text-4xl text-slate-300">
        <p>Tipo</p>
        <p className="text-right text-white">Pasillo</p>
        <p>Superficie</p>
        <p className="text-right text-white">40 m²</p>
      </div>

      <div className="fixed bottom-6 left-6 right-6 grid grid-cols-2 gap-3">
        <Link
          href={`/zona/${params.id}/despues`}
          className="rounded-2xl border-2 border-cora-primary py-4 text-center text-3xl font-semibold text-cora-primary"
        >
          📷 Foto
        </Link>
        <Link
          href={`/zona/${params.id}/despues`}
          className="rounded-2xl bg-cora-primary py-4 text-center text-3xl font-semibold text-white"
        >
          ✓ Terminar
        </Link>
      </div>
    </main>
  );
}

