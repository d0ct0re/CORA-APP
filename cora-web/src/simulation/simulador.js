import { generadorCongruencial } from './congruencial.js'
import { muestreoEmpirico } from './empirica.js'
import { pruebaKS } from './kolmogorov.js'

function runMonteCarlo(areas, TmaxLimit, tiemposPorTipo, Nsim, seedOffset = 0) {
  const perSim = areas.length + Math.max(0, areas.length - 1)
  const nums = generadorCongruencial(Nsim * perSim + 20, 17, 21, 100000, 7 + seedOffset)
  let idx = 0
  let ok = 0
  for (let s = 0; s < Nsim; s++) {
    let total = 0
    for (const area of areas) {
      const U = nums[idx++]
      const tiempos = tiemposPorTipo[area.tipo] || [area.m2 * 0.5]
      total += muestreoEmpirico(U, tiempos)
    }
    for (let t = 0; t < areas.length - 1; t++) {
      const U = nums[idx++]
      total += 2 + 2 * U
    }
    if (total <= TmaxLimit) ok++
  }
  return (ok / Nsim) * 100
}

/**
 * @param {{ areas: { tipo: string, m2: number, tmax?: number }[], Tmax: number, tiemposPorTipo: Record<string, number[]>, Nsim?: number }} params
 */
export function simularCotizacion({ areas, Tmax, tiemposPorTipo, Nsim = 1000 }) {
  const muestraKS = generadorCongruencial(500)
  const ks = pruebaKS(muestraKS)

  const cumplimientoPct = runMonteCarlo(areas, Tmax, tiemposPorTipo, Nsim, 0)

  const costoPorOperarioMes = 18500
  const tabla = []
  for (let op = 1; op <= 6; op++) {
    const pct = runMonteCarlo(areas, Tmax * op, tiemposPorTipo, Nsim, op)
    tabla.push({
      operarios: op,
      cumplimiento: Math.round(pct * 10) / 10,
      costoMensual: op * costoPorOperarioMes,
    })
  }

  return {
    cumplimientoPct: Math.round(cumplimientoPct * 10) / 10,
    tabla,
    ks,
  }
}
