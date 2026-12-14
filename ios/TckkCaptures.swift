import UIKit

/// The SDK's capture folder in the app's temporary directory. Every image the SDK hands out
/// lives here, so `clearCaptures()` can remove all of them; nothing is written anywhere else.
enum TckkCaptures {
  static let maxEdge: CGFloat = 2560

  static var directory: URL {
    FileManager.default.temporaryDirectory.appendingPathComponent("tckk-captures", isDirectory: true)
  }

  struct ImageError: Error {}

  static func load(_ uri: String) throws -> UIImage {
    let url = URL(string: uri).flatMap { $0.isFileURL ? $0 : nil } ?? URL(fileURLWithPath: uri)
    guard let image = UIImage(contentsOfFile: url.path) else { throw ImageError() }
    return upright(image)
  }

  /// Redraws an image upright at scale 1 (one point is one pixel), its long edge at most `maxEdge`.
  static func upright(_ image: UIImage) -> UIImage {
    let size = image.size
    let factor = min(1, maxEdge / max(size.width, size.height))
    let target = CGSize(width: (size.width * factor).rounded(), height: (size.height * factor).rounded())
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    format.opaque = true
    return UIGraphicsImageRenderer(size: target, format: format).image { _ in
      image.draw(in: CGRect(origin: .zero, size: target))
    }
  }

  /// Crops an upright image to a rect normalized to its size.
  static func crop(_ image: UIImage, x: Double, y: Double, width: Double, height: Double) throws -> UIImage {
    guard let cgImage = image.cgImage else { throw ImageError() }
    let w = Double(cgImage.width)
    let h = Double(cgImage.height)
    let rect = CGRect(x: x * w, y: y * h, width: width * w, height: height * h)
      .integral
      .intersection(CGRect(x: 0, y: 0, width: w, height: h))
    guard !rect.isEmpty, let cropped = cgImage.cropping(to: rect) else { throw ImageError() }
    return UIImage(cgImage: cropped)
  }

  static func save(_ image: UIImage) throws -> [String: Any] {
    try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
    let url = directory.appendingPathComponent("\(UUID().uuidString).jpg")
    guard let data = image.jpegData(compressionQuality: 0.92) else { throw ImageError() }
    try data.write(to: url, options: [.atomic, .completeFileProtection])
    return [
      "uri": url.absoluteString,
      "width": Int(image.size.width * image.scale),
      "height": Int(image.size.height * image.scale),
    ]
  }

  static func clear() {
    try? FileManager.default.removeItem(at: directory)
  }
}
