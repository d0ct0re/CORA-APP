package com.example.piam0de.viewmodel

import android.content.Context
import android.os.SystemClock
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.piam0de.data.local.AppDatabase
import com.example.piam0de.data.local.RegistroLocal
import com.example.piam0de.model.Operario
import com.example.piam0de.model.Registro
import com.example.piam0de.model.Turno
import com.example.piam0de.model.Zona
import com.example.piam0de.model.ZonaConEstado
import com.example.piam0de.model.ZonaEstadoLocal
import com.example.piam0de.data.SystemUsers
import com.example.piam0de.repository.FirebaseRepository
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class MainViewModel(
    private val appContext: Context,
    private val repository: FirebaseRepository
) : ViewModel() {

    sealed class MainUiState {
        data object Loading : MainUiState()
        data class Error(val message: String) : MainUiState()
        data class NoTurno(val operario: Operario) : MainUiState()
        data class Success(
            val operario: Operario,
            val turno: Turno,
            val zonasConEstado: List<ZonaConEstado>,
            val registros: List<Registro>,
            val alertas: List<String> = emptyList()
        ) : MainUiState()
    }

    private val _uiState = MutableStateFlow<MainUiState>(MainUiState.Loading)
    val uiState: StateFlow<MainUiState> = _uiState.asStateFlow()

    private var observadorTrabajo: (() -> Unit)? = null
    private var operarioObservado: String = ""

    fun iniciarObservacion(operarioUid: String) {
        if (operarioUid.isBlank()) return
        if (operarioUid == operarioObservado && observadorTrabajo != null) {
            viewModelScope.launch { refrescarTrabajo(operarioUid, mostrarLoading = false) }
            return
        }
        observadorTrabajo?.invoke()
        operarioObservado = operarioUid
        observadorTrabajo = repository.observarTrabajoActivo(operarioUid) {
            viewModelScope.launch { refrescarTrabajo(operarioUid, mostrarLoading = false) }
        }
        viewModelScope.launch { refrescarTrabajo(operarioUid, mostrarLoading = true) }
    }

    fun cargarMain(operarioUid: String) {
        viewModelScope.launch { refrescarTrabajo(operarioUid, mostrarLoading = true) }
    }

    private suspend fun refrescarTrabajo(operarioUid: String, mostrarLoading: Boolean) {
        if (mostrarLoading) _uiState.value = MainUiState.Loading
        try {
            val operario = repository.getOperario(operarioUid)
            if (operario.rol == "gerente" || SystemUsers.isGerenteEmail(operario.email)) {
                _uiState.value = MainUiState.NoTurno(operario)
                return
            }
            repository.sincronizarTurnoActivoDesdeAsignacion(operarioUid)
            val trabajo = repository.getTrabajoActivo(operarioUid)
            if (trabajo == null || trabajo.zonas.isEmpty()) {
                _uiState.value = MainUiState.NoTurno(operario)
                return
            }
            val turno = trabajo.turno
            val zonas = trabajo.zonas
            val registrosRemotos = repository.getRegistrosDeTurno(turno.id)
            val registrosLocales = withContext(Dispatchers.IO) {
                AppDatabase.getInstance(appContext).registroDao().getPorTurno(turno.id)
            }
            val zonasConEstado = buildEstados(turno.id, zonas, registrosRemotos, registrosLocales)
            val alertas = calcularAlertas(zonas, registrosRemotos)
            _uiState.value = MainUiState.Success(operario, turno, zonasConEstado, registrosRemotos, alertas)
        } catch (e: Exception) {
            _uiState.value = MainUiState.Error(e.message ?: "Error cargando el turno")
        }
    }

    override fun onCleared() {
        observadorTrabajo?.invoke()
        observadorTrabajo = null
        super.onCleared()
    }

    fun hayZonaEnProgreso(): Boolean {
        val state = _uiState.value
        return state is MainUiState.Success && state.zonasConEstado.any { it.estado == ZonaEstadoLocal.EN_PROGRESO }
    }

    private fun buildEstados(
        turnoId: String,
        zonas: List<Zona>,
        registros: List<Registro>,
        registrosLocales: List<RegistroLocal>
    ): List<ZonaConEstado> {
        val prefs = appContext.getSharedPreferences("zona_activa", Context.MODE_PRIVATE)
        var zonaActivaId = prefs.getString("zonaId", null)
        var estadoActivo = prefs.getString("estado", null)
        val startTime = prefs.getLong("startTime", 0L)
        val elapsed = if (startTime > 0L) {
            (SystemClock.elapsedRealtime() - startTime).coerceAtLeast(0L)
        } else {
            null
        }

        val resultado = zonas.map { zona ->
            val reg = registros.firstOrNull { it.zonaId == zona.id }
            val regLocal = registrosLocales.firstOrNull { it.zonaId == zona.id }
            val completa = zonaEstaCompleta(reg, regLocal)

            if (completa && zona.id == zonaActivaId) {
                limpiarPrefsZonaEnCurso(turnoId)
                zonaActivaId = null
                estadoActivo = null
            }

            val esActivaEnProgreso = !completa &&
                zona.id == zonaActivaId &&
                (estadoActivo == "EN_PROGRESO" || estadoActivo == "EVIDENCIA_FINAL")

            val estado = when {
                completa -> ZonaEstadoLocal.COMPLETADA
                esActivaEnProgreso -> ZonaEstadoLocal.EN_PROGRESO
                regLocal != null && !completa -> ZonaEstadoLocal.EN_PROGRESO
                reg != null && reg.fotoAntesUrl.isNotBlank() && reg.fotoDespuesUrl.isBlank() -> ZonaEstadoLocal.EN_PROGRESO
                else -> ZonaEstadoLocal.PENDIENTE
            }
            val duracion = reg?.duracionMinutos?.takeIf { it > 0 }
                ?: regLocal?.duracionMinutos?.takeIf { it > 0 }
            ZonaConEstado(
                zona = zona,
                estado = estado,
                duracionMinutos = duracion,
                tiempoEnCursoMs = if (esActivaEnProgreso) elapsed else null
            )
        }
        return resultado
    }

    private fun zonaEstaCompleta(reg: Registro?, regLocal: RegistroLocal?): Boolean {
        if (reg != null) {
            if (reg.fotoDespuesUrl.isNotBlank()) return true
            if (reg.tiempoFinMs > reg.tiempoInicioMs && reg.fotoAntesUrl.isNotBlank()) return true
        }
        if (regLocal != null) {
            val tieneFotos = regLocal.fotoDespuesLocalPath.isNotBlank() &&
                regLocal.fotoAntesLocalPath.isNotBlank()
            if (tieneFotos && regLocal.tiempoFinMs > 0L) return true
        }
        return false
    }

    private fun limpiarPrefsZonaEnCurso(turnoId: String) {
        val prefs = appContext.getSharedPreferences("zona_activa", Context.MODE_PRIVATE)
        val inicioAsignacion = prefs.getLong("asignacion_inicio_$turnoId", 0L)
        prefs.edit().clear().apply()
        if (inicioAsignacion > 0L) {
            prefs.edit().putLong("asignacion_inicio_$turnoId", inicioAsignacion).apply()
        }
    }

    private fun calcularAlertas(zonas: List<Zona>, registros: List<Registro>): List<String> {
        val registrosCompletos = registros.filter { it.fotoDespuesUrl.isNotBlank() && it.duracionMinutos > 0.0 }
        if (registrosCompletos.isEmpty()) return emptyList()

        val zonaById = zonas.associateBy { it.id }
        val tiempoPorM2PorTipo = mutableMapOf<String, MutableList<Double>>()

        registrosCompletos.forEach { reg ->
            val zona = zonaById[reg.zonaId] ?: return@forEach
            if (zona.superficieM2 <= 0.0) return@forEach
            val ratio = reg.duracionMinutos / zona.superficieM2
            tiempoPorM2PorTipo.getOrPut(zona.tipo) { mutableListOf() }.add(ratio)
        }

        val betaPromedio = tiempoPorM2PorTipo.mapValues { it.value.average() }
        val alertas = mutableListOf<String>()

        registrosCompletos.forEach { reg ->
            val zona = zonaById[reg.zonaId] ?: return@forEach
            val beta = betaPromedio[zona.tipo] ?: return@forEach
            val esperado = zona.superficieM2 * beta
            val real = reg.duracionMinutos
            if (esperado > 0.0 && real > esperado * 1.1) {
                val exceso = ((real / esperado) - 1.0) * 100.0
                alertas.add("Zona ${zona.nombre} tomó ${"%.0f".format(exceso)}% más de lo esperado")
            }
        }
        return alertas
    }
}
