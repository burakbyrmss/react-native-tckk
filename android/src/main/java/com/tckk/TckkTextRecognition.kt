package com.tckk

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableArray
import com.google.mlkit.vision.text.Text
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.TextRecognizer
import com.google.mlkit.vision.text.latin.TextRecognizerOptions

/** On-device text recognition with ML Kit's bundled Latin model, which covers Turkish. */
internal object TckkTextRecognition {
  /** ML Kit's Latin script model reads Ç, Ğ, İ, Ö, Ş and Ü. */
  const val TURKISH_SUPPORTED = true

  val recognizer: TextRecognizer by lazy {
    TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
  }

  /** Lines with boxes normalized to the upright image of [width] x [height]. */
  fun linesOf(text: Text, width: Int, height: Int): WritableArray {
    val lines = Arguments.createArray()
    for (block in text.textBlocks) {
      for (line in block.lines) {
        val box = line.boundingBox ?: continue
        lines.pushMap(
          Arguments.createMap().apply {
            putString("text", line.text)
            putDouble("x", box.left.toDouble() / width)
            putDouble("y", box.top.toDouble() / height)
            putDouble("width", box.width().toDouble() / width)
            putDouble("height", box.height().toDouble() / height)
          }
        )
      }
    }
    return lines
  }
}
