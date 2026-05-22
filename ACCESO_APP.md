# Cómo entrar a la app CORA (Android)

## 1. Operarios demo (los 15 de la lista)

1. En el desplegable elige **Rosa Limpieza**, **Juan Pérez**, etc.
2. El correo se rellena solo: `operario1.cora@gmail.com` … `operario15.cora@gmail.com`
3. Contraseña: **`CORA2026!`** — exactamente así (NO es `Cora@2026`)
4. **Iniciar sesión**

Si dice contraseña incorrecta: en Firebase Console → Authentication, restablece la clave a `CORA2026!` o ejecuta `node scripts/seed-gerente-y-operarios.mjs`.

## 2. Andrea u otro creado en la web (Usuarios)

1. En **cora-web → Usuarios** copia el **correo exacto** (con puntos).
   - Ejemplo válido: `andrea.cardenas.cora@gmail.com`
   - **No válido:** `andreacardenascora@gma` (falta `@`, puntos y `.com`)
2. Borra el campo correo y **escribe/pega** ese correo completo.
3. Contraseña: la que el gestor puso al crear el usuario (ej. **`Cora@2026`**).
4. Debe existir en **Firebase Authentication** con ese mismo correo.

Si falla: Firebase Console → Authentication → busca el usuario → **Restablecer contraseña** o verifica el correo.

## 3. Gestor del sistema

- Toca **«¿Eres gestor del sistema? Toca aquí»**
- Correo: `d0ct0renomah@gmail.com`
- Contraseña: la de Firebase (ej. `Herdez7167`)
- En la app verás mensaje de que el panel completo es la **web** (navegador).

## 4. Modo demostración (sin cuenta)

- Botón **«Entrar en modo demostración»** — datos de prueba locales.

## Ver el proyecto edif 4

Entrar no basta: el **operarioId** de la asignación debe ser el **UID** de Firebase Auth de esa persona.

1. Andrea entra con su correo correcto (una vez).
2. Web → Asignación → edif 4 → solo Andrea → **Publicar**.
3. Vuelve a entrar en la app → debe ver las zonas.
