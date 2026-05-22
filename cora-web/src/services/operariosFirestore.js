import { collection, getDocs, onSnapshot } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase.js'
import { CATALOGO_OPERARIOS, GERENTE } from '../data/operariosCatalog.js'

function mapFirestoreDoc(id, data) {
  return {
    id,
    uid: id,
    nombre: data.nombre || '',
    email: (data.email || '').toLowerCase(),
    edad: data.edad ?? null,
    anios_exp: data.aniosExperiencia ?? data.anios_exp ?? data.aniosExp ?? null,
    aniosExperiencia: data.aniosExperiencia ?? data.anios_exp ?? data.aniosExp ?? null,
    sexo: data.sexo || '',
    puesto: data.puesto || '',
    telefono: data.telefono || '',
    rol: data.rol || 'operario',
    turnoActivoId: data.turnoActivoId || null,
    enFirestore: true,
  }
}

/**
 * Lista unificada: catálogo oficial (app) + datos vivos de Firestore por email.
 */
export async function fetchUsuariosUnificados() {
  const byEmail = new Map()

  if (isFirebaseConfigured() && db) {
    const snap = await getDocs(collection(db, 'operarios'))
    snap.docs.forEach((d) => {
      const u = mapFirestoreDoc(d.id, d.data())
      if (u.email) byEmail.set(u.email, u)
    })
  }

  const catalogEmails = new Set(CATALOGO_OPERARIOS.map((c) => c.email.toLowerCase()))

  const operarios = CATALOGO_OPERARIOS.map((cat) => {
    const fs = byEmail.get(cat.email.toLowerCase())
    if (fs) {
      return {
        ...cat,
        ...fs,
        id: fs.id,
        uid: fs.uid,
        nombre: fs.nombre || cat.nombre,
        edad: fs.edad ?? cat.edad,
        anios_exp: fs.anios_exp ?? cat.aniosExperiencia,
        aniosExperiencia: fs.aniosExperiencia ?? cat.aniosExperiencia,
        sexo: fs.sexo || cat.sexo,
        puesto: fs.puesto || '',
        telefono: fs.telefono || '',
        estadoAuth: 'Activo en Firebase',
      }
    }
    return {
      ...cat,
      id: cat.email,
      uid: null,
      anios_exp: cat.aniosExperiencia,
      estadoAuth: 'Pendiente: primer login en app',
      enFirestore: false,
    }
  })

  byEmail.forEach((fs, email) => {
    if (catalogEmails.has(email) || fs.rol === 'gerente') return
    operarios.push({
      numero: 0,
      nombre: fs.nombre,
      email: fs.email,
      edad: fs.edad,
      aniosExperiencia: fs.anios_exp,
      sexo: fs.sexo,
      rol: 'operario',
      id: fs.id,
      uid: fs.uid,
      puesto: fs.puesto || '',
      telefono: fs.telefono || '',
      anios_exp: fs.anios_exp,
      estadoAuth: 'Creado en panel web',
      enFirestore: true,
    })
  })

  const gerenteFs = byEmail.get(GERENTE.email.toLowerCase())
  const gerente = gerenteFs
    ? { ...GERENTE, ...gerenteFs, id: gerenteFs.id, uid: gerenteFs.uid, estadoAuth: 'Activo en Firebase' }
    : { ...GERENTE, id: GERENTE.email, uid: null, edad: null, anios_exp: null, sexo: '', estadoAuth: 'Login web', enFirestore: !!gerenteFs }

  return {
    gerente,
    operarios,
    todos: [gerente, ...operarios],
  }
}

export async function fetchOperariosParaPerfil() {
  const { operarios } = await fetchUsuariosUnificados()
  return operarios
}

/** Tiempo real: catálogo + cambios en colección operarios */
export function listenUsuarios(callback) {
  if (!isFirebaseConfigured() || !db) {
    fetchUsuariosUnificados().then(callback)
    return () => {}
  }
  return onSnapshot(
    collection(db, 'operarios'),
    () => {
      fetchUsuariosUnificados().then(callback).catch((e) => console.error(e))
    },
    (err) => console.error('listenUsuarios', err)
  )
}
