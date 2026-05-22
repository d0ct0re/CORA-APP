import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { OPERARIOS_FULL, OPERARIO_PASSWORD } from './operario-emails.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OPS = OPERARIOS_FULL.slice(0, 2)

function loadApiKey() {
  const m = readFileSync(resolve(__dirname, '../cora-web/.env'), 'utf8').match(/VITE_FIREBASE_API_KEY=(.+)/)
  return m[1].trim()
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

async function setDoc(projectId, idToken, uid, op) {
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/operarios/${uid}`
  const body = { fields: {} }
  for (const [k, v] of Object.entries({ nombre: op.nombre, email: op.email, edad: op.edad, aniosExperiencia: op.aniosExperiencia, sexo: op.sexo, rol: 'operario' })) {
    if (typeof v === 'number') body.fields[k] = { integerValue: String(v) }
    else body.fields[k] = { stringValue: String(v) }
  }
  await fetch(url, { method: 'PATCH', headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
}

async function main() {
  const apiKey = loadApiKey()
  for (const op of OPS) {
    process.stdout.write(op.email + ' ... ')
    let d = await signUp(apiKey, op.email)
    if (d.error?.message === 'EMAIL_EXISTS') {
      d = await signIn(apiKey, op.email)
      console.log(d.idToken ? 'OK' : 'clave distinta — bórralo en Console')
      if (d.idToken) await setDoc('piam0de', d.idToken, d.localId, op)
    } else if (d.idToken) {
      console.log('creado')
      await setDoc('piam0de', d.idToken, d.localId, op)
    } else console.log(d.error?.message)
  }
}

main().catch(console.error)
