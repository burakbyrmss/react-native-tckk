import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { validateIdNumber } from '../core/idNumber';
import allowlist from '../__fixtures__/synthetic-id-numbers.json';

/**
 * Fixture policy: test and fixture files may only contain synthetic identity data.
 * Any checksum-valid ID Number in them must be listed in synthetic-id-numbers.json.
 */
const ROOT = join(__dirname, '..', '..');
const SCANNED_DIRS = ['src', 'example/src'];
const IS_TEST_FILE = /(__tests__|__fixtures__)[\\/]|\.test\.tsx?$/;
const ALLOWLIST_FILE = /synthetic-id-numbers\.json$/;

function walk(dir: string): string[] {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }
  return entries.flatMap((name) => {
    const path = join(dir, name);
    if (name === 'node_modules') return [];
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

describe('fixture policy', () => {
  const files = SCANNED_DIRS.flatMap((dir) => walk(join(ROOT, dir)))
    .map((path) => relative(ROOT, path))
    .filter((path) => IS_TEST_FILE.test(path) && !ALLOWLIST_FILE.test(path));

  it('scans at least one file', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it('contains no checksum-valid ID Number outside the allowlist', () => {
    const allowed = new Set(allowlist.allowed);
    const violations = files.flatMap((path) => {
      const text = readFileSync(join(ROOT, path), 'utf8');
      return [...text.matchAll(/(?<![0-9])[0-9]{11}(?![0-9])/g)]
        .map((match) => match[0])
        .filter((id) => validateIdNumber(id) && !allowed.has(id))
        .map(() => path); // never print the number itself
    });
    expect(violations).toEqual([]);
  });
});
