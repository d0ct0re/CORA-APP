package com.example.piam0de.data

/**
 * Cuenta del gestor / administrador del sistema (panel web + acceso completo).
 */
object SystemUsers {
    const val GERENTE_EMAIL = "d0ct0renomah@gmail.com"
    const val GERENTE_NOMBRE = "Gestor CORA"

    fun isGerenteEmail(email: String): Boolean =
        email.trim().equals(GERENTE_EMAIL, ignoreCase = true)

    /** Operarios del catálogo, gestor o cuenta creada en cora-web (Firebase Auth). */
    fun isAllowedLoginEmail(email: String): Boolean {
        val e = email.trim()
        if (e.isEmpty() || !e.contains("@")) return false
        if (isGerenteEmail(e)) return true
        if (OperariosCatalog.byEmail(e) != null) return true
        return true
    }
}
