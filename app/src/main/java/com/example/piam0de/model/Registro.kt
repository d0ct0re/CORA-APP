package com.example.piam0de.model

/**
 * Firestore `registros/{id}` — campos que escribe la app al terminar zona:
 * operarioId, asignacionId, zonaId, tipoZona, tiempoInicioMs, tiempoFinMs,
 * fotoAntesUrl, fotoDespuesUrl, aprobado (null). La web pone aprobado true/false.
 */
data class Registro(
    val id: String = "",
    val zonaId: String = "",
    val operarioId: String = "",
    /** Mismo id que turno activo; en asignaciones web es el doc de asignaciones/ */
    val asignacionId: String = "",
    val turnoId: String = "",
    val tipoZona: String = "",
    val fotoAntesUrl: String = "",
    val fotoDespuesUrl: String = "",
    val tiempoInicioMs: Long = 0L,
    val tiempoFinMs: Long = 0L,
    val duracionMinutos: Double = 0.0,
    val fechaEpochMs: Long = 0L,
    /** null = pendiente de revisión del gestor */
    val aprobado: Boolean? = null
) {
    val registroId: String
        get() = id
}
