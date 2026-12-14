import Vision

/// On-device text recognition with Apple Vision.
enum TckkTextRecognizer {
  /// Whether Vision can read Turkish on this iOS version. When it cannot, Turkish characters
  /// in names may be misread, and JavaScript marks the reading `diacriticsUnreliable`.
  static let turkishSupported: Bool = {
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    let languages = (try? request.supportedRecognitionLanguages()) ?? []
    return languages.contains { $0.lowercased().hasPrefix("tr") }
  }()

  /// Lines with boxes normalized to the upright image, origin top-left.
  static func recognize(_ handler: VNImageRequestHandler) throws -> [[String: Any]] {
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    // Language correction "fixes" MRZ fillers and ID numbers into words.
    request.usesLanguageCorrection = false
    request.recognitionLanguages = turkishSupported ? ["tr-TR", "en-US"] : ["en-US"]
    try handler.perform([request])
    return (request.results ?? []).compactMap { observation in
      guard let candidate = observation.topCandidates(1).first else { return nil }
      let box = observation.boundingBox // normalized, origin bottom-left
      return [
        "text": candidate.string,
        "x": Double(box.minX),
        "y": Double(1 - box.maxY),
        "width": Double(box.width),
        "height": Double(box.height),
      ]
    }
  }
}
