# Probar: usuario creado en web → login en app → asignación

## Flujo completo

```
Web Usuarios → Crear operario (Auth + operarios/)
       ↓
Web Task → Publicar asignación (asignaciones/ por operarioId)
       ↓
App Android → mismo correo + contraseña temporal → ve sus zonas
       ↓
App → fotos y tiempos → registros/
       ↓
Web Dashboard / Evidencias (siguiente iteración)
```

## Paso 1 — Crear operario en la web (ya lo hiciste)

En **Usuarios** → formulario izquierdo:

- Correo: el que usarás en el celular (ej. `maria.cora@gmail.com`)
- **Contraseña temporal:** la que verá el operario (ej. `Cora@2026`)
- Rol: **Operador**

Debe decir: *"Los usuarios se crean en Firebase Auth y Firestore automáticamente"*.

## Paso 2 — Probar login en el celéfulo

1. **Recompila e instala** la app Android (cambios recientes).
2. En login:
   - Escribe el **mismo correo** que en la web (campo visible).
   - Contraseña: la **temporal del panel** (no `CORA2026!` salvo que sea esa).
3. También puedes usar la lista demo (`operario1.cora@gmail.com` / `CORA2026!`).

Si falla:

| Error | Causa |
|-------|--------|
| No existe cuenta | El gestor no creó Auth o correo distinto |
| Contraseña incorrecta | No es la temporal de la web |
| Sin trabajo asignado | Falta publicar Task/Asignación |

## Paso 3 — Asignar proyecto en la web

1. **Task** → nombre proyecto → zonas (tipo + m²).
2. Marca el operario con **checkbox** (debe tener UID; si acaba de entrar a la app, ya aparece).
3. **Publicar asignación**.

Firestore:

- `proyectos/{id}`
- `asignaciones/{id}` con `operarioId` = UID del operario, `estado: pendiente`

## Paso 4 — Ver en la app

El operario abre la app de nuevo (o pull refresh si hay):

- Debe listar **solo sus zonas** del proyecto.
- Fotos y cronómetro → `registros` con `operarioId` y `asignacionId`.

## Importante

- Web y app usan el **mismo proyecto Firebase `piam0de`**.
- La asignación se vincula por **`operarioId` (UID)**, no por nombre.
- El gestor **no** entra a la app para trabajar; usa la web.

## Siguiente (panel gestor)

- Dashboard: asignaciones activas en tiempo real.
- Evidencias: aprobar fotos de `registros`.
- Reportes por proyecto y operario.
