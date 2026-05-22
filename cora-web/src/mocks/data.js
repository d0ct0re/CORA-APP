export const mockDashboard = {
  alertas: [{ proyecto: 'Rockwell — Planta Norte', desviacion: 18 }],
  metricas: {
    operariosActivos: 8,
    areasAtendidas: 12,
    limpiezasCompletas: 4,
    cumplimiento: 93,
  },
  proyectos: [
    { cliente: 'Rockwell', planta: 'Planta Norte', operarios: 3, cumplimiento: 94, alertas: 2, estado: 'En curso' },
    { cliente: 'Rockwell', planta: 'Planta Sur', operarios: 2, cumplimiento: 88, alertas: 1, estado: 'Riesgo medio' },
    { cliente: 'UANL', planta: 'FOD', operarios: 2, cumplimiento: 96, alertas: 1, estado: 'En curso' },
    { cliente: 'Cliente nuevo', planta: 'Planta Centro', operarios: 1, cumplimiento: 100, alertas: 0, estado: 'En curso' },
  ],
  appMobil: {
    operario: 'Rosa Limpieza',
    zona: 'Vestíbulo principal',
    cronometro: '00:01:45',
    pendientes: ['Escaleras Bloque A', 'Escaleras Bloque B'],
  },
}

export const mockEvidencias = [
  { id: 1, zona: 'Vestíbulo principal', operario: 'Juan Pérez', minutos: 12.3, fecha: '30/04/2026', calificacion: 3 },
  { id: 2, zona: 'Escaleras Bloque A', operario: 'María Gómez', minutos: 14.5, fecha: '30/04/2026', calificacion: 5 },
  { id: 3, zona: 'Oficina Norte', operario: 'Pedro López', minutos: 9.1, fecha: '30/04/2026', calificacion: 3 },
]

export const mockAsignacion = [
  { proyecto: 'Rockwell — Planta Norte', prioridad: 'Alta', necesarios: 3, asignados: ['Juan', 'María', 'Pedro'] },
  { proyecto: 'UANL — FOD', prioridad: 'Media', necesarios: 2, asignados: ['Carlos', 'Luis'] },
  { proyecto: 'Cliente nuevo', prioridad: 'Baja', necesarios: 1, asignados: ['Ana (entrenamiento)'] },
]

export const mockProyectosSelect = [
  { id: 'p1', nombre: 'Rockwell — Planta Norte' },
  { id: 'p2', nombre: 'UANL — FOD' },
]
