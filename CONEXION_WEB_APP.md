# Conexión web (gestor) ↔ app móvil (operario)

## Cómo funciona el dato

```
Gestor (cora-web /asignacion)
    → elige operario + espacios (zonas)
    → guarda en Firestore:
         turnos/{turnoId}  { operarioId, zonaIds[] }
         operarios/{uid}   { turnoActivoId }

Operario (app Android)
    → login
    → lee operarios.turnoActivoId → turnos.zonaIds
    → carga cada zonas/{zonaId} (nombre, m², tiempo máx.)
    → toma fotos, cronómetro → registros/{id}
```

El **historial por proyecto** sale de `registros` + `zonas.proyectoId` (el dashboard web ya lee eso).

## Qué hacer en la web (orden seguro)

### 1. Una vez: reglas Firestore

Firebase Console → Firestore → **Reglas** → pega el contenido de `firestore.rules` del repo → **Publicar**.

Sin esto, el gestor no puede guardar asignaciones.

### 2. Web del gestor

**Local (desarrollo):**

```bash
cd cora-web
npm run dev
```

**Producción (Hostinger `coraweb.ampr.site`):** ver `DEPLOY_HOSTINGER.md`.  
Firebase es el mismo; Hostinger solo sirve la interfaz.

Login: `d0ct0renomah@gmail.com` + tu contraseña de gestor.

### 3. Task — proyecto + varios operarios (recomendado)

Menú **Task**:

1. Nombre del proyecto y área total (m²).
2. Agrega zonas (tipo + m²).
3. Marca con **checkbox** qué operarios participan (lista en vivo desde Firestore).
4. **Publicar asignación** → crea `proyectos/{id}` y `asignaciones/{id}` por operario (`estado: pendiente`).
5. Las zonas se **reparten solas** entre los seleccionados.

La app Android lee:

```text
asignaciones where operarioId == uid and estado pendiente/en_progreso
```

### 4. Asignación simple (un operario, zonas del catálogo)

Menú **Asignación**:

1. **Crear catálogo base** — crea 3 espacios fijos:
   - Baño Norte (24 m², 30 min)
   - Oficina Gerencia (42 m², 35 min)
   - Pasillo Principal (65 m², 40 min)  
   Proyecto: `rockwell_norte`

2. Elige **operario** (ej. Juan Pérez = operario2.cora@gmail.com).

3. Marca solo los espacios que le tocan (ej. solo Baño Norte).

4. **Guardar asignación**.

### 5. Probar en el móvil

- Operario entra con su correo y `CORA2026!`.
- Debe ver **solo** las zonas que asignaste.
- Al abrir una zona: fotos antes/después y tiempos (ya implementado en la app).

### 6. Ver resultado en web

**Dashboard** — métricas y cumplimiento según `registros` reales.

## Qué ya no hace la app (a propósito)

- **No** crea automáticamente Baño Norte / Oficina / Pasillo para todos.
- Si no hay asignación, muestra: *«El gestor debe asignarte zonas en cora-web»*.
- **Modo demostración** en login sigue creando datos demo (solo para pruebas).

## Próximos pasos (cuando quieras)

| Paso | Web | App |
|------|-----|-----|
| Usuarios desde Firestore | **Hecho** — `/usuarios` lee catálogo + `operarios` | — |
| Nuevos espacios | Formulario en Asignación para crear zona | — |
| Historial por operario | Página reportes filtrada por `operarioId` | — |
| Varios proyectos | Colección `proyectos` opcional | — |

## Colecciones Firestore

| Colección | Quién escribe | Uso |
|-----------|---------------|-----|
| `operarios` | App login, gestor asigna | Perfil + `turnoActivoId` |
| `turnos` | Gestor (Asignación simple) | Lista de `zonaIds` del operario |
| `proyectos` | Gestor (Task) | Ficha del proyecto |
| `asignaciones` | Gestor (Task) | Zonas por operario, `estado` |
| `zonas` | Gestor (catálogo) | Nombre, m², tiempo, `proyectoId` |
| `registros` | App (fotos/tiempos) | Historial y evidencias |
