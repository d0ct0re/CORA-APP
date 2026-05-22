package com.example.piam0de.ui.login

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.ArrayAdapter
import android.widget.TextView
import androidx.core.widget.doOnTextChanged
import androidx.fragment.app.Fragment
import androidx.fragment.app.viewModels
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import androidx.navigation.fragment.findNavController
import com.example.piam0de.R
import com.example.piam0de.data.OperarioCatalogEntry
import com.example.piam0de.data.OperariosCatalog
import com.example.piam0de.data.SystemUsers
import com.example.piam0de.databinding.FragmentLoginBinding
import com.example.piam0de.viewmodel.AppViewModelFactory
import com.example.piam0de.viewmodel.LoginViewModel
import com.google.firebase.auth.FirebaseAuth
import kotlinx.coroutines.launch

class LoginFragment : Fragment() {
    private var _binding: FragmentLoginBinding? = null
    private val binding get() = _binding!!
    private val viewModel: LoginViewModel by viewModels {
        AppViewModelFactory(requireContext())
    }
    private var navigating = false
    private var selectedIndex = 0

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentLoginBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        viewModel.resetUiState()

        val currentUser = FirebaseAuth.getInstance().currentUser
        if (currentUser != null && !currentUser.isAnonymous) {
            navigateToMain(currentUser.uid)
            return
        }

        setupOperarioDropdown()
        binding.etPassword.setText("")
        binding.tilPassword.hint = getString(R.string.login_password_hint)

        binding.tvLoginGestor.setOnClickListener {
            binding.etEmail.setText(SystemUsers.GERENTE_EMAIL)
            binding.tvEmailSeleccionado.text = getString(R.string.login_email_selected, SystemUsers.GERENTE_EMAIL)
            binding.etPassword.setText("")
            binding.tilPassword.hint = "Contraseña del gestor"
        }

        binding.etPassword.doOnTextChanged { _, _, _, _ -> clearError() }

        binding.btnLogin.setOnClickListener { submitLogin() }
        binding.btnRetryLogin.setOnClickListener { submitLogin() }

        viewLifecycleOwner.lifecycleScope.launch {
            viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
                viewModel.uiState.collect { state ->
                    when (state) {
                        is LoginViewModel.LoginUiState.Idle -> {
                            setLoading(false)
                            binding.btnRetryLogin.visibility = View.GONE
                        }
                        is LoginViewModel.LoginUiState.Loading -> {
                            setLoading(true)
                            binding.btnRetryLogin.visibility = View.GONE
                            binding.tvError.visibility = View.GONE
                        }
                        is LoginViewModel.LoginUiState.Success -> {
                            setLoading(false)
                            val uid = viewModel.currentUid
                                ?: FirebaseAuth.getInstance().currentUser?.uid.orEmpty()
                            if (uid.isNotBlank()) {
                                viewModel.resetUiState()
                                navigateToMain(uid)
                            } else {
                                showError("No se pudo identificar al usuario. Intenta de nuevo.")
                            }
                        }
                        is LoginViewModel.LoginUiState.Error -> {
                            setLoading(false)
                            showError(state.msg)
                            binding.btnRetryLogin.visibility = View.VISIBLE
                        }
                    }
                }
            }
        }
    }

    private fun setupOperarioDropdown() {
        val entries = OperariosCatalog.operarios
        val labels = entries.map { it.nombre }
        val adapter = object : ArrayAdapter<String>(
            requireContext(),
            R.layout.item_operario_dropdown,
            R.id.tvNombre,
            labels
        ) {
            override fun getView(position: Int, convertView: View?, parent: ViewGroup): View {
                val row = super.getView(position, convertView, parent)
                bindRow(row, entries[position])
                return row
            }

            override fun getDropDownView(position: Int, convertView: View?, parent: ViewGroup): View {
                val row = super.getDropDownView(position, convertView, parent)
                bindRow(row, entries[position])
                return row
            }
        }
        binding.autoOperario.setAdapter(adapter)
        binding.autoOperario.setOnItemClickListener { _, _, position, _ ->
            selectedIndex = position
            applySelection(entries[position])
        }
        binding.tilOperario.setEndIconOnClickListener {
            binding.autoOperario.showDropDown()
        }
        applySelection(entries.first())
        binding.autoOperario.setText(entries.first().nombre, false)
    }

    private fun bindRow(row: View, entry: OperarioCatalogEntry) {
        row.findViewById<TextView>(R.id.tvNombre).text = entry.nombre
        row.findViewById<TextView>(R.id.tvEmail).text = entry.email
    }

    private fun applySelection(entry: OperarioCatalogEntry) {
        binding.etEmail.setText(entry.email)
        binding.tvEmailSeleccionado.text = getString(R.string.login_email_selected, entry.email)
        binding.etPassword.setText("")
        binding.tilPassword.hint = getString(R.string.login_password_hint)
    }

    private fun isEmailFormatValid(email: String): Boolean {
        if (!email.contains("@")) return false
        val domain = email.substringAfter("@", "")
        return domain.contains(".") && domain.length >= 4
    }

    private fun submitLogin() {
        clearError()
        val email = binding.etEmail.text.toString().trim().lowercase()
        val password = binding.etPassword.text.toString()
        if (email.isEmpty() || password.isEmpty()) {
            showError(getString(R.string.login_fields_required))
            return
        }
        if (!isEmailFormatValid(email)) {
            showError(getString(R.string.login_email_invalid))
            binding.tilOperario.error = getString(R.string.login_email_invalid)
            return
        }
        viewModel.loginOperario(email, password)
    }

    private fun setLoading(loading: Boolean) {
        binding.progressBar.visibility = if (loading) View.VISIBLE else View.GONE
        binding.btnLogin.isEnabled = !loading
        binding.btnRetryLogin.isEnabled = !loading
        binding.autoOperario.isEnabled = !loading
        binding.etPassword.isEnabled = !loading
    }

    private fun clearError() {
        binding.tvError.visibility = View.GONE
        binding.tilPassword.error = null
        binding.tilOperario.error = null
    }

    private fun showError(message: String) {
        binding.tvError.text = message
        binding.tvError.visibility = View.VISIBLE
    }

    private fun navigateToMain(uid: String) {
        safeNavigateToMain(
            R.id.action_login_to_main,
            Bundle().apply { putString("operarioUid", uid) }
        )
    }

    override fun onDestroyView() {
        super.onDestroyView()
        navigating = false
        _binding = null
    }

    private fun safeNavigateToMain(actionId: Int, args: Bundle) {
        if (navigating || !isAdded) return
        val navController = findNavController()
        val current = navController.currentDestination ?: return
        if (current.getAction(actionId) == null) return
        navigating = true
        runCatching { navController.navigate(actionId, args) }
            .onFailure { navigating = false }
    }
}
