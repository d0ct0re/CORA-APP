# CORA Dashboard Web

Base inicial del dashboard web para CORA (multi-perfil y multi-servicio).

## 1) Instalar

```bash
npm install
```

## 2) Configurar Firebase

Copiar `.env.example` a `.env.local` y pegar el **App ID** de la app Web en Firebase Console.  
Guía completa: `../CONEXION_FIREBASE.md`

## 3) Ejecutar

```bash
npm run dev
```

## Módulos incluidos en esta base

- Login web con Firebase Auth.
- Dashboard inicial con UI CORA.
- Tipos base para modelo general (`UsuarioSistema`, `ServicioAsignado`).
- Estructura preparada para crecer a administración, monitoreo y reportes.

