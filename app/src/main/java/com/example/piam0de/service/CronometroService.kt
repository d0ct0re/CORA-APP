package com.example.piam0de.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.SystemClock
import androidx.core.app.NotificationCompat
import com.example.piam0de.R
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

class CronometroService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private var tickerJob: Job? = null
    private var startMs: Long = 0L

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        createChannel()
        when (intent?.action) {
            ACTION_START -> {
                val prefs = getSharedPreferences(PREFS_CRONO, MODE_PRIVATE)
                val startRealtime = intent.getLongExtra(EXTRA_START_MS, -1L)
                startMs = if (startRealtime > 0L) startRealtime else {
                    val saved = prefs.getLong(KEY_START_TIME, -1L)
                    if (saved > 0L) saved else SystemClock.elapsedRealtime()
                }
                prefs.edit().putLong(KEY_START_TIME, startMs).apply()
                val notification = buildNotification(0L)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    startForeground(
                        NOTIFICATION_ID,
                        notification,
                        ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
                    )
                } else {
                    startForeground(NOTIFICATION_ID, notification)
                }
                startTicker()
                return START_STICKY
            }
            ACTION_STOP -> {
                getSharedPreferences(PREFS_CRONO, MODE_PRIVATE).edit().remove(KEY_START_TIME).apply()
                stopSelf()
                return START_NOT_STICKY
            }
            else -> return START_NOT_STICKY
        }
    }

    private fun startTicker() {
        tickerJob?.cancel()
        tickerJob = scope.launch {
            while (isActive) {
                val elapsed = SystemClock.elapsedRealtime() - startMs
                tiempoTranscurridoMsMutable.value = elapsed
                val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                manager.notify(NOTIFICATION_ID, buildNotification(elapsed))
                delay(1000)
            }
        }
    }

    private fun buildNotification(elapsed: Long): Notification {
        val hh = (elapsed / 1000) / 3600
        val mm = ((elapsed / 1000) % 3600) / 60
        val ss = (elapsed / 1000) % 60
        val text = String.format("%02d:%02d:%02d", hh, mm, ss)
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_cora)
            .setContentTitle(getString(R.string.notification_cronometro_title))
            .setContentText(getString(R.string.notification_cronometro_text, text))
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_PROGRESS)
            .build()
    }

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                getString(R.string.notification_channel_cronometro_name),
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = getString(R.string.notification_channel_cronometro_desc)
                setShowBadge(false)
            }
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        tickerJob?.cancel()
        tiempoTranscurridoMsMutable.value = 0L
        getSharedPreferences(PREFS_CRONO, MODE_PRIVATE).edit().remove(KEY_START_TIME).apply()
        scope.cancel()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        private const val CHANNEL_ID = "piam0de_cronometro"
        private const val NOTIFICATION_ID = 4001
        private const val EXTRA_START_MS = "extra_start_ms"
        private const val PREFS_CRONO = "cronometro"
        private const val KEY_START_TIME = "startTime"
        const val ACTION_START = "piam0de.action.START_CRONO"
        const val ACTION_STOP = "piam0de.action.STOP_CRONO"

        private val tiempoTranscurridoMsMutable = MutableStateFlow(0L)
        val tiempoTranscurridoMs: StateFlow<Long> = tiempoTranscurridoMsMutable.asStateFlow()

        fun startService(context: Context, startMs: Long = SystemClock.elapsedRealtime()) {
            val intent = Intent(context, CronometroService::class.java).apply {
                action = ACTION_START
                putExtra(EXTRA_START_MS, startMs)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(intent)
            else context.startService(intent)
        }

        fun stopService(context: Context) {
            val intent = Intent(context, CronometroService::class.java).apply { action = ACTION_STOP }
            context.startService(intent)
        }
    }
}
