package com.tckk

import android.Manifest
import android.annotation.SuppressLint
import android.content.pm.PackageManager
import android.os.SystemClock
import android.util.Size
import android.widget.FrameLayout
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.core.resolutionselector.AspectRatioStrategy
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.LifecycleOwner
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.UIManagerHelper
import com.google.mlkit.vision.common.InputImage
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * Camera preview with still capture and optional live text recognition (CameraX).
 * Preview, capture and analysis all use 4:3 so the preview shows the same field of view the
 * images have; JavaScript relies on that to map the guide frame onto them.
 */
@SuppressLint("ViewConstructor")
class TckkCameraView(private val reactContext: ThemedReactContext) : FrameLayout(reactContext) {
  private val previewView = PreviewView(reactContext).apply {
    implementationMode = PreviewView.ImplementationMode.COMPATIBLE
    scaleType = PreviewView.ScaleType.FILL_CENTER
  }
  private val executor: ExecutorService = Executors.newSingleThreadExecutor()

  private var active = true
  private var facing = "back"
  private var analyzer = "none"
  private var torch = false

  private var cameraProvider: ProcessCameraProvider? = null
  private var camera: Camera? = null
  private var imageCapture: ImageCapture? = null
  private var lastAnalysisAt = 0L

  init {
    addView(previewView, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
  }

  fun setActive(value: Boolean) {
    if (active != value) {
      active = value
      rebind()
    }
  }

  fun setFacing(value: String?) {
    val next = value ?: "back"
    if (facing != next) {
      facing = next
      rebind()
    }
  }

  fun setAnalyzer(value: String?) {
    analyzer = value ?: "none"
  }

  fun setTorch(value: Boolean) {
    torch = value
    camera?.cameraControl?.enableTorch(value)
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    rebind()
  }

  override fun onDetachedFromWindow() {
    super.onDetachedFromWindow()
    cameraProvider?.unbindAll()
    camera = null
    imageCapture = null
  }

  fun dispose() {
    cameraProvider?.unbindAll()
    executor.shutdown()
  }

  // React Native does not lay out native children, so PreviewView's own surface would keep a
  // size of zero. Lay it out ourselves whenever it asks.
  private val measureAndLayout = Runnable {
    measure(
      MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY),
      MeasureSpec.makeMeasureSpec(height, MeasureSpec.EXACTLY)
    )
    layout(left, top, right, bottom)
  }

  override fun requestLayout() {
    super.requestLayout()
    post(measureAndLayout)
  }

