import { readFileSync, existsSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
export const PROJECT = 'piam0de'

export function loadApiKey() {
  const p = resolve(__dirname, '../cora-web/.env')
  const m = readFileSync(p, 'utf8').match(/VITE_FIREBASE_API_KEY=(.+)/)
  if (!m) throw new Error('Falta VITE_FIREBASE_API_KEY en cora-web/.env')
  return m[1].trim()
}

export async function signInGerente(apiKey) {
  const email = process.env.GERENTE_EMAIL || 'd0ct0renomah@gmail.com'
  const password = process.env.GERENTE_PASSWORD || 'Herdez7167'
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  )
  const data = await res.json()
  if (data.error) throw new Error(data.error.message)
  return data.idToken
}

export async function listCollection(idToken, collectionId, pageSize = 300) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/${collectionId}?pageSize=${pageSize}`
  const res = await fetch(url, { headers: { Authorization: `Bearer ${idToken}` } })
  const data = await res.json()
  if (data.error) throw new Error(data.error.message)
  return data.documents || []
}

export function docFields(doc) {
  const id = doc.name.split('/').pop()
  const out = { id }
  for (const [k, v] of Object.entries(doc.fields || {})) {
    if (v.stringValue != null) out[k] = v.stringValue
    else if (v.integerValue != null) out[k] = Number(v.integerValue)
    else if (v.doubleValue != null) out[k] = Number(v.doubleValue)
    else if (v.booleanValue != null) out[k] = v.booleanValue
    else if (v.nullValue != null) out[k] = null
    else if (v.timestampValue) out[k] = new Date(v.timestampValue).getTime()
    else if (v.arrayValue) out[k] = v.arrayValue.values || []
    else if (v.mapValue) out[k] = v.mapValue
  }
  return out
}

export async function deleteDoc(idToken, collectionId, docId) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/${collectionId}/${docId}`
  const res = await fetch(url, { method: 'DELETE', headers: { Authorization: `Bearer ${idToken}` } })
  return res.ok
}
