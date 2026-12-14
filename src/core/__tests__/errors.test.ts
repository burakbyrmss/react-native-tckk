import { TckkError, isTckkError } from '../errors';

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
