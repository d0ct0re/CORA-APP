/**
 * Enlaza los 15 operarios CORA con UID Auth en operarios/{uid} + usuarios/{uid}.
 * Elimina docs slug viejos. Migra asignaciones con operarioId incorrecto.
 *
 * Uso:
 *   $env:GERENTE_PASSWORD='tu_clave'
 *   node scripts/sembrar-operarios-uid.mjs
 */
import { OPERARIOS_FULL, OPERARIO_PASSWORD } from './operario-emails.mjs'
import {
  loadApiKey,
  signInGerente,
  listCollection,
  docFields,
  deleteDoc,
  PROJECT,
} from './lib-cora-auth.mjs'

const CATALOGO = new Set(OPERARIOS_FULL.map(o => o.email.toLowerCase()))

function isUid(id) {
  return id && id.length >= 20 && !id.includes('_gmail') && !id.includes('_cora')
}

async function signInOperario(apiKey, email) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: OPERARIO_PASSWORD, returnSecureToken: true }),
    },
  )
  const data = await res.json()
  return data.localId || null
}

function toFields(obj) {
  const fields = {}
  for (const [k, v] of Object.entries(obj)) {
    if (v == null) fields[k] = { nullValue: null }
    else if (typeof v === 'number') fields[k] = Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }
    else if (typeof v === 'boolean') fields[k] = { booleanValue: v }
    else fields[k] = { stringValue: String(v) }
  }
  return fields
}

async function mergeDoc(idToken, collectionId, docId, data) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/${collectionId}/${docId}`
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: toFields(data) }),
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`${collectionId}/${docId}: ${err.slice(0, 200)}`)
  }
}

async function patchAsignacionOperarioId(idToken, docId, operarioId) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/asignaciones/${docId}?updateMask.fieldPaths=operarioId`
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { operarioId: { stringValue: operarioId } } }),
  })
  return res.ok
}

async function main() {
  const apiKey = loadApiKey()
  const gerenteToken = await signInGerente(apiKey)
  console.log('Gerente OK\n')

  const emailToUid = {}
  for (let i = 0; i < OPERARIOS_FULL.length; i++) {
    const op = OPERARIOS_FULL[i]
    process.stdout.write(`[${i + 1}/15] ${op.email} `)
    const uid = await signInOperario(apiKey, op.email)
    if (!uid) {
      console.log('FAIL login')
      continue
    }
    emailToUid[op.email.toLowerCase()] = uid
    const perfil = {
      nombre: op.nombre,
      email: op.email,
      rol: 'operario',
      edad: op.edad,
      aniosExperiencia: op.aniosExperiencia,
      anios_exp: op.aniosExperiencia,
      sexo: op.sexo,
      disponible: true,
      calificacion: 4.0,
    }
    await mergeDoc(gerenteToken, 'operarios', uid, perfil)
    await mergeDoc(gerenteToken, 'usuarios', uid, perfil)
    console.log('→', uid.slice(0, 12) + '…')
  }

  const docsOp = await listCollection(gerenteToken, 'operarios')
  let borrados = 0
  for (const raw of docsOp) {
    const d = docFields(raw)
    const email = (d.email || '').toLowerCase()
    if (!email || !CATALOGO.has(email)) {
      if (d.rol !== 'gerente') {
        await deleteDoc(gerenteToken, 'operarios', d.id)
        borrados++
        console.log('Basura eliminada:', d.id)
      }
      continue
    }
    const uid = emailToUid[email]
    if (uid && d.id !== uid && !isUid(d.id)) {
      await deleteDoc(gerenteToken, 'operarios', d.id)
      borrados++
      console.log('Slug eliminado:', d.id, '→', uid.slice(0, 12))
    }
  }

  const docsAsig = await listCollection(gerenteToken, 'asignaciones')
  let migradas = 0
  for (const raw of docsAsig) {
    const a = docFields(raw)
    if (isUid(a.operarioId)) continue
    const email = (a.operarioEmail || '').toLowerCase()
    const uid = emailToUid[email]
    if (!uid) continue
    const ok = await patchAsignacionOperarioId(gerenteToken, a.id, uid)
    if (ok) {
      migradas++
      console.log('Asignación migrada:', a.operarioNombre || a.id)
    }
  }

  console.log(`\nResumen: ${Object.keys(emailToUid).length}/15 UIDs, ${borrados} doc(s) slug/basura borrados, ${migradas} asignación(es) migradas`)
}

main().catch(e => {
  console.error(e.message || e)
  process.exit(1)
})
