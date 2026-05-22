/**
 * Crea los 15 operarios en Firebase Authentication (operario{N}.cora@gmail.com).
 */
import { readFileSync, existsSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { OPERARIOS_FULL, OPERARIO_PASSWORD } from './operario-emails.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DELAY_MS = 4000

function loadApiKey() {
  const paths = [
    resolve(__dirname, '../cora-web/.env'),
    resolve(__dirname, '../cora-dashboard/.env.local'),
  ]
  for (const p of paths) {
    if (!existsSync(p)) continue
    const text = readFileSync(p, 'utf8')
    const m = text.match(/VITE_FIREBASE_API_KEY=(.+)/) || text.match(/API_KEY=(.+)/)
    if (m) return m[1].trim()
  }
  throw new Error('No se encontró API_KEY en cora-web/.env')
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

async function setOperarioFirestore(projectId, idToken, uid, entry) {
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/operarios/${uid}`
  const body = {
    fields: {
      nombre: { stringValue: entry.nombre },
      email: { stringValue: entry.email },
      edad: { integerValue: String(entry.edad) },
      aniosExperiencia: { integerValue: String(entry.aniosExperiencia) },
      sexo: { stringValue: entry.sexo },
      rol: { stringValue: 'operario' },
    },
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
  const projectId = 'piam0de'
  console.log('Contraseña:', OPERARIO_PASSWORD, '\n')

  for (let i = 0; i < OPERARIOS_FULL.length; i++) {
    const entry = OPERARIOS_FULL[i]
    process.stdout.write(`[${i + 1}/15] ${entry.email} ... `)
    let data = await signUp(apiKey, entry.email)
    if (data.error?.message === 'EMAIL_EXISTS') {
      data = await signIn(apiKey, entry.email)
      if (data.idToken) {
        console.log('ya existía (OK)')
        await setOperarioFirestore(projectId, data.idToken, data.localId, entry)
      } else console.log('existe pero clave distinta')
    } else if (data.idToken) {
      console.log('creado ✓')
      await setOperarioFirestore(projectId, data.idToken, data.localId, entry)
    } else console.log('ERROR:', data.error?.message)
    if (i < OPERARIOS_FULL.length - 1) await sleep(DELAY_MS)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
