# JUBILOCHAIN 001 — The Fallow Web

Dormant domains become voluntary public-benefit gardens. No currency, custody, token, transfer of domain ownership or sale of voting power.

Run with Node.js 22+ (no dependencies):
```sh
node experiments/jubilochain-001/jubilochain.mjs demo /tmp/jubilo-fresh
```
The command exercises 13 assertions, generates four simulated Ed25519 identities and exports a static garden with manifest, ledger and portable public seed. Serve the garden directory using any static HTTP server. DNS TXT proof supports the native resolver; demo uses a deliberately marked mock. An operator must generate and retain a challenge locally, bind it to a key, verify possession of that key, expire it, and consume it once before a real membership decision. DNS is not a membership admission mechanism. No DNS changes or real domains are used by the demo.

## Task world cut
User-approved bounded experiment; parent Treasury main observed at 66837f2f50f8084ed23f6bb1b0676f696e15e9a2; main README blob ca15c126b22584c7e0edd72a3f8e63725d19598a. Front Room orientation: https://app.gitbook.com/s/HILTtUulCBDqDzXXk6RQ/front-room. Treasury owns portable needs, independent mirrors and human admission. This specimen is isolated and does not change that protocol. Field Kit branch and Johnny Appleseed implementation not inspected or imported. Sufficient for independent specimen; integration unresolved. Origin: user reported a small donation and conditional match; no personal donation data on chain, synthetic digests only.

## Boundaries
Static four-operator membership; three distinct signatures per checkpoint; domain count has no weight. With at most one Byzantine signer and honest sign-once journals, conflicting certificates at the same height cannot both obtain quorum. This is a checkpoint certificate experiment, **not** complete distributed consensus: no leader election, view change, network transport, membership rotation or liveness guarantee. Two unavailable operators halt progress. Conflicting proposals may stall even with three online. A single machine runs all simulated operators. Journal assumes a single writer, persistent filesystem, and trusted local operator; rollback, crash durability and key compromise not solved. No global identity or DNS ownership guarantees; resolver trust and expiry/revocation remain field gates. Public event envelopes accept only typed operations and digests, not personal data, but digests can still leak low-entropy information; do not hash sensitive data without an appropriate privacy design. Signed event status is self-report, not external verification. Withdrawal is an event, not erasure or enforced admission state. Public seed restores read-only state from an independently pinned genesis hash, not validator secrets or voting rights. Mirrors can be stale or selectively omit records; no freshness guarantee. Static publishing is not an atomic multi-file snapshot.

## Next gates
1. Run assertions in clean Node runtime and capture result.
2. Bind single-use DNS challenges to operator keys, verify real DNS and revocation; use only explicitly volunteered test domains.
3. Separate processes and storage; implement peer exchange, checkpoint gossip, equivocation evidence, recovery and conflict handling.
4. Run independent host loss, domain expiry, malicious node and cold-seed field trials.
5. Add Treasury adapter that mirrors signed public-safe records without changing owner authority; add opportunity and library views.
6. Threat model, privacy review and human admission before any deployment.

No live service, no verified match, no production security claim. Promotion: none; owner review separate.
