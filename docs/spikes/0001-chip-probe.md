# Spike 0001: What does the Identity Card's Chip expose?

Status: **phase 1 ready to run** (probe built, no card results yet).
Gate: [ADR 0004](../adr/0004-chip-read-gated-on-feasibility-and-legal-review.md). Chip Read work stays blocked until this spike and the legal review both have written verdicts.

## Rules

- Passport protocols (ICAO 9303, BAC, PACE) are hypotheses to test, not assumptions.
- Only the card owner probes their own card.
- The probe never authenticates and never reads personal files. The report holds only status words, response lengths, application identifiers (AIDs) and security protocol identifiers (OIDs), so it is safe to share. No response bytes are recorded. Unit tests enforce this against a simulated chip.

## Phase 1: unauthenticated discovery

### What the probe does

1. `SELECT` the master file, then read `EF.DIR` (2F00), which lists the card's applications. Both transparent and record-based files are handled.
2. Read `EF.CardAccess` (011C), which advertises PACE and Chip Authentication parameters on cards that support them.
3. Check `EF.ATR/INFO` (2F01), recording its length only.
4. `SELECT` each candidate application, plus any listed in `EF.DIR`:

   | AID | Hypothesis |
   | --- | --- |
   | `A0000002471001` | ICAO 9303 eMRTD (LDS1) |
   | `A0000002472001` | ICAO 9303 LDS2 travel records |
   | `E80704007F00070302` | BSI TR-03110 eID |
   | `A000000167455349474E` | CEN 14890 / BSI eSign |
   | `A000000063504B43532D3135` | PKCS#15 |
   | `E828BD080F` | ISO/IEC 7816-15 CIA |

5. If the ICAO application is selectable, try reading the `EF.COM` header without authenticating. A `6982` response means access control is enforced. The probe also checks whether `GET CHALLENGE` works, which BAC needs.

### How to run it

The example app's **Chip probe** section runs it. Tap **Run chip probe**, hold the card flat against the back of the phone until the report appears, then **Share report**.

The example is an Expo app; install it as a development build. No Mac or local Android SDK is needed: EAS builds both in the cloud (see [CONTRIBUTING](../../CONTRIBUTING.md#building-the-example-with-eas)).

- **Android:** `eas build --profile development --platform android`, install the APK, switch NFC on.
- **iOS (iPhone 7 or newer):** `eas build --profile development --platform ios`. The NFC Tag Reading capability needs a paid Apple Developer Program membership, and the iPhone must be registered with `eas device:create` first.
- Then start the bundler with `yarn example start` and open the app on the phone.
- On iOS a card only shows up if it answers one of the AIDs above. If the iPhone never detects the card while Android does, that is itself a finding: the Chip has none of these applications. In that case add any AIDs that Android finds in `EF.DIR` to `CANDIDATE_APPLICATIONS` in `src/chip/probe/knownIdentifiers.ts` and to `DEFAULT_AIDS` in `plugin/withTckk.js` (or pass them to the plugin as `additionalAids`), then rebuild.

Run it **3 times per phone** and keep all reports.

### Check by eye (no data leaves your hands)

**A-MRZ-1.** On the Back Side, compare line 1 of the MRZ with the Front Side. Do the 11 characters right after the document number's check digit (positions 16–26) equal your ID Number? Answer yes or no only. `parseMrz` assumes yes.

## Assumptions and how phase 1 answers them

| # | Assumption | Answered by | Result |
| --- | --- | --- | --- |
| 1 | The Chip has an ICAO 9303 LDS1 application | `applications[ICAO].selectable` | **Yes.** `A0000002471001` selects with 9000; iOS also selected it first. |
| 2 | Access control method: BAC, PACE, other or none | `cardAccess` (PACE info present?), `icao.efComReadSw`, `icao.getChallengeSw` | **Points to BAC.** No EF.CardAccess (6A82), so no PACE parameters are advertised; reading EF.COM is refused with 6982 (access control required); GET CHALLENGE returns 8 bytes, the BAC challenge size. Not proven until a BAC handshake succeeds (phase 2). |
| 3 | The key comes from the MRZ (or a CAN or PIN) | Phase 2; phase 1 only narrows it | Likely the MRZ (BAC derives its key from document number, birth date and expiry). Phase 2. |
| 4 | Which data groups exist, and their access conditions | Phase 2 (EF.COM needs access first) | — |
| 5 | Chip Portrait encoding (JPEG / JPEG2000) | Phase 2 | — |
| 6 | Offline Passive Authentication is possible (CSCA available) | Desk research + phase 2 (EF.SOD) | — |
| 7 | Chip / Active Authentication support | `cardAccess` (CA info), EF.DG14/15 in phase 2 | — |
| 8 | Extended-length APDUs, transceive limits | `session.extendedLengthSupported`, `maxTransceiveLength` (Android) | **Extended length supported**; max transceive 65279 bytes (Android). iOS does not report these. |
| 9 | Behaviour differs across card batches | Compare reports from different cards, if available | — |
| 10 | Other applications (eSign, PKI) exist and stay out of scope | `efDirApplications`, `applications` | No EF.DIR, and none of the other candidate AIDs select. Other applications, if any, are not discoverable this way. |
| 11 | iOS accepts the AIDs | iOS report `session.initialSelectedAid` | **Yes.** The session opened on `A0000002471001`. |
| A-MRZ-1 | The ID Number sits at MRZ line 1, positions 16–26 | Check by eye | **Yes**, shown by a real Card Scan: the MRZ was valid (which includes the ID Number checksum at those positions) and matched the Front Side with no Consistency Flag. |

## Phase 1 results

One iPhone 13 run and one Android run on the same real Identity Card, 2026-12-14; both gave the same status words. Still wanted: repeat runs, and a second card if one is available (assumption 9).

- The card answers as an ICAO 9303 eMRTD (passport-style LDS1 application), not as a BSI TR-03110 eID.
- Everything points to BAC rather than PACE, but that is still an inference until phase 2.

## Phase 2: authenticated access (not started)

Design this once phase 1 results are in. If the evidence points to BAC or PACE with an MRZ-derived key, phase 2 implements just enough of that protocol in TypeScript (ADR 0001) to read `EF.COM` and `EF.SOD`. It reports only which files exist and how they are encoded, still with no personal data in the report.

## Legal review (owner: you)

Open questions for KVKK and the identity authority's (NVI) terms:

- May a third-party app read the Chip of a card with the holder's consent?
- Are there rules on keeping or transmitting the data read? The SDK keeps everything on the device.
- Does publishing an open-source reader have any implications?

## Verdict

_To be written after phase 1, phase 2 and the legal review._
