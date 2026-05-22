/**
 * Elimina proyectos y asignaciones de prueba (nombre con demo / presentación).
 * Uso: node scripts/limpiar-proyectos-demo.mjs
 */
import {
  loadApiKey,
  signInGerente,
  listCollection,
  docFields,
  deleteDoc,
  PROJECT,
} from './lib-cora-auth.mjs'

function esPrueba(nombre) {
  const n = (nombre || '').toLowerCase()
  return n.includes('demo') || n.includes('presentación') || n.includes('presentacion')
}

async function listAsignaciones(token) {
  const docs = await listCollection(token, 'asignaciones')
  return docs.map(docFields)
}

async function main() {
  const token = await signInGerente(loadApiKey())
  const proyectos = (await listCollection(token, 'proyectos')).map(docFields)
  const asignaciones = await listAsignaciones(token)

  let borradosProy = 0
  let borradosAsig = 0

  for (const p of proyectos) {
    if (!esPrueba(p.nombre)) continue
    console.log('Proyecto:', p.nombre, '→', p.id)
    const asigs = asignaciones.filter(a => a.proyectoId === p.id)
    for (const a of asigs) {
      if (await deleteDoc(token, 'asignaciones', a.id)) {
        borradosAsig++
        console.log('  asignación', a.id)
      }
    }
    if (await deleteDoc(token, 'proyectos', p.id)) borradosProy++
  }

  console.log(`\nEliminados: ${borradosProy} proyecto(s), ${borradosAsig} asignación(es)`)
}

main().catch(e => {
  console.error(e.message || e)
  process.exit(1)
})
