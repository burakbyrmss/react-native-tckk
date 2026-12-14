#import "TckkChip.h"

#if __has_include("Tckk-Swift.h")
#import "Tckk-Swift.h"
#else
#import <Tckk/Tckk-Swift.h>
#endif

// Thin shim over TckkChipImpl (Swift). See docs/adr/0001 and docs/adr/0002.
@implementation TckkChip {
  TckkChipImpl *_impl;
}

- (instancetype)init
{
  if (self = [super init]) {
    _impl = [TckkChipImpl new];
  }
  return self;
}

- (void)beginSession:(NSString *)alertMessage
             resolve:(RCTPromiseResolveBlock)resolve
              reject:(RCTPromiseRejectBlock)reject
{
  [_impl beginSessionWithAlertMessage:alertMessage resolve:resolve reject:reject];
}

- (void)transceive:(NSString *)commandHex
           resolve:(RCTPromiseResolveBlock)resolve
            reject:(RCTPromiseRejectBlock)reject
{
  [_impl transceiveWithCommandHex:commandHex resolve:resolve reject:reject];
}

- (void)endSession:(NSString *)errorMessage
           resolve:(RCTPromiseResolveBlock)resolve
            reject:(RCTPromiseRejectBlock)reject
{
  [_impl endSessionWithErrorMessage:errorMessage resolve:resolve reject:reject];
}

- (void)invalidate
{
  [_impl endSessionWithErrorMessage:nil
                            resolve:^(id result) {}
                             reject:^(NSString *code, NSString *message, NSError *error) {}];
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeTckkChipSpecJSI>(params);
}

+ (NSString *)moduleName
{
  return @"TckkChip";
}

@end
