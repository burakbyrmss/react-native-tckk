import AVFoundation
import CoreNFC
import Foundation
import Vision

/// Swift implementation behind the Objective-C++ Turbo Module shim (see docs/adr/0002).
/// Results go to `resolve`; failures go to `reject` with a TckkErrorCode and a message.
@objc(TckkImpl)
public final class TckkImpl: NSObject {
  private let queue = DispatchQueue(label: "tckk.images", qos: .userInitiated)

  @objc public func deviceCapabilities() -> [String: Bool] {
    let nfcSupported = NFCTagReaderSession.readingAvailable
    return [
      "nfcSupported": nfcSupported,
      // iOS has no user-facing NFC toggle: supported means enabled.
      "nfcEnabled": nfcSupported,
      "cameraAvailable": AVCaptureDevice.default(for: .video) != nil,
    ]
  }

  @objc public func recognizeText(
    _ uri: String,
    resolve: @escaping (Any?) -> Void,
    reject: @escaping (String, String) -> Void
  ) {
    queue.async {
      guard let image = try? TckkCaptures.load(uri), let cgImage = image.cgImage else {
        reject("IMAGE_UNREADABLE", "Could not read the image.")
        return
      }
      do {
        let lines = try TckkTextRecognizer.recognize(
          VNImageRequestHandler(cgImage: cgImage, orientation: .up)
        )
        resolve([
          "width": cgImage.width,
          "height": cgImage.height,
          "lines": lines,
          "turkishSupported": TckkTextRecognizer.turkishSupported,
        ])
      } catch {
        reject("NATIVE_FAILURE", "Text recognition failed.")
      }
    }
  }

  @objc public func detectFaces(
    _ uri: String,
    resolve: @escaping (Any?) -> Void,
    reject: @escaping (String, String) -> Void
  ) {
    queue.async {
      guard let image = try? TckkCaptures.load(uri), let cgImage = image.cgImage else {
        reject("IMAGE_UNREADABLE", "Could not read the image.")
        return
      }
      do {
        let detection = try TckkFaceDetector.detect(
          VNImageRequestHandler(cgImage: cgImage, orientation: .up)
        )
        resolve([
          "width": cgImage.width,
          "height": cgImage.height,
          "faces": detection.faces,
          "primaryLuma": detection.largest.map { TckkFaceDetector.lumaGrid(cgImage, box: $0) } ?? [],
        ])
      } catch {
        reject("NATIVE_FAILURE", "Face detection failed.")
      }
    }
  }

  @objc public func cropImage(
    _ uri: String,
    x: Double,
    y: Double,
    width: Double,
    height: Double,
    resolve: @escaping (Any?) -> Void,
    reject: @escaping (String, String) -> Void
  ) {
    queue.async {
      do {
        let image = try TckkCaptures.load(uri)
        let cropped = try TckkCaptures.crop(image, x: x, y: y, width: width, height: height)
        resolve(try TckkCaptures.save(cropped))
      } catch {
        reject("IMAGE_UNREADABLE", "Could not crop the image.")
      }
    }
  }

  @objc public func clearCaptures(_ resolve: @escaping (Any?) -> Void) {
    queue.async {
      TckkCaptures.clear()
      resolve(nil)
    }
  }

  @objc public func cameraPermission() -> String {
    switch AVCaptureDevice.authorizationStatus(for: .video) {
    case .authorized: return "granted"
    case .notDetermined: return "undetermined"
    default: return "denied"
    }
  }

  @objc public func requestCameraPermission(_ resolve: @escaping (Any?) -> Void) {
    guard AVCaptureDevice.authorizationStatus(for: .video) == .notDetermined else {
      resolve(cameraPermission())
      return
    }
    AVCaptureDevice.requestAccess(for: .video) { granted in
      resolve(granted ? "granted" : "denied")
    }
  }
}
