package com.tckk

import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Rect
import android.media.Image
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap
import com.google.mlkit.vision.face.Face
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetector
import com.google.mlkit.vision.face.FaceDetectorOptions

/**
 * On-device face detection with ML Kit's bundled model, plus the 64 x 64 luma grid of the
 * largest face. Brightness, sharpness and every threshold are computed in TypeScript
 * (src/core/selfie), so both platforms judge a Selfie the same way.
 */
internal object TckkFaceDetection {
  const val GRID = 64

  val liveDetector: FaceDetector by lazy { detector(FaceDetectorOptions.PERFORMANCE_MODE_FAST) }
  val stillDetector: FaceDetector by lazy { detector(FaceDetectorOptions.PERFORMANCE_MODE_ACCURATE) }

  private fun detector(mode: Int) = FaceDetection.getClient(
    FaceDetectorOptions.Builder()
      .setPerformanceMode(mode)
      .setMinFaceSize(0.1f)
      .build()
  )

  fun largest(faces: List<Face>): Face? =
    faces.maxByOrNull { it.boundingBox.width() * it.boundingBox.height() }

  /** Faces with boxes normalized to the upright image of [width] x [height]. */
  fun facesOf(faces: List<Face>, width: Int, height: Int): WritableArray {
    val array = Arguments.createArray()
    for (face in faces) {
      val box = face.boundingBox
      array.pushMap(
        Arguments.createMap().apply {
          putDouble("x", box.left.toDouble() / width)
          putDouble("y", box.top.toDouble() / height)
          putDouble("width", box.width().toDouble() / width)
          putDouble("height", box.height().toDouble() / height)
          putDouble("yaw", face.headEulerAngleY.toDouble())
          putDouble("pitch", face.headEulerAngleX.toDouble())
          putDouble("roll", face.headEulerAngleZ.toDouble())
          putDouble("captureQuality", -1.0)
        }
      )
    }
    return array
  }

  fun result(faces: List<Face>, width: Int, height: Int, luma: IntArray?): WritableMap =
    Arguments.createMap().apply {
      putInt("width", width)
      putInt("height", height)
      putArray("faces", facesOf(faces, width, height))
      putArray("primaryLuma", lumaArray(luma))
    }

  fun lumaArray(luma: IntArray?): WritableArray =
    Arguments.createArray().apply { luma?.forEach { pushInt(it) } }

  /**
   * Samples the luma (Y) plane of a camera frame over [box], given in the upright image.
   * [rotation] is the clockwise rotation that makes the sensor image upright.
   */
  fun lumaGrid(image: Image, rotation: Int, box: Rect): IntArray? {
    val plane = image.planes.firstOrNull() ?: return null
    val buffer = plane.buffer
    val w = image.width
    val h = image.height
    val uprightWidth = if (rotation % 180 == 0) w else h
    val uprightHeight = if (rotation % 180 == 0) h else w
    return sample(box, uprightWidth, uprightHeight) { u, v ->
      val (x, y) = when (rotation) {
        90 -> v to h - 1 - u
        180 -> w - 1 - u to h - 1 - v
        270 -> w - 1 - v to u
        else -> u to v
      }
      buffer.get(y * plane.rowStride + x * plane.pixelStride).toInt() and 0xFF
    }
  }

  /** Samples the luma of an upright bitmap over [box]. */
  fun lumaGrid(bitmap: Bitmap, box: Rect): IntArray? =
    sample(box, bitmap.width, bitmap.height) { u, v ->
      val pixel = bitmap.getPixel(u, v)
      // BT.601 luma, the same weights iOS uses for its grayscale grid.
      (0.299 * Color.red(pixel) + 0.587 * Color.green(pixel) + 0.114 * Color.blue(pixel)).toInt()
    }

  /** Nearest-neighbour sampling of a GRID x GRID grid over [box], clipped to the image. */
  private inline fun sample(box: Rect, width: Int, height: Int, luma: (Int, Int) -> Int): IntArray? {
    val clipped = Rect(box)
    if (!clipped.intersect(0, 0, width, height) || clipped.isEmpty) {
      return null
    }
    val grid = IntArray(GRID * GRID)
    for (gy in 0 until GRID) {
      val v = (clipped.top + (gy + 0.5) * clipped.height() / GRID).toInt().coerceIn(0, height - 1)
      for (gx in 0 until GRID) {
        val u = (clipped.left + (gx + 0.5) * clipped.width() / GRID).toInt().coerceIn(0, width - 1)
        grid[gy * GRID + gx] = luma(u, v)
      }
    }
    return grid
  }
}
