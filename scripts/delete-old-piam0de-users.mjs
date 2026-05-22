/**
 * Elimina cuentas antiguas operarioN@piam0de.com de Firebase Auth.
 * Conserva: operarioN.cora@gmail.com y d0ct0renomah@gmail.com
 */
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OLD_DOMAIN = '@piam0de.com'
const PASSWORD = 'CORA2026!'
const GESTOR = 'd0ct0renomah@gmail.com'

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
      body: JSON.stringify({ email, password: PASSWORD, returnSecureToken: true }),
    }
  )
  return res.json()
}

async function deleteAccount(apiKey, idToken) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  )
  return res.json()
}

async function main() {
  const apiKey = loadApiKey()
  console.log('Eliminando correos antiguos *@piam0de.com\n')
  console.log('Se conservan: operarioN.cora@gmail.com y', GESTOR, '\n')

  let deleted = 0
  let skipped = 0
  const manual = []

  for (let i = 1; i <= 15; i++) {
    const email = `operario${i}${OLD_DOMAIN}`
    process.stdout.write(`${email} ... `)

    const auth = await signIn(apiKey, email)
    if (!auth.idToken) {
      const err = auth.error?.message || 'no existe'
      if (err.includes('EMAIL_NOT_FOUND') || err.includes('USER_NOT_FOUND')) {
        console.log('ya no existe')
        skipped++
      } else {
        console.log('no se pudo entrar → bórralo manual en Console')
        manual.push(email)
      }
      await sleep(400)
      continue
    }

    const del = await deleteAccount(apiKey, auth.idToken)
    if (del.error) {
      console.log('error al borrar:', del.error.message)
      manual.push(email)
    } else {
      console.log('eliminado ✓')
      deleted++
    }
    await sleep(500)
  }

  console.log(`\n--- Resumen ---`)
  console.log(`Eliminados: ${deleted}`)
  console.log(`Sin cuenta / omitidos: ${skipped}`)
  if (manual.length) {
    console.log(`\nBorrar manualmente en Firebase Console:`)
    manual.forEach((e) => console.log(`  - ${e}`))
  }
  console.log('\nUsuarios que deben quedar: 15 × operarioN.cora@gmail.com + gestor')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
