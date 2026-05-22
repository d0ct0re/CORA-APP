/** Prueba Kolmogorov–Smirnov (una sola vez al inicio) */
export function pruebaKS(nums) {
  const n = nums.length
  const sorted = [...nums].sort((a, b) => a - b)
  let Dn = 0
  for (let i = 0; i < n; i++) {
    Dn = Math.max(Dn, Math.abs((i + 1) / n - sorted[i]))
  }
  const dCritico = 1.36 / Math.sqrt(n)
  return { Dn, dCritico, aprobado: Dn < dCritico }
}
