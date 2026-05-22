/** Muestreo empírico desde tiempos históricos */
export function muestreoEmpirico(U, tiemposReales) {
  if (!tiemposReales.length) return 0
  return tiemposReales[Math.floor(U * tiemposReales.length)]
}
