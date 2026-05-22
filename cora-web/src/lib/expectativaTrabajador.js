/**
 * Misma lógica conceptual que ExpectativaLaboralHelper en Android (PIAm0de).
 * Sirve para el panel web y para documentar el contrato con backend/Firestore.
 */
export function calcularExpectativaLaboral({ edad, aniosExp, sexo, rol }) {
  const e = typeof edad === 'number' && !Number.isNaN(edad) ? edad : null
  const exp = typeof aniosExp === 'number' && !Number.isNaN(aniosExp) ? aniosExp : 0
  const edadVal = e ?? 35

  const categoria =
    edadVal < 30
      ? 'Perfil joven (menos de 30 años)'
      : edadVal < 45
        ? 'Perfil adulto (30–44 años)'
        : edadVal < 55
          ? 'Perfil maduro (45–54 años)'
          : 'Perfil senior (55 años o más)'

  const ritmo =
    edadVal < 30
      ? 'Ritmo físico de referencia alto; priorizar formación en procedimientos y seguridad.'
      : edadVal < 45
        ? 'Ritmo de trabajo estable; combinar velocidad con calidad de acabado.'
        : edadVal < 55
          ? 'Ritmo moderado con alta precisión; favorecer tareas planificadas y pausas breves.'
          : 'Carga física acotada; asignar bloques acordes, evitar prisas innecesarias y rotar tareas pesadas.'

  const experiencia =
    exp < 2
      ? 'Experiencia en formación: más acompañamiento y checklist explícito.'
      : exp < 8
        ? 'Experiencia intermedia: autonomía en rutinas conocidas, revisión puntual.'
        : 'Experiencia sólida: puede liderar secuencias y apoyar a compañeros nuevos.'

  const lineas = [
    ritmo,
    experiencia,
    'Las métricas de eficiencia se interpretan dentro de este perfil, no comparando edades distintas como un solo estándar.',
  ]

  const nota =
    'CORA no equipara el desempeño de una persona joven con una compañera mayor como si fuera el mismo baremo: cada perfil tiene marco de referencia y metas realistas.'

  const resumen = `${categoria}. ${rol === 'gerente' ? 'Rol gerencial: supervisión y reportes.' : 'Rol operativo: ejecución de zonas y evidencias.'}`

  return {
    categoriaEtaria: categoria,
    resumenExpectativa: resumen,
    lineasDetalle: lineas,
    notaEquidad: nota,
    sexo: sexo || '—',
  }
}
