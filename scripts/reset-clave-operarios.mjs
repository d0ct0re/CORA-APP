/**
 * Restablece la contraseña de operario1…15 a CORA2026! vía API REST.
 * Útil si en el teléfono no entra nadie.
 *
 *   node scripts/reset-clave-operarios.mjs
 */
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { operarioEmail, OPERARIO_PASSWORD } from './operario-emails.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))

function loadApiKey() {
  const m = readFileSync(resolve(__dirname, '../cora-web/.env'), 'utf8').match(/VITE_FIREBASE_API_KEY=(.+)/)
  return m[1].trim()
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

async function reset(apiKey, email) {
  const login = await signIn(apiKey, email)
  if (!login.idToken) return { email, ok: false, msg: login.error?.message || 'no login' }
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:update?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idToken: login.idToken,
        password: OPERARIO_PASSWORD,
        returnSecureToken: false,
      }),
    },
  )
  const data = await res.json()
  return { email, ok: !data.error, msg: data.error?.message || 'ok' }
}

async function main() {
  const apiKey = loadApiKey()
  console.log(`Restableciendo clave a: ${OPERARIO_PASSWORD}\n`)
  for (let i = 1; i <= 15; i++) {
    const email = operarioEmail(i)
    const r = await reset(apiKey, email)
    console.log(`${r.ok ? '✓' : '✗'} ${email} ${r.msg}`)
  }
  console.log('\nPrueba en la app: operario1.cora@gmail.com + CORA2026!')
}

main().catch(e => {
  console.error(e)
  process.exit(1)
})
