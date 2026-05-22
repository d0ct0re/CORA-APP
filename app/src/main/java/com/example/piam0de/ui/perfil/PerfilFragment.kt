package com.example.piam0de.ui.perfil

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
import com.example.piam0de.databinding.FragmentPerfilBinding
import com.example.piam0de.viewmodel.AppViewModelFactory
import com.example.piam0de.viewmodel.PerfilViewModel
import com.google.android.material.snackbar.Snackbar
import com.google.firebase.auth.FirebaseAuth
import kotlinx.coroutines.launch

class PerfilFragment : Fragment() {

    private var _binding: FragmentPerfilBinding? = null
    private val binding get() = _binding!!

    private val viewModel: PerfilViewModel by viewModels {
        AppViewModelFactory(requireContext())
    }

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentPerfilBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        val uid = arguments?.getString("operarioUid").orEmpty()
            .ifBlank { FirebaseAuth.getInstance().currentUser?.uid.orEmpty() }

        binding.btnBackPerfil.setOnClickListener {
            findNavController().popBackStack()
        }

        fun setContenidoVisible(visible: Boolean) {
            val v = if (visible) View.VISIBLE else View.GONE
            binding.cardDatosPerfil.visibility = v
            binding.cardExpectativaPerfil.visibility = v
            binding.tvPerfilError.visibility = View.GONE
        }

        if (uid.isBlank()) {
            binding.progressPerfil.visibility = View.GONE
            setContenidoVisible(false)
            binding.tvPerfilError.visibility = View.VISIBLE
            binding.tvPerfilError.text = "No hay sesión activa. Vuelve a iniciar sesión."
            Snackbar.make(binding.root, "Usuario no identificado", Snackbar.LENGTH_LONG).show()
            return
        }

        viewModel.cargar(uid)

        viewLifecycleOwner.lifecycleScope.launch {
            viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
                viewModel.uiState.collect { state ->
                    when (state) {
                        is PerfilViewModel.PerfilUiState.Loading -> {
                            binding.progressPerfil.visibility = View.VISIBLE
                            setContenidoVisible(false)
                            binding.tvPerfilError.visibility = View.GONE
                        }
                        is PerfilViewModel.PerfilUiState.Error -> {
                            binding.progressPerfil.visibility = View.GONE
                            setContenidoVisible(false)
                            binding.tvPerfilError.visibility = View.VISIBLE
                            binding.tvPerfilError.text = state.message
                            Snackbar.make(binding.root, state.message, Snackbar.LENGTH_LONG).show()
                        }
                        is PerfilViewModel.PerfilUiState.Success -> {
                            binding.progressPerfil.visibility = View.GONE
                            setContenidoVisible(true)
                            val o = state.operario
                            val e = state.expectativa
                            binding.tvNombre.text = "Nombre: ${o.nombre}"
                            binding.tvEmail.text = "Correo: ${o.email}"
                            binding.tvEdad.text = o.edad?.let { "Edad: $it años" }
                                ?: "Edad: sin registrar (tu gerente puede completarla en el panel web)"
                            binding.tvExperiencia.text = o.aniosExperiencia?.let { "Experiencia: $it años" }
                                ?: "Experiencia: sin registrar"
                            binding.tvSexo.text = o.sexo?.let { "Sexo: $it" } ?: "Sexo: sin registrar"
                            binding.tvRol.text = "Rol: ${if (o.rol == "gerente") "Gerencial" else "Operador"}"
                            binding.tvCategoria.text = e.categoriaEtaria
                            binding.tvResumenExpectativa.text = e.resumenExpectativa
                            binding.tvDetalle.text = e.lineasDetalle.joinToString("\n\n") { "• $it" }
                            binding.tvNotaEquidad.text = e.notaEquidad
                        }
                    }
                }
            }
        }
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}
