#import "TckkCameraView.h"

#import <react/renderer/components/TckkSpec/ComponentDescriptors.h>
#import <react/renderer/components/TckkSpec/EventEmitters.h>
#import <react/renderer/components/TckkSpec/Props.h>
#import <react/renderer/components/TckkSpec/RCTComponentViewHelpers.h>

// Generated Swift interface; the path differs between static-library and framework builds.
#if __has_include("Tckk-Swift.h")
#import "Tckk-Swift.h"
#else
#import <Tckk/Tckk-Swift.h>
#endif

using namespace facebook::react;

@interface TckkCameraView () <RCTTckkCameraViewViewProtocol>
@end

// Thin Fabric shim: props, commands and events are forwarded to TckkCameraPreview (Swift).
// See docs/adr/0002.
@implementation TckkCameraView {
  TckkCameraPreview *_camera;
}

+ (ComponentDescriptorProvider)componentDescriptorProvider
{
  return concreteComponentDescriptorProvider<TckkCameraViewComponentDescriptor>();
}

- (instancetype)initWithFrame:(CGRect)frame
{
  if (self = [super initWithFrame:frame]) {
    static const auto defaultProps = std::make_shared<const TckkCameraViewProps>();
    _props = defaultProps;

    _camera = [[TckkCameraPreview alloc] initWithFrame:self.bounds];
    __weak TckkCameraView *weakSelf = self;
    _camera.onTextRecognized = ^(NSDictionary<NSString *, id> *event) {
      [weakSelf emitTextRecognized:event];
    };
    _camera.onFacesDetected = ^(NSDictionary<NSString *, id> *event) {
      [weakSelf emitFacesDetected:event];
    };
    _camera.onCaptured = ^(NSDictionary<NSString *, id> *event) {
      [weakSelf emitCaptured:event];
    };
    _camera.onCameraError = ^(NSString *code, NSString *message) {
      [weakSelf emitCameraErrorWithCode:code message:message];
    };
    self.contentView = _camera;
  }
  return self;
}

- (void)updateProps:(Props::Shared const &)props oldProps:(Props::Shared const &)oldProps
{
  const auto &newProps = *std::static_pointer_cast<TckkCameraViewProps const>(props);
  _camera.active = newProps.active;
  _camera.facingFront = newProps.facing == TckkCameraViewFacing::Front;
  switch (newProps.analyzer) {
    case TckkCameraViewAnalyzer::Text:
      _camera.analyzer = @"text";
      break;
    case TckkCameraViewAnalyzer::Faces:
      _camera.analyzer = @"faces";
      break;
    case TckkCameraViewAnalyzer::None:
      _camera.analyzer = @"none";
      break;
  }
  _camera.torch = newProps.torch;
  [super updateProps:props oldProps:oldProps];
}

- (void)handleCommand:(const NSString *)commandName args:(const NSArray *)args
{
  RCTTckkCameraViewHandleCommand(self, commandName, args);
}

- (void)capture
{
  [_camera capture];
}

#pragma mark - Events

- (std::shared_ptr<const TckkCameraViewEventEmitter>)emitter
{
  return std::static_pointer_cast<const TckkCameraViewEventEmitter>(_eventEmitter);
}

static std::string toStdString(id value)
{
  return [value isKindOfClass:[NSString class]] ? std::string([(NSString *)value UTF8String]) : std::string();
}

- (void)emitTextRecognized:(NSDictionary<NSString *, id> *)event
{
  auto emitter = [self emitter];
  if (!emitter) {
    return;
  }
  TckkCameraViewEventEmitter::OnTextRecognized payload;
  payload.imageWidth = [event[@"imageWidth"] intValue];
  payload.imageHeight = [event[@"imageHeight"] intValue];
  payload.turkishSupported = [event[@"turkishSupported"] boolValue];
  for (NSDictionary<NSString *, id> *line in event[@"lines"]) {
    payload.lines.push_back({
        toStdString(line[@"text"]),
        [line[@"x"] doubleValue],
        [line[@"y"] doubleValue],
        [line[@"width"] doubleValue],
        [line[@"height"] doubleValue],
    });
  }
  emitter->onTextRecognized(payload);
}

- (void)emitFacesDetected:(NSDictionary<NSString *, id> *)event
{
  auto emitter = [self emitter];
  if (!emitter) {
    return;
  }
  TckkCameraViewEventEmitter::OnFacesDetected payload;
  payload.imageWidth = [event[@"imageWidth"] intValue];
  payload.imageHeight = [event[@"imageHeight"] intValue];
  for (NSDictionary<NSString *, id> *face in event[@"faces"]) {
    payload.faces.push_back({
        [face[@"x"] doubleValue],
        [face[@"y"] doubleValue],
        [face[@"width"] doubleValue],
        [face[@"height"] doubleValue],
        [face[@"yaw"] doubleValue],
        [face[@"pitch"] doubleValue],
        [face[@"roll"] doubleValue],
        [face[@"captureQuality"] doubleValue],
    });
  }
  for (NSNumber *value in event[@"primaryLuma"]) {
    payload.primaryLuma.push_back([value intValue]);
  }
  emitter->onFacesDetected(payload);
}

- (void)emitCaptured:(NSDictionary<NSString *, id> *)event
{
  auto emitter = [self emitter];
  if (!emitter) {
    return;
  }
  emitter->onCaptured({
      toStdString(event[@"uri"]),
      [event[@"width"] intValue],
      [event[@"height"] intValue],
  });
}

- (void)emitCameraErrorWithCode:(NSString *)code message:(NSString *)message
{
  auto emitter = [self emitter];
  if (!emitter) {
    return;
  }
  emitter->onCameraError({toStdString(code), toStdString(message)});
}

@end
