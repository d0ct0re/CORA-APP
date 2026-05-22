"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { fetchOperarioDashboard } from "@/lib/coraData";
import type { ZonaItem } from "@/lib/mock";
import { statsTurno as mockStats, zonasTurno as mockZonas } from "@/lib/mock";

export default function DashboardPage() {
  const [nombre, setNombre] = useState("…");
  const [zonas, setZonas] = useState<ZonaItem[]>(mockZonas);
  const [stats, setStats] = useState(mockStats);
  const [loading, setLoading] = useState(true);
  const [fuente, setFuente] = useState<"firebase" | "demo">("demo");

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const data = await fetchOperarioDashboard(user.uid);
        setNombre(data.nombre);
        setZonas(data.zonas.length ? data.zonas : mockZonas);
        setStats(data.stats);
        setFuente(data.fromFirebase ? "firebase" : "demo");
      } catch {
        setZonas(mockZonas);
        setStats(mockStats);
        setFuente("demo");
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, []);

  const fecha = new Date().toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <main className="min-h-screen bg-cora-card px-6 py-6">
      <header className="rounded-[28px] bg-cora-background p-6 text-white">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xl text-slate-300">Hola,</p>
            <h1 className="text-5xl font-bold">{loading ? "Cargando…" : nombre}</h1>
            <p className="mt-1 text-xl capitalize text-slate-400">{fecha}</p>
            <p className="mt-2 text-sm text-slate-500">
              {fuente === "firebase" ? "● Conectado a Firebase" : "○ Modo demo (configura .env.local)"}
            </p>
          </div>
          <button type="button" className="rounded-full bg-white/10 p-3 text-2xl">
            ↪
          </button>
        </div>
      </header>

      <section className="mt-4 grid grid-cols-2 gap-3">
        {[
          { label: "Completadas", value: stats.completadas.toString() },
          { label: "Pendientes", value: stats.pendientes.toString(), dark: true },
          { label: "Prom. tiempo", value: `${stats.promedioMin} min` },
          { label: "Cumplimiento", value: `${stats.cumplimiento}%` },
        ].map((card) => (
          <article key={card.label} className="cora-card p-4">
            <p
              className={`text-6xl font-bold ${card.dark ? "text-slate-500" : "text-cora-primary"}`}
            >
              {card.value}
            </p>
            <p className="text-2xl text-cora-textSecondary">{card.label}</p>
          </article>
        ))}
      </section>

      <h2 className="mt-5 text-4xl font-bold text-cora-textPrimary">Zonas del turno</h2>
      <section className="mt-3 space-y-4 pb-24">
        {zonas.map((zona) => (
          <article key={zona.id} className="cora-card flex items-center gap-4 p-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-50 text-2xl">
              {zona.tipo === "baño"
                ? "🚻"
                : zona.tipo === "nave"
                  ? "🏭"
                  : zona.tipo === "oficina"
                    ? "🏢"
                    : "🚶"}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-4xl font-semibold text-cora-textPrimary">
                {zona.nombre}
              </h3>
              <p className="text-2xl text-cora-textSecondary">
                {zona.tipo} · {zona.metros2}m²
              </p>
              <div className="mt-2 flex items-center gap-3">
                {zona.estado === "COMPLETADA" && (
                  <span className="badge-completada">COMPLETADA</span>
                )}
                {zona.estado === "PENDIENTE" && (
                  <span className="badge-pendiente">PENDIENTE</span>
                )}
                {zona.estado === "EN_PROGRESO" && (
                  <span className="badge-progreso">EN PROGRESO</span>
                )}
                {zona.estado === "EN_PROGRESO" && zona.tiempo && (
                  <span className="text-xl font-bold text-amber-500">{zona.tiempo}</span>
                )}
              </div>
            </div>
            {zona.estado === "PENDIENTE" ? (
              <Link
                href={`/zona/${zona.id}/antes`}
                className="rounded-2xl bg-cora-primary px-5 py-3 text-2xl font-semibold text-white"
              >
                ▶ Iniciar
              </Link>
            ) : (
              <Link
                href={`/zona/${zona.id}/${zona.estado === "EN_PROGRESO" ? "progreso" : "completada"}`}
                className="px-2 text-4xl text-slate-400"
              >
                ›
              </Link>
            )}
          </article>
        ))}
      </section>

      <Link
        href="/resumen"
        className="fixed bottom-6 right-6 flex h-14 w-14 items-center justify-center rounded-full bg-cora-primary text-2xl text-white shadow-lg"
      >
        i
      </Link>
    </main>
  );
}
