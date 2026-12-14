import AVFoundation
import UIKit
import Vision

/// Camera preview with still capture and optional live text recognition (AVFoundation).
/// Wrapped by the Fabric component `TckkCameraView` (Objective-C++), see docs/adr/0002.
///
/// The session uses the 4:3 photo preset, so preview, photos and analysed frames share one
/// field of view; JavaScript relies on that to map the guide frame onto them. Frames and
/// photos are delivered in portrait orientation.
@objc(TckkCameraPreview)
public final class TckkCameraPreview: UIView {
  @objc public var onTextRecognized: (([String: Any]) -> Void)?
  @objc public var onFacesDetected: (([String: Any]) -> Void)?
  @objc public var onCaptured: (([String: Any]) -> Void)?
  @objc public var onCameraError: ((String, String) -> Void)?

  @objc public var active = true {
    didSet { if oldValue != active { updateRunning() } }
  }
  @objc public var facingFront = false {
    didSet { if oldValue != facingFront { reconfigure() } }
  }
  /// `none`, `text` or `faces`.
  @objc public var analyzer = "none" {
    didSet { frameReader.setMode(analyzer) }
  }
  @objc public var torch = false {
    didSet { if oldValue != torch { sessionQueue.async { self.applyTorch() } } }
  }

  private let session = AVCaptureSession()
  private let sessionQueue = DispatchQueue(label: "tckk.camera.session")
  private let photoOutput = AVCapturePhotoOutput()
  private let videoOutput = AVCaptureVideoDataOutput()
  private var input: AVCaptureDeviceInput?
  private var configured = false
  private var photoCaptures: [Int64: PhotoCapture] = [:]
  private let frameReader = FrameTextReader()

  override public class var layerClass: AnyClass { AVCaptureVideoPreviewLayer.self }

  private var previewLayer: AVCaptureVideoPreviewLayer {
    // swiftlint:disable:next force_cast
    layer as! AVCaptureVideoPreviewLayer
  }

  override public init(frame: CGRect) {
    super.init(frame: frame)
    previewLayer.session = session
    previewLayer.videoGravity = .resizeAspectFill
    backgroundColor = .black
    frameReader.onText = { [weak self] event in self?.onTextRecognized?(event) }
    frameReader.onFaces = { [weak self] event in self?.onFacesDetected?(event) }
  }

  required init?(coder: NSCoder) {
    fatalError("init(coder:) is not supported")
  }

  override public func didMoveToWindow() {
    super.didMoveToWindow()
    updateRunning()
  }

  // MARK: Session

  private func updateRunning() {
    let shouldRun = active && window != nil
    if shouldRun && AVCaptureDevice.authorizationStatus(for: .video) != .authorized {
      emitError("CAMERA_PERMISSION_DENIED", "The camera permission has not been granted.")
      return
    }
    sessionQueue.async {
      if shouldRun {
        if !self.configured {
          self.configure()
        }
        if self.configured && !self.session.isRunning {
          self.session.startRunning()
          self.applyTorch()
        }
      } else if self.session.isRunning {
        self.session.stopRunning()
      }
    }
  }

  /// Runs on sessionQueue.
  private func configure() {
    session.beginConfiguration()
    defer { session.commitConfiguration() }
    session.sessionPreset = .photo

    if let input {
      session.removeInput(input)
      self.input = nil
    }
    let position: AVCaptureDevice.Position = facingFront ? .front : .back
    guard
      let device = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: position),
      let input = try? AVCaptureDeviceInput(device: device),
      session.canAddInput(input)
    else {
      emitError("CAMERA_UNAVAILABLE", "The camera could not be started.")
      return
    }
    session.addInput(input)
    self.input = input
    // A card is held close to the lens.
    if device.isAutoFocusRangeRestrictionSupported, (try? device.lockForConfiguration()) != nil {
      device.autoFocusRangeRestriction = .near
      device.unlockForConfiguration()
    }

