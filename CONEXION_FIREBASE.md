# Conectar PIAm0de a Firebase (web + móvil)

Proyecto Firebase: **piam0de** (`C:\Users\d0ct0\Desktop\PIAm0de`)

## 1. Registrar app Web en Firebase Console

1. Abre [Firebase Console](https://console.firebase.google.com) → proyecto **PIAm0de**.
2. En la vista general, pulsa **+ Agregar app** → **Web** (`</>`).
3. Nombre sugerido: `CORA Web`.
4. Copia el valor **`appId`** (ej. `1:1014986063424:web:abcdef...`).

Puedes usar **una sola app Web** para `cora-web` y `cora-dashboard`, o crear dos apps si quieres métricas separadas.

## 2. Configuración web (app **Cora Web**)

Ya configurada en:

- `cora-web/.env`
- `cora-dashboard/.env.local`

App ID: `1:1014986063424:web:66569c22ba43f8ee9ba9a5`

## 3. Authentication

En Firebase → **Authentication** → **Sign-in method**, activa:

- **Correo electrónico/Contraseña**
- **Anónimo** (para modo demo de la app Android)

## 4. Reglas de Firestore

Publica el archivo `firestore.rules` del repo:

- Firebase Console → **Firestore** → **Reglas** → pegar contenido → **Publicar**
- O con CLI: `firebase deploy --only firestore:rules`

Incluye rol **gerente** (lectura global) y **operario** (solo sus datos).

## 5. Arrancar los frontends

### Centro de mando (gerentes)

```bash
cd cora-web
npm install
npm run dev
```

Abre http://localhost:5173 → login con correo + contraseña (mín. 6 caracteres).  
La primera vez se crea la cuenta y el perfil `operarios/{uid}` con `rol: gerente`.

### Panel operario web

```bash
cd cora-dashboard
npm install
npm run dev
```

Abre http://localhost:3000 → mismo Firebase, perfil con `rol: operario`.

### App Android

Ya usa `app/google-services.json`. Sync en Android Studio y ejecutar en el dispositivo.

## 6. Comprobar que está conectado

- **cora-web**: en el panel debe decir `● Datos en vivo desde Firestore`.
- **cora-dashboard**: en el dashboard `● Conectado a Firebase`.
- Si ves `○ Modo demo`, falta el **App ID** en el `.env`.

## Producción: Hostinger + Firebase

- **Hostinger** (`coraweb.ampr.site`): solo archivos estáticos de `cora-web` (carpeta `dist/`).
- **Firebase** (`piam0de`): Auth, Firestore, Storage — igual que la app Android.

Pasos: ver **`DEPLOY_HOSTINGER.md`**.  
En Authentication → **Authorized domains** agrega `coraweb.ampr.site`.

## Arquitectura

```
Firebase piam0de
├── Auth (email + anónimo)
├── Firestore: operarios, turnos, zonas, registros
├── Storage: fotos antes/después
│
├── app/ (Android) — operario en campo
├── cora-dashboard/ — operario web (local u otro host)
└── cora-web/ — gerente → build → Hostinger coraweb.ampr.site
```

## Siguiente paso

Con la conexión lista, se pueden ir agregando pantallas (evidencias, asignación, reportes) leyendo las mismas colecciones de Firestore.
