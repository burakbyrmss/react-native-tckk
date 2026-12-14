# Own Fabric camera component instead of VisionCamera

The SDK ships its own Fabric camera view (CameraX on Android, AVFoundation on iOS), used both by the Card Scan and the Selfie capture. It also exposes `analyzeImage(uri)` for hosts that already have a camera. We rejected a VisionCamera frame-processor plugin because it would make a large third-party native dependency (and its New Architecture and version compatibility) a requirement for every consumer, and we rejected an images-only API because guided capture is the core of the user experience.
