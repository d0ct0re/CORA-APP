package com.example.piam0de

import android.os.Bundle
import android.Manifest
import android.content.pm.PackageManager
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.navigation.findNavController
import com.example.piam0de.service.CronometroService
import com.google.firebase.auth.FirebaseAuth

class MainActivity : AppCompatActivity(R.layout.activity_main) {

    private val requestNotificationsPermission = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { /* ignora: si el usuario no lo concede, la app seguirá pero el service puede no mostrar notificación */ }

    private var zonaResumeDialogShown = false

    override fun onCreate(savedInstanceState: Bundle?) {
        setTheme(R.style.Theme_PIAm0de)
        super.onCreate(savedInstanceState)

        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.TIRAMISU) {
            val granted = checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
            if (!granted) {
                requestNotificationsPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }

        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    val prefs = getSharedPreferences("zona_activa", MODE_PRIVATE)
                    if (prefs.getString("estado", null) == "EN_PROGRESO") {
                        Toast.makeText(
                            this@MainActivity,
                            "Pulsa Terminar en la zona antes de salir",
                            Toast.LENGTH_SHORT
                        ).show()
                        return
                    }
                    // Si no hay limpieza en curso, dejamos que el sistema maneje el back.
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        )
    }

    override fun onStart() {
        super.onStart()
        maybeShowZonaEnProgresoDialog()
    }

    private fun maybeShowZonaEnProgresoDialog() {
        if (zonaResumeDialogShown) return
        val prefs = getSharedPreferences("zona_activa", MODE_PRIVATE)
        val zonaId = prefs.getString("zonaId", null)
        val estado = prefs.getString("estado", null)
        if (zonaId.isNullOrBlank() || estado != "EN_PROGRESO") return

        findViewById<android.view.View>(R.id.nav_host_fragment).post {
            if (zonaResumeDialogShown || isFinishing) return@post
            zonaResumeDialogShown = true
            runCatching {
                val navController = findNavController(R.id.nav_host_fragment)
                AlertDialog.Builder(this)
                    .setTitle("Limpieza en progreso")
                    .setMessage("Tienes una limpieza activa. ¿Deseas continuar?")
                    .setPositiveButton("Continuar") { _, _ ->
                        val operarioUid = prefs.getString("operarioId", "").orEmpty()
                            .ifBlank { FirebaseAuth.getInstance().currentUser?.uid.orEmpty() }
                        val args = Bundle().apply {
                            putString("operarioUid", operarioUid)
                            putString("turnoId", prefs.getString("turnoId", ""))
                        }
                        if (navController.currentDestination?.id != R.id.mainFragment) {
                            navController.navigate(R.id.mainFragment, args)
                        }
                    }
                    .setNegativeButton("Cancelar") { _, _ ->
                        prefs.edit().clear().apply()
                        CronometroService.stopService(this)
                    }
                    .show()
            }.onFailure {
                zonaResumeDialogShown = false
            }
        }
    }
}

