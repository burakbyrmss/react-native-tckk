import CoreGraphics
import CoreVideo
import Vision

/// On-device face detection with Apple Vision, plus the 64 x 64 luma grid of the largest
/// face. Brightness, sharpness and every threshold are computed in TypeScript
/// (src/core/selfie), so both platforms judge a Selfie the same way.
enum TckkFaceDetector {
  static let grid = 64

  struct Detection {
    var faces: [[String: Any]]
    /// The largest face's box in Vision's normalized coordinates (origin bottom-left).
    var largest: CGRect?
  }

  static func detect(_ handler: VNImageRequestHandler) throws -> Detection {
    let rectangles = VNDetectFaceRectanglesRequest()
    // Revision 3 (iOS 15) reports pitch as well as yaw and roll.
    rectangles.revision = VNDetectFaceRectanglesRequestRevision3
    try handler.perform([rectangles])
    let observations = rectangles.results ?? []
    guard !observations.isEmpty else { return Detection(faces: [], largest: nil) }

    let quality = VNDetectFaceCaptureQualityRequest()
    quality.inputFaceObservations = observations
    try? handler.perform([quality])
    // faceCaptureQuality is a Float? in Swift; -1 means "no score".
    let scores: [Double] = (quality.results ?? []).map { observation -> Double in
      guard let score = observation.faceCaptureQuality else { return -1 }
      return Double(score)
    }

    func degrees(_ radians: NSNumber?) -> Double {
      (radians?.doubleValue ?? 0) * 180 / Double.pi
    }
    let faces: [[String: Any]] = observations.enumerated().map { (index, face) -> [String: Any] in
      let box = face.boundingBox
      return [
        "x": Double(box.minX),
        "y": Double(1 - box.maxY),
        "width": Double(box.width),
        "height": Double(box.height),
        "yaw": degrees(face.yaw),
        "pitch": degrees(face.pitch),
        "roll": degrees(face.roll),
        "captureQuality": index < scores.count ? scores[index] : -1.0,
      ]
    }
    let area = { (face: VNFaceObservation) -> CGFloat in face.boundingBox.width * face.boundingBox.height }
    let largest = observations.max { area($0) < area($1) }
    return Detection(faces: faces, largest: largest?.boundingBox)
  }

  /// Samples the luma plane of an upright 4:2:0 camera frame over a Vision box.
  static func lumaGrid(_ pixelBuffer: CVPixelBuffer, box: CGRect) -> [Int] {
    CVPixelBufferLockBaseAddress(pixelBuffer, .readOnly)
    defer { CVPixelBufferUnlockBaseAddress(pixelBuffer, .readOnly) }
    guard let base = CVPixelBufferGetBaseAddressOfPlane(pixelBuffer, 0) else { return [] }
    let width = CVPixelBufferGetWidthOfPlane(pixelBuffer, 0)
    let height = CVPixelBufferGetHeightOfPlane(pixelBuffer, 0)
    let stride = CVPixelBufferGetBytesPerRowOfPlane(pixelBuffer, 0)
    let bytes = base.assumingMemoryBound(to: UInt8.self)
    return sample(box: box, width: width, height: height) { x, y in Int(bytes[y * stride + x]) }
  }

  /// Draws a Vision box of an upright image into a GRID x GRID grayscale bitmap.
  static func lumaGrid(_ image: CGImage, box: CGRect) -> [Int] {
    let w = CGFloat(image.width)
    let h = CGFloat(image.height)
    let crop = CGRect(x: box.minX * w, y: (1 - box.maxY) * h, width: box.width * w, height: box.height * h)
      .integral
      .intersection(CGRect(x: 0, y: 0, width: w, height: h))
    guard !crop.isEmpty, let face = image.cropping(to: crop) else { return [] }
    var pixels = [UInt8](repeating: 0, count: grid * grid)
    let drawn = pixels.withUnsafeMutableBytes { raw -> Bool in
      guard let context = CGContext(
        data: raw.baseAddress,
        width: grid,
        height: grid,
        bitsPerComponent: 8,
        bytesPerRow: grid,
        space: CGColorSpaceCreateDeviceGray(),
        bitmapInfo: CGImageAlphaInfo.none.rawValue
      ) else { return false }
      context.interpolationQuality = .none
      context.draw(face, in: CGRect(x: 0, y: 0, width: grid, height: grid))
      return true
    }
    return drawn ? pixels.map(Int.init) : []
  }

  /// Nearest-neighbour sampling of a GRID x GRID grid over a Vision box (origin bottom-left).
  private static func sample(box: CGRect, width: Int, height: Int, luma: (Int, Int) -> Int) -> [Int] {
    let left = box.minX * CGFloat(width)
    let top = (1 - box.maxY) * CGFloat(height)
    let boxWidth = box.width * CGFloat(width)
    let boxHeight = box.height * CGFloat(height)
    guard boxWidth > 0, boxHeight > 0 else { return [] }
    var result = [Int](repeating: 0, count: grid * grid)
    for gy in 0..<grid {
      let y = min(max(Int(top + (CGFloat(gy) + 0.5) * boxHeight / CGFloat(grid)), 0), height - 1)
      for gx in 0..<grid {
        let x = min(max(Int(left + (CGFloat(gx) + 0.5) * boxWidth / CGFloat(grid)), 0), width - 1)
        result[gy * grid + gx] = luma(x, y)
      }
    }
    return result
  }
}
