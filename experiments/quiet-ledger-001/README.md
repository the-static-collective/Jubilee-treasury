# Quiet Ledger 001 — isolated candidate

Task world cut: Treasury main 66837f2f50f8084ed23f6bb1b0676f696e15e9a2; README blob ca15c126b22584c7e0edd72a3f8e63725d19598a; JUBILOCHAIN README blob 1faa2df9f41f445b428f1109e38204adfe0b8fa8. Sufficient for a separate test-credit candidate, unresolved for live integration. No other branches imported. Main explicitly refuses settlement; this experiment does not alter that rule. No real payments, deposits, assets, redemption or wallet connections.

## Run
Node 22+, npm install, npm run compile, npm test. Dependency pins and Zama BSC configuration are candidates pending compilation against actual upstream. The Node tests are a plaintext reference oracle, not cryptographic validation. No deployment script or credentials included.

## Acceptance
Fixed 1000 test credits, no mint after genesis. Steward separately witnesses opaque random receipts and grants/revokes spend permission. Participant can decrypt own current balance only through Zama ACL. Historical disclosed values cannot be revoked. Sender/recipient, permissions, receipt IDs, transaction timing and gas are public. A transfer attempt event is not settlement proof; insufficient funds moves encrypted zero. Do not put personal data or real contribution IDs on chain.

## Next gates
1. Resolve SDK and config against official BSC testnet template; pin lockfile; compile.
2. Hardhat FHE mock tests: owner decrypt, unauthorized decrypt refusal, wrong proof, wrong contract/user proof, zero/overspend, transfer conservation, revocation and replay semantics.
3. Test metadata leakage and ACL history. Check Zama network configuration and actual BSC testnet operation with disposable identities only after explicit deployment authorization.
4. Client: connect disposable test wallet, encrypt inputs locally, request user decryption, display attempts separately from verified effects; no mainnet or real funds. Demo with synthetic actors.
5. Confirm current official contest rules, US eligibility, deadline and preexisting code policy before submission. No registration/submission here.
6. Production use is excluded. Separate security, governance and compliance reviews required.

Sources: https://github.com/the-static-collective/Jubilee-treasury/blob/66837f2f50f8084ed23f6bb1b0676f696e15e9a2/README.md ; https://docs.zama.org/ ; https://github.com/zama-ai/fhevm-hardhat-template ; https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon .

Promotion: none. Contract compile and FHE behavior unverified until CI receipts. No claim of hackathon qualification.
