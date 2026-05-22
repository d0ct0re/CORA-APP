/**
 * Prueba login operario1.cora@gmail.com … operario15.cora@gmail.com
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

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

async function signIn(apiKey, email) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: OPERARIO_PASSWORD, returnSecureToken: true }),
    }
  )
  return res.json()
}

async function main() {
  const apiKey = loadApiKey()
  console.log(`Pruebas login — contraseña: ${OPERARIO_PASSWORD}\n`)

  let okCount = 0
  for (let i = 1; i <= 15; i++) {
    const email = operarioEmail(i)
    const data = await signIn(apiKey, email)
    const ok = !!data.idToken
    if (ok) okCount++
    console.log(`${ok ? '[OK]  ' : '[FAIL]'} ${String(i).padStart(2)} ${email}${ok ? '' : ' → ' + (data.error?.message || '')}`)
    if (i < 15) await sleep(600)
  }
  console.log(`\n--- Resumen: ${okCount} OK, ${15 - okCount} FAIL de 15 ---`)
  if (okCount < 15) {
    console.log('Ejecuta: node scripts/seed-operarios-cora-gmail.mjs')
    process.exit(1)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
