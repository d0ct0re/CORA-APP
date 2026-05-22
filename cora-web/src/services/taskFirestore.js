import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase.js'
import { fetchUsuariosUnificados } from './operariosFirestore.js'

const TIPO_TIEMPO = {
  Baños: 30,
  Ventanas: 25,
  Pisos: 35,
  Oficinas: 35,
  Nave: 45,
  Pasillo: 40,
}

function slugify(text) {
  return (text || 'proyecto')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 40)
}

function tiempoMax(tipo, m2) {
  const base = TIPO_TIEMPO[tipo] || 30
  return Math.max(15, Math.round(base + m2 / 20))
}

/** Reparte zonas entre operarios (round-robin). */
function distribuirZonas(zonas, operarioIds) {
  const map = new Map(operarioIds.map((id) => [id, []]))
  zonas.forEach((z, i) => {
    const opId = operarioIds[i % operarioIds.length]
    const lista = map.get(opId)
    lista.push({
      id: crypto.randomUUID(),
      nombre: `${z.tipo} — ${lista.length + 1}`,
      tipo: z.tipo.toLowerCase(),
      superficieM2: z.m2,
      tiempoMaxMinutos: tiempoMax(z.tipo, z.m2),
    })
  })
  return map
}

/**
 * Publica proyecto + una asignación por operario (estado pendiente).
 */
export async function publicarAsignacionProyecto({
  nombreProyecto,
  areaTotalM2,
  zonas,
  operarioIds,
}) {
  if (!db) throw new Error('Firestore no disponible')
  if (!nombreProyecto?.trim()) throw new Error('Nombre del proyecto requerido')
  if (!zonas?.length) throw new Error('Agrega al menos una zona')
  if (!operarioIds?.length) throw new Error('Selecciona al menos un operario')

  const proyectoId = `${slugify(nombreProyecto)}_${Date.now()}`
  const porOperario = distribuirZonas(zonas, operarioIds)

  await setDoc(doc(db, 'proyectos', proyectoId), {
    nombre: nombreProyecto.trim(),
    areaTotal: areaTotalM2 || 0,
    areaTotalM2: areaTotalM2 || 0,
    operarioIds,
    zonas,
    estado: 'activo',
    creadoAt: serverTimestamp(),
    creadoEn: serverTimestamp(),
  })

  const asignacionIds = []
  for (const [operarioId, zonasOp] of porOperario.entries()) {
    const opSnap = await getDoc(doc(db, 'operarios', operarioId))
    const opNombre = opSnap.exists() ? opSnap.data().nombre || '' : ''
    const ref = await addDoc(collection(db, 'asignaciones'), {
      operarioId,
      operarioNombre: opNombre,
      proyectoId,
      proyectoNombre: nombreProyecto.trim(),
      nombreProyecto: nombreProyecto.trim(),
      estado: 'pendiente',
      zonas: zonasOp,
      creadoAt: serverTimestamp(),
      creadoEn: serverTimestamp(),
      actualizadoEn: serverTimestamp(),
      inicioAt: null,
      pausaAt: null,
      finAt: null,
      tiempoTotalMs: null,
    })
    asignacionIds.push({ operarioId, asignacionId: ref.id, zonas: zonasOp.length })
    await setDoc(
      doc(db, 'operarios', operarioId),
      { turnoActivoId: ref.id },
      { merge: true }
    )
  }

  return { proyectoId, asignacionIds }
}

/** Operarios con UID (pueden recibir asignación). */
export async function fetchOperariosParaTask() {
  const { operarios } = await fetchUsuariosUnificados()
  return operarios.filter((o) => o.uid)
}

/** Suscripción en tiempo real a operarios Firestore (merge catálogo). */
export function subscribeOperariosTask(callback) {
  if (!isFirebaseConfigured() || !db) {
    fetchOperariosParaTask().then(callback)
    return () => {}
  }
  return onSnapshot(collection(db, 'operarios'), async () => {
    const ops = await fetchOperariosParaTask()
    callback(ops)
  })
}
