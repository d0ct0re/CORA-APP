import Link from "next/link";

export default function ZonaAntesPage({ params }: { params: { id: string } }) {
  return (
    <main className="min-h-screen bg-white px-6 py-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="rounded-full border p-2 text-xl">
          ←
        </Link>
        <div>
          <p className="text-sm tracking-wide text-cora-textSecondary">FOTO INICIAL</p>
          <h1 className="text-5xl font-bold text-cora-textPrimary">{params.id.replace("_", " ")}</h1>
        </div>
      </div>

      <section className="mt-20 text-center">
        <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-full bg-cyan-50 text-6xl text-cora-primary">📷</div>
        <h2 className="mt-8 text-5xl font-bold text-cora-textPrimary">Fotografía el estado INICIAL del área</h2>
        <p className="mt-4 text-3xl text-cora-textSecondary">Toma la foto antes de comenzar a limpiar</p>
      </section>

      <Link
        href={`/zona/${params.id}/progreso`}
        className="fixed bottom-6 left-6 right-6 rounded-2xl bg-cora-primary py-4 text-center text-3xl font-semibold text-white"
      >
        📷 Tomar foto inicial
      </Link>
    </main>
  );
}

