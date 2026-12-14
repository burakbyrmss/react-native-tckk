package com.tckk

import com.facebook.react.bridge.WritableMap
import com.facebook.react.uimanager.events.Event

internal class TckkCameraEvent(
  surfaceId: Int,
  viewId: Int,
  private val name: String,
  private val data: WritableMap
) : Event<TckkCameraEvent>(surfaceId, viewId) {
  override fun getEventName() = name

  override fun getEventData() = data

  override fun canCoalesce() = false
}
