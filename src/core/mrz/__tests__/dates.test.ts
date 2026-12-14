import { parseMrzDate } from '../dates';

const NOW = new Date(Date.UTC(2026, 11, 14));

describe('parseMrzDate', () => {
  it.each([
    ['900101', 'birth', '1990-01-01'],
    ['260101', 'birth', '2026-01-01'],
    ['270101', 'birth', '1927-01-01'],
    ['000229', 'birth', '2000-02-29'],
    ['330101', 'expiry', '2033-01-01'],
    ['990101', 'expiry', '2099-01-01'],
  ] as const)('%s as %s date -> %s', (yymmdd, kind, iso) => {
    expect(parseMrzDate(yymmdd, kind, NOW)).toBe(iso);
  });

  it.each(['010229', '901301', '900100', '900132', '9001', '90O101', ''])(
    'rejects %p',
    (yymmdd) => {
      expect(parseMrzDate(yymmdd, 'birth', NOW)).toBeNull();
    }
  );
});
