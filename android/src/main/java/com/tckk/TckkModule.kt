package com.tckk

import android.Manifest
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.nfc.NfcAdapter
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.UiThreadUtil
import com.facebook.react.modules.core.PermissionAwareActivity
import com.google.mlkit.vision.common.InputImage
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import kotlin.math.roundToInt

class TckkModule(reactContext: ReactApplicationContext) :
  NativeTckkSpec(reactContext) {

  private val executor: ExecutorService = Executors.newSingleThreadExecutor()

  override fun getDeviceCapabilities(promise: Promise) {
    try {
      val context = reactApplicationContext
      val nfcAdapter = NfcAdapter.getDefaultAdapter(context)
      val result = Arguments.createMap().apply {
        putBoolean("nfcSupported", nfcAdapter != null)
        putBoolean("nfcEnabled", nfcAdapter?.isEnabled == true)
        putBoolean(
          "cameraAvailable",
          context.packageManager.hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY)
        )
      }
      promise.resolve(result)
    } catch (e: Exception) {
      promise.reject("NATIVE_FAILURE", "Could not query device capabilities.", e)
    }
  }

  override fun recognizeText(uri: String, promise: Promise) {
    executor.execute {
      val bitmap = try {
        TckkCaptures.decodeUpright(TckkCaptures.fileOf(uri))
      } catch (e: Exception) {
        promise.reject("IMAGE_UNREADABLE", "Could not read the image.", e)
        return@execute
      }
      TckkTextRecognition.recognizer.process(InputImage.fromBitmap(bitmap, 0))
        .addOnSuccessListener { text ->
          promise.resolve(
            Arguments.createMap().apply {
              putInt("width", bitmap.width)
              putInt("height", bitmap.height)
              putArray("lines", TckkTextRecognition.linesOf(text, bitmap.width, bitmap.height))
              putBoolean("turkishSupported", TckkTextRecognition.TURKISH_SUPPORTED)
            }
          )
        }
        .addOnFailureListener { e ->
          promise.reject("NATIVE_FAILURE", "Text recognition failed.", e)
        }
    }
  }

  override fun detectFaces(uri: String, promise: Promise) {
    executor.execute {
      val bitmap = try {
        TckkCaptures.decodeUpright(TckkCaptures.fileOf(uri))
      } catch (e: Exception) {
        promise.reject("IMAGE_UNREADABLE", "Could not read the image.", e)
        return@execute
      }
      TckkFaceDetection.stillDetector.process(InputImage.fromBitmap(bitmap, 0))
        .addOnSuccessListener { faces ->
          executor.execute {
            val luma = TckkFaceDetection.largest(faces)?.let {
              TckkFaceDetection.lumaGrid(bitmap, it.boundingBox)
            }
            promise.resolve(TckkFaceDetection.result(faces, bitmap.width, bitmap.height, luma))
          }
        }
        .addOnFailureListener { e ->
          promise.reject("NATIVE_FAILURE", "Face detection failed.", e)
        }
    }
  }

  override fun cropImage(uri: String, rect: ReadableMap, promise: Promise) {
    executor.execute {
      try {
        val source = TckkCaptures.decodeUpright(TckkCaptures.fileOf(uri))
        val left = (rect.getDouble("x") * source.width).roundToInt().coerceIn(0, source.width - 1)
        val top = (rect.getDouble("y") * source.height).roundToInt().coerceIn(0, source.height - 1)
        val width = (rect.getDouble("width") * source.width).roundToInt()
          .coerceIn(1, source.width - left)
        val height = (rect.getDouble("height") * source.height).roundToInt()
          .coerceIn(1, source.height - top)
        val cropped = Bitmap.createBitmap(source, left, top, width, height)
        promise.resolve(TckkCaptures.save(reactApplicationContext, cropped))
      } catch (e: Exception) {
        promise.reject("IMAGE_UNREADABLE", "Could not crop the image.", e)
      }
    }
  }

  override fun clearCaptures(promise: Promise) {
    executor.execute {
      TckkCaptures.clear(reactApplicationContext)
      promise.resolve(null)
    }
  }

  override fun getCameraPermission(promise: Promise) {
    // Android cannot tell "never asked" from "denied" without asking, so not granted is undetermined.
    promise.resolve(if (hasCameraPermission()) GRANTED else UNDETERMINED)
  }

  override fun requestCameraPermission(promise: Promise) {
    if (hasCameraPermission()) {
      promise.resolve(GRANTED)
      return
    }
    val activity = reactApplicationContext.currentActivity as? PermissionAwareActivity
    if (activity == null) {
      promise.reject("NATIVE_FAILURE", "There is no activity to ask for the camera permission.")
      return
    }
    UiThreadUtil.runOnUiThread {
      activity.requestPermissions(arrayOf(Manifest.permission.CAMERA), PERMISSION_REQUEST) { code, _, results ->
        if (code != PERMISSION_REQUEST) {
          return@requestPermissions false
        }
        val granted = results.firstOrNull() == PackageManager.PERMISSION_GRANTED
        promise.resolve(if (granted) GRANTED else DENIED)
        true
      }
    }
  }

  private fun hasCameraPermission() =
    reactApplicationContext.checkSelfPermission(Manifest.permission.CAMERA) ==
      PackageManager.PERMISSION_GRANTED

  override fun invalidate() {
    executor.shutdown()
    super.invalidate()
  }

  companion object {
    const val NAME = NativeTckkSpec.NAME
    private const val PERMISSION_REQUEST = 0x7CC1
    private const val GRANTED = "granted"
    private const val DENIED = "denied"
    private const val UNDETERMINED = "undetermined"
  }
}
