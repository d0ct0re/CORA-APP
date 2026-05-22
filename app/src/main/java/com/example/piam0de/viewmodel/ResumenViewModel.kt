package com.example.piam0de.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.piam0de.model.Registro
import com.example.piam0de.model.Zona
import com.example.piam0de.repository.FirebaseRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class ResumenViewModel(
    private val repository: FirebaseRepository
) : ViewModel() {

    data class ResumenUiState(
        val loading: Boolean = true,
        val totalZonas: Int = 0,
        val zonasCompletadas: Int = 0,
        val porcentaje: Int = 0,
        val tiempoTotalMin: Double = 0.0,
        val zonas: List<Zona> = emptyList(),
        val registros: List<Registro> = emptyList(),
        val error: String? = null
    )

    private val _uiState = MutableStateFlow(ResumenUiState())
    val uiState: StateFlow<ResumenUiState> = _uiState.asStateFlow()

    fun cargar(turnoId: String, totalZonas: Int) {
        viewModelScope.launch {
            try {
                val zonas = repository.getZonasDeTurno(turnoId)
                val registros = repository.getRegistrosDeTurno(turnoId)
                val completadas = zonas.count { zona ->
                    registros.any { it.zonaId == zona.id && it.fotoDespuesUrl.isNotBlank() }
                }
                val total = if (totalZonas > 0) totalZonas else zonas.size
                val porcentaje = if (total == 0) 0 else (completadas * 100 / total)
                val tiempo = registros.filter { it.fotoDespuesUrl.isNotBlank() }.sumOf { it.duracionMinutos }
                _uiState.value = ResumenUiState(
                    loading = false,
                    totalZonas = total,
                    zonasCompletadas = completadas,
                    porcentaje = porcentaje,
                    tiempoTotalMin = tiempo,
                    zonas = zonas,
                    registros = registros
                )
            } catch (e: Exception) {
                _uiState.value = ResumenUiState(loading = false, error = e.message)
            }
        }
    }
}

