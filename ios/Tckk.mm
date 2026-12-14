#import "Tckk.h"

// Generated Swift interface; the path differs between static-library and framework builds.
#if __has_include("Tckk-Swift.h")
#import "Tckk-Swift.h"
#else
#import <Tckk/Tckk-Swift.h>
#endif

// Thin shim: Codegen's protocol must be implemented in Objective-C++,
// so every method only forwards to TckkImpl (Swift). See docs/adr/0002.
@implementation Tckk {
  TckkImpl *_impl;
}

- (instancetype)init
{
  if (self = [super init]) {
    _impl = [TckkImpl new];
  }
  return self;
}

- (void)getDeviceCapabilities:(RCTPromiseResolveBlock)resolve
                       reject:(RCTPromiseRejectBlock)reject
{
  resolve([_impl deviceCapabilities]);
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeTckkSpecJSI>(params);
}

+ (NSString *)moduleName
{
  return @"Tckk";
}

@end
