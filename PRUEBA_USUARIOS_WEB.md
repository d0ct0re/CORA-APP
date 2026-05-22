# Probar Usuarios en la web (ahora)

## Qué ya funciona hoy

| Pantalla | Estado |
|----------|--------|
| **Login gestor** | Firebase `d0ct0renomah@gmail.com` |
| **Usuarios** | Lista los **15 operarios + gestor** (catálogo oficial + Firestore en vivo) |
| **Perfil trabajador** | Ver ficha y expectativa por operario |
| Task / Asignación | Requieren reglas Firestore publicadas |

**Aún no está** (viene en tu doc de contexto): `firestoreService.js`, colección `usuarios/`, crear/borrar operario desde web con Auth secundaria.

---

## Opción A — Probar en tu PC (recomendado mientras Hostinger dice “en construcción”)

```powershell
cd C:\Users\d0ct0\Desktop\PIAm0de\cora-web
npm install
npm run dev
```

1. Abre **http://localhost:5173/login**
2. Correo: `d0ct0renomah@gmail.com` · Contraseña: `Herdez7167`
3. Menú **Usuarios**

**Debes ver:**

- Banner con correos `operarioN.cora@gmail.com` y `CORA2026!`
- Tabla con los **15 nombres** (Rosa, Juan, María…)
- Métricas: Total 16, Operarios 15, “Con perfil Firestore” (cuántos ya entraron a la app)

**Estados:**

- **Activo en Firebase** = ese operario ya hizo login en la app Android (hay documento en `operarios/{uid}`).
- **Pendiente: primer login en app** = existe en catálogo pero aún no abrió la app.

4. Pulsa **Perfil** en una fila → `/perfil-trabajador`
5. Si tiene UID, **Asignar** → va a Asignación con ese operario

### Activar un operario en la lista (1 minuto)

En el teléfono: app CORA → operario `operario2.cora@gmail.com` / `CORA2026!` (Juan Pérez).  
Vuelve a **Usuarios** en la web (o espera unos segundos): Juan debe pasar a **Activo en Firebase**.

---

## Opción B — Probar en Hostinger (solo Usuarios)

1. En PC:
   ```powershell
   cd cora-web
   copy .env .env.production
   npm run build
   ```
2. Sube **contenido de `dist/`** a `public_html/` (incluye `.htaccess`).
3. Firebase Console → Authentication → **Authorized domains** → `coraweb.ampr.site`
4. Abre **https://coraweb.ampr.site/login** → mismo login gestor → **Usuarios**

Si sigue “en construcción”, el hosting aún tiene la página vieja: reemplaza todo `public_html` con el nuevo `dist/`.

---

## Firebase (una vez)

Reglas temporales hasta junio 2026 están bien para pruebas.  
Si falla lectura: Firestore → Reglas → publicar `firestore.rules` del repo.

**No hace falta** colección `usuarios/` para probar Usuarios hoy: la web lee **`operarios/`**.

---

## Después de Usuarios → Task / Asignación

1. Al menos **un operario** en estado **Activo en Firebase** (login en app).
2. **Task** o **Asignación** → publicar trabajo.
3. Mismo operario en la app → debe ver sus zonas.

---

## Credenciales rápidas

| Rol | Email | Clave |
|-----|-------|-------|
| Gestor | d0ct0renomah@gmail.com | Herdez7167 |
| Operarios 1–15 | operario1.cora@gmail.com … operario15.cora@gmail.com | CORA2026! |
