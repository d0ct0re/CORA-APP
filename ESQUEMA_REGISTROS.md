# Esquema `registros` (app Android → Firestore)

Al terminar una zona, la app escribe **solo** estos campos:

```text
registros/{autoId}
  operarioId:     uid Firebase Auth
  asignacionId:   id del doc en asignaciones/
  zonaId:         id de la zona (mismo UUID que Task/Asignación)
  tipoZona:       "Baños" | "Pisos" | "Ventanas" | …
  tiempoInicioMs: long (System.currentTimeMillis al iniciar)
  tiempoFinMs:    long (al confirmar)
  fotoAntesUrl:   string | null
  fotoDespuesUrl: string | null
  aprobado:       null   ← la web pone true / false en Evidencias
```

## Perfil operario (recomendado)

En cada login la app hace:

```text
operarios/{uid}  set(..., merge: true)
  nombre, email, rol: "operario", disponible: true, calificacion, …
```

Así el operario aparece en **Asignación** sin que el gerente lo cree a mano.

## Firebase Auth — dominio web

En [Firebase Console](https://console.firebase.google.com) → proyecto **piam0de** → **Authentication** → **Settings** → **Authorized domains**, agregar:

- `coraweb.ampr.site`

(Sin esto el login del gestor en Hostinger puede fallar.)

## Despliegue reglas

```bash
firebase deploy --only firestore:rules,storage:rules
```
