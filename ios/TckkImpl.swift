import AVFoundation
import CoreNFC
import Foundation

/// Swift implementation behind the Objective-C++ Turbo Module shim (see docs/adr/0002).
@objc(TckkImpl)
public final class TckkImpl: NSObject {
  @objc public func deviceCapabilities() -> [String: Bool] {
    let nfcSupported = NFCTagReaderSession.readingAvailable
    return [
      "nfcSupported": nfcSupported,
      // iOS has no user-facing NFC toggle: supported means enabled.
      "nfcEnabled": nfcSupported,
      "cameraAvailable": AVCaptureDevice.default(for: .video) != nil,
    ]
  }
}
