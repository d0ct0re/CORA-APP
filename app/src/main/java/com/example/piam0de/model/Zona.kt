package com.example.piam0de.model

import android.os.Parcelable
import kotlinx.parcelize.Parcelize

@Parcelize
data class Zona(
    val id: String = "",
    val nombre: String = "",
    val tipo: String = "",
    val superficieM2: Double = 0.0,
    val tiempoMaxMinutos: Int = 0,
    val proyectoId: String = ""
) : Parcelable {
    // Compatibilidad con nomenclatura solicitada en el documento.
    val zonaId: String
        get() = id
}

