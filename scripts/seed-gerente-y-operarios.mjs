/**
 * Perfil gestor en Firestore + crea operarios 3-15 en Auth.
 * Gestor: d0ct0renomah@gmail.com (contraseña la que pusiste en Firebase Console)
 */
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { OPERARIOS_FULL, OPERARIO_PASSWORD } from './operario-emails.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PROJECT = 'piam0de'
const GERENTE_EMAIL = 'd0ct0renomah@gmail.com'
const GERENTE_PASSWORD = process.env.GERENTE_PASSWORD || 'Herdez7167'

function loadApiKey() {
  const p = resolve(__dirname, '../cora-web/.env')
  const m = readFileSync(p, 'utf8').match(/VITE_FIREBASE_API_KEY=(.+)/)
  return m[1].trim()
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

async function signIn(apiKey, email, password) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }) }
  )
  return res.json()
}

async function signUp(apiKey, email, password) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }) }
  )
  return res.json()
}

async function setOperarioDoc(projectId, idToken, uid, fields) {
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/operarios/${uid}`
  const body = { fields: {} }
  for (const [k, v] of Object.entries(fields)) {
    if (v === null) body.fields[k] = { nullValue: null }
    else if (typeof v === 'number') body.fields[k] = { integerValue: String(v) }
    else body.fields[k] = { stringValue: String(v) }
  }
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return res.ok
}

const OPERARIOS = OPERARIOS_FULL

async function main() {
  const apiKey = loadApiKey()
  console.log('=== Gestor del sistema ===')
  let g = await signIn(apiKey, GERENTE_EMAIL, GERENTE_PASSWORD)
  if (g.error) {
    console.log('Gestor login:', g.error.message)
    console.log('Crea el usuario en Firebase Console con la contraseña que elegiste.')
    return
  }
  const ok = await setOperarioDoc(PROJECT, g.idToken, g.localId, {
    nombre: 'Gestor CORA',
    email: GERENTE_EMAIL,
    rol: 'gerente',
    turnoActivoId: null,
  })
  console.log(ok ? `✅ Perfil gerente en Firestore (${g.localId})` : '❌ No se pudo guardar perfil gerente')

  console.log('\n=== Operarios 1-15 ===')
  for (const op of OPERARIOS) {
    process.stdout.write(`${op.email} ... `)
    let d = await signUp(apiKey, op.email, OPERARIO_PASSWORD)
    if (d.error?.message === 'EMAIL_EXISTS') {
      d = await signIn(apiKey, op.email, OPERARIO_PASSWORD)
      if (d.idToken) {
        console.log('OK')
        const fields = {
          nombre: op.nombre,
          email: op.email,
          rol: 'operario',
        }
        if (op.edad != null) fields.edad = op.edad
        if (op.aniosExperiencia != null) fields.aniosExperiencia = op.aniosExperiencia
        if (op.sexo) fields.sexo = op.sexo
        await setOperarioDoc(PROJECT, d.idToken, d.localId, fields)
      } else {
        console.log('clave distinta → borra el usuario en Firebase Console y vuelve a ejecutar este script')
      }
    } else if (d.idToken) {
      console.log('creado')
      const fields = { nombre: op.nombre, email: op.email, rol: 'operario' }
      if (op.edad != null) fields.edad = op.edad
      if (op.aniosExperiencia != null) fields.aniosExperiencia = op.aniosExperiencia
      if (op.sexo) fields.sexo = op.sexo
      await setOperarioDoc(PROJECT, d.idToken, d.localId, fields)
    } else console.log(d.error?.message)
    await sleep(3500)
  }
  console.log('\nListo.')
}

main().catch(console.error)
