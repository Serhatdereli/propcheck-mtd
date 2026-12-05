import { useState } from 'react';
import type { ClientPortfolio, OwnerHmrcSummary, ReconciliationReport } from '../types/mtd';
import { formatGBP, generateHmrcCumulativeJson } from '../engine/reconciler';
import { IconAlertTriangle, IconCheckCircle, IconCopy } from './Icons';

interface HmrcForm17PanelProps {
  client: ClientPortfolio;
  report: ReconciliationReport;
  onNotify: (msg: string) => void;
}

const COHORT_LABELS: Record<
  OwnerHmrcSummary['mtdCohort'],
  { label: string; badge: string; fillClass: string; detail: string }
> = {
  PHASE_1_APR_2026: {
    label: 'Phase 1 — Apr 2026 (>£50k)',
    badge: 'badge-red',
    fillClass: 'phase-1',
    detail: 'Year-1 soft landing ended Apr 2027 · Penalty points live from 7 Aug 2027',
  },
  PHASE_2_APR_2027: {
    label: 'Phase 2 — Apr 2027 (>£30k)',
    badge: 'badge-amber',
    fillClass: 'phase-2',
    detail: 'Newly mandated 6 Apr 2027 · First Q1 cumulative update due 7 Aug 2027',
  },
  PHASE_3_APR_2028: {
    label: 'Phase 3 — Apr 2028 (>£20k)',
    badge: 'badge-blue',
    fillClass: '',
    detail: 'Upcoming mandate 6 Apr 2028 · Early onboarding recommended',
  },
  BELOW_THRESHOLD: {
    label: 'Below £20k Threshold',
    badge: 'badge-neutral',
    fillClass: '',
    detail: 'Not currently mandated for MTD ITSA',
  },
};

export function HmrcForm17Panel({ client, report, onNotify }: HmrcForm17PanelProps) {
  const [selectedJsonOwnerId, setSelectedJsonOwnerId] = useState(
    report.ownerSummaries[0]?.ownerId ?? ''
  );
  const [copied, setCopied] = useState(false);

  const activeOwner =
    report.ownerSummaries.find((o) => o.ownerId === selectedJsonOwnerId) ??
    report.ownerSummaries[0];

  const payload = activeOwner ? generateHmrcCumulativeJson(client, activeOwner) : null;

  const copyJson = async () => {
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopied(true);
      onNotify(`Copied HMRC MTD JSON payload for ${activeOwner.ownerName}`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div>
      <div className="section-heading">
        <span>Per-Taxpayer Form 17 Ownership Split &amp; Cumulative HMRC MTD Boxes</span>
        <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>
          Cumulative {client.periodStart} → {client.periodEnd}
        </span>
      </div>

      <div className="owner-grid">
        {report.ownerSummaries.map((owner) => {
          const cohort = COHORT_LABELS[owner.mtdCohort];
          // Calibrated £0 -> £75,000 ruler so £20k (26.7%), £30k (40%), £50k (66.7%) sit cleanly
          const maxScale = 75000;
          const pct = Math.min(100, Math.round((owner.combinedQualifyingAnnual / maxScale) * 100));

          return (
            <section key={owner.ownerId} className="owner-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{owner.ownerName}</h3>
                  <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                    NINO: {owner.ninoMasked} · ID: {owner.hmrcBusinessId}
                  </div>
                </div>
                <span className={`badge ${cohort.badge}`}>{cohort.label}</span>
              </div>

              <div
                style={{
                  marginTop: 14,
                  padding: '12px 13px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-surface-subtle)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                    Annualised Qualifying Gross
                  </span>
                  <strong className="mono">{formatGBP(owner.combinedQualifyingAnnual)} / yr</strong>
                </div>

                {/* Calibrated HMRC Threshold Ruler */}
                <div className="ruler-wrap" aria-label="HMRC MTD Threshold Scale">
                  <div className="threshold-track">
                    <div
                      className={`threshold-fill ${cohort.fillClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="ruler-tick" style={{ left: '26.7%' }} />
                  <span className="ruler-tick-label" style={{ left: '26.7%' }}>
                    £20k (2028)
                  </span>
                  <div className="ruler-tick" style={{ left: '40%' }} />
                  <span className="ruler-tick-label" style={{ left: '40%' }}>
                    £30k (2027)
                  </span>
                  <div className="ruler-tick" style={{ left: '66.7%' }} />
                  <span className="ruler-tick-label" style={{ left: '66.7%' }}>
                    £50k (2026)
                  </span>
                </div>

                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{cohort.detail}</div>

                {owner.requiresMultipleQuarterlyStreams && (
                  <div
                    style={{
                      marginTop: 8,
                      fontSize: 12,
                      color: 'var(--status-amber)',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <IconAlertTriangle size={14} />
                    <span>
                      Dual MTD Stream: +{formatGBP(owner.otherSelfEmploymentGrossAnnual)}/yr
                      Self-Employment (8 quarterly updates/yr)
                    </span>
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
                  <strong className="mono">
                    {formatGBP(owner.ukPropertyBoxes.residentialFinancialCost)}
                  </strong>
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
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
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
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => void copyJson()}>
                {copied ? <IconCheckCircle size={13} /> : <IconCopy size={13} />}
                {copied ? 'Copied' : 'Copy JSON'}
              </button>
            </div>
          </div>
          <pre className="code-box">{JSON.stringify(payload, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
