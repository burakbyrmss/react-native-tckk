package com.tckk

import android.nfc.NfcAdapter
import android.nfc.Tag
import android.nfc.TagLostException
import android.nfc.tech.IsoDep
import android.os.Bundle
import android.os.Handler
import android.os.Looper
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
  private var tag: Tag? = null
  /** Bumped by every new session, so a late tag-removed callback cannot end a newer one. */
  private var generation = 0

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
      generation++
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
      releaseTag(tag)
      return
    }
    try {
      dep.connect()
      dep.timeout = TRANSCEIVE_TIMEOUT_MS
    } catch (e: IOException) {
      promise.reject("NFC_TAG_LOST", "The card was moved away.", e)
      releaseTag(tag)
      return
    }
    synchronized(lock) {
      isoDep = dep
      this.tag = tag
    }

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
    val pending: Promise?
    val dep: IsoDep?
    val connectedTag: Tag?
    synchronized(lock) {
      pending = pendingBegin
      dep = isoDep
      connectedTag = tag
      pendingBegin = null
      isoDep = null
      tag = null
    }
    pending?.reject("CANCELLED", "The NFC session was closed.")
    try {
      dep?.close()
    } catch (_: IOException) {
      // Already gone.
    }
    releaseTag(connectedTag)
  }

  /**
   * Ends reader mode without handing the card to other apps. Turning reader mode off while
   * the card still lies on the phone makes Android discover it again and dispatch it to the
   * system NFC handler. So the card is ignored until it leaves the field, and only then is
   * reader mode turned off.
   */
  private fun releaseTag(released: Tag?) {
    val session = synchronized(lock) { generation }
    val adapter = NfcAdapter.getDefaultAdapter(reactApplicationContext)
    if (released == null || adapter == null) {
      stopReaderModeIfIdle(session)
      return
    }
    val ignored = try {
      adapter.ignore(
        released,
        TAG_REMOVED_DEBOUNCE_MS,
        { stopReaderModeIfIdle(session) },
        Handler(Looper.getMainLooper())
      )
    } catch (_: Exception) {
      false
    }
    if (!ignored) {
      stopReaderModeIfIdle(session)
    }
  }

  private fun stopReaderModeIfIdle(session: Int) {
    synchronized(lock) {
      if (generation != session || pendingBegin != null || isoDep != null) {
        return
      }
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
    /** How long the card must be gone before Android may dispatch it again. */
    private const val TAG_REMOVED_DEBOUNCE_MS = 1000
  }
}

private fun ByteArray.toHex(): String =
  joinToString("") { "%02X".format(it.toInt() and 0xFF) }

private fun String.hexToBytes(): ByteArray {
  require(length % 2 == 0) { "Odd-length hex string." }
  return ByteArray(length / 2) { i -> substring(i * 2, i * 2 + 2).toInt(16).toByte() }
}
