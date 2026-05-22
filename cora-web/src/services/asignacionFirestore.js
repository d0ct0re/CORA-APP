import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase.js'

/** Catálogo base de espacios (mismos nombres que usaba la app demo). */
export const CATALOGO_ZONAS = [
  {
    id: 'zona_bano_norte',
    nombre: 'Baño Norte',
    tipo: 'baño',
    superficieM2: 24,
    tiempoMaxMinutos: 30,
    proyectoId: 'rockwell_norte',
  },
  {
    id: 'zona_oficina_gerencia',
    nombre: 'Oficina Gerencia',
    tipo: 'oficina',
    superficieM2: 42,
    tiempoMaxMinutos: 35,
    proyectoId: 'rockwell_norte',
  },
  {
    id: 'zona_pasillo_principal',
    nombre: 'Pasillo Principal',
    tipo: 'pasillo',
    superficieM2: 65,
    tiempoMaxMinutos: 40,
    proyectoId: 'rockwell_norte',
  },
]

export async function ensureCatalogoZonas() {
  if (!db) throw new Error('Firestore no disponible')
  for (const z of CATALOGO_ZONAS) {
    await setDoc(doc(db, 'zonas', z.id), {
      nombre: z.nombre,
      tipo: z.tipo,
      superficieM2: z.superficieM2,
      tiempoMaxMinutos: z.tiempoMaxMinutos,
      proyectoId: z.proyectoId,
    }, { merge: true })
  }
}

export async function fetchOperarios() {
  const { fetchUsuariosUnificados } = await import('./operariosFirestore.js')
  const { operarios } = await fetchUsuariosUnificados()
  return operarios
    .map((o) => ({
      id: o.uid || '',
      nombre: o.nombre,
      email: o.email,
      rol: o.rol,
      turnoActivoId: o.turnoActivoId || null,
      numero: o.numero,
      listo: Boolean(o.uid),
    }))
    .sort((a, b) => (a.numero || 0) - (b.numero || 0))
}

export async function fetchZonas() {
  if (!db) return []
  const snap = await getDocs(collection(db, 'zonas'))
  return snap.docs
    .map((d) => ({
      id: d.id,
      nombre: d.data().nombre || d.id,
      tipo: d.data().tipo || '',
      superficieM2: d.data().superficieM2 ?? 0,
      tiempoMaxMinutos: d.data().tiempoMaxMinutos ?? 30,
      proyectoId: d.data().proyectoId || 'general',
    }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre))
}

export async function fetchAsignacionOperario(operarioId) {
  if (!db || !operarioId) return { turnoId: null, zonaIds: [] }
  const opSnap = await getDoc(doc(db, 'operarios', operarioId))
  const turnoId = opSnap.data()?.turnoActivoId
  if (!turnoId) return { turnoId: null, zonaIds: [] }
  const turnoSnap = await getDoc(doc(db, 'turnos', turnoId))
  if (!turnoSnap.exists()) return { turnoId: null, zonaIds: [] }
  return {
    turnoId,
    zonaIds: turnoSnap.data().zonaIds || [],
  }
}

/**
 * Asigna zonas a un operario: actualiza turnos.zonaIds y operarios.turnoActivoId.
 */
export async function assignZonasToOperario(operarioId, zonaIds) {
  if (!db) throw new Error('Firestore no disponible')
  const ids = [...new Set(zonaIds.filter(Boolean))]
  const operarioRef = doc(db, 'operarios', operarioId)
  const opSnap = await getDoc(operarioRef)
  if (!opSnap.exists()) throw new Error('Operario no encontrado en Firestore')

  let turnoId = opSnap.data().turnoActivoId
  let turnoValido = false

  if (turnoId) {
    const turnoSnap = await getDoc(doc(db, 'turnos', turnoId))
    turnoValido =
      turnoSnap.exists() && turnoSnap.data().operarioId === operarioId
  }

  if (turnoValido) {
    await updateDoc(doc(db, 'turnos', turnoId), {
      zonaIds: ids,
      estado: 'activo',
      fecha: serverTimestamp(),
    })
  } else {
    const nuevo = await addDoc(collection(db, 'turnos'), {
      operarioId,
      zonaIds: ids,
      estado: 'activo',
      fecha: serverTimestamp(),
      zonasCompletadas: [],
    })
    turnoId = nuevo.id
  }

  await setDoc(operarioRef, { turnoActivoId: turnoId }, { merge: true })
  return { turnoId, zonaIds: ids }
}

export function isAsignacionReady() {
  return isFirebaseConfigured() && !!db
}
