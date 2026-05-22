package com.example.piam0de.ui.main

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.fragment.app.Fragment
import androidx.fragment.app.viewModels
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import androidx.navigation.fragment.findNavController
import androidx.recyclerview.widget.LinearLayoutManager
import com.example.piam0de.R
import com.example.piam0de.databinding.FragmentMainBinding
import com.example.piam0de.model.ZonaEstadoLocal
import com.example.piam0de.network.NetworkObserver
import com.example.piam0de.viewmodel.AppViewModelFactory
import com.example.piam0de.viewmodel.MainViewModel
import com.google.android.material.snackbar.Snackbar
import com.google.firebase.auth.FirebaseAuth
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainFragment : Fragment() {
    private var _binding: FragmentMainBinding? = null
    private val binding get() = _binding!!
    private val viewModel: MainViewModel by viewModels {
        AppViewModelFactory(requireContext())
    }
    private lateinit var zonaAdapter: ZonaAdapter
    private var currentOperarioUid: String = ""
    private var navigating = false

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentMainBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        zonaAdapter = ZonaAdapter { zona ->
            if (zona.estado == ZonaEstadoLocal.COMPLETADA) {
                Snackbar.make(binding.root, "Esta zona ya está completada", Snackbar.LENGTH_SHORT).show()
                return@ZonaAdapter
            }
            val zonaEnProgreso = (viewModel.uiState.value as? MainViewModel.MainUiState.Success)
                ?.zonasConEstado
                ?.firstOrNull { it.estado == ZonaEstadoLocal.EN_PROGRESO }

            if (zonaEnProgreso != null && zona.zona.id != zonaEnProgreso.zona.id) {
                Snackbar.make(
                    binding.root,
                    "Termina «${zonaEnProgreso.zona.nombre}» antes de abrir otra sección",
                    Snackbar.LENGTH_LONG
                ).show()
                return@ZonaAdapter
            }
            val turnoId = (viewModel.uiState.value as? MainViewModel.MainUiState.Success)?.turno?.id.orEmpty()
            safeNavigate(
                R.id.action_main_to_zonaDetail,
                Bundle().apply {
                    putString("zonaId", zona.zona.id)
                    putString("zonaNombre", zona.zona.nombre.ifBlank { zona.zona.id })
                    putString("tipoZona", zona.zona.tipo)
                    putString("operarioUid", currentOperarioUid)
                    putString("turnoId", turnoId)
                }
            )
        }

        binding.rvZonas.adapter = zonaAdapter
        binding.rvZonas.layoutManager = LinearLayoutManager(requireContext())

        binding.fabResumen.setOnClickListener {
            val turnoId = (viewModel.uiState.value as? MainViewModel.MainUiState.Success)?.turno?.id.orEmpty()
            safeNavigate(
                R.id.action_main_to_resumen,
                Bundle().apply { putString("turnoId", turnoId) }
            )
        }

        binding.btnLogout.setOnClickListener {
            FirebaseAuth.getInstance().signOut()
            safeNavigate(R.id.action_main_to_login)
        }

        binding.btnPerfil.setOnClickListener {
            val uid = currentOperarioUid.ifBlank {
                FirebaseAuth.getInstance().currentUser?.uid.orEmpty()
            }
            if (uid.isBlank()) {
                Snackbar.make(binding.root, "Usuario no identificado", Snackbar.LENGTH_LONG).show()
                return@setOnClickListener
            }
            safeNavigate(
                R.id.action_main_to_perfil,
                Bundle().apply { putString("operarioUid", uid) }
            )
        }

        val operarioUid = arguments?.getString("operarioUid").orEmpty()
            .ifBlank { FirebaseAuth.getInstance().currentUser?.uid.orEmpty() }
        currentOperarioUid = operarioUid
        binding.btnRefrescarTrabajo.setOnClickListener {
            if (currentOperarioUid.isNotBlank()) viewModel.cargarMain(currentOperarioUid)
        }

        if (operarioUid.isNotBlank()) viewModel.iniciarObservacion(operarioUid)

        viewLifecycleOwner.lifecycleScope.launch {
            viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
                viewModel.uiState.collect { state ->
                    when (state) {
                        is MainViewModel.MainUiState.Loading -> {
                            binding.progressBar.visibility = View.VISIBLE
                        }
                        is MainViewModel.MainUiState.Success -> {
                            binding.progressBar.visibility = View.GONE
                            binding.panelSinAsignacion.visibility = View.GONE
                            binding.rvZonas.visibility = View.VISIBLE
                            binding.statsContainer.visibility = View.VISIBLE
                            binding.tvTituloZonas.visibility = View.VISIBLE
                            binding.tvNombreOperario.text = "Hola, ${state.operario.nombre}"
                            binding.tvFecha.text = SimpleDateFormat("EEEE, d 'de' MMMM", Locale("es"))
                                .format(Date())
                            val proyecto = state.turno.proyectoNombre.ifBlank { null }
                            if (proyecto != null) {
                                binding.tvProyectoActivo.visibility = View.VISIBLE
                                binding.tvProyectoActivo.text = "Proyecto: $proyecto"
                            } else {
                                binding.tvProyectoActivo.visibility = View.GONE
                            }
                            binding.tvTituloZonas.text = "Zonas del turno (${state.zonasConEstado.size})"
                            zonaAdapter.submitList(state.zonasConEstado)

                            val completadas = state.zonasConEstado.count { it.estado.name == "COMPLETADA" }
                            val pendientes = state.zonasConEstado.count { it.estado.name == "PENDIENTE" }
                            val total = state.zonasConEstado.size

                            binding.tvStatCompletadas.text = completadas.toString()
                            binding.tvStatPendientes.text = pendientes.toString()
                            val promedio = state.registros.map { it.duracionMinutos }.average().takeIf { !it.isNaN() } ?: 0.0
                            binding.tvStatTiempo.text = String.format(Locale.getDefault(), "%.0f min", promedio)
                            binding.tvStatCumplimiento.text =
                                if (total > 0) "${(completadas * 100 / total)}%" else "0%"

                            binding.alertBanner.visibility = if (state.alertas.isNotEmpty()) View.VISIBLE else View.GONE
                            if (state.alertas.isNotEmpty()) binding.alertBanner.text = state.alertas.first()
                        }
                        is MainViewModel.MainUiState.NoTurno -> {
                            binding.progressBar.visibility = View.GONE
                            val esGerente = state.operario.rol == "gerente"
                            if (esGerente) {
                                Snackbar.make(
                                    binding.root,
                                    "Sesión de gestor activa. El panel completo está en cora-web (navegador).",
                                    Snackbar.LENGTH_LONG
                                ).show()
                                binding.tvNombreOperario.text = "Hola, ${state.operario.nombre}"
                            } else {
                                binding.tvNombreOperario.text = "Hola, ${state.operario.nombre}"
                                binding.tvProyectoActivo.visibility = View.GONE
                                binding.rvZonas.visibility = View.GONE
                                binding.statsContainer.visibility = View.GONE
                                binding.tvTituloZonas.visibility = View.GONE
                                binding.panelSinAsignacion.visibility = View.VISIBLE
                            }
                        }
                        is MainViewModel.MainUiState.Error -> {
                            binding.progressBar.visibility = View.GONE
                            Snackbar.make(binding.root, state.message, Snackbar.LENGTH_LONG).show()
                        }
                    }
                }
            }
        }

        viewLifecycleOwner.lifecycleScope.launch {
            NetworkObserver(requireContext()).observe().collect { connected ->
                binding.offlineBanner.visibility = if (connected) View.GONE else View.VISIBLE
            }
        }
    }

    override fun onDestroyView() {
        super.onDestroyView()
        navigating = false
        _binding = null
    }

    override fun onResume() {
        super.onResume()
        if (currentOperarioUid.isNotBlank()) {
            viewModel.cargarMain(currentOperarioUid)
        }
        navigating = false
    }

    private fun safeNavigate(actionId: Int, args: Bundle? = null) {
        if (navigating || !isAdded) return
        val navController = findNavController()
        val current = navController.currentDestination ?: return
        if (current.getAction(actionId) == null) return
        navigating = true
        runCatching { navController.navigate(actionId, args) }
            .onFailure { navigating = false }
    }
}

