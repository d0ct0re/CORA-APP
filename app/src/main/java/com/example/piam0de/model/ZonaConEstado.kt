package com.example.piam0de.model

enum class ZonaEstadoLocal {
    PENDIENTE,
    EN_PROGRESO,
    COMPLETADA
}

data class ZonaConEstado(
    val zona: Zona,
    val estado: ZonaEstadoLocal = ZonaEstadoLocal.PENDIENTE,
    val duracionMinutos: Double? = null,
    val tiempoEnCursoMs: Long? = null
)

