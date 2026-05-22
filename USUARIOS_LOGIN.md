# Usuarios y login — PIAm0de / CORA

## Formato de correos operarios

`operario{N}.cora@gmail.com` — ejemplo: `operario3.cora@gmail.com`  
Contraseña común: **`CORA2026!`**

## Gestor del sistema

| Campo | Valor |
|-------|--------|
| Correo | `d0ct0renomah@gmail.com` |
| Contraseña | La de Firebase Console (`Herdez7167`) |
| Rol | `gerente` |

## 15 operarios

| # | Nombre | Correo |
|---|--------|--------|
| 1 | Rosa Limpieza | operario1.cora@gmail.com |
| 2 | Juan Pérez | operario2.cora@gmail.com |
| 3 | María Gómez | operario3.cora@gmail.com |
| … | … | operario4 … operario15.cora@gmail.com |

## Crear cuentas en Firebase

```bash
node scripts/seed-operarios-cora-gmail.mjs
node scripts/test-login-operarios.mjs
```

Gestor + operarios:

```bash
$env:GERENTE_PASSWORD='Herdez7167'
node scripts/seed-gerente-y-operarios.mjs
```

## Limpiar correos antiguos (@piam0de.com)

```bash
node scripts/delete-old-piam0de-users.mjs
```

En Authentication deben quedar solo **16 usuarios**: 15 × `operarioN.cora@gmail.com` + gestor `d0ct0renomah@gmail.com`.
