/**
 * Crea los 15 operarios con correo operario{N}.cora@gmail.com y perfil en Firestore.
 * Uso: node scripts/seed-operarios-cora-gmail.mjs
 */
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { OPERARIOS_FULL, OPERARIO_PASSWORD } from './operario-emails.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PROJECT = 'piam0de'

function loadApiKey() {
  const m = readFileSync(resolve(__dirname, '../cora-web/.env'), 'utf8').match(/VITE_FIREBASE_API_KEY=(.+)/)
  return m[1].trim()
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

async function signUp(apiKey, email) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: OPERARIO_PASSWORD, returnSecureToken: true }) }
  )
  return res.json()
}

async function signIn(apiKey, email) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: OPERARIO_PASSWORD, returnSecureToken: true }) }
  )
  return res.json()
}

async function setOperarioDoc(projectId, idToken, uid, op) {
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/operarios/${uid}`
  const body = { fields: {} }
  const data = {
    nombre: op.nombre,
    email: op.email,
    rol: 'operario',
    edad: op.edad,
    aniosExperiencia: op.aniosExperiencia,
    sexo: op.sexo,
  }
  for (const [k, v] of Object.entries(data)) {
    if (typeof v === 'number') body.fields[k] = { integerValue: String(v) }
    else body.fields[k] = { stringValue: String(v) }
  }
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return res.ok
}

async function main() {
  const apiKey = loadApiKey()
  console.log('Correos: operario{N}.cora@gmail.com')
  console.log('Contraseña:', OPERARIO_PASSWORD, '\n')

  for (let i = 0; i < OPERARIOS_FULL.length; i++) {
    const op = OPERARIOS_FULL[i]
    process.stdout.write(`[${i + 1}/15] ${op.email} ... `)
    let d = await signUp(apiKey, op.email)
    if (d.error?.message === 'EMAIL_EXISTS') {
      d = await signIn(apiKey, op.email)
      if (d.idToken) {
        console.log('OK')
        await setOperarioDoc(PROJECT, d.idToken, d.localId, op)
      } else console.log('existe, clave distinta')
    } else if (d.idToken) {
      console.log('creado')
      await setOperarioDoc(PROJECT, d.idToken, d.localId, op)
    } else console.log(d.error?.message)
    if (i < OPERARIOS_FULL.length - 1) await sleep(3500)
  }
  console.log('\nCuentas antiguas @piam0de.com: node scripts/delete-old-piam0de-users.mjs')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
