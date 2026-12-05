# PropCheck MTD — London Landlord Reconciliation & MTD ITSA Triage Engine

**B2B pre-filing reconciliation and UK property tax-exception layer for London accountancy practices ahead of the 6 April 2027 (£30k gross) MTD ITSA expansion.**

## What It Solves
UK accountancy firms managing landlord portfolios face a **5x increase in filings** under Making Tax Digital for Income Tax (4 cumulative quarterly updates + Final Declaration), while letting-agent statements remain messy PDFs full of management fees, 20% VAT, maintenance floats, and batched multi-property remittances.

PropCheck MTD sits **in front of** existing practice ledgers (Xero, FreeAgent, QuickBooks, TaxCalc):
1. **Binary Letting-Agent PDF Ingestion (`pdfjs-dist`):** Extracts tabular rows from Dexters, Foxtons, Chestertons, Savills, Winkworth, KFH, and Alto/Reapit PDF statements locally in the browser and checks internal arithmetic (`Gross - Fee - VAT - Deductions - Float = Stated Net`).
2. **Penny-Exact Bank Reconciliation:** Integer-pence matching across single payouts and **multi-property batched agent remittances** (subset-sum matching), flagging exact unexplained shortfalls and missing monthly statements.
3. **UK Property Tax-Rule Engine:**
   - **Capital vs. Revenue Repair Traps** (`HMRC PIM2030 / BIM35450`)
   - **Replacement of Domestic Items Relief** (`HMRC PIM3210`)
   - **Duplicate Expense Cross-Matching** (deducted on agent statement + uploaded separately)
   - **Section 24 Residential Finance Cost Isolation** (`ITTOIA 2005 s.272A`) — separates mortgage interest & arrangement fees into Box 44 (20% basic-rate tax credit pool)
   - **Net-vs-Gross Digital Link Reconstruction** (`HMRC PIM1051`)
4. **Form 17 Ownership Splitter & MTD Cohort Tracker:** Splits every income/expense box accurately across co-owners (e.g. 70/30 vs 50/50), computes annualised qualifying gross against HMRC's £50k (Apr 2026), £30k (Apr 2027), and £20k (Apr 2028) cohorts, and flags dual-stream sole-trade + property clients.
5. **1-Click Practice Outputs:** Balanced double-entry **Xero Manual Journal CSV** (`Dr === Cr` verified), **HMRC Property Business (MTD) API v6.0** cumulative JSON payloads, and auto-drafted client/agent chase emails.

## Quick Start

```bash
npm install
npm run dev        # Start local dev server
npm test           # Run 11 Vitest engine & binary PDF extraction tests
npm run build      # Type-check and build production bundle
npm run lint       # Run oxlint
```

### Generating Sample Binary London Agent PDFs
Three realistic synthetic PDFs (`dexters_e14_may_2027.pdf`, `foxtons_sw12_jun_2027.pdf`, `chestertons_w14_apr_2027.pdf`) and a matching bank CSV live in `public/samples/`. Regenerate them anytime with:

```bash
node scripts/generateSamplePdfs.mjs
```

## Deploy to Vercel
Import this repository in Vercel — framework preset **Vite** is auto-detected via `vercel.json`.

## Go-to-Market Playbook
See [`docs/LONDON_PILOT_PLAYBOOK.md`](docs/LONDON_PILOT_PLAYBOOK.md) for the London accountancy outreach strategy, 90-second demo script, February 2027 pilot offer, and B2B pricing tiers.
