package com.example.piam0de.ui.zona

import android.Manifest
import android.graphics.Bitmap
import android.net.Uri
import android.os.Bundle
import android.content.pm.PackageManager
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Toast
import androidx.activity.addCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.core.view.isVisible
import androidx.fragment.app.Fragment
import androidx.fragment.app.viewModels
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import androidx.navigation.fragment.findNavController
import com.bumptech.glide.Glide
import com.bumptech.glide.request.RequestOptions
import com.example.piam0de.R
import com.example.piam0de.databinding.FragmentZonaDetailBinding
import com.example.piam0de.util.CoraPhotoPaths
import com.example.piam0de.viewmodel.AppViewModelFactory
import com.example.piam0de.viewmodel.ZonaViewModel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream
import java.util.Locale

class ZonaDetailFragment : Fragment() {

    private var _binding: FragmentZonaDetailBinding? = null
    private val binding get() = _binding!!
    private val viewModel: ZonaViewModel by viewModels {
        AppViewModelFactory(requireContext())
    }

    private var pendingCapture: PendingCapture? = null

    private enum class PendingCapture { ANTES, DESPUES }

    private val cameraPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            val ctx = context ?: return@registerForActivityResult
            val pending = pendingCapture
            pendingCapture = null
            if (!granted) {
                Toast.makeText(ctx, "Debes otorgar permiso de cámara", Toast.LENGTH_LONG).show()
                return@registerForActivityResult
            }
            when (pending) {
                PendingCapture.ANTES -> runCatching { takeAntes.launch(null) }
                PendingCapture.DESPUES -> runCatching { takeDespues.launch(null) }
                null -> Unit
            }
        }

    private val takeAntes =
        registerForActivityResult(ActivityResultContracts.TakePicturePreview()) { bitmap ->
            handlePreviewBitmap(bitmap, isAntes = true)
        }

    private val takeDespues =
        registerForActivityResult(ActivityResultContracts.TakePicturePreview()) { bitmap ->
            handlePreviewBitmap(bitmap, isAntes = false)
        }

    private fun handlePreviewBitmap(bitmap: Bitmap?, isAntes: Boolean) {
        val appCtx = context?.applicationContext
        if (bitmap == null || appCtx == null) {
            context?.let {
                Toast.makeText(it, "No se obtuvo imagen de la cámara", Toast.LENGTH_SHORT).show()
            }
            return
        }

        viewLifecycleOwner.lifecycleScope.launch {
            val uri = runCatching {
                withContext(Dispatchers.IO) {
                    saveBitmapToCapturas(appCtx, bitmap, if (isAntes) "antes" else "despues")
                }
            }.getOrNull()

            if (!isAdded || uri == null) {
                Toast.makeText(requireContext(), "No se pudo guardar la foto en disco", Toast.LENGTH_LONG).show()
                return@launch
            }

            try {
                if (isAntes) {
                    viewModel.setFotoAntes(uri)
                    viewModel.iniciarLimpieza()
                } else {
                    viewModel.setFotoDespues(uri)
                    val flujo = viewModel.uiState.value.flujo
                    if (flujo == ZonaViewModel.Flujo.EN_PROGRESO) {
                        viewModel.pasarADespues()
                    }
                    loadThumbSafe(binding.despuesImage, uri)
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Error al registrar foto: ${e.message}", Toast.LENGTH_LONG).show()
            }
        }
    }

    private fun saveBitmapToCapturas(appCtx: android.content.Context, bitmap: Bitmap, prefix: String): Uri {
        val dir = CoraPhotoPaths.capturasDir(appCtx)
        val file = File(dir, "${prefix}_${System.currentTimeMillis()}.jpg")
        FileOutputStream(file).use { out ->
            if (!bitmap.compress(Bitmap.CompressFormat.JPEG, 88, out)) {
                throw IllegalStateException("compress failed")
            }
        }
        if (!file.exists() || file.length() == 0L) {
            throw IllegalStateException("archivo vacío")
        }
        return Uri.fromFile(file)
    }

    private fun loadThumbSafe(target: android.widget.ImageView, uri: Uri) {
        if (!isAdded || view == null) return
        runCatching {
            Glide.with(requireActivity())
                .load(uri)
                .apply(RequestOptions().centerCrop().dontAnimate())
                .into(target)
        }
    }

    override fun onCreateView(inflater: LayoutInflater, container: ViewGroup?, savedInstanceState: Bundle?): View {
        _binding = FragmentZonaDetailBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        val zonaId = requireArguments().getString("zonaId").orEmpty()
        val zonaNombre = requireArguments().getString("zonaNombre").orEmpty().ifBlank { zonaId }
        val tipoZona = requireArguments().getString("tipoZona").orEmpty()
        val operarioUid = requireArguments().getString("operarioUid").orEmpty()
        val turnoId = requireArguments().getString("turnoId").orEmpty()
        viewModel.setContexto(zonaId, turnoId, operarioUid, tipoZona, zonaNombre)
        viewModel.recuperarSiEnProgreso()
        binding.zonaTitle.text = zonaNombre
        binding.tvNombreZonaProgreso.text = zonaNombre
        binding.tvTituloBarra.text = zonaNombre

        binding.btnRegreso.setOnClickListener { intentarRegreso() }
        binding.captureAntesButton.setOnClickListener { launchCamera(PendingCapture.ANTES) }
        binding.captureProgresoButton.setOnClickListener { launchCamera(PendingCapture.DESPUES) }
        binding.terminarButton.setOnClickListener { viewModel.pasarADespues() }
        binding.captureDespuesButton.setOnClickListener { launchCamera(PendingCapture.DESPUES) }
        binding.tomarFotoFinalButton.setOnClickListener { launchCamera(PendingCapture.DESPUES) }
        binding.confirmDespuesButton.setOnClickListener {
            viewModel.confirmarYGuardar()
        }
        binding.volverButton.setOnClickListener { intentarRegreso() }
        binding.verResumenButton.setOnClickListener {
            runCatching {
                findNavController().navigate(
                    R.id.resumenFragment,
                    Bundle().apply { putString("turnoId", turnoId) }
                )
            }
        }

        requireActivity().onBackPressedDispatcher.addCallback(viewLifecycleOwner) {
            when {
                viewModel.uiState.value.guardando ->
                    Toast.makeText(requireContext(), getString(R.string.zona_espera_guardado), Toast.LENGTH_SHORT).show()
                viewModel.uiState.value.flujo == ZonaViewModel.Flujo.EN_PROGRESO ->
                    Toast.makeText(requireContext(), "Pulsa Terminar o toma la foto final", Toast.LENGTH_SHORT).show()
                else -> intentarRegreso()
            }
        }

        viewLifecycleOwner.lifecycleScope.launch {
            viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
                launch {
                    viewModel.zonaTerminada.collect {
                        Toast.makeText(
                            requireContext(),
                            getString(R.string.zona_completada_regreso),
                            Toast.LENGTH_LONG
                        ).show()
                        volverAlTurno()
                    }
                }
                viewModel.uiState.collect { render(it) }
            }
        }
    }

    private fun intentarRegreso() {
        when (viewModel.uiState.value.flujo) {
            ZonaViewModel.Flujo.EN_PROGRESO ->
                Toast.makeText(requireContext(), "Pulsa Terminar o envía la evidencia", Toast.LENGTH_SHORT).show()
            else -> volverAlTurno()
        }
    }

    private fun volverAlTurno() {
        if (!isAdded) return
        runCatching {
            val popped = findNavController().popBackStack(R.id.mainFragment, false)
            if (!popped) findNavController().popBackStack()
        }
    }

    private fun launchCamera(target: PendingCapture) {
        val ctx = context ?: return
        pendingCapture = target
        val granted = ContextCompat.checkSelfPermission(ctx, Manifest.permission.CAMERA) ==
            PackageManager.PERMISSION_GRANTED
        if (granted) {
            pendingCapture = null
            runCatching {
                when (target) {
                    PendingCapture.ANTES -> takeAntes.launch(null)
                    PendingCapture.DESPUES -> takeDespues.launch(null)
                }
            }.onFailure {
                Toast.makeText(ctx, "No se pudo abrir la cámara", Toast.LENGTH_LONG).show()
            }
            return
        }
        cameraPermissionLauncher.launch(Manifest.permission.CAMERA)
    }

    private fun render(state: ZonaViewModel.ZonaUiState) {
        when (state.flujo) {
            ZonaViewModel.Flujo.ANTES -> binding.viewFlipperEstados.displayedChild = 0
            ZonaViewModel.Flujo.EN_PROGRESO -> {
                binding.viewFlipperEstados.displayedChild = 1
                binding.cronometroText.text = formatHhMmSs(state.tiempoMs)
            }
            ZonaViewModel.Flujo.DESPUES -> {
                binding.viewFlipperEstados.displayedChild = 2
                val tieneFoto = state.fotoDespuesUri != null
                binding.despuesImage.isVisible = tieneFoto
                binding.tomarFotoFinalButton.isVisible = !tieneFoto
                binding.captureDespuesButton.isVisible = tieneFoto
                binding.confirmDespuesButton.isVisible = true
                if (tieneFoto) {
                    state.fotoDespuesUri?.let { loadThumbSafe(binding.despuesImage, it) }
                }
            }
            ZonaViewModel.Flujo.COMPLETADA -> {
                binding.viewFlipperEstados.displayedChild = 3
                binding.completadoTiempo.text =
                    "Tiempo total: ${String.format(Locale.getDefault(), "%.1f", state.tiempoMs / 60000.0)} min"
                binding.tvCompletadoGestor.text = if (state.subidoAlGestor) {
                    getString(R.string.zona_enviado_gestor)
                } else {
                    getString(R.string.zona_guardado_local)
                }
                state.fotoAntesUri?.let { loadThumbSafe(binding.completadoAntes, it) }
                state.fotoDespuesUri?.let { loadThumbSafe(binding.completadoDespues, it) }
            }
        }

        val enEvidencia = state.flujo == ZonaViewModel.Flujo.DESPUES
        binding.progressGuardando.isVisible = state.guardando && enEvidencia
        binding.confirmDespuesButton.isEnabled = enEvidencia && !state.guardando && state.fotoDespuesUri != null
        binding.captureDespuesButton.isEnabled = enEvidencia && !state.guardando
        binding.tomarFotoFinalButton.isEnabled = enEvidencia && !state.guardando
        binding.confirmDespuesButton.text = if (state.guardando) {
            getString(R.string.zona_guardando)
        } else {
            getString(R.string.zona_terminar_enviar)
        }

        if (state.error != null && isAdded) {
            Toast.makeText(requireContext(), state.error, Toast.LENGTH_LONG).show()
        }
    }

    private fun formatHhMmSs(ms: Long): String {
        val total = ms / 1000
        val h = total / 3600
        val m = (total % 3600) / 60
        val s = total % 60
        return String.format(Locale.getDefault(), "%02d:%02d:%02d", h, m, s)
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}
