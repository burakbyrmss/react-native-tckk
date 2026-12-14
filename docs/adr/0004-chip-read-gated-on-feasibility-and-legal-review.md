---
status: accepted
---

# Chip Read is gated on a feasibility spike and a legal review

No Chip Read code goes beyond a probing spike until two written verdicts exist: (1) a technical one, from probing a real Identity Card on Android and iOS, covering which applications, access-control method, key inputs, files, image format and certificate chain the Chip actually uses; and (2) a legal one covering KVKK and the identity authority's (NVI) terms on third-party chip reading. Passport protocols (BAC/PACE, ICAO LDS) are hypotheses to test, not assumptions. The spike logs only status words and structural metadata, never payload bytes. If either verdict is negative, V1 ships without Chip Read.
