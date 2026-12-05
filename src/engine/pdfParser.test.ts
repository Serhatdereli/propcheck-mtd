import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildPortfolioFromParsedPdfs,
  extractPdfLinesFromBytes,
  parseLettingAgentStatementText,
} from './pdfParser';
import { reconcilePortfolio } from './reconciler';

const SAMPLES_DIR = join(process.cwd(), 'public', 'samples');

describe('Real Binary UK Letting-Agent PDF Parser (pdfjs-dist)', () => {
  it('extracts and mathematically verifies Dexters E14 May 2027 PDF statement', async () => {
    const bytes = new Uint8Array(
      readFileSync(join(SAMPLES_DIR, 'dexters_e14_may_2027.pdf'))
    );
    const lines = await extractPdfLinesFromBytes(bytes);
    const parsed = parseLettingAgentStatementText(lines, 'dexters_e14_may_2027.pdf');

    expect(parsed.detectedLayout).toBe('Dexters');
    expect(parsed.postcode).toBe('E14 9HA');
    expect(parsed.borough).toBe('Tower Hamlets');
    expect(parsed.month).toBe('2027-05');
    expect(parsed.grossRent).toBe(2850);
    expect(parsed.managementFee).toBe(285);
    expect(parsed.vatOnFee).toBe(57);
    expect(parsed.deductions.length).toBe(1);
    expect(parsed.deductions[0].amount).toBe(143);
    expect(parsed.statedNetPayout).toBe(2365);
    expect(parsed.internalMathConsistent).toBe(true);
  });

  it('extracts Foxtons SW12 June 2027 PDF statement including Pimlico Plumbers deduction', async () => {
    const bytes = new Uint8Array(
      readFileSync(join(SAMPLES_DIR, 'foxtons_sw12_jun_2027.pdf'))
    );
    const lines = await extractPdfLinesFromBytes(bytes);
    const parsed = parseLettingAgentStatementText(lines, 'foxtons_sw12_jun_2027.pdf');

    expect(parsed.detectedLayout).toBe('Foxtons');
    expect(parsed.postcode).toBe('SW12 9AA');
    expect(parsed.month).toBe('2027-06');
    expect(parsed.grossRent).toBe(2400);
    expect(parsed.managementFee).toBe(264);
    expect(parsed.vatOnFee).toBe(52.8);
    expect(parsed.deductions[0].vendor).toContain('Pimlico Plumbers');
    expect(parsed.deductions[0].amount).toBe(264);
    expect(parsed.statedNetPayout).toBe(1819.2);
    expect(parsed.internalMathConsistent).toBe(true);
  });

  it('extracts Chestertons W14 April 2027 PDF with inc-VAT fee back-calculation and £200 float retention', async () => {
    const bytes = new Uint8Array(
      readFileSync(join(SAMPLES_DIR, 'chestertons_w14_apr_2027.pdf'))
    );
    const lines = await extractPdfLinesFromBytes(bytes);
    const parsed = parseLettingAgentStatementText(lines, 'chestertons_w14_apr_2027.pdf');

    expect(parsed.detectedLayout).toBe('Chestertons');
    expect(parsed.postcode).toBe('W14 0NS');
    expect(parsed.grossRent).toBe(2200);
    expect(parsed.managementFee).toBe(220);
    expect(parsed.vatOnFee).toBe(44);
    expect(parsed.floatDelta).toBe(200);
    expect(parsed.statedNetPayout).toBe(1736);
    expect(parsed.internalMathConsistent).toBe(true);
  });

  it('reconciles a 3-PDF batch against bank CSV and flags £184.50 shortfall, £264 duplicate & £4,850 capital trap', async () => {
    const pdfFiles = [
      'dexters_e14_may_2027.pdf',
      'foxtons_sw12_jun_2027.pdf',
      'chestertons_w14_apr_2027.pdf',
    ];
    const parsedPdfs = [];
    for (const f of pdfFiles) {
      const bytes = new Uint8Array(readFileSync(join(SAMPLES_DIR, f)));
      const lines = await extractPdfLinesFromBytes(bytes);
      parsedPdfs.push(parseLettingAgentStatementText(lines, f));
    }
    const bankCsv = readFileSync(
      join(SAMPLES_DIR, 'sample_pdf_batch_bank.csv'),
      'utf8'
    );

    const portfolio = buildPortfolioFromParsedPdfs(
      'London Multi-Agent PDF Test',
      70,
      parsedPdfs,
      bankCsv
    );
    const report = reconcilePortfolio(portfolio);

    expect(report.totalGrossRent).toBe(7450); // 2850 + 2400 + 2200
    expect(report.totalUnexplainedVariance).toBe(184.5); // Dexters shortfall
    expect(report.totalSection24FinanceCosts).toBe(1120);
    expect(report.exceptions.some((e) => e.type === 'BANK_VARIANCE')).toBe(true);
    expect(report.exceptions.some((e) => e.type === 'DUPLICATE_CLAIM')).toBe(true);
    expect(report.exceptions.some((e) => e.type === 'CAPITAL_VS_REVENUE')).toBe(true);
  });
});