    if !session.outputs.contains(photoOutput), session.canAddOutput(photoOutput) {
      session.addOutput(photoOutput)
    }
    if !session.outputs.contains(videoOutput), session.canAddOutput(videoOutput) {
      videoOutput.videoSettings = [
        kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarFullRange,
      ]
      videoOutput.alwaysDiscardsLateVideoFrames = true
      videoOutput.setSampleBufferDelegate(frameReader, queue: frameReader.queue)
      session.addOutput(videoOutput)
    }
    for output in [photoOutput, videoOutput] as [AVCaptureOutput] {
      if let connection = output.connection(with: .video), connection.isVideoOrientationSupported {
        connection.videoOrientation = .portrait
      }
    }
    configured = true
  }

  private func reconfigure() {
    sessionQueue.async {
      guard self.configured else { return }
      self.configure()
      self.applyTorch()
    }
  }

  /// Runs on sessionQueue.
  private func applyTorch() {
    guard let device = input?.device, device.hasTorch, session.isRunning else { return }
    guard (try? device.lockForConfiguration()) != nil else { return }
    device.torchMode = torch ? .on : .off
    device.unlockForConfiguration()
  }

  // MARK: Capture

  @objc public func capture() {
    sessionQueue.async {
      guard self.session.isRunning else {
        self.emitError("CAPTURE_FAILED", "The camera is not running.")
        return
      }
      let settings = AVCapturePhotoSettings()
      let capture = PhotoCapture { [weak self] result in
        guard let self else { return }
        self.sessionQueue.async { self.photoCaptures[settings.uniqueID] = nil }
        switch result {
        case .success(let image):
          DispatchQueue.main.async { self.onCaptured?(image) }
        case .failure:
          self.emitError("CAPTURE_FAILED", "The photo could not be taken.")
        }
      }
      self.photoCaptures[settings.uniqueID] = capture
      self.photoOutput.capturePhoto(with: settings, delegate: capture)
    }
  }

  private func emitError(_ code: String, _ message: String) {
    DispatchQueue.main.async { self.onCameraError?(code, message) }
  }
}

// MARK: Live text recognition

/// Reads text or finds faces in live frames. Kept out of the public Swift interface so the
/// Objective-C++ shim does not need AVFoundation's delegate protocols.
private final class FrameTextReader: NSObject, AVCaptureVideoDataOutputSampleBufferDelegate {
  private static let minInterval: CFTimeInterval = 0.15

  let queue = DispatchQueue(label: "tckk.camera.frames")
  /// Called on the main queue. Set once, before the session starts.
  var onText: (([String: Any]) -> Void)?
  var onFaces: (([String: Any]) -> Void)?
  // Only touched on `queue`.
  private var mode = "none"
  private var lastReadAt: CFTimeInterval = 0

  func setMode(_ value: String) {
    queue.async { self.mode = value }
  }

  func captureOutput(
    _ output: AVCaptureOutput,
    didOutput sampleBuffer: CMSampleBuffer,
    from connection: AVCaptureConnection
  ) {
    let now = CACurrentMediaTime()
    let mode = self.mode
    guard
      mode != "none",
      now - lastReadAt >= Self.minInterval,
      let pixelBuffer = CMSampleBufferGetImageBuffer(sampleBuffer)
    else { return }
    lastReadAt = now

    // The connection delivers portrait frames, so the buffer is already upright.
    let handler = VNImageRequestHandler(cvPixelBuffer: pixelBuffer, orientation: .up)
    if mode == "faces" {
      guard let detection = try? TckkFaceDetector.detect(handler) else { return }
      let luma = detection.largest.map { TckkFaceDetector.lumaGrid(pixelBuffer, box: $0) } ?? []
      let event: [String: Any] = [
        "imageWidth": CVPixelBufferGetWidth(pixelBuffer),
        "imageHeight": CVPixelBufferGetHeight(pixelBuffer),
        "faces": detection.faces,
        "primaryLuma": luma,
      ]
      DispatchQueue.main.async { self.onFaces?(event) }
      return
    }
    guard let lines = try? TckkTextRecognizer.recognize(handler) else { return }
    let event: [String: Any] = [
      "imageWidth": CVPixelBufferGetWidth(pixelBuffer),
      "imageHeight": CVPixelBufferGetHeight(pixelBuffer),
      "lines": lines,
      "turkishSupported": TckkTextRecognizer.turkishSupported,
    ]
    DispatchQueue.main.async { self.onText?(event) }
  }
}

/// Receives one photo, saves it upright in the capture folder and reports the result.
private final class PhotoCapture: NSObject, AVCapturePhotoCaptureDelegate {
  private let completion: (Result<[String: Any], Error>) -> Void

  init(completion: @escaping (Result<[String: Any], Error>) -> Void) {
    self.completion = completion
  }

  func photoOutput(
    _ output: AVCapturePhotoOutput,
    didFinishProcessingPhoto photo: AVCapturePhoto,
    error: Error?
  ) {
    do {
      if let error { throw error }
      guard let data = photo.fileDataRepresentation(), let image = UIImage(data: data) else {
        throw TckkCaptures.ImageError()
      }
      completion(.success(try TckkCaptures.save(TckkCaptures.upright(image))))
    } catch {
      completion(.failure(error))
    }
  }
}
