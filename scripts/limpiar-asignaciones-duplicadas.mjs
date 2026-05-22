/**
 * Deja solo la asignación pendiente/activa más reciente por operario y proyecto.
 *
 * Uso:
 *   node scripts/limpiar-asignaciones-duplicadas.mjs
 *   node scripts/limpiar-asignaciones-duplicadas.mjs --proyecto=NOMBRE_PARCIAL
 */
import {
  loadApiKey,
  signInGerente,
  listCollection,
  docFields,
  deleteDoc,
} from './lib-cora-auth.mjs'

const proyectoFiltro = process.argv.find(a => a.startsWith('--proyecto='))?.split('=')[1]

async function main() {
  const apiKey = loadApiKey()
  const token = await signInGerente(apiKey)
  console.log('✓ Login gerente OK\n')

  const docs = await listCollection(token, 'asignaciones')
  let rows = docs.map(docFields)
  if (proyectoFiltro) {
    const q = proyectoFiltro.toLowerCase()
    rows = rows.filter(r =>
      (r.proyectoNombre || '').toLowerCase().includes(q) ||
      (r.proyectoId || '').toLowerCase().includes(q),
    )
  }

  const activas = rows.filter(r => {
    const e = (r.estado || '').toLowerCase()
    return e === 'pendiente' || e === 'activo' || e === 'pausado'
  })

  const porClave = new Map()
  for (const r of activas) {
    const key = `${r.proyectoId}::${r.operarioId}`
    const ts = r.creadoAt || 0
    const prev = porClave.get(key)
    if (!prev || ts > prev.ts) porClave.set(key, { ...r, ts })
  }

  const mantener = new Set([...porClave.values()].map(v => v.id))
  const borrar = activas.filter(r => !mantener.has(r.id))

  console.log(`Asignaciones activas: ${activas.length}`)
  console.log(`Mantener: ${mantener.size} | Eliminar: ${borrar.length}\n`)

  for (const r of borrar) {
    process.stdout.write(`  - ${r.operarioNombre} (${r.proyectoNombre}) ${r.id.slice(0, 8)}… `)
    const ok = await deleteDoc(token, 'asignaciones', r.id)
    console.log(ok ? '✓' : '✗')
  }

  console.log('\nListo. Republica desde la web si necesitas una sola asignación nueva por operario.')
}

main().catch(e => {
  console.error('Error:', e.message)
  process.exit(1)
})
