import CoreNFC
import Foundation

/// APDU transport to the Chip (docs/adr/0001). Opens an NFC tag reader session, connects to
/// the first ISO 7816 card and moves bytes. It never inspects, logs or keeps APDU contents.
///
/// iOS reports a card as `.iso7816` only if it answers one of the AIDs in the app's
/// `com.apple.developer.nfc.readersession.iso7816.select-identifiers`; otherwise it may
/// arrive as `.miFare`, which can still exchange ISO 7816 APDUs.
@objc(TckkChipImpl)
public final class TckkChipImpl: NSObject {
  public typealias Resolve = (Any?) -> Void
  public typealias Reject = (String, String, Error?) -> Void

  private let queue = DispatchQueue(label: "com.tckk.chip")
  private let reader = ChipReader()

  @objc public func beginSession(
    alertMessage: String,
    resolve: @escaping Resolve,
    reject: @escaping Reject
  ) {
    queue.async { self.reader.begin(alertMessage: alertMessage, queue: self.queue, resolve: resolve, reject: reject) }
  }

  @objc public func transceive(
    commandHex: String,
    resolve: @escaping Resolve,
    reject: @escaping Reject
  ) {
    queue.async { self.reader.transceive(commandHex: commandHex, resolve: resolve, reject: reject) }
  }

  @objc public func endSession(
    errorMessage: String?,
    resolve: @escaping Resolve,
    reject: @escaping Reject
  ) {
    queue.async {
      self.reader.end(errorMessage: errorMessage)
      resolve(nil)
    }
  }
}

/// Owns the NFC session. Every method and delegate callback runs on `queue`.
final class ChipReader: NSObject, NFCTagReaderSessionDelegate {
  private var session: NFCTagReaderSession?
  private var tag: NFCTag?
  private var pendingResolve: TckkChipImpl.Resolve?
  private var pendingReject: TckkChipImpl.Reject?

  func begin(
    alertMessage: String,
    queue: DispatchQueue,
    resolve: @escaping TckkChipImpl.Resolve,
    reject: @escaping TckkChipImpl.Reject
  ) {
    guard NFCTagReaderSession.readingAvailable else {
      reject("NFC_UNAVAILABLE", "This device cannot read NFC cards.", nil)
      return
    }
    guard session == nil else {
      reject("NFC_SESSION_BUSY", "An NFC session is already open.", nil)
      return
    }
    guard let newSession = NFCTagReaderSession(pollingOption: [.iso14443], delegate: self, queue: queue) else {
      reject("NATIVE_FAILURE", "Could not create an NFC session.", nil)
      return
    }
    pendingResolve = resolve
    pendingReject = reject
    session = newSession
    newSession.alertMessage = alertMessage
    newSession.begin()
  }

  func transceive(
    commandHex: String,
    resolve: @escaping TckkChipImpl.Resolve,
    reject: @escaping TckkChipImpl.Reject
  ) {
    guard let tag = tag else {
      reject("NFC_TAG_LOST", "No card is connected.", nil)
      return
    }
    guard let bytes = Data(hexString: commandHex), let apdu = NFCISO7816APDU(data: bytes) else {
      reject("NATIVE_FAILURE", "Invalid command APDU.", nil)
      return
    }
    let completion: (Data, UInt8, UInt8, Error?) -> Void = { data, sw1, sw2, error in
      if let error = error {
        reject("NFC_TAG_LOST", "Communication with the card failed.", error)
        return
      }
      var response = data
      response.append(contentsOf: [sw1, sw2])
      resolve(response.hexString)
    }
    switch tag {
    case let .iso7816(card):
      card.sendCommand(apdu: apdu, completionHandler: completion)
    case let .miFare(card):
      card.sendMiFareISO7816Command(apdu, completionHandler: completion)
    default:
      reject("NFC_UNSUPPORTED_TAG", "The card does not support ISO 7816 commands.", nil)
    }
  }

  func end(errorMessage: String?) {
    rejectPending("CANCELLED", "The NFC session was closed.")
    if let message = errorMessage {
      session?.invalidate(errorMessage: message)
    } else {
      session?.invalidate()
    }
    session = nil
    tag = nil
  }

  private func resolvePending(_ value: Any) {
    pendingResolve?(value)
    pendingResolve = nil
    pendingReject = nil
  }

  private func rejectPending(_ code: String, _ message: String, _ error: Error? = nil) {
    pendingReject?(code, message, error)
    pendingResolve = nil
    pendingReject = nil
  }

  // MARK: NFCTagReaderSessionDelegate

  func tagReaderSessionDidBecomeActive(_ session: NFCTagReaderSession) {}

  func tagReaderSession(_ session: NFCTagReaderSession, didInvalidateWithError error: Error) {
    let code: String
    switch (error as? NFCReaderError)?.code {
    case .readerSessionInvalidationErrorUserCanceled?:
      code = "CANCELLED"
    case .readerSessionInvalidationErrorSessionTimeout?:
      code = "NFC_TIMEOUT"
    default:
      code = "NATIVE_FAILURE"
    }
    rejectPending(code, "The NFC session ended.", error)
    if self.session === session {
      self.session = nil
      tag = nil
    }
  }

  func tagReaderSession(_ session: NFCTagReaderSession, didDetect tags: [NFCTag]) {
    guard let first = tags.first else { return }
    if tags.count > 1 {
      session.alertMessage = "Hold only one card against the phone."
      session.restartPolling()
      return
    }

    let info: [String: Any]
    switch first {
    case let .iso7816(card):
      info = Self.sessionInfo(
        interface: "iso7816",
        historicalBytes: card.historicalBytes,
        initialSelectedAid: card.initialSelectedAID
      )
    case let .miFare(card):
      info = Self.sessionInfo(interface: "miFare", historicalBytes: card.historicalBytes, initialSelectedAid: nil)
    default:
      session.invalidate(errorMessage: "This card is not supported.")
      rejectPending("NFC_UNSUPPORTED_TAG", "The card does not support ISO 7816 commands.")
      return
    }

    session.connect(to: first) { error in
      if let error = error {
        session.invalidate(errorMessage: "The card was moved away.")
        self.rejectPending("NFC_TAG_LOST", "Could not connect to the card.", error)
        return
      }
      self.tag = first
      self.resolvePending(info)
    }
  }

  private static func sessionInfo(
    interface: String,
    historicalBytes: Data?,
    initialSelectedAid: String?
  ) -> [String: Any] {
    return [
      "interface": interface,
      "historicalBytes": historicalBytes?.hexString ?? NSNull(),
      "maxTransceiveLength": NSNull(),
      "extendedLengthSupported": NSNull(),
      "initialSelectedAid": initialSelectedAid ?? NSNull(),
    ]
  }
}

extension Data {
  init?(hexString: String) {
    guard hexString.count % 2 == 0 else { return nil }
    var bytes = [UInt8]()
    bytes.reserveCapacity(hexString.count / 2)
    var index = hexString.startIndex
    while index < hexString.endIndex {
      let next = hexString.index(index, offsetBy: 2)
      guard let byte = UInt8(hexString[index..<next], radix: 16) else { return nil }
      bytes.append(byte)
      index = next
    }
    self.init(bytes)
  }

  var hexString: String {
    map { String(format: "%02X", $0) }.joined()
  }
}
