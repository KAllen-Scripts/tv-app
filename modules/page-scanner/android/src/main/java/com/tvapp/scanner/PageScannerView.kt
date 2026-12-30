package com.tvapp.scanner

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView

@SuppressLint("SetJavaScriptEnabled", "ViewConstructor")
class PageScannerView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val onMedia by EventDispatcher<Map<String, Any>>()
  private val onPageStart by EventDispatcher<Map<String, Any>>()
  private val onPageError by EventDispatcher<Map<String, Any>>()

  private var current: String? = null

  private val webView = WebView(context).apply {
    layoutParams = LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
    settings.javaScriptEnabled = true
    settings.domStorageEnabled = true
    // The page is untrusted, so keep it away from the phone's files.
    settings.allowFileAccess = false
    settings.allowContentAccess = false
    webViewClient = Client()
  }

  init {
    addView(webView)
  }

  fun open(url: String) {
    if (url == current) return
    current = url
    if (isWeb(url)) webView.loadUrl(url)
  }

  fun destroy() {
    removeView(webView)
    webView.destroy()
  }

  private fun isWeb(url: String) = url.startsWith("http://") || url.startsWith("https://")

  private inner class Client : WebViewClient() {
    /** Called off the main thread for every request, including from frames. */
    override fun shouldInterceptRequest(
      view: WebView,
      request: WebResourceRequest
    ): WebResourceResponse? {
      val url = request.url.toString()
      if (looksLikeVideo(url, request.requestHeaders.orEmpty())) {
        post { onMedia(mapOf("url" to url)) }
      }
      return null
    }

    /** Blocks links that would open other apps. */
    override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) =
      !isWeb(request.url.toString())

    override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
      onPageStart(mapOf("url" to url))
    }

    override fun onReceivedError(
      view: WebView,
      request: WebResourceRequest,
      error: WebResourceError
    ) {
      if (request.isForMainFrame) onPageError(mapOf("message" to error.description.toString()))
    }
  }
}
