package com.example.piam0de.ui.resumen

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
import com.example.piam0de.R
import com.example.piam0de.databinding.FragmentResumenBinding
import com.example.piam0de.viewmodel.AppViewModelFactory
import com.example.piam0de.viewmodel.ResumenViewModel
import com.google.firebase.auth.FirebaseAuth
import kotlinx.coroutines.launch

class ResumenFragment : Fragment() {
    private var _binding: FragmentResumenBinding? = null
    private val binding get() = _binding!!
    private val viewModel: ResumenViewModel by viewModels {
        AppViewModelFactory(requireContext())
    }
    private var navigating = false
    private val adapter = ResumenAdapter { item ->
        val turnoId = arguments?.getString("turnoId").orEmpty()
        val operarioUid = FirebaseAuth.getInstance().currentUser?.uid.orEmpty()
        safeNavigateToZona(
            Bundle().apply {
                putString("zonaId", item.zonaId)
                putString("zonaNombre", item.nombre)
                putString("tipoZona", item.tipoZona)
                putString("turnoId", turnoId)
                putString("operarioUid", operarioUid)
            }
        )
    }

    override fun onCreateView(inflater: LayoutInflater, container: ViewGroup?, savedInstanceState: Bundle?): View {
        _binding = FragmentResumenBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        val turnoId = requireArguments().getString("turnoId").orEmpty()
        binding.btnBackResumen.setOnClickListener {
            if (isAdded) findNavController().popBackStack()
        }
        binding.rvResumenZonas.adapter = adapter
        viewModel.cargar(turnoId, 0)

        viewLifecycleOwner.lifecycleScope.launch {
            viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
                viewModel.uiState.collect { state ->
                    binding.circularProgress.max = 100
                    binding.circularProgress.progress = state.porcentaje
                    binding.tvPorcentaje.text = "${state.porcentaje}%"
                    binding.tvResumenConteo.text = "${state.zonasCompletadas} de ${state.totalZonas} zonas completadas"
                    val eficiencia = if (state.tiempoTotalMin > 0 && state.zonasCompletadas > 0) {
                        state.tiempoTotalMin / state.zonasCompletadas
                    } else 0.55
                    binding.tvEficiencia.text = String.format("%.2f min/m²", eficiencia)
                    val prefs = requireContext().getSharedPreferences("zona_activa", android.content.Context.MODE_PRIVATE)
                    val zonaActivaId = prefs.getString("zonaId", null)
                    val estadoActivo = prefs.getString("estado", null)
                    adapter.submitList(
                        state.zonas.map { z ->
                            val reg = state.registros.firstOrNull { it.zonaId == z.id && it.fotoDespuesUrl.isNotBlank() }
                            val estado = when {
                                reg != null -> "COMPLETADA"
                                z.id == zonaActivaId && estadoActivo == "EN_PROGRESO" -> "EN_PROGRESO"
                                else -> "PENDIENTE"
                            }
                            ResumenZonaItem(z.id, z.nombre, z.tipo, z.superficieM2, reg?.duracionMinutos, estado)
                        }
                    )
                }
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
        navigating = false
    }

    private fun safeNavigateToZona(args: Bundle) {
        if (navigating || !isAdded) return
        val navController = findNavController()
        if (navController.currentDestination?.id != R.id.resumenFragment) return
        navigating = true
        runCatching { navController.navigate(R.id.zonaDetailFragment, args) }
            .onFailure { navigating = false }
    }
}

