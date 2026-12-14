import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CANDIDATE_APPLICATIONS } from '../knownIdentifiers';

// iOS only reports cards that answer an AID listed in Info.plist, so the lists must match.
it('example Info.plist lists exactly the candidate application AIDs', () => {
  const plist = readFileSync(
    join(__dirname, '../../../../example/ios/TckkExample/Info.plist'),
    'utf8'
  );
  const block = /select-identifiers<\/key>\s*<array>([\s\S]*?)<\/array>/.exec(
    plist
  )?.[1];
  const listed = [...(block ?? '').matchAll(/<string>([0-9A-F]+)<\/string>/g)]
    .map((m) => m[1])
    .sort();
  expect(listed).toEqual(CANDIDATE_APPLICATIONS.map((a) => a.aid).sort());
});
