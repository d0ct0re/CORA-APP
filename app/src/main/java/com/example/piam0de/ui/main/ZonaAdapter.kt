package com.example.piam0de.ui.main

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.ListAdapter
import androidx.recyclerview.widget.RecyclerView
import com.example.piam0de.R
import com.example.piam0de.databinding.ItemZonaBinding
import com.example.piam0de.model.ZonaConEstado
import com.example.piam0de.model.ZonaEstadoLocal
import java.util.Locale

class ZonaAdapter(
    private val onZonaClick: (ZonaConEstado) -> Unit
) : ListAdapter<ZonaConEstado, ZonaAdapter.ZonaViewHolder>(Diff) {

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ZonaViewHolder {
        val binding = ItemZonaBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return ZonaViewHolder(binding)
    }

    override fun onBindViewHolder(holder: ZonaViewHolder, position: Int) {
        holder.bind(getItem(position))
    }

    inner class ZonaViewHolder(
        private val binding: ItemZonaBinding
    ) : RecyclerView.ViewHolder(binding.root) {

        fun bind(item: ZonaConEstado) {
            binding.tvNombreZona.text = item.zona.nombre
            binding.tvTipoYMetros.text = "${item.zona.tipo} · ${formatArea(item.zona.superficieM2)}m²"
            binding.ivChevron.visibility = View.VISIBLE

            when (item.estado) {
                ZonaEstadoLocal.PENDIENTE -> {
                    binding.tvBadgeEstado.text = "PENDIENTE"
                    binding.tvBadgeEstado.setBackgroundResource(R.drawable.badge_pendiente)
                    binding.tvBadgeEstado.setTextColor(
                        ContextCompat.getColor(binding.root.context, R.color.colorTextSecondary)
                    )
                    binding.tvCronometroMini.visibility = View.GONE
                    binding.tvTiempoUsado.visibility = View.GONE
                }

                ZonaEstadoLocal.EN_PROGRESO -> {
                    binding.tvBadgeEstado.text = "EN PROGRESO"
                    binding.tvBadgeEstado.setBackgroundResource(R.drawable.badge_en_curso)
                    binding.tvBadgeEstado.setTextColor(
                        ContextCompat.getColor(binding.root.context, R.color.badge_en_curso_text)
                    )
                    binding.tvCronometroMini.visibility = View.VISIBLE
                    binding.tvCronometroMini.text = item.tiempoEnCursoMs?.let { formatHhMmSs(it) } ?: "En curso"
                    binding.tvTiempoUsado.visibility = View.GONE
                }

                ZonaEstadoLocal.COMPLETADA -> {
                    binding.tvBadgeEstado.text = "COMPLETADA"
                    binding.tvBadgeEstado.setBackgroundResource(R.drawable.badge_completado)
                    binding.tvBadgeEstado.setTextColor(
                        ContextCompat.getColor(binding.root.context, R.color.badge_completado_text)
                    )
                    binding.tvCronometroMini.visibility = View.GONE
                    binding.tvTiempoUsado.visibility = View.VISIBLE
                    binding.tvTiempoUsado.text = "✓ ${String.format("%.1f min", item.duracionMinutos ?: 0.0)}"
                }
            }

            binding.ivChevron.setOnClickListener { onZonaClick(item) }
            binding.root.setOnClickListener { onZonaClick(item) }
        }

        private fun formatHhMmSs(ms: Long): String {
            val total = ms / 1000
            val h = total / 3600
            val m = (total % 3600) / 60
            val s = total % 60
            return String.format(Locale.getDefault(), "%02d:%02d:%02d", h, m, s)
        }

        private fun formatArea(area: Double): String {
            return if (area % 1.0 == 0.0) area.toInt().toString() else String.format(Locale.getDefault(), "%.1f", area)
        }
    }

    private object Diff : DiffUtil.ItemCallback<ZonaConEstado>() {
        override fun areItemsTheSame(oldItem: ZonaConEstado, newItem: ZonaConEstado): Boolean {
            return oldItem.zona.id == newItem.zona.id
        }

        override fun areContentsTheSame(oldItem: ZonaConEstado, newItem: ZonaConEstado): Boolean {
            return oldItem == newItem
        }
    }
}

