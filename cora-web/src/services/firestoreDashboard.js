import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
} from 'firebase/firestore'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth'
import { auth, db, isFirebaseConfigured } from '../lib/firebase.js'
import { mockDashboard } from '../mocks/data.js'

const GERENTE_EMAIL = 'd0ct0renomah@gmail.com'

export async function ensureGerenteProfile(user, email) {
  if (!db || !user?.uid) return
  const esGestor = (user.email || email).toLowerCase() === GERENTE_EMAIL
  await setDoc(
    doc(db, 'operarios', user.uid),
    {
      nombre: esGestor ? 'Gestor CORA' : user.displayName || email.split('@')[0] || 'Gerente',
      email: user.email || email,
      rol: 'gerente',
    },
    { merge: true }
  )
}

export async function loginGerente(email, password) {
  if (!isFirebaseConfigured() || !auth) {
    throw new Error('Firebase no configurado. Revisa .env y CONEXION_FIREBASE.md')
  }

  const normalized = email.trim()
  try {
    const cred = await signInWithEmailAndPassword(auth, normalized, password)
    await ensureGerenteProfile(cred.user, normalized)
    return cred.user
  } catch (err) {
    const msg = (err?.code || err?.message || '').toLowerCase()
    const userNotFound =
      msg.includes('user-not-found') || msg.includes('no user record')
    if (!userNotFound) throw err
    if (password.length < 6) {
      throw new Error('La contraseña debe tener al menos 6 caracteres')
    }
    const cred = await createUserWithEmailAndPassword(auth, normalized, password)
    await ensureGerenteProfile(cred.user, normalized)
    return cred.user
  }
}

function groupByProyecto(zonas, registros, operariosPorTurno) {
  const proyectosMap = new Map()

  zonas.forEach((z) => {
    const pid = z.proyectoId || 'sin_proyecto'
    if (!proyectosMap.has(pid)) {
      const [cliente, planta] = pid.includes('_')
        ? [pid.split('_')[0], pid.split('_').slice(1).join(' ')]
        : [pid, 'General']
      proyectosMap.set(pid, {
        proyectoId: pid,
        cliente: cliente.charAt(0).toUpperCase() + cliente.slice(1),
        planta: planta.charAt(0).toUpperCase() + planta.slice(1),
        operarios: new Set(),
        zonas: 0,
        completadas: 0,
        alertas: 0,
      })
    }
    const p = proyectosMap.get(pid)
    p.zonas += 1
    const reg = registros.find((r) => r.zonaId === z.id && r.fotoDespuesUrl)
    if (reg) p.completadas += 1
    if (reg?.duracionMinutos > (z.tiempoMaxMinutos || 999) * 1.15) p.alertas += 1
  })

  operariosPorTurno.forEach(({ proyectoId, operarioId }) => {
    const p = proyectosMap.get(proyectoId)
    if (p) p.operarios.add(operarioId)
  })

  return [...proyectosMap.values()].map((p) => {
    const cumplimiento = p.zonas > 0 ? Math.round((p.completadas * 100) / p.zonas) : 0
    return {
      cliente: p.cliente,
      planta: p.planta,
      operarios: p.operarios.size,
      cumplimiento,
      alertas: p.alertas,
      estado: cumplimiento < 85 ? 'Riesgo medio' : 'En curso',
    }
  })
}

export async function fetchGerenteDashboard() {
  if (!isFirebaseConfigured() || !db) {
    return { ...mockDashboard, _source: 'demo' }
  }

  const [operariosSnap, turnosSnap, zonasSnap, registrosSnap] = await Promise.all([
    getDocs(collection(db, 'operarios')),
    getDocs(collection(db, 'turnos')),
    getDocs(collection(db, 'zonas')),
    getDocs(collection(db, 'registros')),
  ])

  const operarios = operariosSnap.docs.map((d) => ({
    id: d.id,
    nombre: d.data().nombre || 'Operario',
    rol: d.data().rol || 'operario',
    turnoActivoId: d.data().turnoActivoId,
  }))

  const turnos = turnosSnap.docs.map((d) => ({
    id: d.id,
    operarioId: d.data().operarioId,
    zonaIds: d.data().zonaIds || [],
    estado: d.data().estado,
  }))

  const zonas = zonasSnap.docs.map((d) => ({
    id: d.id,
    nombre: d.data().nombre,
    proyectoId: d.data().proyectoId,
    tiempoMaxMinutos: d.data().tiempoMaxMinutos || 30,
  }))

  const registros = registrosSnap.docs.map((d) => ({
    zonaId: d.data().zonaId,
    operarioId: d.data().operarioId,
    fotoDespuesUrl: d.data().fotoDespuesUrl || '',
    duracionMinutos: d.data().duracionMinutos || 0,
  }))

  const operariosActivos = operarios.filter((o) => o.rol !== 'gerente' && o.turnoActivoId).length
  const areasAtendidas = new Set(registros.map((r) => r.zonaId)).size
  const limpiezasCompletas = registros.filter((r) => r.fotoDespuesUrl).length
  const totalZonas = zonas.length || 1
  const cumplimiento = Math.round((limpiezasCompletas * 100) / totalZonas)

  const operariosPorTurno = []
  turnos.forEach((t) => {
    t.zonaIds.forEach((zid) => {
      const z = zonas.find((x) => x.id === zid)
      if (z) {
        operariosPorTurno.push({
          proyectoId: z.proyectoId || 'general',
          operarioId: t.operarioId,
        })
      }
    })
  })

  const proyectos = groupByProyecto(zonas, registros, operariosPorTurno)

  const enProgreso = registros.find((r) => !r.fotoDespuesUrl)
  let appMobil = mockDashboard.appMobil
  if (enProgreso) {
    const op = operarios.find((o) => o.id === enProgreso.operarioId)
    const zona = zonas.find((z) => z.id === enProgreso.zonaId)
    const pendientes = zonas
      .filter((z) => !registros.some((r) => r.zonaId === z.id && r.fotoDespuesUrl))
      .map((z) => z.nombre)
      .slice(0, 3)
    appMobil = {
      operario: op?.nombre || 'Operario',
      zona: zona?.nombre || '—',
      cronometro: '—',
      pendientes: pendientes.length ? pendientes : mockDashboard.appMobil.pendientes,
    }
  }

  const alertaProyecto = proyectos.find((p) => p.alertas > 0)

  return {
    metricas: {
      operariosActivos,
      areasAtendidas,
      limpiezasCompletas,
      cumplimiento,
    },
    proyectos: proyectos.length ? proyectos : mockDashboard.proyectos,
    appMobil,
    alertas: alertaProyecto
      ? [
          {
            proyecto: `${alertaProyecto.cliente} — ${alertaProyecto.planta}`,
            desviacion: 18,
          },
        ]
      : [],
    _source: 'firebase',
  }
}
