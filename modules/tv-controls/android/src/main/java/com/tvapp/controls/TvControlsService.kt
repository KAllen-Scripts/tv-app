package com.tvapp.controls

import android.app.Notification
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.widget.RemoteViews
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.ServiceCompat

private const val CHANNEL = "tv-controls"
private const val NOTIFICATION_ID = 1

private const val ACTION_START = "start"
private const val ACTION_PRESS = "press"
private const val ACTION_CLOSE = "close"
private const val EXTRA_URL = "url"
private const val EXTRA_REGISTRATION = "registration"
private const val EXTRA_BUTTON = "button"

/** Remove the controls once nobody has used them for this long. */
private const val UNUSED_MS = 4 * 60 * 60 * 1000L

/**
 * Shows volume and OK buttons in the notification shade while the app is in the
 * background. Talks to the TV itself because Android pauses the app's
 * JavaScript timers there.
 */
class TvControlsService : Service() {
  private val handler = Handler(Looper.getMainLooper())
  private val stopUnused = Runnable { stopSelf() }
  private var link: TvLink? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_START -> start(intent)
      ACTION_PRESS -> intent.getStringExtra(EXTRA_BUTTON)?.let { link?.press(it) }
      ACTION_CLOSE -> {
        link?.close()
        link = null
      }
    }
    if (link == null) {
      stopSelf()
    } else {
      handler.removeCallbacks(stopUnused)
      handler.postDelayed(stopUnused, UNUSED_MS)
    }
    return START_NOT_STICKY
  }

  /** The app was swiped away from recents. */
  override fun onTaskRemoved(rootIntent: Intent?) = stopSelf()

  override fun onDestroy() {
    handler.removeCallbacks(stopUnused)
    link?.close()
    link = null
    super.onDestroy()
  }

  private fun start(intent: Intent) {
    val url = intent.getStringExtra(EXTRA_URL) ?: return
    val registration = intent.getStringExtra(EXTRA_REGISTRATION) ?: return

    NotificationManagerCompat.from(this).createNotificationChannel(
      NotificationChannelCompat.Builder(CHANNEL, NotificationManagerCompat.IMPORTANCE_DEFAULT)
        .setName(getString(R.string.tv_controls_channel))
        .setSound(null, null)
        .setShowBadge(false)
        .build()
    )
    try {
      ServiceCompat.startForeground(
        this,
        NOTIFICATION_ID,
        notification(R.string.tv_controls_ready),
        ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE
      )
    } catch (_: IllegalStateException) {
      return // Android decided the app was already in the background.
    }
    link?.close()
    link = TvLink(url, registration, ::showStatus)
  }

  private fun showStatus(text: Int) {
    try {
      NotificationManagerCompat.from(this).notify(NOTIFICATION_ID, notification(text))
    } catch (_: SecurityException) {
      // Notifications were turned off since.
    }
  }

  private fun notification(status: Int): Notification {
    val controls = RemoteViews(packageName, R.layout.tv_controls).apply {
      setTextViewText(R.id.tv_controls_status, getString(status))
      setOnClickPendingIntent(R.id.tv_controls_volume_down, press("VOLUMEDOWN", 1))
      setOnClickPendingIntent(R.id.tv_controls_ok, press("ENTER", 2))
      setOnClickPendingIntent(R.id.tv_controls_volume_up, press("VOLUMEUP", 3))
    }
    val close = pending(Intent(this, TvControlsService::class.java).setAction(ACTION_CLOSE), 4)
    val openApp = packageManager.getLaunchIntentForPackage(packageName)?.let {
      PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_IMMUTABLE)
    }

    return NotificationCompat.Builder(this, CHANNEL)
      .setSmallIcon(R.drawable.tv_controls_tv)
      .setStyle(NotificationCompat.DecoratedCustomViewStyle())
      .setCustomContentView(controls)
      .setCustomBigContentView(controls)
      .setContentIntent(openApp)
      .setDeleteIntent(close)
      .addAction(0, getString(R.string.tv_controls_close), close)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setCategory(NotificationCompat.CATEGORY_TRANSPORT)
      .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setSilent(true)
      .setShowWhen(false)
      .build()
  }

  private fun press(button: String, requestCode: Int) = pending(
    Intent(this, TvControlsService::class.java)
      .setAction(ACTION_PRESS)
      .putExtra(EXTRA_BUTTON, button),
    requestCode
  )

  private fun pending(intent: Intent, requestCode: Int) = PendingIntent.getService(
    this,
    requestCode,
    intent,
    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
  )

  companion object {
    fun startIntent(context: Context, url: String, registration: String): Intent =
      Intent(context, TvControlsService::class.java)
        .setAction(ACTION_START)
        .putExtra(EXTRA_URL, url)
        .putExtra(EXTRA_REGISTRATION, registration)
  }
}
