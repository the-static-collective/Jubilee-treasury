# SHOWROOM 001 — The Offering Library
2026-11-29. Internal review first. All 61 service IDs retained, grouped into five outward-facing houses without changing donor sources. The four source catalog files remain authoritative for scope; showroom-review.json is an additive provisional assessment of one bounded next outcome per service. D1/D2 are not measured hours or delivery guarantees. Evidence grades refer to supporting machinery, not client acceptance. D0 not assigned without verified usable artifact and permissions.

| House | Offerings |
|---|---:|
| Restoration & Memory | 14 |
| Studio & Broadcast | 17 |
| Practical Systems | 10 |
| Learning & Investigation | 8 |
| Commons & Stewardship | 12 |

32 D1, 17 D2, 12 DX, zero D0. A D1 scope may still require an input sample, client consent and a quote; DX means external gate or unknown scope, not a judgment of intrinsic capability. Original eight commercial candidates normalized to exchange mode for this projection only. Primary house is by stable service ID prefix; cross-field Atlas refs remain in source records.

## Open locally
From the repository root, with Node 22+:
```sh
node docs/service-atlas/showroom.mjs internal /tmp/service-atlas-review.html
```
Open the resulting file in a browser. Search by text, house and proximity; each card shows deliverable, inputs, acceptance, exclusions, next gate, evidence grade and mode. No server, login, tracking, network or automatic dispatch. Output is create-only. Review preview is not meant for public hosting.

Public output:
```sh
node docs/service-atlas/showroom.mjs public /tmp/service-atlas-public.html
```
This currently refuses export: 61 HOLD, zero individually approved public cards. Owner/editor must review an exact card, assign APPROVED and supply publicCard with title, summary, inputs, deliverables, acceptance, limitations, reviewedBy and reviewedAt (YYYY-MM-DD). Public projection allowlists seven fields plus ID and house, omits review metadata and internal details; review remains a human process, not cryptographic authorization or content inspection. Do not approve sensitive text. No automatic publication or deploy. Future approved evidence links may be added by separate review, not by copying source locators into descriptions.

## Verified in this pass
Eight isolated JS assertions executed against fetched exact parent catalogs and the same compiler functions written to showroom.mjs: 61 records, no public cards, five houses, missing review rejected, approval without explicit public copy rejected, fictional approved card isolated to allowlisted fields, script-close input escaped, duplicate service rejected. Node checkout and actual browser interaction not yet run; not an accessibility audit. No donor tests rerun.

## Return to DANDELION
D01 Docomomo deadline Dec 1 remains immediate. Six small-fish proposals already drafted; live application state and funding still need verification. Do not require new showroom work before those bids. Use D1 service candidates for bounded paid discovery/repair/extraction/media work and D2 for explicitly agreed experiments, with a measured session receipt. DX resolve access or other dependency first. Gift and cooperative modes do not automatically imply solicitation or sale. Next: owner review of a small public shortlist, actual portfolio playback/restore/sample checks as appropriate, and evidence-safe dispatch.
