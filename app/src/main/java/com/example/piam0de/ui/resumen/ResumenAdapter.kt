package com.example.piam0de.ui.resumen

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.example.piam0de.databinding.ItemResumenZonaBinding
import java.util.Locale

data class ResumenZonaItem(
    val zonaId: String,
    val nombre: String,
    val tipoZona: String = "",
    val areaM2: Double,
    val tiempoMinutos: Double?,
    val estado: String
)

class ResumenAdapter(
    private val onItemClick: (ResumenZonaItem) -> Unit
) : RecyclerView.Adapter<ResumenAdapter.ResumenViewHolder>() {

    private val items = mutableListOf<ResumenZonaItem>()

    fun submitList(newItems: List<ResumenZonaItem>) {
        items.clear()
        items.addAll(newItems)
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ResumenViewHolder {
        val inflater = LayoutInflater.from(parent.context)
        val binding = ItemResumenZonaBinding.inflate(inflater, parent, false)
        return ResumenViewHolder(binding)
    }

    override fun onBindViewHolder(holder: ResumenViewHolder, position: Int) {
        holder.bind(items[position])
    }

    override fun getItemCount(): Int = items.size

    inner class ResumenViewHolder(
        private val binding: ItemResumenZonaBinding
    ) : RecyclerView.ViewHolder(binding.root) {

        fun bind(item: ResumenZonaItem) {
            binding.itemZonaNombre.text = item.nombre
            binding.itemZonaTiempo.text = if (item.tiempoMinutos != null) {
                String.format("%.1f min", item.tiempoMinutos)
            } else {
                "--"
            }
            val areaText = if (item.areaM2 % 1.0 == 0.0) item.areaM2.toInt().toString() else String.format(Locale.getDefault(), "%.1f", item.areaM2)
            binding.itemZonaDetalle.text = "$areaText m² · ${item.estado}"
            binding.root.setOnClickListener { onItemClick(item) }
        }
    }
}

