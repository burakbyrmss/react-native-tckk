package com.tckk

import com.facebook.react.module.annotations.ReactModule
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.ViewManagerDelegate
import com.facebook.react.viewmanagers.TckkCameraViewManagerDelegate
import com.facebook.react.viewmanagers.TckkCameraViewManagerInterface

@ReactModule(name = TckkCameraViewManager.NAME)
class TckkCameraViewManager :
  SimpleViewManager<TckkCameraView>(),
  TckkCameraViewManagerInterface<TckkCameraView> {

  private val delegate = TckkCameraViewManagerDelegate(this)

  override fun getDelegate(): ViewManagerDelegate<TckkCameraView> = delegate

  override fun getName() = NAME

  override fun createViewInstance(context: ThemedReactContext) = TckkCameraView(context)

  override fun onDropViewInstance(view: TckkCameraView) {
    view.dispose()
    super.onDropViewInstance(view)
  }

  override fun setActive(view: TckkCameraView, value: Boolean) = view.setActive(value)

  override fun setFacing(view: TckkCameraView, value: String?) = view.setFacing(value)

  override fun setAnalyzer(view: TckkCameraView, value: String?) = view.setAnalyzer(value)

  override fun setTorch(view: TckkCameraView, value: Boolean) = view.setTorch(value)

  override fun capture(view: TckkCameraView) = view.capture()

  override fun getExportedCustomDirectEventTypeConstants(): Map<String, Any> =
    (super.getExportedCustomDirectEventTypeConstants() ?: emptyMap()) +
      listOf("topTextRecognized", "topFacesDetected", "topCaptured", "topCameraError").associateWith { name ->
        mapOf("registrationName" to "on" + name.removePrefix("top"))
      }

  companion object {
    const val NAME = "TckkCameraView"
  }
}
