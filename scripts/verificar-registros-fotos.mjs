/**
 * Lista registros en Firestore y comprueba si las URLs de Storage responden.
 *
 *   node scripts/verificar-registros-fotos.mjs
 */
import {
  loadApiKey,
  signInGerente,
  listCollection,
  docFields,
} from './lib-cora-auth.mjs'

async function checkUrl(url) {
  if (!url) return 'sin_url'
  try {
    const res = await fetch(url, { method: 'HEAD' })
    return res.ok ? 'ok' : `http_${res.status}`
  } catch {
    return 'error_red'
  }
}

async function main() {
  const apiKey = loadApiKey()
  const token = await signInGerente(apiKey)
  const docs = await listCollection(token, 'registros')
  const rows = docs.map(docFields).sort((a, b) => (b.tiempoFinMs || 0) - (a.tiempoFinMs || 0))

  console.log(`Registros: ${rows.length}\n`)
  let ok = 0
  let fallas = 0

  for (const r of rows.slice(0, 30)) {
    const antes = await checkUrl(r.fotoAntesUrl)
    const despues = await checkUrl(r.fotoDespuesUrl)
    const badge = antes === 'ok' && despues === 'ok' ? '✅' : '⚠️'
    if (antes === 'ok' && despues === 'ok') ok++
    else fallas++
    console.log(`${badge} ${r.id.slice(0, 10)}… zona=${r.zonaId || '?'} tipo=${r.tipoZona || '?'}`)
    console.log(`    antes: ${antes} | después: ${despues}`)
    if (antes !== 'ok') console.log(`    ${r.fotoAntesUrl || '(vacío)'}`)
    if (despues !== 'ok') console.log(`    ${r.fotoDespuesUrl || '(vacío)'}`)
    console.log('')
  }

  console.log(`Resumen (muestra): ${ok} OK, ${fallas} con problema`)
  console.log('\nSi ves http_403: despliega storage.rules y entra en la web con el gestor (Storage exige auth).')
  console.log('  firebase deploy --only storage:rules')
}

main().catch(e => {
  console.error('Error:', e.message)
  process.exit(1)
})
