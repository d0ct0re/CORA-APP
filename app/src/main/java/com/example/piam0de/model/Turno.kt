package com.example.piam0de.model

data class Turno(
    val id: String = "",
    val operarioId: String = "",
    val fechaEpochMs: Long = 0L,
    val estado: String = "activo",
    val zonaIds: List<String> = emptyList(),
    val proyectoId: String = "",
    val proyectoNombre: String = ""
) {
    // Compatibilidad con nomenclatura solicitada en el documento.
    val turnoId: String
        get() = id
}

