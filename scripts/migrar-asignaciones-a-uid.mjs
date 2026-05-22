/**
 * Corrige asignaciones viejas cuyo operarioId era slug de email
 * (ej. andrea_cardenas_cora_gmail_com) → UID real de Firebase Auth.
 *
 * Uso: node scripts/migrar-asignaciones-a-uid.mjs
 */
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { OPERARIOS_FULL, OPERARIO_PASSWORD } from './operario-emails.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PROJECT = 'piam0de'

function loadApiKey() {
  const m = readFileSync(resolve(__dirname, '../cora-web/.env'), 'utf8').match(/VITE_FIREBASE_API_KEY=(.+)/)
  if (!m) throw new Error('Falta VITE_FIREBASE_API_KEY en cora-web/.env')
  return m[1].trim()
}

function isUid(id) {
  return id && id.length >= 20 && !id.includes('_gmail') && !id.includes('_cora')
}

async function signIn(apiKey, email) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: OPERARIO_PASSWORD, returnSecureToken: true }),
    },
  )
  return res.json()
}

async function listAsignaciones(idToken) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/asignaciones`
  const res = await fetch(url, { headers: { Authorization: `Bearer ${idToken}` } })
  const data = await res.json()
  return (data.documents || []).map(doc => {
    const id = doc.name.split('/').pop()
    const f = doc.fields || {}
    const str = k => f[k]?.stringValue ?? null
    return {
      id,
      operarioId: str('operarioId'),
      operarioEmail: str('operarioEmail'),
      operarioNombre: str('operarioNombre'),
      estado: str('estado'),
    }
  })
}

async function patchAsignacion(idToken, docId, operarioId) {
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
  const emailToUid = {}
  for (const op of OPERARIOS_FULL) {
    const d = await signIn(apiKey, op.email)
    if (d.localId) emailToUid[op.email.toLowerCase()] = d.localId
  }

  const gerente = await signIn(apiKey, 'd0ct0renomah@gmail.com')
  if (!gerente.idToken) {
    console.error('No se pudo autenticar gerente')
    process.exit(1)
  }

  const asigs = await listAsignaciones(gerente.idToken)
  let fixed = 0
  for (const a of asigs) {
    if (isUid(a.operarioId)) continue
    const email = (a.operarioEmail || '').toLowerCase()
    const uid = emailToUid[email]
    if (!uid) {
      console.log('Omitida (sin email/uid):', a.id, a.operarioNombre)
      continue
    }
    const ok = await patchAsignacion(gerente.idToken, a.id, uid)
    console.log(ok ? 'OK' : 'FAIL', a.operarioNombre, '→', uid.slice(0, 8) + '…')
    if (ok) fixed++
  }
  console.log(`\nMigradas: ${fixed}`)
}

main().catch(e => {
  console.error(e)
  process.exit(1)
})
