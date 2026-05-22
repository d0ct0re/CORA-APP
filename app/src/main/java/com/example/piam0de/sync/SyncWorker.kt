// Nombres y rutas en español (dominio CORA); el corrector EN del IDE marca falsos positivos.
@file:Suppress("SpellCheckingInspection")

package com.example.piam0de.sync

import android.content.Context
import android.net.Uri
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.example.piam0de.data.local.AppDatabase
import com.example.piam0de.model.Registro
import com.example.piam0de.repository.FirebaseRepository
import java.io.File

class SyncWorker(
    appContext: Context,
    workerParams: WorkerParameters
) : CoroutineWorker(appContext, workerParams) {

    override suspend fun doWork(): Result {
        val db = AppDatabase.getInstance(applicationContext)
        val dao = db.registroDao()
        val repo = FirebaseRepository()
        val pendientes = dao.getPendientes()
        if (pendientes.isEmpty()) return Result.success()

        val prefs = applicationContext.getSharedPreferences("zona_activa", Context.MODE_PRIVATE)

        pendientes.forEach { registro ->
            try {
                val antesUrl = repo.subirFoto(
                    Uri.fromFile(File(registro.fotoAntesLocalPath)),
                    "registros/${registro.turnoId}/${registro.zonaId}/${registro.id}/antes.jpg"
                )
                val despuesUrl = repo.subirFoto(
                    Uri.fromFile(File(registro.fotoDespuesLocalPath)),
                    "registros/${registro.turnoId}/${registro.zonaId}/${registro.id}/despues.jpg"
                )
                repo.guardarRegistro(
                    Registro(
                        id = registro.id,
                        zonaId = registro.zonaId,
                        operarioId = registro.operarioId,
                        asignacionId = registro.turnoId,
                        turnoId = registro.turnoId,
                        tipoZona = registro.tipoZona,
                        fotoAntesUrl = antesUrl,
                        fotoDespuesUrl = despuesUrl,
                        duracionMinutos = registro.duracionMinutos,
                        tiempoInicioMs = registro.tiempoInicioMs,
                        tiempoFinMs = registro.tiempoFinMs,
                        fechaEpochMs = registro.fecha,
                        aprobado = null
                    )
                )
                repo.marcarZonaCompletada(registro.zonaId, registro.turnoId)
                val trabajo = repo.getTrabajoActivo(registro.operarioId)
                val inicioAsignacion = prefs.getLong(
                    "asignacion_inicio_${registro.turnoId}",
                    registro.tiempoInicioMs
                )
                repo.verificarYCompletarAsignacion(
                    asignacionId = registro.turnoId,
                    zonaIdCompletada = registro.zonaId,
                    zonas = trabajo?.zonas.orEmpty(),
                    inicioAsignacionMs = inicioAsignacion
                )
                dao.marcarSincronizado(registro.id)
                runCatching { File(registro.fotoAntesLocalPath).delete() }
                runCatching { File(registro.fotoDespuesLocalPath).delete() }
            } catch (_: Exception) {
                return Result.retry()
            }
        }
        return Result.success()
    }
}
