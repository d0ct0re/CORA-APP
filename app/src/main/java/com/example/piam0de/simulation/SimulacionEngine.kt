package com.example.piam0de.simulation

import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor

class SimulacionEngine {

    fun calcularOperariosNecesarios(
        areas: List<AreaCotizacion>,
        tMax: Double
    ): Int {
        val tTotal = areas.sumOf { it.superficieM2 * betaPorTipo(it.tipo) }
        return ceil(tTotal / tMax * 1.2).toInt()
    }

    fun generarNumerosRectangulares(n: Int): List<Double> {
        var x = 7L
        val a = 17L
        val c = 21L
        val m = 100_000L
        return List(n) {
            x = (a * x + c) % m
            x.toDouble() / m.toDouble()
        }
    }

    fun validarKolmogorovSmirnov(numeros: List<Double>, alpha: Double = 0.05): KSResult {
        if (numeros.isEmpty()) return KSResult(0.0, 0.0, true)
        val n = numeros.size
        val sorted = numeros.sorted()
        val dn = sorted.mapIndexed { i, xi ->
            abs((i + 1).toDouble() / n - xi)
        }.max()
        val dCritico = valorCriticoKS(n, alpha)
        return KSResult(dn, dCritico, dn < dCritico)
    }

    fun muestrearEmpirico(tiemposReales: List<Double>, u: Double): Double {
        val idx = floor(u * tiemposReales.size).toInt()
        return tiemposReales[idx.coerceIn(0, tiemposReales.size - 1)]
    }

    fun tiempoTraslado(a: Double, b: Double, u: Double): Double = a + (b - a) * u

    fun simularTurno(
        areas: List<AreaCotizacion>,
        tiemposRealesPorTipo: Map<String, List<Double>>,
        tMax: Double,
        nSim: Int = 1000
    ): SimulacionResult {
        val numeros = generarNumerosRectangulares(nSim * (areas.size * 3).coerceAtLeast(1))
        val ks = validarKolmogorovSmirnov(numeros.take(100))

        var idx = 0
        var cumplieron = 0

        repeat(nSim) {
            var tiempoEfectivo = 0.0

            for (area in areas) {
                val u = numeros[idx++ % numeros.size]
                val tiemposReales = tiemposRealesPorTipo[area.tipo]
                    ?: listOf(area.superficieM2 * betaPorTipo(area.tipo))
                tiempoEfectivo += muestrearEmpirico(tiemposReales, u)

                val uTraslado = numeros[idx++ % numeros.size]
                tiempoEfectivo += tiempoTraslado(2.0, 4.0, uTraslado)
            }

            if (tiempoEfectivo <= tMax) cumplieron++
        }

        val cumplimientoSim = cumplieron.toDouble() / nSim * 100.0
        return SimulacionResult(cumplimientoSim, ks, numeros.take(10))
    }

    fun decidirAdvertencia(
        cumplimientoCotizacion: Double,
        cumplimientoSim: Double
    ): Advertencia? {
        val diferencia = cumplimientoCotizacion - cumplimientoSim
        return if (diferencia >= 10.0) {
            Advertencia(
                mensaje = "Basado en datos históricos, los operarios podrían no ser suficientes.",
                cumplimientoEsperado = cumplimientoCotizacion,
                cumplimientoReal = cumplimientoSim,
                diferencia = diferencia
            )
        } else {
            null
        }
    }

    private fun betaPorTipo(tipo: String): Double = when (tipo.lowercase()) {
        "baño", "bano" -> 0.5
        "oficina" -> 0.3
        "nave" -> 0.2
        "pasillo" -> 0.25
        else -> 0.3
    }

    private fun valorCriticoKS(n: Int, alpha: Double): Double {
        if (n <= 0) return 0.0
        return when {
            alpha == 0.10 -> 1.22 / kotlin.math.sqrt(n.toDouble())
            alpha == 0.01 -> 1.63 / kotlin.math.sqrt(n.toDouble())
            else -> 1.36 / kotlin.math.sqrt(n.toDouble())
        }
    }
}

data class AreaCotizacion(val tipo: String, val superficieM2: Double)
data class KSResult(val dn: Double, val dCritico: Double, val aprobado: Boolean)
data class SimulacionResult(
    val cumplimientoPorcentaje: Double,
    val ksResult: KSResult,
    val numerosGenerados: List<Double>
)
data class Advertencia(
    val mensaje: String,
    val cumplimientoEsperado: Double,
    val cumplimientoReal: Double,
    val diferencia: Double
)

