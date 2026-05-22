package com.example.piam0de.viewmodel

import android.content.Context
import android.net.Uri
import android.os.SystemClock
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.work.Constraints
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import com.example.piam0de.data.local.AppDatabase
import com.example.piam0de.data.local.RegistroLocal
import com.example.piam0de.model.Registro
import com.example.piam0de.repository.FirebaseRepository
import com.example.piam0de.service.CronometroService
import com.example.piam0de.sync.SyncWorker
import com.example.piam0de.util.CoraPhotoPaths
import java.io.File
import java.util.Locale
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class ZonaViewModel(
    private val appContext: Context,
    private val repository: FirebaseRepository
) : ViewModel() {

    enum class Flujo {
        ANTES,
        EN_PROGRESO,
        DESPUES,
        COMPLETADA
    }

    data class ZonaUiState(
        val flujo: Flujo = Flujo.ANTES,
        val tiempoMs: Long = 0L,
        val fotoAntesUri: Uri? = null,
        val fotoDespuesUri: Uri? = null,
        val guardando: Boolean = false,
        val subidoAlGestor: Boolean = false,
        val error: String? = null
    )

    data class ContextoZona(
        val zonaId: String,
        val turnoId: String,
        val operarioId: String,
        val tipoZona: String = "",
        val nombreZona: String = ""
    )

    private val _uiState = MutableStateFlow(ZonaUiState())
    val uiState: StateFlow<ZonaUiState> = _uiState.asStateFlow()

    private val _zonaTerminada = MutableSharedFlow<String>(extraBufferCapacity = 1)
    val zonaTerminada: SharedFlow<String> = _zonaTerminada.asSharedFlow()

    private var ctx: ContextoZona? = null
    /** Reloj monotónico para el cronómetro en pantalla */
    private var inicioCronometroMs: Long = 0L
    /** System.currentTimeMillis() al iniciar la limpieza (Firestore) */
    private var inicioWallMs: Long = 0L
    private var guardando = false

    init {
        CronometroService.tiempoTranscurridoMs
            .onEach { elapsed ->
                if (_uiState.value.flujo == Flujo.EN_PROGRESO) {
                    _uiState.value = _uiState.value.copy(tiempoMs = elapsed)
                }
            }
            .launchIn(viewModelScope)
    }

    fun setContexto(
        zonaId: String,
        turnoId: String,
        operarioId: String,
        tipoZona: String = "",
        nombreZona: String = ""
    ) {
        ctx = ContextoZona(
            zonaId = zonaId,
            turnoId = turnoId,
            operarioId = operarioId,
            tipoZona = tipoZona,
            nombreZona = nombreZona.ifBlank { zonaId }
        )
    }

    fun recuperarSiEnProgreso() {
        val contexto = ctx ?: return
        val prefs = appContext.getSharedPreferences("zona_activa", Context.MODE_PRIVATE)
        val zonaIdActiva = prefs.getString("zonaId", null)
        val estadoActivo = prefs.getString("estado", null)
        val startTime = prefs.getLong("startTime", 0L)
        val wallStart = prefs.getLong("inicioWallMs", 0L)
        if (zonaIdActiva == contexto.zonaId && estadoActivo == "EN_PROGRESO" && startTime > 0L) {
            inicioCronometroMs = startTime
            inicioWallMs = wallStart.takeIf { it > 0L } ?: System.currentTimeMillis()
            CronometroService.startService(appContext, inicioCronometroMs)
            _uiState.value = _uiState.value.copy(
                flujo = Flujo.EN_PROGRESO,
                tiempoMs = (SystemClock.elapsedRealtime() - inicioCronometroMs).coerceAtLeast(0L)
            )
        }
    }

    fun setFotoAntes(uri: Uri) {
        _uiState.value = _uiState.value.copy(fotoAntesUri = uri)
    }

    fun iniciarLimpieza() {
        inicioCronometroMs = SystemClock.elapsedRealtime()
        inicioWallMs = System.currentTimeMillis()
        CronometroService.startService(appContext, inicioCronometroMs)
        val prefs = appContext.getSharedPreferences("zona_activa", Context.MODE_PRIVATE)
        val contexto = ctx
        if (contexto != null) {
            val asignKey = "asignacion_inicio_${contexto.turnoId}"
            if (!prefs.contains(asignKey)) {
                prefs.edit().putLong(asignKey, inicioWallMs).apply()
            }
            prefs.edit()
                .putString("zonaId", contexto.zonaId)
                .putString("turnoId", contexto.turnoId)
                .putString("operarioId", contexto.operarioId)
                .putString("tipoZona", contexto.tipoZona)
                .putString("estado", "EN_PROGRESO")
                .putLong("startTime", inicioCronometroMs)
                .putLong("inicioWallMs", inicioWallMs)
                .apply()
            viewModelScope.launch {
                runCatching { repository.marcarAsignacionActiva(contexto.turnoId) }
            }
        }
        _uiState.value = _uiState.value.copy(
            flujo = Flujo.EN_PROGRESO,
            tiempoMs = 0L
        )
    }

    fun pasarADespues() {
        CronometroService.stopService(appContext)
        val contexto = ctx
        if (contexto != null) {
            appContext.getSharedPreferences("zona_activa", Context.MODE_PRIVATE).edit()
                .putString("estado", "EVIDENCIA_FINAL")
                .apply()
        }
        val elapsed = if (inicioCronometroMs > 0L) {
            (SystemClock.elapsedRealtime() - inicioCronometroMs).coerceAtLeast(0L)
        } else {
            _uiState.value.tiempoMs
        }
        _uiState.value = _uiState.value.copy(
            flujo = Flujo.DESPUES,
            tiempoMs = elapsed,
            error = null
        )
    }

    fun setFotoDespues(uri: Uri) {
        _uiState.value = _uiState.value.copy(fotoDespuesUri = uri)
    }

    fun confirmarYGuardar() {
        if (guardando) return
        val contexto = ctx ?: return
        val beforeUri = _uiState.value.fotoAntesUri
        val afterUri = _uiState.value.fotoDespuesUri
        if (beforeUri == null) {
            _uiState.value = _uiState.value.copy(error = "Falta la foto inicial. Vuelve atrás y tómala.")
            return
        }
        if (afterUri == null) {
            _uiState.value = _uiState.value.copy(error = "Toma la foto final antes de terminar.")
            return
        }
        guardando = true
        _uiState.value = _uiState.value.copy(guardando = true, error = null)

        viewModelScope.launch {
            try {
                val outcome = withContext(Dispatchers.IO) {
                    try {
                        val pathAntes = resolvePhotoPath(appContext, beforeUri)
                            ?: return@withContext GuardadoOutcome.Error("No se pudo leer la foto inicial")
                        val pathDespues = resolvePhotoPath(appContext, afterUri)
                            ?: return@withContext GuardadoOutcome.Error("No se pudo leer la foto final")

                        var fileAntes = File(pathAntes)
                        var fileDespues = File(pathDespues)
                        fileAntes = CoraPhotoPaths.archivarFoto(
                            appContext, contexto.turnoId, contexto.zonaId, fileAntes, "antes.jpg"
                        )
                        fileDespues = CoraPhotoPaths.archivarFoto(
                            appContext, contexto.turnoId, contexto.zonaId, fileDespues, "despues.jpg"
                        )
                        if (!fileAntes.exists() || fileAntes.length() == 0L ||
                            !fileDespues.exists() || fileDespues.length() == 0L
                        ) {
                            return@withContext GuardadoOutcome.Error("Las fotos no están guardadas en disco correctamente")
                        }

                        val finWallMs = System.currentTimeMillis()
                        val inicioWall = inicioWallMs.takeIf { it > 0L } ?: finWallMs
                        val duracion = ((finWallMs - inicioWall).coerceAtLeast(0L)) / 60000.0
                        val registroId = "${contexto.turnoId}_${contexto.zonaId}_${finWallMs}"

                        val dao = AppDatabase.getInstance(appContext).registroDao()
                        dao.insert(
                            RegistroLocal(
                                id = registroId,
                                zonaId = contexto.zonaId,
                                turnoId = contexto.turnoId,
                                operarioId = contexto.operarioId,
                                tipoZona = contexto.tipoZona,
                                tiempoInicioMs = inicioWall,
                                tiempoFinMs = finWallMs,
                                duracionMinutos = duracion,
                                fotoAntesLocalPath = fileAntes.absolutePath,
                                fotoDespuesLocalPath = fileDespues.absolutePath,
                                sincronizado = false,
                                fecha = finWallMs
                            )
                        )

                        val tiempoTotalMs = (finWallMs - inicioWall).coerceAtLeast(0L)

                        try {
                            val base = "registros/${contexto.turnoId}/${contexto.zonaId}/$registroId"
                            val uriAntes = Uri.fromFile(fileAntes)
                            val uriDespues = Uri.fromFile(fileDespues)
                            val beforeUrl = repository.subirFoto(uriAntes, "$base/antes.jpg")
                            val afterUrl = repository.subirFoto(uriDespues, "$base/despues.jpg")
                            val registro = Registro(
                                id = "",
                                zonaId = contexto.zonaId,
                                operarioId = contexto.operarioId,
                                asignacionId = contexto.turnoId,
                                turnoId = contexto.turnoId,
                                tipoZona = contexto.tipoZona.ifBlank { "Pisos" },
                                fotoAntesUrl = beforeUrl,
                                fotoDespuesUrl = afterUrl,
                                tiempoInicioMs = inicioWall,
                                tiempoFinMs = finWallMs,
                                duracionMinutos = duracion,
                                fechaEpochMs = finWallMs,
                                aprobado = null
                            )
                            repository.guardarRegistro(registro)
                            repository.marcarZonaCompletada(contexto.zonaId, contexto.turnoId)
                            val trabajo = repository.getTrabajoActivo(contexto.operarioId)
                            val zonas = trabajo?.zonas.orEmpty()
                            val prefs = appContext.getSharedPreferences("zona_activa", Context.MODE_PRIVATE)
                            val inicioAsignacion = prefs.getLong(
                                "asignacion_inicio_${contexto.turnoId}",
                                inicioWall
                            )
                            repository.verificarYCompletarAsignacion(
                                asignacionId = contexto.turnoId,
                                zonaIdCompletada = contexto.zonaId,
                                zonas = zonas,
                                inicioAsignacionMs = inicioAsignacion
                            )
                            dao.marcarSincronizado(registroId)
                            GuardadoOutcome.ExitoCloud(
                                tiempoTotalMs,
                                fileAntes.absolutePath,
                                fileDespues.absolutePath
                            )
                        } catch (_: Exception) {
                            val syncRequest = OneTimeWorkRequestBuilder<SyncWorker>()
                                .setConstraints(
                                    Constraints.Builder()
                                        .setRequiredNetworkType(NetworkType.CONNECTED)
                                        .build()
                                )
                                .build()
                            WorkManager.getInstance(appContext).enqueue(syncRequest)
                            GuardadoOutcome.ExitoLocalCola(
                                tiempoTotalMs,
                                fileAntes.absolutePath,
                                fileDespues.absolutePath
                            )
                        }
                    } catch (e: Exception) {
                        GuardadoOutcome.Error(e.message ?: "Error al guardar")
                    }
                }

                when (outcome) {
                    is GuardadoOutcome.Error -> {
                        _uiState.value = _uiState.value.copy(
                            guardando = false,
                            error = outcome.mensaje
                        )
                    }
                    is GuardadoOutcome.ExitoCloud -> {
                        finalizarZonaGuardada(outcome, subidoGestor = true)
                    }
                    is GuardadoOutcome.ExitoLocalCola -> {
                        finalizarZonaGuardada(outcome, subidoGestor = false)
                    }
                }
            } finally {
                guardando = false
            }
        }
    }

    private fun finalizarZonaGuardada(outcome: GuardadoOutcome, subidoGestor: Boolean) {
        val tiempoMs = when (outcome) {
            is GuardadoOutcome.ExitoCloud -> outcome.tiempoMs
            is GuardadoOutcome.ExitoLocalCola -> outcome.tiempoMs
            else -> 0L
        }
        val pathAntes = when (outcome) {
            is GuardadoOutcome.ExitoCloud -> outcome.pathAntes
            is GuardadoOutcome.ExitoLocalCola -> outcome.pathAntes
            else -> ""
        }
        val pathDespues = when (outcome) {
            is GuardadoOutcome.ExitoCloud -> outcome.pathDespues
            is GuardadoOutcome.ExitoLocalCola -> outcome.pathDespues
            else -> ""
        }
        CronometroService.stopService(appContext)
        limpiarPrefsZonaActiva(ctx?.turnoId)
        _uiState.value = _uiState.value.copy(
            flujo = Flujo.COMPLETADA,
            guardando = false,
            subidoAlGestor = subidoGestor,
            tiempoMs = tiempoMs,
            fotoAntesUri = if (pathAntes.isNotBlank()) Uri.fromFile(File(pathAntes)) else null,
            fotoDespuesUri = if (pathDespues.isNotBlank()) Uri.fromFile(File(pathDespues)) else null,
            error = null
        )
        ctx?.zonaId?.let { _zonaTerminada.tryEmit(it) }
    }

    private fun limpiarPrefsZonaActiva(turnoId: String?) {
        val prefs = appContext.getSharedPreferences("zona_activa", Context.MODE_PRIVATE)
        val inicioAsignacion = turnoId?.let { prefs.getLong("asignacion_inicio_$it", 0L) } ?: 0L
        prefs.edit().clear().apply()
        if (turnoId != null && inicioAsignacion > 0L) {
            prefs.edit().putLong("asignacion_inicio_$turnoId", inicioAsignacion).apply()
        }
    }

    private sealed class GuardadoOutcome {
        data class ExitoCloud(val tiempoMs: Long, val pathAntes: String, val pathDespues: String) : GuardadoOutcome()
        data class ExitoLocalCola(val tiempoMs: Long, val pathAntes: String, val pathDespues: String) : GuardadoOutcome()
        data class Error(val mensaje: String) : GuardadoOutcome()
    }

    private fun resolvePhotoPath(context: Context, uri: Uri): String? {
        return when (uri.scheme?.lowercase(Locale.ROOT)) {
            "file" -> runCatching {
                val raw = uri.path ?: return@runCatching null
                val path = Uri.decode(raw)
                File(path).takeIf { it.exists() && it.length() > 0 }?.absolutePath
            }.getOrNull()
            "content" -> copyContentUriToCapturas(context, uri)
            else -> null
        }
    }

    private fun copyContentUriToCapturas(context: Context, uri: Uri): String? {
        return runCatching {
            val dir = CoraPhotoPaths.capturasDir(context)
            val out = File(dir, "import_${System.currentTimeMillis()}.jpg")
            context.contentResolver.openInputStream(uri)?.use { input ->
                out.outputStream().use { output -> input.copyTo(output) }
            } ?: return@runCatching null
            out.takeIf { it.exists() && it.length() > 0 }?.absolutePath
        }.getOrNull()
    }
}
