# Datos de prueba PIAm0de

Usa Firebase Console > Firestore Database > Start collection y crea estos documentos.

## 1) `operarios/{uid_del_usuario_de_auth}`

```json
{
  "nombre": "Rosa Limpieza",
  "email": "operario1.cora@gmail.com",
  "turnoActivoId": "turno_001"
}
```

## 2) `turnos/turno_001`

```json
{
  "operarioId": "{uid_del_usuario_de_auth}",
  "fecha": "<timestamp de hoy>",
  "estado": "activo",
  "zonaIds": ["zona_001", "zona_002", "zona_003"]
}
```

## 3) `zonas/zona_001`

```json
{
  "nombre": "Vestíbulo principal",
  "tipo": "nave",
  "superficieM2": 35.0,
  "tiempoMaxMinutos": 45,
  "proyectoId": "rockwell_norte"
}
```

## 4) `zonas/zona_002`

```json
{
  "nombre": "Escaleras Bloque A",
  "tipo": "pasillo",
  "superficieM2": 18.0,
  "tiempoMaxMinutos": 20,
  "proyectoId": "rockwell_norte"
}
```

## 5) `zonas/zona_003`

```json
{
  "nombre": "Baño Norte",
  "tipo": "baño",
  "superficieM2": 12.0,
  "tiempoMaxMinutos": 15,
  "proyectoId": "rockwell_norte"
}
```

