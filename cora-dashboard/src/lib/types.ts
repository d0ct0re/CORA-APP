export type RolUsuario = "admin" | "supervisor" | "operario" | "cliente";

export interface UsuarioSistema {
  uid: string;
  orgId: string;
  nombre: string;
  email: string;
  roles: RolUsuario[];
  activo: boolean;
}

export interface ServicioAsignado {
  id: string;
  orgId: string;
  sedeId: string;
  areaId: string;
  tipoServicio: string;
  estado: "PENDIENTE" | "EN_PROGRESO" | "PAUSADO" | "COMPLETADO" | "INCIDENCIA";
  operarioId: string;
  supervisorId?: string;
  fechaProgramada: number;
  tiempoObjetivoMin: number;
}

