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

- (void)recognizeText:(NSString *)uri
              resolve:(RCTPromiseResolveBlock)resolve
               reject:(RCTPromiseRejectBlock)reject
{
  [_impl recognizeText:uri
               resolve:resolve
                reject:^(NSString *code, NSString *message) {
                  reject(code, message, nil);
                }];
}

- (void)detectFaces:(NSString *)uri
            resolve:(RCTPromiseResolveBlock)resolve
             reject:(RCTPromiseRejectBlock)reject
{
  [_impl detectFaces:uri
             resolve:resolve
              reject:^(NSString *code, NSString *message) {
                reject(code, message, nil);
              }];
}

- (void)cropImage:(NSString *)uri
             rect:(JS::NativeTckk::NativeRect &)rect
          resolve:(RCTPromiseResolveBlock)resolve
           reject:(RCTPromiseRejectBlock)reject
{
  [_impl cropImage:uri
                 x:rect.x()
                 y:rect.y()
             width:rect.width()
            height:rect.height()
           resolve:resolve
            reject:^(NSString *code, NSString *message) {
              reject(code, message, nil);
            }];
}

- (void)clearCaptures:(RCTPromiseResolveBlock)resolve
               reject:(RCTPromiseRejectBlock)reject
{
  [_impl clearCaptures:resolve];
}

- (void)getCameraPermission:(RCTPromiseResolveBlock)resolve
                     reject:(RCTPromiseRejectBlock)reject
{
  resolve([_impl cameraPermission]);
}

- (void)requestCameraPermission:(RCTPromiseResolveBlock)resolve
                         reject:(RCTPromiseRejectBlock)reject
{
  [_impl requestCameraPermission:resolve];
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
