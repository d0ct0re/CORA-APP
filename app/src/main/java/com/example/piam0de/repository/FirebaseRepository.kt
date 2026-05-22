package com.example.piam0de.repository

import android.net.Uri
import com.example.piam0de.data.OperariosCatalog
import com.example.piam0de.data.SystemUsers
import com.example.piam0de.model.Operario
import com.example.piam0de.model.Registro
import com.example.piam0de.model.Turno
import com.example.piam0de.model.Zona
import com.example.piam0de.model.ZonaConEstado
import com.example.piam0de.model.ZonaEstadoLocal
import com.google.android.gms.tasks.Task
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseAuthInvalidCredentialsException
import com.google.firebase.auth.FirebaseAuthInvalidUserException
import com.google.firebase.auth.FirebaseAuthUserCollisionException
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.ListenerRegistration
import com.google.firebase.firestore.SetOptions
import com.google.firebase.storage.FirebaseStorage
import kotlinx.coroutines.suspendCancellableCoroutine
import java.io.File
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

class FirebaseRepository(
    private val auth: FirebaseAuth = FirebaseAuth.getInstance(),
    private val firestore: FirebaseFirestore = FirebaseFirestore.getInstance(),
    private val storage: FirebaseStorage = FirebaseStorage.getInstance()
) {

    suspend fun loginOperario(email: String, password: String): Result<FirebaseUser> {
        return try {
            val authResult = auth.signInWithEmailAndPassword(email, password).awaitTask()
            val user = authResult.user ?: return Result.failure(IllegalStateException("Usuario no disponible"))
            Result.success(user)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun registrarOperario(email: String, password: String): Result<FirebaseUser> {
        return try {
            val authResult = auth.createUserWithEmailAndPassword(email, password).awaitTask()
            val user = authResult.user ?: return Result.failure(IllegalStateException("No se pudo crear la cuenta"))
            Result.success(user)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun loginORegistrarOperario(email: String, password: String): Result<String> {
        val normalizedEmail = email.trim().lowercase()
        if (!SystemUsers.isAllowedLoginEmail(normalizedEmail)) {
            return Result.failure(IllegalStateException("Correo no válido."))
        }

        val enCatalogo = OperariosCatalog.byEmail(normalizedEmail) != null

        val user = try {
            auth.signInWithEmailAndPassword(normalizedEmail, password).awaitTask().user
        } catch (signInEx: Exception) {
            when (signInEx) {
                is FirebaseAuthInvalidUserException -> {
                    if (enCatalogo) {
                        crearCuentaOperarioAuth(normalizedEmail, password)
                    } else {
                        return Result.failure(
                            Exception(
                                "No existe esta cuenta. El gestor debe crearla en cora-web → Usuarios, " +
                                    "con el mismo correo y contraseña temporal."
                            )
                        )
                    }
                }
                is FirebaseAuthInvalidCredentialsException -> {
                    val hint = if (SystemUsers.isGerenteEmail(normalizedEmail)) {
                        "Contraseña incorrecta para el gestor."
                    } else if (enCatalogo) {
                        "Contraseña incorrecta. Si no la recuerdas, pide al gestor que la restablezca."
                    } else {
                        "Contraseña incorrecta. Usa la contraseña temporal que el gestor definió en la web."
                    }
                    return Result.failure(Exception(hint))
                }
                else -> {
                    val msg = signInEx.message.orEmpty().lowercase()
                    if (enCatalogo && (msg.contains("no user") || msg.contains("not found"))) {
                        crearCuentaOperarioAuth(normalizedEmail, password)
                    } else {
                        return Result.failure(signInEx)
                    }
                }
            }
        } ?: return Result.failure(IllegalStateException("Usuario no disponible"))

        val uid = user.uid
        syncOperarioPerfil(uid, normalizedEmail)
        val operario = getOperario(uid)
        if (operario.rol == "gerente" || SystemUsers.isGerenteEmail(normalizedEmail)) {
            return Result.success(uid)
        }
        ensureTurnoActivo(uid)
        return Result.success(uid)
    }

    private suspend fun crearCuentaOperarioAuth(email: String, password: String): FirebaseUser {
        return try {
            val created = auth.createUserWithEmailAndPassword(email, password).awaitTask().user
                ?: throw IllegalStateException("No se pudo crear la cuenta")
            created
        } catch (collision: FirebaseAuthUserCollisionException) {
            throw Exception(
                "La cuenta $email ya existe con otra contraseña. Pide al gestor que la restablezca en el panel."
            )
        }
    }

    /**
     * Crea una sola cuenta (evita bloqueo de Firebase por actividad inusual).
     * Las demás se crean al usar «Iniciar sesión» por primera vez.
     */
    suspend fun crearCuentaUnicaAuth(email: String): Result<String> {
        val normalized = email.trim().lowercase()
        auth.signOut()
        return try {
            auth.createUserWithEmailAndPassword(normalized, OperariosCatalog.DEFAULT_PASSWORD).awaitTask()
            auth.signOut()
            Result.success("Cuenta creada: $normalized")
        } catch (_: FirebaseAuthUserCollisionException) {
            try {
                auth.signInWithEmailAndPassword(normalized, OperariosCatalog.DEFAULT_PASSWORD).awaitTask()
                auth.signOut()
                Result.success("La cuenta $normalized ya existe.")
            } catch (e: Exception) {
                auth.signOut()
                Result.failure(
                    Exception("Existe $normalized pero con otra contraseña. Pide al gestor que la restablezca.")
                )
            }
        } catch (e: Exception) {
            auth.signOut()
            Result.failure(e)
        }
    }

    /**
     * Crea o actualiza operarios/{uid} en cada login (merge).
     * Así el operario aparece en el selector de Asignación web sin creación manual.
     */
    suspend fun syncOperarioPerfil(uid: String, email: String) {
        val normalized = email.trim().lowercase()
        val ref = firestore.collection("operarios").document(uid)
        val existing = ref.get().awaitTask()

        if (SystemUsers.isGerenteEmail(normalized)) {
            ref.set(
                mapOf(
                    "nombre" to SystemUsers.GERENTE_NOMBRE,
                    "email" to SystemUsers.GERENTE_EMAIL,
                    "rol" to "gerente",
                    "turnoActivoId" to null
                ),
                SetOptions.merge()
            ).awaitTask()
            return
        }

        if (existing.exists() && existing.getString("rol") == "gerente") return

        val entry = OperariosCatalog.byEmail(normalized)
        val authUser = auth.currentUser
        val nombre = entry?.nombre
            ?: authUser?.displayName?.takeIf { it.isNotBlank() }
            ?: normalized.substringBefore("@").replaceFirstChar { c -> c.uppercase() }

        val calificacion = existing.getDouble("calificacion")?.takeIf { it > 0.0 } ?: 4.0
        val perfil = hashMapOf<String, Any?>(
            "nombre" to nombre,
            "email" to normalized,
            "rol" to "operario",
            "disponible" to true,
            "calificacion" to calificacion,
        )
        entry?.let {
            perfil["edad"] = it.edad
            perfil["aniosExperiencia"] = it.aniosExperiencia
            perfil["anios_exp"] = it.aniosExperiencia
            perfil["sexo"] = it.sexo
        }

        ref.set(perfil, SetOptions.merge()).awaitTask()
        runCatching {
            firestore.collection("usuarios").document(uid).set(perfil, SetOptions.merge()).awaitTask()
        }
    }

    /** Vincula turnoActivoId con la asignación publicada desde cora-web. */
    suspend fun ensureTurnoActivo(operarioId: String) {
        sincronizarTurnoActivoDesdeAsignacion(operarioId)
    }

    /**
     * Si hay asignación pendiente/activa, guarda su id en operarios/{uid}.turnoActivoId
     * (la web hace lo mismo al publicar; esto cubre login antes de publicar o re-sincronización).
     */
    suspend fun sincronizarTurnoActivoDesdeAsignacion(operarioId: String) {
        val asig = buscarAsignacionActiva(operarioId) ?: return
        val operario = getOperario(operarioId)
        if (operario.turnoActivoId != asig.id) {
            firestore.collection("operarios").document(operarioId).set(
                mapOf("turnoActivoId" to asig.id),
                SetOptions.merge()
            ).awaitTask()
        }
    }

    /** Escucha asignaciones y perfil del operario (cambios desde cora-web en vivo). */
    fun observarTrabajoActivo(operarioId: String, onChange: () -> Unit): () -> Unit {
        val listeners = mutableListOf<ListenerRegistration>()
        listeners += firestore.collection("asignaciones")
            .whereEqualTo("operarioId", operarioId)
            .addSnapshotListener { _, _ -> onChange() }
        listeners += firestore.collection("operarios").document(operarioId)
            .addSnapshotListener { _, _ -> onChange() }
        return { listeners.forEach { it.remove() } }
    }

    suspend fun getOperario(uid: String): Operario {
        val doc = firestore.collection("operarios").document(uid).get().awaitTask()
        if (!doc.exists()) {
            val authUser = auth.currentUser
            val fallback = Operario(
                uid = uid,
                nombre = authUser?.displayName ?: "Operario",
                email = authUser?.email ?: "",
                turnoActivoId = null,
                edad = null,
                aniosExperiencia = null,
                sexo = null,
                rol = "operario"
            )
            firestore.collection("operarios").document(uid).set(
                mapOf(
                    "nombre" to fallback.nombre,
                    "email" to fallback.email,
                    "turnoActivoId" to null,
                    "rol" to "operario"
                ),
                SetOptions.merge()
            ).awaitTask()
            return fallback
        }
        val anios = doc.getLong("aniosExperiencia")?.toInt()
            ?: doc.getLong("anios_exp")?.toInt()
            ?: doc.getLong("aniosExp")?.toInt()
        return Operario(
            uid = doc.id,
            nombre = doc.getString("nombre").orEmpty(),
            email = doc.getString("email").orEmpty(),
            turnoActivoId = doc.getString("turnoActivoId"),
            edad = doc.getLong("edad")?.toInt(),
            aniosExperiencia = anios,
            sexo = doc.getString("sexo"),
            rol = doc.getString("rol")?.lowercase()?.ifBlank { "operario" } ?: "operario"
        )
    }

    data class TrabajoActivo(
        val turno: Turno,
        val zonas: List<Zona>,
        val desdeAsignacion: Boolean = false
    )

    /** Prioridad: asignaciones (web Task) → turnos clásicos (Asignación simple). */
    suspend fun getTrabajoActivo(operarioId: String): TrabajoActivo? {
        val asignacionDoc = buscarAsignacionActiva(operarioId)
        if (asignacionDoc != null) {
            val zonas = parseZonasDesdeAsignacion(asignacionDoc)
            if (zonas.isNotEmpty()) {
                val turno = turnoDesdeAsignacion(asignacionDoc, operarioId, zonas)
                return TrabajoActivo(turno, zonas, desdeAsignacion = true)
            }
        }
        val turno = getTurnoClasico(operarioId) ?: return null
        val zonas = getZonasDeTurnoClasico(turno.id)
        return TrabajoActivo(turno, zonas, desdeAsignacion = false)
    }

    suspend fun getTurnoActivo(operarioId: String): Turno? =
        getTrabajoActivo(operarioId)?.turno

    private fun turnoDesdeAsignacion(
        doc: com.google.firebase.firestore.DocumentSnapshot,
        operarioId: String,
        zonas: List<Zona>
    ): Turno = Turno(
        id = doc.id,
        operarioId = operarioId,
        fechaEpochMs = doc.getTimestamp("creadoAt")?.toDate()?.time
            ?: doc.getTimestamp("creadoEn")?.toDate()?.time
            ?: System.currentTimeMillis(),
        estado = doc.getString("estado").orEmpty().ifBlank { "pendiente" },
        zonaIds = zonas.map { it.id },
        proyectoId = doc.getString("proyectoId").orEmpty(),
        proyectoNombre = doc.getString("proyectoNombre").orEmpty()
    )

    private suspend fun buscarAsignacionActiva(operarioId: String): com.google.firebase.firestore.DocumentSnapshot? {
        val snap = firestore.collection("asignaciones")
            .whereEqualTo("operarioId", operarioId)
            .get()
            .awaitTask()
        val candidatas = snap.documents.filter { d ->
            val est = d.getString("estado").orEmpty().lowercase()
            est == "pendiente" || est == "activo" || est == "pausado" ||
                est == "en_progreso" || est == "en progreso"
        }
        val activa = candidatas.maxByOrNull { d ->
            d.getTimestamp("creadoAt")?.toDate()?.time
                ?: d.getTimestamp("creadoEn")?.toDate()?.time
                ?: 0L
        }
        if (activa != null) return activa
        val operario = getOperario(operarioId)
        val refId = operario.turnoActivoId ?: return null
        val porRef = firestore.collection("asignaciones").document(refId).get().awaitTask()
        if (!porRef.exists()) return null
        val estRef = porRef.getString("estado").orEmpty().lowercase()
        return if (estRef == "pendiente" || estRef == "activo" || estRef == "pausado" ||
            estRef == "en_progreso" || estRef == "en progreso"
        ) {
            porRef
        } else {
            null
        }
    }

    @Suppress("UNCHECKED_CAST")
    private fun parseZonasDesdeAsignacion(
        doc: com.google.firebase.firestore.DocumentSnapshot
    ): List<Zona> {
        val proyectoId = doc.getString("proyectoId").orEmpty()
        val raw = doc.get("zonas") as? List<Map<String, Any>> ?: return emptyList()
        return raw.mapIndexedNotNull { index, m ->
            val tipo = (m["tipo"] as? String).orEmpty()
            val id = (m["id"] as? String)?.takeIf { it.isNotBlank() }
                ?: "z_${index}_${tipo.hashCode()}"
            val m2 = (m["superficieM2"] as? Number)?.toDouble()
                ?: (m["m2"] as? Number)?.toDouble()
                ?: 0.0
            Zona(
                id = id,
                nombre = (m["nombre"] as? String)?.takeIf { it.isNotBlank() } ?: tipo.ifBlank { "Zona ${index + 1}" },
                tipo = tipo,
                superficieM2 = m2,
                tiempoMaxMinutos = (m["tiempoMaxMinutos"] as? Number)?.toInt()
                    ?: maxOf(15, (m2 / 2).toInt().coerceAtMost(120)),
                proyectoId = proyectoId
            )
        }
    }

    private suspend fun getTurnoClasico(operarioId: String): Turno? {
        val operario = getOperario(operarioId)
        val turnoId = operario.turnoActivoId ?: return null
        val asigCheck = firestore.collection("asignaciones").document(turnoId).get().awaitTask()
        if (asigCheck.exists()) return null
        val doc = firestore.collection("turnos").document(turnoId).get().awaitTask()
        if (!doc.exists()) return null
        val zonaIds = (doc.get("zonaIds") as? List<*>)?.mapNotNull { it as? String }.orEmpty()
        return Turno(
            id = doc.id,
            operarioId = doc.getString("operarioId").orEmpty(),
            fechaEpochMs = doc.getTimestamp("fecha")?.toDate()?.time ?: 0L,
            estado = doc.getString("estado").orEmpty(),
            zonaIds = zonaIds
        )
    }

    suspend fun getZonasDeTurno(turnoId: String): List<Zona> {
        val asig = firestore.collection("asignaciones").document(turnoId).get().awaitTask()
        if (asig.exists()) return parseZonasDesdeAsignacion(asig)
        return getZonasDeTurnoClasico(turnoId)
    }

    private suspend fun getZonasDeTurnoClasico(turnoId: String): List<Zona> {
        val turnoDoc = firestore.collection("turnos").document(turnoId).get().awaitTask()
        val zonaIds = (turnoDoc.get("zonaIds") as? List<*>)?.mapNotNull { it as? String }.orEmpty()
        return zonaIds.mapNotNull { zonaId ->
            val doc = firestore.collection("zonas").document(zonaId).get().awaitTask()
            if (!doc.exists()) return@mapNotNull null
            Zona(
                id = doc.id,
                nombre = doc.getString("nombre").orEmpty(),
                tipo = doc.getString("tipo").orEmpty(),
                superficieM2 = doc.getDouble("superficieM2") ?: 0.0,
                tiempoMaxMinutos = (doc.getLong("tiempoMaxMinutos") ?: 0L).toInt(),
                proyectoId = doc.getString("proyectoId").orEmpty()
            )
        }
    }

    suspend fun getRegistrosDeTurno(turnoId: String): List<Registro> {
        val porTurno = firestore.collection("registros")
            .whereEqualTo("turnoId", turnoId)
            .get()
            .awaitTask()
        val porAsignacion = firestore.collection("registros")
            .whereEqualTo("asignacionId", turnoId)
            .get()
            .awaitTask()
        val docs = (porTurno.documents + porAsignacion.documents).distinctBy { it.id }
        return docs.map { doc -> mapRegistroDoc(doc) }
    }

    private fun mapRegistroDoc(doc: com.google.firebase.firestore.DocumentSnapshot): Registro {
        val aprobadoRaw = if (doc.contains("aprobado")) doc.getBoolean("aprobado") else null
        return Registro(
            id = doc.id,
            zonaId = doc.getString("zonaId").orEmpty(),
            operarioId = doc.getString("operarioId").orEmpty(),
            asignacionId = doc.getString("asignacionId").orEmpty(),
            turnoId = doc.getString("turnoId").orEmpty().ifBlank {
                doc.getString("asignacionId").orEmpty()
            },
            tipoZona = doc.getString("tipoZona").orEmpty(),
            fotoAntesUrl = doc.getString("fotoAntesUrl").orEmpty(),
            fotoDespuesUrl = doc.getString("fotoDespuesUrl").orEmpty(),
            tiempoInicioMs = doc.getLong("tiempoInicioMs") ?: 0L,
            tiempoFinMs = doc.getLong("tiempoFinMs") ?: 0L,
            duracionMinutos = doc.getDouble("duracionMinutos") ?: 0.0,
            fechaEpochMs = doc.getTimestamp("fecha")?.toDate()?.time ?: 0L,
            aprobado = aprobadoRaw
        )
    }

    suspend fun getZonasConEstado(turnoId: String): List<ZonaConEstado> {
        val zonas = getZonasDeTurno(turnoId)
        val registros = getRegistrosDeTurno(turnoId)
        return zonas.map { zona ->
            val registro = registros.firstOrNull { it.zonaId == zona.id }
            val estado = when {
                registro == null -> ZonaEstadoLocal.PENDIENTE
                registro.fotoDespuesUrl.isBlank() -> ZonaEstadoLocal.EN_PROGRESO
                else -> ZonaEstadoLocal.COMPLETADA
            }
            ZonaConEstado(
                zona = zona,
                estado = estado,
                duracionMinutos = registro?.duracionMinutos
            )
        }
    }

    suspend fun subirFoto(uri: Uri, path: String): String {
        val ref = storage.reference.child(path)
        if ("file".equals(uri.scheme, ignoreCase = true)) {
            val decoded = Uri.decode(uri.path ?: "")
            val file = File(decoded)
            require(file.exists() && file.length() > 0L) { "Archivo de foto no existe o está vacío" }
        }
        ref.putFile(uri).awaitTask()
        return ref.downloadUrl.awaitTask().toString()
    }

    /**
     * Esquema exacto acordado con cora-web (Evidencias / históricos).
     * Solo estos campos; aprobado siempre null desde la app.
     */
    suspend fun guardarRegistro(registro: Registro): String {
        val asignacionId = registro.asignacionId.ifBlank { registro.turnoId }
        val data = hashMapOf<String, Any?>(
            "operarioId" to registro.operarioId,
            "asignacionId" to asignacionId,
            "zonaId" to registro.zonaId,
            "tipoZona" to registro.tipoZona.ifBlank { "Pisos" },
            "tiempoInicioMs" to registro.tiempoInicioMs,
            "tiempoFinMs" to registro.tiempoFinMs,
            "duracionMinutos" to registro.duracionMinutos,
            "fotoAntesUrl" to registro.fotoAntesUrl.ifBlank { null },
            "fotoDespuesUrl" to registro.fotoDespuesUrl.ifBlank { null },
            "aprobado" to null
        )
        return if (registro.id.isBlank()) {
            val newDoc = firestore.collection("registros").document()
            newDoc.set(data).awaitTask()
            newDoc.id
        } else {
            firestore.collection("registros").document(registro.id).set(data).awaitTask()
            registro.id
        }
    }

    suspend fun marcarAsignacionActiva(asignacionId: String) {
        val ref = firestore.collection("asignaciones").document(asignacionId)
        val snap = ref.get().awaitTask()
        if (!snap.exists()) return
        val estado = snap.getString("estado").orEmpty().lowercase()
        if (estado == "pendiente") {
            ref.update(
                mapOf(
                    "estado" to "activo",
                    "inicioAt" to FieldValue.serverTimestamp()
                )
            ).awaitTask()
        }
    }

    /**
     * Si todas las zonas tienen registro con foto después, marca asignación completada.
     */
    suspend fun verificarYCompletarAsignacion(
        asignacionId: String,
        zonaIdCompletada: String,
        zonas: List<Zona>,
        inicioAsignacionMs: Long
    ) {
        if (zonas.isEmpty()) return
        val asigRef = firestore.collection("asignaciones").document(asignacionId)
        val asigSnap = asigRef.get().awaitTask()
        if (!asigSnap.exists()) {
            marcarZonaCompletadaTurnoClasico(zonaIdCompletada, asignacionId)
            return
        }

        val registros = getRegistrosDeTurno(asignacionId)
        val zonasCompletadas = zonas.count { zona ->
            registros.any { r ->
                r.zonaId == zona.id && r.fotoDespuesUrl.isNotBlank()
            }
        }
        if (zonasCompletadas >= zonas.size) {
            val finMs = System.currentTimeMillis()
            val inicio = inicioAsignacionMs.takeIf { it > 0L }
                ?: registros.minOfOrNull { it.tiempoInicioMs }?.takeIf { it > 0L }
                ?: finMs
            asigRef.update(
                mapOf(
                    "estado" to "completado",
                    "finAt" to FieldValue.serverTimestamp(),
                    "tiempoTotalMs" to (finMs - inicio)
                )
            ).awaitTask()
        }
    }

    private suspend fun marcarZonaCompletadaTurnoClasico(zonaId: String, turnoId: String) {
        val turnoRef = firestore.collection("turnos").document(turnoId)
        val snapshot = turnoRef.get().awaitTask()
        if (!snapshot.exists()) return
        val completadas = (snapshot.get("zonasCompletadas") as? List<*>)?.mapNotNull { it as? String }
            ?.toMutableSet() ?: mutableSetOf()
        completadas.add(zonaId)
        turnoRef.set(mapOf("zonasCompletadas" to completadas.toList()), SetOptions.merge()).awaitTask()
    }

    suspend fun marcarZonaCompletada(zonaId: String, turnoId: String) {
        val asig = firestore.collection("asignaciones").document(turnoId).get().awaitTask()
        if (asig.exists()) return
        marcarZonaCompletadaTurnoClasico(zonaId, turnoId)
    }

    private suspend fun <T> Task<T>.awaitTask(): T {
        return suspendCancellableCoroutine { continuation ->
            addOnSuccessListener { continuation.resume(it) }
            addOnFailureListener { continuation.resumeWithException(it) }
        }
    }
}

