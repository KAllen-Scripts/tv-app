package com.tvapp.controls

import android.os.Handler
import android.os.Looper
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import org.json.JSONException
import org.json.JSONObject

private const val CONNECT_TIMEOUT_MS = 5000L

/** Hang up between uses, so an unused notification costs no battery. */
private const val IDLE_MS = 30_000L

private const val INPUT_REQUEST =
  """{"id":"input","type":"request","uri":"ssap://com.webos.service.networkinput/getPointerInputSocket"}"""

/**
 * Sends button presses to an already paired LG TV, connecting when one is
 * pressed. Same protocol as lgConnection.ts, which holds the full driver.
 * Use from the main thread; socket events are moved there too.
 */
internal class TvLink(
  private val url: String,
  private val registration: String,
  private val onStatus: (Int) -> Unit
) {
  private val handler = Handler(Looper.getMainLooper())
  private val client = OkHttpClient()
  private var main: WebSocket? = null
  private var input: WebSocket? = null
  private var ready = false
  private val waiting = mutableListOf<String>()

  // Bumped on every connect/close so events from old sockets are ignored.
  private var session = 0
  private var status = R.string.tv_controls_ready

  private val timeout = Runnable { fail(R.string.tv_controls_unreachable) }
  private val hangUp = Runnable { close() }

  fun press(button: String) {
    if (ready && input?.send(message(button)) == true) {
      hangUpLater()
      return
    }
    waiting += button
    if (main == null || ready) connect()
  }

  fun close() {
    session++
    handler.removeCallbacks(timeout)
    handler.removeCallbacks(hangUp)
    ready = false
    waiting.clear()
    main?.close(1000, null)
    input?.close(1000, null)
    main = null
    input = null
  }

  private fun connect() {
    val presses = waiting.toList()
    close()
    waiting += presses
    handler.postDelayed(timeout, CONNECT_TIMEOUT_MS)
    main = open(url, onOpen = { it.send(registration) }, onMessage = ::onMainMessage)
  }

  private fun onMainMessage(socket: WebSocket, text: String) {
    val message = try {
      JSONObject(text)
    } catch (_: JSONException) {
      return
    }
    val id = message.optString("id")
    val payload = message.optJSONObject("payload")
    when {
      message.optString("type") == "error" -> fail(R.string.tv_controls_open_app)
      message.optString("type") == "registered" -> socket.send(INPUT_REQUEST)
      // The TV forgot this phone and is asking whether to allow it.
      id == "register" && payload?.has("pairingType") == true -> fail(R.string.tv_controls_open_app)
      id == "input" && input == null -> {
        val path = payload?.optString("socketPath").orEmpty()
        if (path.isEmpty()) fail(R.string.tv_controls_open_app)
        else input = open(path, onOpen = ::onReady)
      }
    }
  }

  private fun onReady(socket: WebSocket) {
    handler.removeCallbacks(timeout)
    ready = true
    waiting.forEach { socket.send(message(it)) }
    waiting.clear()
    show(R.string.tv_controls_ready)
    hangUpLater()
  }

  private fun fail(reason: Int) {
    // A connection that drops between presses is not worth mentioning.
    val lostPress = waiting.isNotEmpty()
    close()
    if (lostPress) show(reason)
  }

  private fun show(next: Int) {
    if (next == status) return
    status = next
    onStatus(next)
  }

  private fun hangUpLater() {
    handler.removeCallbacks(hangUp)
    handler.postDelayed(hangUp, IDLE_MS)
  }

  private fun message(button: String) = "type:button\nname:$button\n\n"

  private fun open(
    url: String,
    onOpen: (WebSocket) -> Unit,
    onMessage: (WebSocket, String) -> Unit = { _, _ -> }
  ): WebSocket? {
    // "null" for the same reason as in lgSocket.ts.
    val request = try {
      Request.Builder().url(url).header("Origin", "null").build()
    } catch (_: IllegalArgumentException) {
      handler.post(timeout)
      return null
    }
    val mine = session
    fun onMain(block: () -> Unit) {
      handler.post { if (mine == session) block() }
    }
    return client.newWebSocket(request, object : WebSocketListener() {
      override fun onOpen(webSocket: WebSocket, response: Response) = onMain { onOpen(webSocket) }
      override fun onMessage(webSocket: WebSocket, text: String) = onMain { onMessage(webSocket, text) }
      override fun onClosing(webSocket: WebSocket, code: Int, reason: String) {
        webSocket.close(1000, null)
        onMain { fail(R.string.tv_controls_unreachable) }
      }
      override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) =
        onMain { fail(R.string.tv_controls_unreachable) }
    })
  }
}
