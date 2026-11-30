# FIRST SERVING 010 — Operator field packet

Parent HUMMUS 009 at 073449ce7482bade24ff9dffec83dbfd40b6c7d1. Source-owned Open Works 001 service card, original inventory implementation and Field Desk remain authoritative for their respective bounded functions. The native internal rehearsal passed on Linux (workflow run 46479580486); no field client, operator host or customer data tested. This packet is reusable and intentionally does not identify a prospective recipient or publish outreach correspondence.

## 1. Preflight at the actual operator computer

Use a complete repository checkout and Node.js 22. Run:
```sh
node --version
node --test labs/open-works-001/inventory.test.mjs
node labs/static-asset-009/replay.mjs
```
Record operating system, Node version, exact checkout commit, exit status and unresolved errors privately. Do not use a real client's directory for preflight. A failed test or unsupported host means HOLD. The original scanner expects canonical ordinary-file directories with no symlink components; it does not claim safety against hostile concurrent writes. No install or deployment performed by this packet.

## 2. First conversation (no files needed)

Ask whether the institution has a small non-sensitive digital collection and wants an independent inventory or comparison with an existing copy. Ask what their existing preservation process already does. Do not imply loss, deficiency or need based on its mission. If their current procedure suffices, stop; do not displace volunteers or existing providers. Ask who is authorized to discuss the work and what procurement or gift rules apply. No promise of payment, free work or acceptance. Contact only through a permitted channel after operator review.

## 3. Private scope worksheet (copy outside repository)

- Operator, institution and authorized representative:
- Need in recipient's own words and requested outcome:
- Participation mode (gift or paid exchange, explicitly chosen):
- Existing process and why this bounded work is wanted:
- Source and optional comparison copy, approved local processing environment:
- Ordinary files only, up to 100 files, 10 MB each, 50 MB aggregate:
- Non-sensitive, trusted, stable owner-prepared copy confirmed:
- Authority, permission, rights, confidentiality and custody:
- Agreed deliverables, exclusions, timing and acceptance criteria:
- Agreed consideration (original $150 fixed-fee hypothesis only; do not assume consent):
- Handoff, retention/deletion, permitted disclosure and responsibility for copies:
- Operator capacity, business/tax/insurance review, and actual costs:
- Approval references and unresolved questions:
Stop before processing if any necessary item is unresolved. Keep this worksheet private. No sensitive or regulated material, live-changing directories, migration, source modification, backup creation, forensic certification or legal opinion in this pilot.

## 4. Execute only after agreement and admission

Run original inventory.mjs scan on the authorized canonical source; optionally compare against the authorized canonical copy. The existing documented commands are in docs/OPEN_WORKS_001.md. Output may include filenames and hashes; keep it within authorized custody, outside scanned folders, with appropriate permissions. Review exit code (0 success, 1 HOLD, 2 comparison difference). A difference is a finding, not necessarily corruption. Record errors, stop when scope is exceeded, never silently skip. No deletion or repair of source.

## 5. Recipient handoff / acceptance

Return restricted manifest, findings and reproducible method; identify whether comparison was performed, all differences/errors, limitations and agreed exceptions. Recipient independently repeats or observes an agreed sample check. Record accepted, partial, unresolved or declined, with recipient evidence and date; do not treat receipt of files as acceptance or fulfillment. A valid discrepancy report can satisfy the scope without claiming that the copies match. No self-issued witness. If paid exchange, use original Field Desk as a bounded review tool only and separately preserve actual agreement, invoice, costs, settlement and reconciliation in authorized records. Gift never becomes a receivable. No new ownership, financial or data publication entitlement.

## 6. Return learning

Return only authorized, minimized pointers to actual outcome, method observations, adverse findings and candidate questions. Review whether actual HARVEST/COMPOST/HUMUS intake is authorized; their present schemas are synthetic, so do not insert actual records into them or label field outcomes synthetic to bypass that limit. Review permission, attribution and retention independently before any reuse. No publication by default, even aggregate counts can be sensitive.

## State

HOLD. All seven HUMMUS field gates remain unresolved until the actual people and environment supply evidence. This is an operator packet, not a new program or approval mechanism. No outreach, client data, price commitment, deployment, financial transaction, or main merge. No new code tests claimed: reuse the existing native rehearsal and execute it on the actual operator's host before admission.
