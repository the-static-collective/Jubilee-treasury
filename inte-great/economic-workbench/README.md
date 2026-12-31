# INTE-GREAT Economic Workbench 001

One local runtime, human browser, CLI and MCP stdio. Synthetic scenarios only. No real financial activity or private personal information. Source cut: Treasury main 66837f2f50f8084ed23f6bb1b0676f696e15e9a2; original workbench commit f15236474a9e8e55c4d34bf404062ee9947b17a7; GRAFT b89f737490cea77869e18b85602b33f06a4e51c9; webZ 3720a970df15e1a955c129c73bbc37cea6685028. Sufficient for local research adapters, not operational economic settlement. No import of unverified historical currency contracts.

## Start
Node 22.16+ and Git. From this directory:
```sh
export ECON_WORKSPACE=/absolute/private/workbench-records
node server.mjs
# open http://127.0.0.1:8765
node cli.mjs tools
node cli.mjs call concord_fixture
node cli.mjs call concord_plan '{}'
node cli.mjs examples
node --test test.mjs
```
PowerShell: use $env:ECON_WORKSPACE='C:\path\to\private-workspace'. Set ECON_GRAFT and ECON_WEBZ to trusted clean full Git checkouts at the exact pins above for external native tools. Missing donors return UNAVAILABLE. No automatic clone or dependency execution from arbitrary locations.

## AI
Configure a local MCP stdio server with command node, args containing the absolute path to mcp.mjs, and environment ECON_WORKSPACE, ECON_GRAFT, ECON_WEBZ. Supports protocol versions 2025-06-18 and 2025-11-25, tools/list and tools/call. No remote MCP deployment or ChatGPT connector registration. CLI accepts JSON, @file or stdin (-). Workflow references use {"$ref":"step/path"} into prior results. Use workbench_catalog and workbench_examples first.

## Workspace
Explicit saves only, immutable content-addressed local JSON files. Hash checks are integrity checks, not signatures or evidence of real-world truth. No encryption, multi-user permissions, deletion, backup guarantee or durable fsync contract. Do not put secrets or actual personal/financial data here. Browser loopback only; local OS users/processes remain trusted. No external network effects from these adapters. Native source checks assume trusted Git and trusted local filesystem; not a sandbox for hostile code.

## Remaining
Visual typed editors, actual plural currency/account adapters, native Full Measure/reLATTE return, cross-organ harvest accounting, encrypted storage, production security, accessibility and browser/device verification. Quiet Ledger remains a separate optional FHE candidate. No promotion.
