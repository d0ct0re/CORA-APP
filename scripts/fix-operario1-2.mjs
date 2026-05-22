/**
 * Restablece operario1 y operario2 a CORA2026! (requiere cuenta de servicio Admin).
 *
 * 1. Firebase Console → Configuración del proyecto → Cuentas de servicio
 * 2. «Generar nueva clave privada» → guarda como scripts/firebase-service-account.json
 * 3. node scripts/fix-operario1-2.mjs
 * 4. node scripts/test-login-operarios.mjs
 */
import { readFileSync, existsSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import admin from 'firebase-admin'
import { OPERARIOS_FULL } from './operario-emails.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const KEY_PATH = resolve(__dirname, 'firebase-service-account.json')
const PASSWORD = 'CORA2026!'

const EMAILS = OPERARIOS_FULL.slice(0, 2).map((o) => o.email)
const PROFILES = Object.fromEntries(
  OPERARIOS_FULL.slice(0, 2).map((o) => [
    o.email,
    { nombre: o.nombre, edad: o.edad, aniosExperiencia: o.aniosExperiencia, sexo: o.sexo, rol: 'operario' },
  ])
)

function loadApiKey() {
  const p = resolve(__dirname, '../cora-web/.env')
  const m = readFileSync(p, 'utf8').match(/VITE_FIREBASE_API_KEY=(.+)/)
  return m[1].trim()
}

async function signUpClient(apiKey, email) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: PASSWORD, returnSecureToken: true }),
    }
  )
  return res.json()
}

async function main() {
  if (!existsSync(KEY_PATH)) {
    console.error('Falta:', KEY_PATH)
    console.error('\nDescarga la clave en Firebase Console → Cuentas de servicio → Generar nueva clave privada')
    console.error('O borra operario1/2 manualmente en Authentication y ejecuta:')
    console.error('  node scripts/seed-gerente-y-operarios.mjs')
    process.exit(1)
  }

  const sa = JSON.parse(readFileSync(KEY_PATH, 'utf8'))
  admin.initializeApp({ credential: admin.credential.cert(sa) })
  const auth = admin.auth()
  const db = admin.firestore()
  const apiKey = loadApiKey()

  for (const email of EMAILS) {
    process.stdout.write(`${email} ... `)
    try {
      const user = await auth.getUserByEmail(email)
      await auth.deleteUser(user.uid)
      console.log(`eliminado (${user.uid.slice(0, 8)}…)`)
    } catch (e) {
      if (e.code === 'auth/user-not-found') {
        console.log('no existía')
      } else {
        console.log('error:', e.message)
        continue
      }
    }

    const created = await signUpClient(apiKey, email)
    if (!created.idToken) {
      console.log('  recrear falló:', created.error?.message)
      continue
    }
    const profile = PROFILES[email]
    await db.collection('operarios').doc(created.localId).set(
      { ...profile, email },
      { merge: true }
    )
    console.log(`  recreado OK (${created.localId.slice(0, 8)}…)`)
  }

  console.log('\nEjecuta: node scripts/test-login-operarios.mjs')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
