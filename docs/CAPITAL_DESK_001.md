# CAPITAL DESK 001 — Capacity without enclosure
2026-11-29. Illustrative scenario workbench, not underwriting, accounting, a valuation or financing advice. Parent OPEN_RECIPE_002, OPEN_WORKS_001, FIELD_DESK_001, COMMONS_PORTFOLIO_001. No real financial data, personal records, loan application, pledge, legal entity formation or external action.

## Open and reproduce
Clone repo and open labs/capital-desk-001/index.html in a current browser. Edit synthetic JSON in integer USD cents and compare monthly scenarios. No network requests, accounts, automatic persistence or external submissions. Reload resets sample. Run capitalTest() in browser console. Exact function bodies passed 18 isolated JS checks before serialization; browser DOM and repository CI not tested. First run correctly stopped on an erroneous expected fixture total ($650 instead of $600); corrected expectation, not economic formula, and reran. No actual finances were accessed.

## Three distinct evidence planes
Commons: freely shared rights-cleared work; contribution evidence and public benefit; no pledge or monetary inference.
Capacity: equipment and demonstrated labor/service capabilities, bounded replacement cost memo (never market value or collateral), independently inspected source references. Commons Portfolio stays source-owned.
Commercial/financial: actual signed agreements, invoices, accepted delivery, settlement, reconciled costs, liabilities and unrestricted liquidity. Field Desk is an operator-entered claims journal, not proof; no automatic import or promotion to financial truth. Keep all real evidence in authorized restricted accounting records, never public repo.

## Model
Opening cash less restricted cash is available for scenario arithmetic. Collections and advances are mutually exclusive cash categories; advances are not treated as earned revenue and are excluded from operating cash proxy. Monthly available cash = previous unrestricted balance + collections + advances - direct costs - overhead - tax reserve - advance refunds - equipment - existing debt service + net new borrowing - new debt service. Tax reserve is treated as removed from spendable cash, not a tax assessment. New borrowing = principal minus fee in one month. Full scheduled repayment within horizon required; model does not calculate contractual APR or amortization. Coverage proxy = cumulative collections minus direct costs, overhead and tax reserves divided by total debt service, if positive denominator; not lender-defined DSCR. Peak reserve gap is max of initial and month-end shortfall relative to chosen floor. Negative balances represent unfunded cash shortfalls, not overdraft approval. Monthly resolution can conceal intramonth gaps. No inventory, working capital accrual, future advance fulfillment liability, lien priority, default, refinancing, collateral haircut or stochastic model. Review obligations separately; no assumption that advances are freely spendable in practice. All actual contract restrictions must be honored.

## Comparison and synthetic receipt
Control: same operations with no new loan; existing debt remains. Financed: $300 principal, $10 fee, two $160 payments. Stress: 30% fewer collections, no new advances, 20% higher direct costs, all other commitments unchanged. Starting cash $500 including $200 restricted; reserve floor $200. Replacement cost memo $5,000 (invented input, not a valuation).
Month-end available cash baseline $0/$300/$700; financed $290/$430/$670; financed downside $100/-$45/-$145. Peak reserve gaps $200/$0/$345. Total financing cost $30; base operating cash proxy $600, financed debt coverage proxy 1.875x, downside -0.359375x. Loan bridges timing in base but worsens end liquidity and fails stress. No general causal or financing recommendation, real outcome, or loan terms implied.
18 tests: restricted cash, reserve gaps, proceeds net fees, fee-inclusive financing cost, ending cash delta, downside gap, advances excluded from coverage, no-debt null, replacement memo separated, reviews missing, no approval even when checked, deterministic replay, commons pledge refused, excessive restriction, incomplete repayment, early payment, negative costs, extra fields.

## Capital readiness gates — all HOLD
1. Actual entity identity, authority and legal structure; verify legal and tax status.
2. Signed contracts, customer acceptance, invoices, due dates, payment proof and rights to assign receivables if relevant.
3. Independent books, statements, expense reconciliation and segregated restricted cash.
4. All liabilities, liens, guarantees, tax obligations, restricted grants and existing debt.
5. Background commons, licenses and third-party rights; no commons pledge.
6. Cash timing, realistic cost and demand, downside plan, sufficient repayment source and reserve policy.
7. Actual financing terms, eligibility, fees, collateral scope, covenants, alternatives and independent review.
8. Explicit responsible owner decision; external lender determines its own eligibility. Never imply that review boxes grant authority.

## Financing paths for investigation, not offers
Customer deposits or milestones (agreed scope, refund and delivery obligations); pooled commissions (consenting parties and actual cost); operating surplus; grants for eligible purposes (restricted and separate); contract/receivable-backed working capital if lender and contracts permit; equipment finance only with independently authorized eligible collateral. Compare no-debt option, deferral, staged work and loan under adverse assumptions. No token or assigned value from public-benefit evidence. No credit application or lender outreach.

## Next crossing
Use synthetic workbench to choose the smallest economically useful pilot and gather actual evidence through authorized Field Desk workflow. Build a separate reviewed financial evidence dossier after real sales and reconciliation, not by entering account details into this page. Review cross-organ interfaces and UI/browser security before production. No donor changes. Closing draft PR leaves main unchanged.
