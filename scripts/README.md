# Usuarios en Firebase (piam0de)

## Gestor + operarios (recomendado)

```bash
$env:GERENTE_PASSWORD='Herdez7167'
node scripts/seed-gerente-y-operarios.mjs
```

- Perfil **gerente** en Firestore para `d0ct0renomah@gmail.com`
- Crea o verifica `operario1.cora@gmail.com` … `operario15.cora@gmail.com` con **CORA2026!**

## Solo operarios (correos nuevos)

```bash
node scripts/seed-operarios-cora-gmail.mjs
node scripts/test-login-operarios.mjs
```

## Solo los 15 operarios

```bash
node scripts/seed-auth-users.mjs
```

- Espera ~4 s entre cada uno (evita bloqueo de Firebase)

## Si operario1 u operario2 fallan (“clave distinta”)

**Opción A — automático (cuenta de servicio):**

1. Firebase Console → Configuración → **Cuentas de servicio** → **Generar nueva clave privada**
2. Guarda el JSON como `scripts/firebase-service-account.json`
3. Ejecuta:

```bash
cd scripts && npm install
node fix-operario1-2.mjs
node test-login-operarios.mjs
```

**Opción B — manual:**

1. **Authentication** → **Users** → borra `operario1` y `operario2`
2. `node scripts/seed-gerente-y-operarios.mjs`

## Probar los 15 logins

```bash
node scripts/test-login-operarios.mjs
```

## Después

En la app: elige operario → **CORA2026!** → **Iniciar sesión**.

## Mantenimiento (presentación / producción)

### Limpiar asignaciones duplicadas (ej. edif 4 con Andrea + otros)

Desde la web: **Asignación** → proyecto → botón **Limpiar duplicados**.

O por terminal:

```bash
node scripts/limpiar-asignaciones-duplicadas.mjs
node scripts/limpiar-asignaciones-duplicadas.mjs --proyecto=edif
```

### Verificar que las fotos de Evidencias cargan

```bash
node scripts/verificar-registros-fotos.mjs
```

Si sale `http_403`, despliega reglas de Storage:

```bash
firebase deploy --only storage:rules,firestore:rules
```
