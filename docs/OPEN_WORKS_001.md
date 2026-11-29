# OPEN WORKS 001 — Document Continuity / field service card
2026-11-29. Candidate paid service, not an accepted engagement. Parent OPEN_RECIPE_001/002; FOURFOLD Field Atlas 002E and GOLD VEINS 001 integrated in PR #71. Scope chosen to minimize startup cost and avoid unsupported migration or archival claims.

## The public offer (proposed; owner approval and readiness required before sending)
Do you have a small collection of digital documents that needs to be inventoried, checked against a second copy, and handed back in a portable form? We offer a bounded, local-first document continuity check. You retain the files, the report, and the method for independently repeating the check. No ongoing subscription or exclusive rights required.

## Pilot package and proposed price
$150 fixed fee for one authorized, stable, local flat directory (up to 100 ordinary files, 10 MB each, 50 MB aggregate) and, if supplied, one corresponding destination directory within the same limits. One short intake, one inventory and comparison, one plain-language findings report, one handoff session (up to 30 minutes). Target total labor up to 3 hours. Quoted and accepted before work; no auto-billing. Proposed price is a hypothesis, not market evidence. Additional work requires a separate agreed scope. If scope cannot be met, stop and re-quote or decline. No price claim on larger migration services.
Illustrative labor allocation $30/hour x 3 hours = $90; $10 other direct expense allowance; $50 contribution before overhead, taxes, insurance and unpaid business development. No actual sale, expense or revenue. Avoid discounts or reserve promises without explicit agreement.

## Admission
Responsible institution names authorized operator, source and destination, permitted processing location, retention and return/deletion instructions. Confirm lawful authority, privacy, security, business/insurance/tax readiness, producer and customer agreement. Client-sensitive data stays local under approved custody; no public uploads, remote services, credentials or raw records in Atlas. No regulated/sensitive material in initial pilot; use a non-sensitive sample. Reject live-changing, untrusted or shared writable directories, path/link anomalies, and unsupported filesystem hosts. Obtain a quiescent owner-prepared copy. No source editing, deletion, scanning unrelated directories, OCR, migration, backup creation, forensic custody certification or legal advice. No actual data handling authorized by this document.

## Method (open recipe)
1. Ask the client to prepare a stable, bounded, non-sensitive folder and optional comparison copy. Confirm written scope.
2. Run local tool; review counts and every error. Do not silently skip entries. Save restricted output outside inspected directories only with consent and appropriate permissions.
3. Compare two directories, review missing/added/changed entries, and distinguish hash equality from semantic correctness, authorship, completeness, safety or authenticity.
4. Deliver restricted JSON and findings privately to the client, plus the repeatable method and applicable rights-cleared code under approved permissions. Do not claim license clearance solely from repo visibility. Explain limits. Client independently repeats or observes a sample check.
5. Agree corrections, acceptance and payment status. Record only authorized, minimized commercial evidence. Aggregate summary still requires owner review; even counts can be sensitive. No automatic public projection.
6. Reconcile actual costs, payment and agreed reserve allocation separately; no automated debt, credit, collateral or capitalization.

## Tool and native execution
Node.js 22.16.0 Linux; no dependencies. Local source: labs/open-works-001/inventory.mjs and inventory.test.mjs.
Commands from repo root:
- node --test labs/open-works-001/inventory.test.mjs
- node labs/open-works-001/inventory.mjs scan /canonical/authorized/source
- node labs/open-works-001/inventory.mjs compare /canonical/authorized/source /canonical/authorized/copy
- node labs/open-works-001/inventory.mjs summary /canonical/authorized/source
Exit 0 success, 1 HOLD, 2 comparison difference. Shell output may contain restricted names or paths; keep it private. Do not redirect outputs into source folders. 
Native temporary-file test passed (one test suite case with multiple assertions): known SHA-256, repeat scan, copy equality, same-length modification, missing/additional file, summary omission of names/hash, symbolic/hard link, nested directory, oversized file and duplicate manifest rejection. Test used synthetic contents only. Not tested on Windows/macOS, hostile concurrent replacement, network filesystems, non-UTF-8 filenames, production data or repo CI. This tool is not a sandbox and does not guarantee snapshot consistency or defeat a hostile writer; use a trusted, quiescent local folder. Summary is not anonymization. No recursive inventory or destination copy.

## Reuse and non-duplication
Existing PALIMPSEST 001 preserves synthetic record semantics; this is a narrower actual file-byte check, not a replacement. V01 ALEX.2 Bookroom, V04 lemonPRESS, V02 static-workbench remain independent future adapters with their own rights and acceptance gates. No donor code imported, no integration claimed. See docs/roadmap/fourfold-gold-veins-001.md and labs/palimpsest-001/README.md.
 
## Field acceptance and economics
Acceptance: agreed folder limits; reviewed restricted inventory; comparison and explicit discrepancy list if second folder supplied; reproducible commands; returned report; documented customer acceptance or unresolved issue. Paid status requires actual payment evidence. 
Test ten matched eligible offers at the same price and scope: five conventional service descriptions and five emphasizing open method. Method remains available to all; avoid deceptive assignment. Record accept/decline/no response, completed/paid, actual hours/cost, optional feedback. Three paid fulfilled orders, positive contribution after direct costs and one positive voluntary openness response are a signal to continue, not proof of causality. Stop for safety/authority concern or infeasible cost. No customer identified or contacted by this card.

## Private evidence packet template
Engagement ID; consenting producer; authorized customer representative; scope and permission record; offer and acceptance dates; restricted manifest refs; acceptance disposition and exceptions; actual invoice/payment dates and amounts; direct hours and costs; reconciliation; approved public summary if any. No private details in public repository. Customer handoff copy separate from commercial records. CAPITAL HOLD pending independent financial review.
