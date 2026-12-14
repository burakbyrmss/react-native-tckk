package com.tckk

import android.content.pm.PackageManager
import android.nfc.NfcAdapter
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext

class TckkModule(reactContext: ReactApplicationContext) :
  NativeTckkSpec(reactContext) {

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

  companion object {
    const val NAME = NativeTckkSpec.NAME
  }
}
