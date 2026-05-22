package com.example.piam0de.model

/**
 * Expectativas de desempeño **por perfil** (edad + experiencia), sin comparar
 * de forma equitativa a personas de distintas etapas vitales.
 */
data class ExpectativaLaboral(
    val categoriaEtaria: String,
    val resumenExpectativa: String,
    val lineasDetalle: List<String>,
    val notaEquidad: String
)

object ExpectativaLaboralHelper {

    fun calcular(operario: Operario): ExpectativaLaboral {
        val edad = operario.edad ?: 35
        val exp = operario.aniosExperiencia ?: 0

        val categoria = when {
            edad < 30 -> "Perfil joven (menos de 30 años)"
            edad < 45 -> "Perfil adulto (30–44 años)"
            edad < 55 -> "Perfil maduro (45–54 años)"
            else -> "Perfil senior (55 años o más)"
        }

        val ritmo = when {
            edad < 30 -> "Ritmo físico de referencia alto; priorizar formación en procedimientos y seguridad."
            edad < 45 -> "Ritmo de trabajo estable; combinar velocidad con calidad de acabado."
            edad < 55 -> "Ritmo moderado con alta precisión; favorecer tareas planificadas y pausas breves."
            else -> "Carga física acotada; asignar bloques de trabajo acordes, evitar prisas innecesarias y rotar tareas pesadas."
        }

        val experiencia = when {
            exp < 2 -> "Experiencia en formación: más acompañamiento y checklist explícito."
            exp < 8 -> "Experiencia intermedia: autonomía en rutinas conocidas, revisión puntual."
            else -> "Experiencia sólida: puede liderar secuencias y apoyar a compañeros nuevos."
        }

        val lineas = listOf(
            ritmo,
            experiencia,
            "Las métricas de eficiencia del sistema se interpretan dentro de este perfil, no contra otros rangos de edad."
        )

        val nota = "CORA no compara el desempeño de una persona joven con una compañera mayor " +
            "como si fueran el mismo estándar único: cada quien tiene su marco de referencia y sus metas realistas."

        val resumen = buildString {
            append(categoria)
            append(". ")
            append(if (operario.rol == "gerente") "Rol gerencial: supervisión y reportes." else "Rol operativo: ejecución de zonas y evidencias.")
        }

        return ExpectativaLaboral(
            categoriaEtaria = categoria,
            resumenExpectativa = resumen,
            lineasDetalle = lineas,
            notaEquidad = nota
        )
    }
}
