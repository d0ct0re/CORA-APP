package com.example.piam0de

import android.app.Application

class CoraApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        // Firebase inicia automaticamente con google-services.json
    }
}

