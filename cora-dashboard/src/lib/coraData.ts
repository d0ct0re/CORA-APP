import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "./firebase";
import type { EstadoZona, ZonaItem } from "./mock";
import { statsTurno as mockStats, zonasTurno as mockZonas } from "./mock";

export function mapEstadoZona(
  registro: { fotoDespuesUrl?: string } | undefined
): EstadoZona {
  if (!registro) return "PENDIENTE";
  if (!registro.fotoDespuesUrl) return "EN_PROGRESO";
  return "COMPLETADA";
}

export async function fetchOperarioDashboard(uid: string) {
  if (!isFirebaseConfigured() || !db) {
    return {
      nombre: "Operario (demo)",
      zonas: mockZonas,
      stats: mockStats,
      fromFirebase: false,
    };
  }

  const operarioSnap = await getDoc(doc(db, "operarios", uid));
  const operario = operarioSnap.data() as
    | { nombre?: string; turnoActivoId?: string }
    | undefined;
  const nombre = operario?.nombre || "Operario";
  const turnoId = operario?.turnoActivoId;

  if (!turnoId) {
    return {
      nombre,
      zonas: [] as ZonaItem[],
      stats: { completadas: 0, pendientes: 0, promedioMin: 0, cumplimiento: 0 },
      fromFirebase: true,
    };
  }

  const turnoSnap = await getDoc(doc(db, "turnos", turnoId));
  const zonaIds = (turnoSnap.data()?.zonaIds as string[] | undefined) || [];

  const registrosSnap = await getDocs(
    query(collection(db, "registros"), where("turnoId", "==", turnoId))
  );
  const registros = registrosSnap.docs.map((d) => ({
    zonaId: d.data().zonaId as string,
    fotoDespuesUrl: (d.data().fotoDespuesUrl as string) || "",
    duracionMinutos: (d.data().duracionMinutos as number) || 0,
  }));

  const zonas: ZonaItem[] = [];
  for (const zonaId of zonaIds) {
    const zonaSnap = await getDoc(doc(db, "zonas", zonaId));
    if (!zonaSnap.exists()) continue;
    const z = zonaSnap.data();
    const reg = registros.find((r) => r.zonaId === zonaId);
    zonas.push({
      id: zonaId,
      nombre: (z.nombre as string) || zonaId,
      tipo: (z.tipo as ZonaItem["tipo"]) || "pasillo",
      metros2: (z.superficieM2 as number) || 0,
      estado: mapEstadoZona(reg),
    });
  }

  const completadas = zonas.filter((z) => z.estado === "COMPLETADA").length;
  const pendientes = zonas.filter((z) => z.estado === "PENDIENTE").length;
  const duraciones = registros
    .map((r) => r.duracionMinutos)
    .filter((d) => d > 0);
  const promedioMin =
    duraciones.length > 0
      ? Math.round(duraciones.reduce((a, b) => a + b, 0) / duraciones.length)
      : 0;
  const total = zonas.length;
  const cumplimiento = total > 0 ? Math.round((completadas * 100) / total) : 0;

  return {
    nombre,
    zonas,
    stats: { completadas, pendientes, promedioMin, cumplimiento },
    fromFirebase: true,
  };
}
