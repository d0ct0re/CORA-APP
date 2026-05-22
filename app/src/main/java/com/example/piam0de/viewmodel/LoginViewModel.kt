package com.example.piam0de.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.piam0de.repository.FirebaseRepository
import com.google.firebase.auth.FirebaseAuth
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeout

class LoginViewModel(
    private val repository: FirebaseRepository,
    private val auth: FirebaseAuth = FirebaseAuth.getInstance()
) : ViewModel() {

    sealed class LoginUiState {
        data object Idle : LoginUiState()
        data object Loading : LoginUiState()
        data object Success : LoginUiState()
        data class Error(val msg: String) : LoginUiState()
    }

    private val _uiState = MutableStateFlow<LoginUiState>(LoginUiState.Idle)
    val uiState: StateFlow<LoginUiState> = _uiState.asStateFlow()

    var currentUid: String? = null
        private set

    fun resetUiState() {
        _uiState.value = LoginUiState.Idle
    }

    fun loginOperario(email: String, password: String) {
        if (password.length < 6) {
            _uiState.value = LoginUiState.Error("La contraseña debe tener al menos 6 caracteres")
            return
        }
        _uiState.value = LoginUiState.Loading
        viewModelScope.launch {
            try {
                val uid = withTimeout(20_000) {
                    repository.loginORegistrarOperario(email.trim(), password)
                }
                if (uid.isSuccess) {
                    currentUid = uid.getOrNull()
                    _uiState.value = LoginUiState.Success
                } else {
                    _uiState.value = LoginUiState.Error(mapAuthError(uid.exceptionOrNull()))
                }
            } catch (_: Exception) {
                _uiState.value = LoginUiState.Error("Tiempo de espera agotado. Verifica internet e intenta de nuevo.")
            }
        }
    }

    fun validarSesionActiva() {
        val active = auth.currentUser ?: return
        currentUid = active.uid
        _uiState.value = LoginUiState.Success
        viewModelScope.launch {
            runCatching {
                repository.syncOperarioPerfil(
                    active.uid,
                    active.email.orEmpty()
                )
            }
        }
    }

    private fun mapAuthError(error: Throwable?): String {
        val msg = error?.message.orEmpty()
        val lower = msg.lowercase()
        return when {
            lower.contains("blocked all requests") ||
                lower.contains("unusual activity") ||
                lower.contains("too many requests") ||
                lower.contains("too_many_attempts") ->
                "Demasiados intentos seguidos. Espera unos minutos o cambia de red e intenta de nuevo."
            lower.contains("network") -> "Sin conexión. Revisa tu internet."
            lower.contains("password") || lower.contains("wrong-password") ||
                (lower.contains("invalid") && lower.contains("credential")) ->
                "Contraseña incorrecta. Si no la recuerdas, pide al gestor que la restablezca."
            lower.contains("email") -> "El correo no es válido."
            msg.isBlank() -> "No se pudo iniciar sesión. Intenta de nuevo."
            else -> msg
        }
    }
}
