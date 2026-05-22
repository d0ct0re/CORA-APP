package com.example.piam0de.model

/**
 * Perfil extendido del operario/gerente.
 * Los campos se sincronizan con Firestore (colección operarios) y con el panel web (usuarios).
 */
data class Operario(
    val uid: String = "",
    val nombre: String = "",
    val email: String = "",
    val turnoActivoId: String? = null,
    /** Edad en años (no se usa para comparar personas, solo para expectativas de carga). */
    val edad: Int? = null,
    val aniosExperiencia: Int? = null,
    val sexo: String? = null,
    /** "operario" | "gerente" — en app móvil casi siempre operario. */
    val rol: String = "operario"
)
