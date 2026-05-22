# CORA-APP

Sistema de gestión operativa para limpieza escolar (proyecto Firebase `piam0de`).

| Componente | Descripción |
|------------|-------------|
| **app/** | App Android para operarios (Kotlin) |
| **cora-web/** | Panel web del gestor (React + Vite) |
| **scripts/** | Utilidades Firebase (sembrado UIDs, limpieza, verificación) |
| **firestore.rules** / **storage.rules** | Reglas de seguridad Firebase |

## Documentación

- `CONEXION_WEB_APP.md` — flujo web ↔ app
- `CONEXION_FIREBASE.md` — configuración Firebase
- `DEPLOY_HOSTINGER.md` — despliegue de la web
- `USUARIOS_LOGIN.md` — usuarios y accesos

## Desarrollo rápido

```bash
# Web (gestor)
cd cora-web && npm install && npm run dev

# App Android: abrir carpeta raíz en Android Studio
```

Copia `cora-web/.env.example` a `cora-web/.env` antes de desarrollar o ejecutar scripts.
