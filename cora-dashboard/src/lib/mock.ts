export type EstadoZona = "PENDIENTE" | "EN_PROGRESO" | "COMPLETADA";

export interface ZonaItem {
  id: string;
  nombre: string;
  tipo: "nave" | "pasillo" | "baño" | "oficina";
  metros2: number;
  estado: EstadoZona;
  tiempo?: string;
}

export const zonasTurno: ZonaItem[] = [
  { id: "zona_001", nombre: "Vestíbulo principal", tipo: "nave", metros2: 35, estado: "COMPLETADA" },
  { id: "zona_002", nombre: "Escaleras Bloque A", tipo: "pasillo", metros2: 18, estado: "COMPLETADA" },
  { id: "zona_003", nombre: "Baño Norte", tipo: "baño", metros2: 12, estado: "COMPLETADA" },
  { id: "zona_004", nombre: "Oficina Gerencia", tipo: "oficina", metros2: 25, estado: "EN_PROGRESO", tiempo: "00:49:43" },
  { id: "zona_005", nombre: "Pasillo Planta", tipo: "pasillo", metros2: 40, estado: "PENDIENTE" }
];

export const statsTurno = {
  completadas: 4,
  pendientes: 1,
  promedioMin: 9,
  cumplimiento: 80
};

