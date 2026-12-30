package com.tvapp.scanner

import java.net.URI
import java.net.URISyntaxException

private val VIDEO = setOf("m3u8", "mpd", "mp4", "m4v", "webm", "mov", "mkv")

/** Pieces of a stream, and files that also get loaded in ranges. */
private val NOT_VIDEO = setOf(
  "ts", "m4s", "aac", "mp3", "m4a", "ogg", "oga", "opus", "wav", "vtt", "pdf", "wasm"
)

/** Whether a request the page made is probably for a video or a stream. */
internal fun looksLikeVideo(url: String, headers: Map<String, String>): Boolean {
  if (!url.startsWith("http://") && !url.startsWith("https://")) return false
  val extension = try {
    URI(url).path.orEmpty()
  } catch (_: URISyntaxException) {
    url.substringBefore('?').substringBefore('#')
  }.substringAfterLast('/').substringAfterLast('.', "").lowercase()

  if (extension in VIDEO) return true
  if (extension in NOT_VIDEO) return false
  // Players ask for media from the first byte on, even without a file name.
  return headers.any { (name, value) -> name.equals("Range", true) && value.trim() == "bytes=0-" }
}
