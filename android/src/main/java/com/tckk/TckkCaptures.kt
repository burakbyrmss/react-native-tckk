package com.tckk

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import androidx.exifinterface.media.ExifInterface
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.util.UUID
import kotlin.math.max

/**
 * The SDK's capture folder in the app cache. Every image the SDK hands out lives here, so
 * `clearCaptures()` can remove all of them; nothing is written anywhere else.
 */
internal object TckkCaptures {
  private const val DIRECTORY = "tckk-captures"
  private const val MAX_EDGE = 2560
  private const val JPEG_QUALITY = 92

  fun newFile(context: Context): File {
    val directory = File(context.cacheDir, DIRECTORY)
    directory.mkdirs()
    return File(directory, "${UUID.randomUUID()}.jpg")
  }

  fun clear(context: Context) {
    File(context.cacheDir, DIRECTORY).deleteRecursively()
  }

  /** Accepts `file://` URIs and plain paths. */
  fun fileOf(uri: String): File {
    val parsed = Uri.parse(uri)
    val path = when (parsed.scheme) {
      null -> uri
      "file" -> parsed.path
      else -> null
    } ?: throw IOException("Only file:// URIs are supported.")
    return File(path)
  }

  /** Decodes an image upright (EXIF rotation applied), its long edge at most [MAX_EDGE]. */
  fun decodeUpright(file: File): Bitmap {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeFile(file.path, bounds)
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0) {
      throw IOException("The file is not an image.")
    }
    var sample = 1
    while (max(bounds.outWidth, bounds.outHeight) / sample > MAX_EDGE) {
      sample *= 2
    }
    val bitmap = BitmapFactory.decodeFile(
      file.path,
      BitmapFactory.Options().apply { inSampleSize = sample }
    ) ?: throw IOException("The file is not an image.")

    val degrees = ExifInterface(file.path).rotationDegrees
    if (degrees == 0) {
      return bitmap
    }
    val matrix = Matrix().apply { postRotate(degrees.toFloat()) }
    val rotated = Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
    if (rotated !== bitmap) {
      bitmap.recycle()
    }
    return rotated
  }

  /** Saves an upright JPEG in the capture folder and describes it for JavaScript. */
  fun save(context: Context, bitmap: Bitmap): WritableMap {
    val file = newFile(context)
    FileOutputStream(file).use { bitmap.compress(Bitmap.CompressFormat.JPEG, JPEG_QUALITY, it) }
    return Arguments.createMap().apply {
      putString("uri", Uri.fromFile(file).toString())
      putInt("width", bitmap.width)
      putInt("height", bitmap.height)
    }
  }
}