  private fun rebind() {
    if (!isAttachedToWindow) {
      return
    }
    if (!active) {
      cameraProvider?.unbindAll()
      camera = null
      imageCapture = null
      return
    }
    if (ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) !=
      PackageManager.PERMISSION_GRANTED
    ) {
      emitError("CAMERA_PERMISSION_DENIED", "The camera permission has not been granted.")
      return
    }
    val owner = reactContext.currentActivity as? LifecycleOwner
    if (owner == null) {
      emitError("CAMERA_UNAVAILABLE", "The camera needs an activity that is a LifecycleOwner.")
      return
    }
    val future = ProcessCameraProvider.getInstance(context)
    future.addListener({
      try {
        val provider = future.get()
        cameraProvider = provider
        bind(provider, owner)
      } catch (e: Exception) {
        emitError("CAMERA_UNAVAILABLE", "The camera could not be started.")
      }
    }, ContextCompat.getMainExecutor(context))
  }

  private fun bind(provider: ProcessCameraProvider, owner: LifecycleOwner) {
    provider.unbindAll()
    if (!active || !isAttachedToWindow) {
      return
    }
    val aspect = ResolutionSelector.Builder()
      .setAspectRatioStrategy(AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY)
    val preview = Preview.Builder()
      .setResolutionSelector(aspect.build())
      .build()
      .also { it.setSurfaceProvider(previewView.surfaceProvider) }
    val capture = ImageCapture.Builder()
      .setResolutionSelector(aspect.build())
      .setCaptureMode(ImageCapture.CAPTURE_MODE_MAXIMIZE_QUALITY)
      .build()
    val analysis = ImageAnalysis.Builder()
      .setResolutionSelector(
        ResolutionSelector.Builder()
          .setAspectRatioStrategy(AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY)
          .setResolutionStrategy(
            ResolutionStrategy(
              ANALYSIS_SIZE,
              ResolutionStrategy.FALLBACK_RULE_CLOSEST_HIGHER_THEN_LOWER
            )
          )
          .build()
      )
      .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
      .build()
      .also { it.setAnalyzer(executor, ::analyze) }
    val selector = if (facing == "front") {
      CameraSelector.DEFAULT_FRONT_CAMERA
    } else {
      CameraSelector.DEFAULT_BACK_CAMERA
    }
    try {
      camera = provider.bindToLifecycle(owner, selector, preview, capture, analysis)
      imageCapture = capture
      camera?.cameraControl?.enableTorch(torch)
    } catch (e: Exception) {
      emitError("CAMERA_UNAVAILABLE", "The camera could not be started.")
    }
  }

  // ImageProxy.image is marked @ExperimentalGetImage; ML Kit needs the media image.
  @SuppressLint("UnsafeOptInUsageError")
  private fun analyze(proxy: ImageProxy) {
    val image = proxy.image
    val now = SystemClock.elapsedRealtime()
    val mode = analyzer
    if (mode == "none" || image == null || now - lastAnalysisAt < MIN_ANALYSIS_INTERVAL_MS) {
      proxy.close()
      return
    }
    lastAnalysisAt = now
    val rotation = proxy.imageInfo.rotationDegrees
    val upright = rotation % 180 == 0
    val width = if (upright) proxy.width else proxy.height
    val height = if (upright) proxy.height else proxy.width
    if (mode == "faces") {
      detectFaces(proxy, image, rotation, width, height)
      return
    }
    TckkTextRecognition.recognizer.process(InputImage.fromMediaImage(image, rotation))
      .addOnSuccessListener { text ->
        emit(
          "topTextRecognized",
          Arguments.createMap().apply {
            putInt("imageWidth", width)
            putInt("imageHeight", height)
            putArray("lines", TckkTextRecognition.linesOf(text, width, height))
            putBoolean("turkishSupported", TckkTextRecognition.TURKISH_SUPPORTED)
          }
        )
      }
      .addOnCompleteListener { proxy.close() }
  }

  private fun detectFaces(
    proxy: ImageProxy,
    image: android.media.Image,
    rotation: Int,
    width: Int,
    height: Int
  ) {
    TckkFaceDetection.liveDetector.process(InputImage.fromMediaImage(image, rotation))
      .addOnSuccessListener { faces ->
        // The frame is still open here, so its luma plane can be sampled.
        val luma = TckkFaceDetection.largest(faces)?.let {
          TckkFaceDetection.lumaGrid(image, rotation, it.boundingBox)
        }
        emit(
          "topFacesDetected",
          Arguments.createMap().apply {
            putInt("imageWidth", width)
            putInt("imageHeight", height)
            putArray("faces", TckkFaceDetection.facesOf(faces, width, height))
            putArray("primaryLuma", TckkFaceDetection.lumaArray(luma))
          }
        )
      }
      .addOnCompleteListener { proxy.close() }
  }

  fun capture() {
    val capture = imageCapture
    if (capture == null) {
      emitError("CAPTURE_FAILED", "The camera is not running.")
      return
    }
    val file = TckkCaptures.newFile(context)
    capture.takePicture(
      ImageCapture.OutputFileOptions.Builder(file).build(),
      executor,
      object : ImageCapture.OnImageSavedCallback {
        override fun onImageSaved(output: ImageCapture.OutputFileResults) {
          try {
            // Re-encode upright so every consumer sees the same orientation and size.
            val bitmap = TckkCaptures.decodeUpright(file)
            val saved = TckkCaptures.save(context, bitmap)
            file.delete()
            emit("topCaptured", saved)
          } catch (e: Exception) {
            file.delete()
            emitError("CAPTURE_FAILED", "The photo could not be saved.")
          }
        }

        override fun onError(exception: ImageCaptureException) {
          file.delete()
          emitError("CAPTURE_FAILED", "The photo could not be taken.")
        }
      }
    )
  }

  private fun emitError(code: String, message: String) {
    emit(
      "topCameraError",
      Arguments.createMap().apply {
        putString("code", code)
        putString("message", message)
      }
    )
  }

  private fun emit(name: String, data: WritableMap) {
    val dispatcher = UIManagerHelper.getEventDispatcherForReactTag(reactContext, id) ?: return
    dispatcher.dispatchEvent(
      TckkCameraEvent(UIManagerHelper.getSurfaceId(reactContext), id, name, data)
    )
  }

  companion object {
    private val ANALYSIS_SIZE = Size(1280, 960)
    private const val MIN_ANALYSIS_INTERVAL_MS = 150L
  }
}
