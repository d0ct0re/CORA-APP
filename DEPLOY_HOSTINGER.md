# Subir cora-web a Hostinger + Firebase

Sitio: **https://coraweb.ampr.site** (Hostinger)  
Datos y login: **Firebase proyecto `piam0de`** (no cambia)

```
┌─────────────────────┐         ┌──────────────────────────┐
│  Hostinger          │  HTTPS  │  Firebase (Google)       │
│  HTML/JS/CSS        │ ──────► │  Auth, Firestore, Storage│
│  (solo archivos)    │         │  Misma BD que app Android│
└─────────────────────┘         └──────────────────────────┘
```

Hostinger **no** guarda usuarios ni asignaciones: solo aloja la web del gestor.  
La app Android y la web leen/escriben el **mismo Firestore**.

---

## 1. Firebase Console (una vez)

### Dominio autorizado (login web en producción)

1. [Firebase Console](https://console.firebase.google.com) → **piam0de** → **Authentication** → **Settings** → **Authorized domains**
2. Agrega: `coraweb.ampr.site`
3. (Opcional) también `www.coraweb.ampr.site` si lo usas

### Reglas Firestore

**Firestore** → **Reglas** → pega `firestore.rules` del repo → **Publicar**.

---

## 2. Build en tu PC

```powershell
cd C:\Users\d0ct0\Desktop\PIAm0de\cora-web

# Mismos valores que .env local (para producción)
copy .env .env.production
# o: copy .env.production.example .env.production y completa VITE_FIREBASE_*

npm install
npm run build
```

Salida: carpeta **`dist/`** (subes **el contenido** de `dist`, no la carpeta `cora-web` entera).

---

## 3. Subir a Hostinger

1. hPanel → **Administrador de archivos**
2. Entra en **`public_html`** (o la carpeta raíz del dominio `coraweb.ampr.site`)
3. Borra `index.html` por defecto si no lo necesitas
4. Sube **todo** lo de `cora-web/dist/`:
   - `index.html`
   - carpeta `assets/`
   - `.htaccess` (viene de `public/.htaccess` — rutas React `/asignacion`, `/dashboard`, etc.)

El `.htaccess` evita error 404 al recargar páginas internas.

---

## 4. Probar en producción

1. Abre **https://coraweb.ampr.site/login**
2. Entra como gestor: `d0ct0renomah@gmail.com`
3. **Asignación** → Crear catálogo → asignar zonas a un operario → Guardar
4. En el móvil, ese operario debe ver solo sus espacios

Si el login falla con “unauthorized domain”, falta agregar el dominio en Firebase (paso 1).

Si “Guardar asignación” falla por permisos, publica `firestore.rules`.

---

## 5. Actualizar la web después

Cada cambio en `cora-web`:

```powershell
npm run build
```

Vuelve a subir el contenido de `dist/` por FTP o administrador de archivos.

---

## Qué NO va en Hostinger

| No subir | Motivo |
|----------|--------|
| `node_modules/` | Solo necesario para build local |
| `.env` con claves | Usar `.env.production` solo al compilar; Vite embebe vars en el JS |
| Backend Node `/api` | cora-web en producción usa **Firebase directo** (Asignación, Dashboard) |

---

## Relacionado

- `CONEXION_WEB_APP.md` — asignar operarios y zonas
- `CONEXION_FIREBASE.md` — claves y Auth
- `USUARIOS_LOGIN.md` — correos operarios `.cora@gmail.com`
