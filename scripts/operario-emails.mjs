/** Correos operarios: operario{N}.cora@gmail.com */
export const OPERARIO_PASSWORD = 'CORA2026!'

export function operarioEmail(n) {
  return `operario${n}.cora@gmail.com`
}

export const OPERARIOS_FULL = [
  { nombre: 'Rosa Limpieza', email: operarioEmail(1), edad: 42, aniosExperiencia: 8, sexo: 'Femenino' },
  { nombre: 'Juan Pérez', email: operarioEmail(2), edad: 28, aniosExperiencia: 3, sexo: 'Masculino' },
  { nombre: 'María Gómez', email: operarioEmail(3), edad: 35, aniosExperiencia: 6, sexo: 'Femenino' },
  { nombre: 'Pedro López', email: operarioEmail(4), edad: 52, aniosExperiencia: 15, sexo: 'Masculino' },
  { nombre: 'Ana Torres', email: operarioEmail(5), edad: 24, aniosExperiencia: 1, sexo: 'Femenino' },
  { nombre: 'Carlos Ruiz', email: operarioEmail(6), edad: 31, aniosExperiencia: 5, sexo: 'Masculino' },
  { nombre: 'Laura Méndez', email: operarioEmail(7), edad: 38, aniosExperiencia: 12, sexo: 'Femenino' },
  { nombre: 'Miguel Soto', email: operarioEmail(8), edad: 45, aniosExperiencia: 10, sexo: 'Masculino' },
  { nombre: 'Patricia Vega', email: operarioEmail(9), edad: 29, aniosExperiencia: 4, sexo: 'Femenino' },
  { nombre: 'Roberto Díaz', email: operarioEmail(10), edad: 33, aniosExperiencia: 7, sexo: 'Masculino' },
  { nombre: 'Sofía Herrera', email: operarioEmail(11), edad: 26, aniosExperiencia: 2, sexo: 'Femenino' },
  { nombre: 'Diego Morales', email: operarioEmail(12), edad: 41, aniosExperiencia: 9, sexo: 'Masculino' },
  { nombre: 'Elena Castro', email: operarioEmail(13), edad: 48, aniosExperiencia: 14, sexo: 'Femenino' },
  { nombre: 'Fernando Ríos', email: operarioEmail(14), edad: 27, aniosExperiencia: 3, sexo: 'Masculino' },
  { nombre: 'Gabriela Núñez', email: operarioEmail(15), edad: 36, aniosExperiencia: 6, sexo: 'Femenino' },
]
