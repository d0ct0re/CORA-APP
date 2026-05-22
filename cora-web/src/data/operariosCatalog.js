/** Misma lista que la app Android (OperariosCatalog.kt) + gestor */
export const OPERARIO_PASSWORD = 'CORA2026!'

export const GERENTE = {
  nombre: 'Gestor CORA',
  email: 'd0ct0renomah@gmail.com',
  rol: 'gerente',
}

export function operarioEmail(n) {
  return `operario${n}.cora@gmail.com`
}

export const CATALOGO_OPERARIOS = [
  { numero: 1, nombre: 'Rosa Limpieza', email: operarioEmail(1), edad: 42, aniosExperiencia: 8, sexo: 'Femenino', rol: 'operario' },
  { numero: 2, nombre: 'Juan Pérez', email: operarioEmail(2), edad: 28, aniosExperiencia: 3, sexo: 'Masculino', rol: 'operario' },
  { numero: 3, nombre: 'María Gómez', email: operarioEmail(3), edad: 35, aniosExperiencia: 6, sexo: 'Femenino', rol: 'operario' },
  { numero: 4, nombre: 'Pedro López', email: operarioEmail(4), edad: 52, aniosExperiencia: 15, sexo: 'Masculino', rol: 'operario' },
  { numero: 5, nombre: 'Ana Torres', email: operarioEmail(5), edad: 24, aniosExperiencia: 1, sexo: 'Femenino', rol: 'operario' },
  { numero: 6, nombre: 'Carlos Ruiz', email: operarioEmail(6), edad: 31, aniosExperiencia: 5, sexo: 'Masculino', rol: 'operario' },
  { numero: 7, nombre: 'Laura Méndez', email: operarioEmail(7), edad: 38, aniosExperiencia: 12, sexo: 'Femenino', rol: 'operario' },
  { numero: 8, nombre: 'Miguel Soto', email: operarioEmail(8), edad: 45, aniosExperiencia: 10, sexo: 'Masculino', rol: 'operario' },
  { numero: 9, nombre: 'Patricia Vega', email: operarioEmail(9), edad: 29, aniosExperiencia: 4, sexo: 'Femenino', rol: 'operario' },
  { numero: 10, nombre: 'Roberto Díaz', email: operarioEmail(10), edad: 33, aniosExperiencia: 7, sexo: 'Masculino', rol: 'operario' },
  { numero: 11, nombre: 'Sofía Herrera', email: operarioEmail(11), edad: 26, aniosExperiencia: 2, sexo: 'Femenino', rol: 'operario' },
  { numero: 12, nombre: 'Diego Morales', email: operarioEmail(12), edad: 41, aniosExperiencia: 9, sexo: 'Masculino', rol: 'operario' },
  { numero: 13, nombre: 'Elena Castro', email: operarioEmail(13), edad: 48, aniosExperiencia: 14, sexo: 'Femenino', rol: 'operario' },
  { numero: 14, nombre: 'Fernando Ríos', email: operarioEmail(14), edad: 27, aniosExperiencia: 3, sexo: 'Masculino', rol: 'operario' },
  { numero: 15, nombre: 'Gabriela Núñez', email: operarioEmail(15), edad: 36, aniosExperiencia: 6, sexo: 'Femenino', rol: 'operario' },
]
