package com.example.piam0de.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey
import java.util.UUID

@Entity(tableName = "registros_pendientes")
data class RegistroLocal(
    @PrimaryKey val id: String = UUID.randomUUID().toString(),
    val zonaId: String,
    val turnoId: String,
    val operarioId: String,
    val tipoZona: String = "",
    val tiempoInicioMs: Long,
    val tiempoFinMs: Long,
    val duracionMinutos: Double,
    val fotoAntesLocalPath: String,
    val fotoDespuesLocalPath: String,
    val sincronizado: Boolean = false,
    val fecha: Long = System.currentTimeMillis()
)

