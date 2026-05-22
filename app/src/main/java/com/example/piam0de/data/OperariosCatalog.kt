package com.example.piam0de.data

/**
 * Operarios registrados en el sistema (misma lista que cora-web).
 * Correo: operario{N}.cora@gmail.com
 */
data class OperarioCatalogEntry(
    val nombre: String,
    val email: String,
    val edad: Int,
    val aniosExperiencia: Int,
    val sexo: String,
    val rol: String = "operario"
)

object OperariosCatalog {
    const val DEFAULT_PASSWORD = "CORA2026!"

    /** Formato unificado: operario3.cora@gmail.com */
    fun operarioEmail(numero: Int): String = "operario$numero.cora@gmail.com"

    val operarios: List<OperarioCatalogEntry> = listOf(
        OperarioCatalogEntry("Rosa Limpieza", operarioEmail(1), 42, 8, "Femenino"),
        OperarioCatalogEntry("Juan Pérez", operarioEmail(2), 28, 3, "Masculino"),
        OperarioCatalogEntry("María Gómez", operarioEmail(3), 35, 6, "Femenino"),
        OperarioCatalogEntry("Pedro López", operarioEmail(4), 52, 15, "Masculino"),
        OperarioCatalogEntry("Ana Torres", operarioEmail(5), 24, 1, "Femenino"),
        OperarioCatalogEntry("Carlos Ruiz", operarioEmail(6), 31, 5, "Masculino"),
        OperarioCatalogEntry("Laura Méndez", operarioEmail(7), 38, 12, "Femenino"),
        OperarioCatalogEntry("Miguel Soto", operarioEmail(8), 45, 10, "Masculino"),
        OperarioCatalogEntry("Patricia Vega", operarioEmail(9), 29, 4, "Femenino"),
        OperarioCatalogEntry("Roberto Díaz", operarioEmail(10), 33, 7, "Masculino"),
        OperarioCatalogEntry("Sofía Herrera", operarioEmail(11), 26, 2, "Femenino"),
        OperarioCatalogEntry("Diego Morales", operarioEmail(12), 41, 9, "Masculino"),
        OperarioCatalogEntry("Elena Castro", operarioEmail(13), 48, 14, "Femenino"),
        OperarioCatalogEntry("Fernando Ríos", operarioEmail(14), 27, 3, "Masculino"),
        OperarioCatalogEntry("Gabriela Núñez", operarioEmail(15), 36, 6, "Femenino")
    )

    fun byEmail(email: String): OperarioCatalogEntry? =
        operarios.firstOrNull { it.email.equals(email.trim(), ignoreCase = true) }
}
