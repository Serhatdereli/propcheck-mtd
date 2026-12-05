import { useState } from 'react';
import type { ClientPortfolio, OwnerHmrcSummary, ReconciliationReport } from '../types/mtd';
import { formatGBP, generateHmrcCumulativeJson } from '../engine/reconciler';

interface HmrcForm17PanelProps {
  client: ClientPortfolio;
  report: ReconciliationReport;
}

const COHORT_LABELS: Record<
  OwnerHmrcSummary['mtdCohort'],
  { label: string; badge: string; detail: string }
> = {
  PHASE_1_APR_2026: {
    label: 'Phase 1 — Mandated Apr 2026 (>£50k)',
    badge: 'badge-red',
    detail: 'Year-1 soft landing ended Apr 2027 · Penalty points live from 7 Aug 2027',
  },
  PHASE_2_APR_2027: {
    label: 'Phase 2 — Mandated Apr 2027 (>£30k)',
    badge: 'badge-amber',
    detail: 'Newly mandated 6 Apr 2027 · Cumulative Q1 update due 7 Aug 2027',
  },
  PHASE_3_APR_2028: {
    label: 'Phase 3 — Mandated Apr 2028 (>£20k)',
    badge: 'badge-blue',
    detail: 'Upcoming mandate 6 Apr 2028 · Early onboarding recommended',
  },
  BELOW_THRESHOLD: {
    label: 'Below £20k Threshold',
    badge: 'badge-neutral',
    detail: 'Not currently mandated for MTD ITSA',
  },
};

export function HmrcForm17Panel({ client, report }: HmrcForm17PanelProps) {
  const [selectedJsonOwnerId, setSelectedJsonOwnerId] = useState(
    report.ownerSummaries[0]?.ownerId ?? ''
  );

  const activeOwner =
    report.ownerSummaries.find((o) => o.ownerId === selectedJsonOwnerId) ??
    report.ownerSummaries[0];

  const payload = activeOwner ? generateHmrcCumulativeJson(client, activeOwner) : null;

  return (
    <div>
      <div className="section-heading">
        <span>Per-Taxpayer Form 17 Ownership Split &amp; Cumulative HMRC MTD Boxes</span>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          Period: {client.periodStart} to {client.periodEnd} (Cumulative)
        </span>
      </div>

      <div className="owner-grid">
        {report.ownerSummaries.map((owner) => {
          const cohort = COHORT_LABELS[owner.mtdCohort];
          const pctOf50k = Math.min(100, Math.round((owner.combinedQualifyingAnnual / 60000) * 100));

          return (
            <section key={owner.ownerId} className="owner-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{owner.ownerName}</h3>
                  <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                    NINO: {owner.ninoMasked} · Business ID: {owner.hmrcBusinessId}
                  </div>
                </div>
                <span className={`badge ${cohort.badge}`}>{cohort.label}</span>
              </div>

              <div
                style={{
                  marginTop: 12,
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-surface-subtle)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Annualised Qualifying Gross</span>
                  <strong className="mono">{formatGBP(owner.combinedQualifyingAnnual)} / yr</strong>
                </div>
                <div className="threshold-track">
                  <div className="threshold-fill" style={{ width: `${pctOf50k}%` }} />
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{cohort.detail}</div>
                {owner.requiresMultipleQuarterlyStreams && (
                  <div style={{ marginTop: 6, fontSize: 12, color: 'var(--status-amber)', fontWeight: 600 }}>
                    ⚠ Dual MTD Stream: Includes {formatGBP(owner.otherSelfEmploymentGrossAnnual)}/yr
                    Self-Employment — requires 2 separate quarterly updates (8/yr + Final Declaration).
                  </div>
                )}
              </div>

              <div className="box-list">
                <div className="box-row">
                  <span>UK Property Gross Rent (periodAmount)</span>
                  <strong className="mono">{formatGBP(owner.ukPropertyBoxes.periodAmount)}</strong>
                </div>
                <div className="box-row">
                  <span>Rent, Rates, Insurance &amp; Service Charges</span>
                  <span className="mono">{formatGBP(owner.ukPropertyBoxes.premisesRunningCosts)}</span>
                </div>
                <div className="box-row">
                  <span>Property Repairs &amp; Maintenance</span>
                  <span className="mono">{formatGBP(owner.ukPropertyBoxes.repairsAndMaintenance)}</span>
                </div>
                <div className="box-row">
                  <span>Letting Agent &amp; Professional Fees (inc. VAT)</span>
                  <span className="mono">{formatGBP(owner.ukPropertyBoxes.professionalFees)}</span>
                </div>
                <div className="box-row">
                  <span>Other Allowable Property Expenses</span>
                  <span className="mono">{formatGBP(owner.ukPropertyBoxes.other)}</span>
                </div>
                <div className="box-row total">
                  <span>QTD Taxable UK Property Profit (Pre-Sec 24)</span>
                  <span className="mono text-green">{formatGBP(owner.taxablePropertyProfit)}</span>
                </div>
                <div className="box-row" style={{ color: 'var(--status-blue)' }}>
                  <span>Section 24 Residential Finance Costs (Box 44)</span>
                  <strong className="mono">{formatGBP(owner.ukPropertyBoxes.residentialFinancialCost)}</strong>
                </div>
                <div className="box-row" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  <span>Est. 20% Section 24 Basic-Rate Tax Credit</span>
                  <span className="mono">-{formatGBP(owner.section24TaxCredit20Pct)}</span>
                </div>
                {owner.capitalExcludedForCgt > 0 && (
                  <div className="box-row" style={{ fontSize: 12, color: 'var(--status-amber)' }}>
                    <span>Capital Expenditure Routed to CGT Base Cost</span>
                    <strong className="mono">{formatGBP(owner.capitalExcludedForCgt)}</strong>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {payload && (
        <div style={{ marginTop: 22 }}>
          <div className="section-heading">
            <span>HMRC Property Business (MTD) API v6.0 — Live Cumulative Payload</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {report.ownerSummaries.map((o) => (
                <button
                  key={o.ownerId}
                  type="button"
                  className={`filter-btn ${activeOwner.ownerId === o.ownerId ? 'active' : ''}`}
                  onClick={() => setSelectedJsonOwnerId(o.ownerId)}
                >
                  {o.ownerName}
                </button>
              ))}
            </div>
          </div>
          <pre className="code-box">{JSON.stringify(payload, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
