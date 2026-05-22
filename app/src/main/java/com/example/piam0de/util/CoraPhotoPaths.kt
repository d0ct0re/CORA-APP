package com.example.piam0de.util

import android.content.Context
import android.os.Environment
import java.io.File

/**
 * Almacenamiento persistente de evidencias (sobrevive al cierre de la app).
 * Ruta: Android/data/<paquete>/files/Pictures/CORA/evidencias/{turno}/{zona}/
 */
object CoraPhotoPaths {

    fun capturasDir(context: Context): File {
        val pictures = context.getExternalFilesDir(Environment.DIRECTORY_PICTURES)
        return File(pictures, "CORA/capturas").apply { mkdirs() }
    }

    fun evidenciaDir(context: Context, turnoId: String, zonaId: String): File {
        val pictures = context.getExternalFilesDir(Environment.DIRECTORY_PICTURES)
        return File(pictures, "CORA/evidencias/$turnoId/$zonaId").apply { mkdirs() }
    }

    /** Copia un JPG ya capturado a la carpeta de evidencia del turno/zona. */
    fun archivarFoto(context: Context, turnoId: String, zonaId: String, origen: File, nombre: String): File {
        val dest = File(evidenciaDir(context, turnoId, zonaId), nombre)
        origen.copyTo(dest, overwrite = true)
        return dest
    }
}
