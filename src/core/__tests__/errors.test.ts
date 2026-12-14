import { TckkError, fromNativeError, isTckkError } from '../errors';

describe('fromNativeError', () => {
  it('keeps a known native code and the original error as cause', () => {
    const native = Object.assign(new Error('tag lost'), {
      code: 'NFC_TAG_LOST',
    });
    const error = fromNativeError(native, 'Communication failed.');
    expect(error.code).toBe('NFC_TAG_LOST');
    expect(error.message).toBe('Communication failed.');
    expect(error.cause).toBe(native);
  });

  it.each([
    ['an unknown code', { code: 'E_SOMETHING' }],
    ['no code', new Error('x')],
    ['a non-object', 'boom'],
    ['null', null],
  ])('maps %s to NATIVE_FAILURE', (_, native) => {
    expect(fromNativeError(native, 'x').code).toBe('NATIVE_FAILURE');
  });
});

describe('TckkError', () => {
  it('carries a typed code and keeps the cause', () => {
    const cause = new Error('native');
    const error = new TckkError('NATIVE_FAILURE', 'Something failed.', {
      cause,
    });

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('TckkError');
    expect(error.code).toBe('NATIVE_FAILURE');
    expect(error.cause).toBe(cause);
  });

  it('is recognised by isTckkError and nothing else is', () => {
    expect(isTckkError(new TckkError('UNSUPPORTED_PLATFORM', 'x'))).toBe(true);
    expect(isTckkError(new Error('x'))).toBe(false);
    expect(isTckkError({ code: 'NATIVE_FAILURE' })).toBe(false);
  });
});
