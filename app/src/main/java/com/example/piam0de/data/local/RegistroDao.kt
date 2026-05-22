package com.example.piam0de.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query

@Dao
interface RegistroDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(registro: RegistroLocal)

    @Query("SELECT * FROM registros_pendientes WHERE sincronizado = 0")
    suspend fun getPendientes(): List<RegistroLocal>

    @Query("SELECT * FROM registros_pendientes WHERE turnoId = :turnoId")
    suspend fun getPorTurno(turnoId: String): List<RegistroLocal>

    @Query("SELECT * FROM registros_pendientes WHERE turnoId = :turnoId AND zonaId = :zonaId LIMIT 1")
    suspend fun getPorTurnoYZona(turnoId: String, zonaId: String): RegistroLocal?

    @Query("UPDATE registros_pendientes SET sincronizado = 1 WHERE id = :id")
    suspend fun marcarSincronizado(id: String)
}

