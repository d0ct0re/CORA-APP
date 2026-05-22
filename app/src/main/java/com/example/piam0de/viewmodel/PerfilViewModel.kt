package com.example.piam0de.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.piam0de.model.ExpectativaLaboral
import com.example.piam0de.model.ExpectativaLaboralHelper
import com.example.piam0de.model.Operario
import com.example.piam0de.repository.FirebaseRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class PerfilViewModel(
    private val repository: FirebaseRepository
) : ViewModel() {

    sealed class PerfilUiState {
        data object Loading : PerfilUiState()
        data class Error(val message: String) : PerfilUiState()
        data class Success(val operario: Operario, val expectativa: ExpectativaLaboral) : PerfilUiState()
    }

    private val _uiState = MutableStateFlow<PerfilUiState>(PerfilUiState.Loading)
    val uiState: StateFlow<PerfilUiState> = _uiState.asStateFlow()

    fun cargar(operarioUid: String) {
        if (operarioUid.isBlank()) {
            _uiState.value = PerfilUiState.Error("Usuario no válido")
            return
        }
        _uiState.value = PerfilUiState.Loading
        viewModelScope.launch {
            try {
                val operario = repository.getOperario(operarioUid)
                val exp = ExpectativaLaboralHelper.calcular(operario)
                _uiState.value = PerfilUiState.Success(operario, exp)
            } catch (e: Exception) {
                _uiState.value = PerfilUiState.Error(e.message ?: "Error al cargar perfil")
            }
        }
    }
}
