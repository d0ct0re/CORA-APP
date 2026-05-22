package com.example.piam0de.viewmodel

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import com.example.piam0de.repository.FirebaseRepository

class AppViewModelFactory(
    private val appContext: Context
) : ViewModelProvider.Factory {

    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        val repo = FirebaseRepository()
        @Suppress("UNCHECKED_CAST")
        return when {
            modelClass.isAssignableFrom(LoginViewModel::class.java) -> {
                LoginViewModel(repo) as T
            }
            modelClass.isAssignableFrom(MainViewModel::class.java) -> {
                MainViewModel(appContext, repo) as T
            }
            modelClass.isAssignableFrom(ZonaViewModel::class.java) -> {
                ZonaViewModel(appContext, repo) as T
            }
            modelClass.isAssignableFrom(ResumenViewModel::class.java) -> {
                ResumenViewModel(repo) as T
            }
            modelClass.isAssignableFrom(PerfilViewModel::class.java) -> {
                PerfilViewModel(repo) as T
            }
            else -> throw IllegalArgumentException("ViewModel no soportado: ${modelClass.name}")
        }
    }
}

