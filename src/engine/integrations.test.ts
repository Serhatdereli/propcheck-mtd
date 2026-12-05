import { describe, expect, it } from 'vitest';
import { LONDON_PORTFOLIOS } from '../data/londonFixtures';
import { reconcilePortfolio, toPence } from './reconciler';
import {
  buildXeroManualJournalPayload,
  runHmrcSandboxSubmission,
  runXeroSandboxPush,
} from './integrations';

describe('Xero OAuth & HMRC MTD v6.0 Sandbox Integration Layer', () => {
  it('builds a strictly balanced Xero ManualJournal payload (Debits === Credits in pence)', () => {
    const osei = LONDON_PORTFOLIOS.find((p) => p.id === 'osei-portfolio')!;
    const report = reconcilePortfolio(osei);
    const payload = buildXeroManualJournalPayload(osei, report);

    const netPence = payload.JournalLines.reduce(
      (sum, line) => sum + toPence(line.LineAmount),
      0
    );
    expect(netPence).toBe(0);
    expect(payload.Status).toBe('DRAFT');
    expect(payload.JournalLines.some((l) => l.AccountCode === '404')).toBe(true);
  });

  it('validates Xero Draft Journal Push and HMRC MTD v6.0 Sandbox Dry-Run cleanly', async () => {
    const patel = LONDON_PORTFOLIOS.find((p) => p.id === 'patel-portfolio')!;
    const report = reconcilePortfolio(patel);

    const xeroReceipt = await runXeroSandboxPush(patel, report);
    expect(xeroReceipt.status).toBe('PASSED');
    expect(xeroReceipt.referenceId).toMatch(/^MJ-/);

    const hmrcReceipt = await runHmrcSandboxSubmission(patel, report.ownerSummaries[0]);
    expect(hmrcReceipt.status).toBe('PASSED');
    expect(hmrcReceipt.endpoint).toContain('test-api.service.hmrc.gov.uk');
    expect(hmrcReceipt.endpoint).toContain('/cumulative/2027-28');
  });
});
