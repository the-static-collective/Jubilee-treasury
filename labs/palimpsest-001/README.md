# PALIMPSEST-001 — institutional continuity pressure specimen

Status: experimental, independent reference model. No client material, private donor records, external services, network, production change, or actual cross-repository integration.

## Run

`node labs/palimpsest-001/reference.mjs`

The specimen uses six fictional records and four typed relationships: competing handwritten readings represented as text, separate editions, a photo metadata placeholder, an oral history transcript placeholder, a restricted ledger and a missing-page marker. There are no actual images, audio, scans or legacy database files yet.

The exact same specimen function was executed in an isolated JavaScript runtime during construction. Nine Boolean checks passed: record completeness, exact structured round-trip, target-query parity, public projection boundary, provenance pointer parity, deliberately induced loss detection, deliberately induced restricted projection leak detection, duplicate rejection, and dangling-edge rejection. Node invocation and repository CI have not been independently run at this point. This checks only the fixture and the implementation's own expectations, not real-world security or archival fidelity.

## Next acceptance stages

| Stage | Required evidence | Status |
|---|---|---|
| Physical acquisition | Rights-cleared material, capture specification, source/master files, checksums, quality inspection | HOLD |
| Custody | Isolated reusable acquisition software with byte hashes, verification and source receipts; no transfer of restricted donor material | HOLD |
| Evidence | ALEX.2 owner-reviewed adapter for readings, unresolved relations and target-relative query tests | HOLD |
| Search | Local permission-aware indexing and source-locus retrieval through an owner-approved memory adapter | HOLD |
| Migration | Actual legacy SQLite/CSV and modern destination, independently derived queries, loss report, rollback/recovery | HOLD |
| Publication | Access-control tests against direct URLs, search, exports, caches and logs; authorized operator review | HOLD |
| Standards | Select one target standard per institutional need: MARC21, Dublin Core, EAD or IIIF, as applicable; validate export/import | HOLD |
| Field proof | Authorized sample, acceptance criteria, operator handoff, restoration drill, independent recipient confirmation | HOLD |

Start with a public-domain or purpose-made miniature collection; add real physical scans and audio only after rights and handling are established. Record observed fact, reading, inference, normalization, and publication separately. Do not turn missing pages into invented records or ambiguous relations into asserted facts. Hashes detect byte changes; they do not establish authorship or truth. A migration can preserve record counts while losing semantic operations.

The Atlas owns discovery and readiness, not archival source authority. Each adapter must be developed and reviewed in its owning project before use. No donor code copied into this reference model, no automatic canonical promotion, no contract offer made.
