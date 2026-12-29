package com.tvapp.controls

import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class TvControlsModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("TvControls")

    // Call while the app is leaving the screen: Android soon forbids starting it.
    Function("start") { url: String, registration: String ->
      if (NotificationManagerCompat.from(context).areNotificationsEnabled()) {
        try {
          context.startService(TvControlsService.startIntent(context, url, registration))
        } catch (_: IllegalStateException) {
          // Already too long in the background. Go without the controls.
        }
      }
    }

    Function("stop") {
      context.stopService(Intent(context, TvControlsService::class.java))
    }
  }
}
