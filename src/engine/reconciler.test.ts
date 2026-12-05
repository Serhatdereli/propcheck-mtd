import { describe, expect, it } from 'vitest';
import {
  buildPortfolioFromUploadedCsv,
  generateHmrcCumulativeJson,
  generateXeroJournalCsv,
  parseCsvRows,
  reconcilePortfolio,
  toPence,
} from './reconciler';
import {
  LONDON_PORTFOLIOS,
  SAMPLE_AGENT_CSV,
  SAMPLE_BANK_CSV,
} from '../data/londonFixtures';
import type { ResolutionMap } from '../types/mtd';

describe('PropCheck MTD Reconciliation & UK Tax Engine', () => {
  it('flags Dexters £184.50 shortfall, £4,850 capital trap, £264 duplicate, and computes Form 17 splits for Patel portfolio', () => {
    const patel = LONDON_PORTFOLIOS.find((p) => p.id === 'patel-portfolio')!;
    const report = reconcilePortfolio(patel);

    expect(report.trafficLight).toBe('RED');
    expect(report.totalGrossRent).toBe(21600); // (2850 + 2400 + 1950) * 3
    expect(report.totalUnexplainedVariance).toBe(184.5);
    expect(report.pennyReconciledStatements).toBe(8); // 8 of 9 matched to exact penny

    const excTypes = report.exceptions.map((e) => e.type);
    expect(excTypes).toContain('BANK_VARIANCE');
    expect(excTypes).toContain('CAPITAL_VS_REVENUE');
    expect(excTypes).toContain('DUPLICATE_CLAIM');

    // Form 17 ownership check:
    // E14 (8550) & N8 (5850) = 14400 @ 70/30 -> Priya 10080, Rajesh 4320
    // SW12 (7200) @ 50/50 -> Priya 3600, Rajesh 3600
    // Total Q1 gross: Priya = 13680 (annualised 54720 -> Phase 1 >£50k), Rajesh = 7920 (annualised 31680 -> Phase 2 >£30k!)
    const priya = report.ownerSummaries.find((o) => o.ownerId === 'priya-patel')!;
    const rajesh = report.ownerSummaries.find((o) => o.ownerId === 'rajesh-patel')!;

    expect(priya.ukPropertyGrossQtd).toBe(13680);
    expect(rajesh.ukPropertyGrossQtd).toBe(7920);
    expect(priya.mtdCohort).toBe('PHASE_1_APR_2026');
    expect(rajesh.mtdCohort).toBe('PHASE_2_APR_2027');

    // Section 24 finance costs must exclude capital repayment (£360/mo on E14) and only count interest (£1120*3 + £890*3 = £6030)
    expect(report.totalSection24FinanceCosts).toBe(6030);
    expect(
      toPence(priya.ukPropertyBoxes.residentialFinancialCost) +
        toPence(rajesh.ukPropertyBoxes.residentialFinancialCost)
    ).toBe(toPence(6030));
  });

  it('turns Patel portfolio GREEN and recalculates SA105 boxes when all 3 exceptions are resolved', () => {
    const patel = LONDON_PORTFOLIOS.find((p) => p.id === 'patel-portfolio')!;
    const initial = reconcilePortfolio(patel);
    const resolutions: ResolutionMap = {};

    for (const exc of initial.exceptions) {
      resolutions[exc.id] = {
        optionId: exc.options[0].id,
        label: exc.options[0].label,
        action: exc.options[0].action,
      };
    }

    const resolved = reconcilePortfolio(patel, resolutions);
    expect(resolved.trafficLight).toBe('GREEN');
    expect(resolved.totalUnexplainedVariance).toBe(0);
    expect(resolved.pennyReconciledStatements).toBe(9);
    // £4,850 kitchen moved to capital excluded for CGT
    expect(resolved.totalCapitalExcluded).toBe(4850);
    // £4,850 capital + £264 duplicate removed from allowable expenses
    expect(resolved.totalAllowableExpenses).toBe(
      Number((initial.totalAllowableExpenses - 4850 - 264).toFixed(2))
    );
  });

  it('matches Chestertons multi-property batched remittances and flags missing June SW6 statement for Dr. Vance', () => {
    const vance = LONDON_PORTFOLIOS.find((p) => p.id === 'vance-portfolio')!;
    const report = reconcilePortfolio(vance);

    const batched = report.statementMatches.filter(
      (m) => m.matchType === 'BATCHED_MULTI_PROPERTY'
    );
    expect(batched.length).toBe(4); // Apr W14+SW6, May W14+SW6
    expect(batched.every((b) => b.variance === 0)).toBe(true);

    const missing = report.exceptions.find((e) => e.type === 'MISSING_STATEMENT');
    expect(missing).toBeDefined();
    expect(missing?.severity).toBe('RED');

    const domestic = report.exceptions.find((e) => e.type === 'DOMESTIC_ITEMS_RELIEF');
    expect(domestic).toBeDefined();

    // Mixed sole-trade + property requires multiple MTD quarterly streams
    expect(report.ownerSummaries[0].requiresMultipleQuarterlyStreams).toBe(true);
    expect(report.ownerSummaries[0].mtdCohort).toBe('PHASE_1_APR_2026');
  });

  it('verifies Marcus & Claire Osei portfolio is 100% GREEN out of the box', () => {
    const osei = LONDON_PORTFOLIOS.find((p) => p.id === 'osei-portfolio')!;
    const report = reconcilePortfolio(osei);

    expect(report.trafficLight).toBe('GREEN');
    expect(report.exceptions.length).toBe(0);
    expect(report.pennyReconciledStatements).toBe(6);
    expect(report.totalUnexplainedVariance).toBe(0);
  });

  it('catches David Thorne Net-vs-Gross breach and Section 24 mortgage arrangement fee miscode', () => {
    const thorne = LONDON_PORTFOLIOS.find((p) => p.id === 'thorne-portfolio')!;
    const initial = reconcilePortfolio(thorne);

    expect(initial.trafficLight).toBe('AMBER');
    expect(initial.ownerSummaries[0].annualisedPropertyGross).toBe(33000);
    expect(initial.ownerSummaries[0].mtdCohort).toBe('PHASE_2_APR_2027');

    const sec24Exc = initial.exceptions.find((e) => e.type === 'SECTION_24_RECLASS')!;
    expect(sec24Exc).toBeDefined();

    const updated = reconcilePortfolio(thorne, {
      [sec24Exc.id]: {
        optionId: sec24Exc.options[0].id,
        label: sec24Exc.options[0].label,
        action: sec24Exc.options[0].action,
      },
    });
    // Mortgage interest (£1,620 * 3 = £4,860) + Arrangement fee (£995) = £5,855
    expect(updated.totalSection24FinanceCosts).toBe(5855);
  });

  it('produces a mathematically balanced Xero Manual Journal CSV (sum of lines === 0.00) and valid HMRC JSON', () => {
    const osei = LONDON_PORTFOLIOS.find((p) => p.id === 'osei-portfolio')!;
    const report = reconcilePortfolio(osei);

    const csv = generateXeroJournalCsv(osei, report);
    const rows = parseCsvRows(csv);
    const sumPence = rows.reduce((s, r) => s + toPence(Number(r['*amount'])), 0);
    expect(sumPence).toBe(0);

    const hmrcJson = generateHmrcCumulativeJson(osei, report.ownerSummaries[0]);
    expect(hmrcJson.ukProperty.income.periodAmount).toBe(6750);
    expect(hmrcJson._metadata.apiVersion).toContain('Property Business (MTD)');
  });

  it('parses uploaded CSV letting-agent & bank statements and catches the £150 bank shortfall + £3,400 capital trap', () => {
    const custom = buildPortfolioFromUploadedCsv(
      'Islington BTL Test',
      60,
      SAMPLE_AGENT_CSV,
      SAMPLE_BANK_CSV
    );
    const report = reconcilePortfolio(custom);

    expect(report.totalGrossRent).toBe(7800);
    expect(report.totalUnexplainedVariance).toBe(150); // May payout £2003 vs expected £2153
    expect(report.totalSection24FinanceCosts).toBe(3450); // £1150 * 3
    expect(report.exceptions.some((e) => e.type === 'BANK_VARIANCE')).toBe(true);
    expect(report.exceptions.some((e) => e.type === 'CAPITAL_VS_REVENUE')).toBe(true);
    expect(report.ownerSummaries.length).toBe(2);
    expect(report.ownerSummaries[0].ukPropertyGrossQtd).toBe(4680); // 60% of 7800
    expect(report.ownerSummaries[1].ukPropertyGrossQtd).toBe(3120); // 40% of 7800
  });

  it('reconciles all 10 London practice portfolios cleanly across RED, AMBER, GREEN and all 4 MTD cohorts', () => {
    expect(LONDON_PORTFOLIOS.length).toBe(10);
    const reports = LONDON_PORTFOLIOS.map((p) => reconcilePortfolio(p));

    const greens = reports.filter((r) => r.trafficLight === 'GREEN').length;
    const ambers = reports.filter((r) => r.trafficLight === 'AMBER').length;
    const reds = reports.filter((r) => r.trafficLight === 'RED').length;
    expect(greens).toBe(4);
    expect(ambers).toBe(2);
    expect(reds).toBe(4);

    // Every single cohort represented (Phase 1, Phase 2, Phase 3, and Below Threshold via 80/20 Form 17!)
    const cohorts = new Set(reports.flatMap((r) => r.ownerSummaries.map((o) => o.mtdCohort)));
    expect(cohorts.has('PHASE_1_APR_2026')).toBe(true);
    expect(cohorts.has('PHASE_2_APR_2027')).toBe(true);
    expect(cohorts.has('PHASE_3_APR_2028')).toBe(true);
    expect(cohorts.has('BELOW_THRESHOLD')).toBe(true);
  });
});
