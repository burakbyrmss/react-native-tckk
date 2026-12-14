# MRZ wins for checksummed fields; Visual Zone wins for names; disagreements are flagged, not fixed

When a field appears both in the MRZ and in the Visual Zone, the MRZ value is authoritative for fields with check digits (ID Number, Document Number, date of birth, expiry, sex), and the Visual Zone value is authoritative for names, because the MRZ drops Turkish characters (Ç→C, Ğ→G, İ→I, Ö→O, Ş→S, Ü→U). Names are compared after removing diacritics. A disagreement adds a Consistency Flag to the result. It never silently corrects a value and never fails the Card Scan, so the host app decides its own risk policy.

## Consequences

- On iOS, Apple Vision does not reliably recognise Turkish characters, so names from the Visual Zone may arrive with diacritics stripped and a `diacriticsUnreliable` flag. V1 does not bundle a second OCR engine to fix this.
