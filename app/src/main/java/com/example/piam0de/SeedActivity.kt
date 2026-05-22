package com.example.piam0de

import android.graphics.Typeface
import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.example.piam0de.data.OperariosCatalog
import com.example.piam0de.repository.FirebaseRepository
import com.google.firebase.Timestamp
import com.google.firebase.firestore.FirebaseFirestore
import kotlinx.coroutines.launch

class SeedActivity : AppCompatActivity() {

    private val db = FirebaseFirestore.getInstance()
    private val repo = FirebaseRepository()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val scroll = ScrollView(this)
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(32, 48, 32, 32)
        }

        val tvLog = TextView(this).apply {
            text = """
                Administración CORA
                
                IMPORTANTE: No crees las 15 cuentas seguidas desde el teléfono.
                Firebase bloquea el dispositivo ("unusual activity").
                
                Forma correcta:
                • En el login elige operario → Iniciar sesión (CORA2026!)
                • La primera vez de CADA uno crea su cuenta automáticamente.
                
                Si el teléfono está bloqueado:
                • Espera 30–90 min o cambia de WiFi
                • O crea usuarios en Firebase Console → Authentication
                
            """.trimIndent()
            textSize = 13f
        }

        val btnOneAuth = Button(this).apply {
            text = "Crear solo operario1 (prueba)"
            setBackgroundColor(0xFF00B894.toInt())
            setTextColor(0xFFFFFFFF.toInt())
        }

        val btnSeed = Button(this).apply {
            text = "Cargar zonas de prueba en Firestore"
            setBackgroundColor(0xFF0D9488.toInt())
            setTextColor(0xFFFFFFFF.toInt())
        }

        btnOneAuth.setOnClickListener {
            AlertDialog.Builder(this)
                .setTitle("Crear una cuenta")
                .setMessage("Solo ${OperariosCatalog.operarioEmail(1)} con CORA2026!. ¿Continuar?")
                .setPositiveButton("Sí") { _, _ ->
                    lifecycleScope.launch {
                        repo.crearCuentaUnicaAuth(OperariosCatalog.operarioEmail(1))
                            .onSuccess { tvLog.append("\n$it\n") }
                            .onFailure { tvLog.append("\n❌ ${it.message}\n") }
                    }
                }
                .setNegativeButton("No", null)
                .show()
        }

        btnSeed.setOnClickListener { cargarZonas(tvLog) }

        layout.addView(tvLog)
        layout.addView(space())
        layout.addView(btnOneAuth)
        layout.addView(space())
        layout.addView(btnSeed)
        scroll.addView(layout)
        setContentView(scroll)
    }

    private fun space(): View = View(this).apply {
        layoutParams = LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            24
        )
    }

    private fun cargarZonas(log: TextView) {
        listOf(
            "zona_001" to mapOf(
                "nombre" to "Vestíbulo principal",
                "tipo" to "nave",
                "superficieM2" to 35.0,
                "tiempoMaxMinutos" to 45,
                "proyectoId" to "rockwell_norte"
            ),
            "zona_002" to mapOf(
                "nombre" to "Escaleras Bloque A",
                "tipo" to "pasillo",
                "superficieM2" to 18.0,
                "tiempoMaxMinutos" to 20,
                "proyectoId" to "rockwell_norte"
            ),
            "zona_003" to mapOf(
                "nombre" to "Baño Norte",
                "tipo" to "baño",
                "superficieM2" to 12.0,
                "tiempoMaxMinutos" to 15,
                "proyectoId" to "rockwell_norte"
            )
        ).forEach { (id, data) ->
            db.collection("zonas").document(id).set(data)
        }
        log.append("\n✅ Zonas demo cargadas en Firestore\n")
    }
}
