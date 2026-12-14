package com.tckk

import android.nfc.NfcAdapter
import android.nfc.Tag
import android.nfc.TagLostException
import android.nfc.tech.IsoDep
import android.os.Bundle
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import java.io.IOException
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * APDU transport to the Chip (docs/adr/0001). Opens NFC reader mode, connects to the
 * first IsoDep card and moves bytes. It never inspects, logs or keeps APDU contents.
 */
class TckkChipModule(reactContext: ReactApplicationContext) :
  NativeTckkChipSpec(reactContext) {

  private val io: ExecutorService = Executors.newSingleThreadExecutor()
  private val lock = Any()
  private var pendingBegin: Promise? = null
  private var isoDep: IsoDep? = null

  override fun beginSession(alertMessage: String, promise: Promise) {
    val adapter = NfcAdapter.getDefaultAdapter(reactApplicationContext)
    if (adapter == null) {
      promise.reject("NFC_UNAVAILABLE", "This device has no NFC.")
      return
    }
    if (!adapter.isEnabled) {
      promise.reject("NFC_DISABLED", "NFC is switched off.")
      return
    }
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.reject("NATIVE_FAILURE", "No foreground activity for NFC reader mode.")
      return
    }
    synchronized(lock) {
      if (pendingBegin != null || isoDep != null) {
        promise.reject("NFC_SESSION_BUSY", "An NFC session is already open.")
        return
      }
      pendingBegin = promise
    }

    val flags = NfcAdapter.FLAG_READER_NFC_A or
      NfcAdapter.FLAG_READER_NFC_B or
      NfcAdapter.FLAG_READER_SKIP_NDEF_CHECK
    val extras = Bundle().apply {
      putInt(NfcAdapter.EXTRA_READER_PRESENCE_CHECK_DELAY, PRESENCE_CHECK_DELAY_MS)
    }
    activity.runOnUiThread {
      adapter.enableReaderMode(activity, { tag -> onTagDiscovered(tag) }, flags, extras)
    }
  }

  private fun onTagDiscovered(tag: Tag) {
    val promise = synchronized(lock) {
      pendingBegin.also { pendingBegin = null }
    } ?: return

    val dep = IsoDep.get(tag)
    if (dep == null) {
      promise.reject("NFC_UNSUPPORTED_TAG", "The card does not support ISO 14443-4.")
      stopReaderMode()
      return
    }
    try {
      dep.connect()
      dep.timeout = TRANSCEIVE_TIMEOUT_MS
    } catch (e: IOException) {
      promise.reject("NFC_TAG_LOST", "The card was moved away.", e)
      stopReaderMode()
      return
    }
    synchronized(lock) { isoDep = dep }

    val historicalBytes = dep.historicalBytes ?: dep.hiLayerResponse
    promise.resolve(
      Arguments.createMap().apply {
        putString("interface", "IsoDep")
        if (historicalBytes != null) {
          putString("historicalBytes", historicalBytes.toHex())
        } else {
          putNull("historicalBytes")
        }
        putInt("maxTransceiveLength", dep.maxTransceiveLength)
        putBoolean("extendedLengthSupported", dep.isExtendedLengthApduSupported)
        putNull("initialSelectedAid")
      }
    )
  }

  override fun transceive(commandHex: String, promise: Promise) {
    io.execute {
      val dep = synchronized(lock) { isoDep }
      if (dep == null) {
        promise.reject("NFC_TAG_LOST", "No card is connected.")
        return@execute
      }
      try {
        promise.resolve(dep.transceive(commandHex.hexToBytes()).toHex())
      } catch (e: TagLostException) {
        promise.reject("NFC_TAG_LOST", "The card was moved away.", e)
      } catch (e: IOException) {
        promise.reject("NFC_TAG_LOST", "Communication with the card failed.", e)
      } catch (e: IllegalArgumentException) {
        promise.reject("NATIVE_FAILURE", "Invalid command APDU.", e)
      }
    }
  }

  override fun endSession(errorMessage: String?, promise: Promise) {
    io.execute {
      closeSession()
      promise.resolve(null)
    }
  }

  private fun closeSession() {
    val (pending, dep) = synchronized(lock) {
      val result = pendingBegin to isoDep
      pendingBegin = null
      isoDep = null
      result
    }
    pending?.reject("CANCELLED", "The NFC session was closed.")
    try {
      dep?.close()
    } catch (_: IOException) {
      // Already gone.
    }
    stopReaderMode()
  }

  private fun stopReaderMode() {
    val activity = reactApplicationContext.currentActivity ?: return
    val adapter = NfcAdapter.getDefaultAdapter(reactApplicationContext) ?: return
    activity.runOnUiThread {
      try {
        adapter.disableReaderMode(activity)
      } catch (_: IllegalStateException) {
        // Activity no longer resumed; reader mode is already off.
      }
    }
  }

  override fun invalidate() {
    io.execute { closeSession() }
    io.shutdown()
    super.invalidate()
  }

  companion object {
    const val NAME = NativeTckkChipSpec.NAME
    private const val TRANSCEIVE_TIMEOUT_MS = 5000
    private const val PRESENCE_CHECK_DELAY_MS = 250
  }
}

private fun ByteArray.toHex(): String =
  joinToString("") { "%02X".format(it.toInt() and 0xFF) }

private fun String.hexToBytes(): ByteArray {
  require(length % 2 == 0) { "Odd-length hex string." }
  return ByteArray(length / 2) { i -> substring(i * 2, i * 2 + 2).toInt(16).toByte() }
}
