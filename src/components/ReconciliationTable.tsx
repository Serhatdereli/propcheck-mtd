import type { ClientPortfolio, ReconciliationReport } from '../types/mtd';
import { formatGBP } from '../engine/reconciler';

interface ReconciliationTableProps {
  client: ClientPortfolio;
  report: ReconciliationReport;
  onJumpToExceptions: () => void;
}

export function ReconciliationTable({
  client,
  report,
  onJumpToExceptions,
}: ReconciliationTableProps) {
  const hasBatched = report.statementMatches.some(
    (m) => m.matchType === 'BATCHED_MULTI_PROPERTY'
  );

  return (
    <div>
      {hasBatched && (
        <div className="callout-banner">
          <strong>Multi-Property Subset-Sum Matching Active:</strong> PropCheck automatically
          reconciled combined single bank transfers from letting agents across multiple London
          properties down to the exact penny.
        </div>
      )}

      <div className="section-heading">
        <span>Letting-Agent Statement to Bank Reconciliation ({client.quarter} {client.taxYear})</span>
        <span className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          {report.pennyReconciledStatements} / {report.totalExpectedStatements} expected statements penny-matched
        </span>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Month &amp; Property</th>
              <th>Letting Agent</th>
              <th className="num">Gross Rent</th>
              <th className="num">Mgmt Fee + VAT</th>
              <th className="num">Deductions</th>
              <th className="num">Float Δ</th>
              <th className="num">Expected Net</th>
              <th className="num">Bank Received</th>
              <th className="num">Variance</th>
              <th>Match Status</th>
            </tr>
          </thead>
          <tbody>
            {report.statementMatches.map((m) => {
              const isVariance = m.variance !== 0;
              return (
                <tr key={m.statementId} className={isVariance ? 'row-variance' : ''}>
                  <td>
                    <div className="mono" style={{ fontWeight: 600, fontSize: 12 }}>
                      {m.month}
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                      {m.propertyAddress}
                    </div>
                  </td>
                  <td>{m.agentName}</td>
                  <td className="num">{formatGBP(m.grossRent)}</td>
                  <td className="num">{formatGBP(m.managementFeeAndVat)}</td>
                  <td className="num">{formatGBP(m.deductionsTotal)}</td>
                  <td className="num">
                    {m.floatDelta === 0
                      ? '—'
                      : m.floatDelta > 0
                        ? `+${formatGBP(m.floatDelta)} held`
                        : `${formatGBP(m.floatDelta)} rel.`}
                  </td>
                  <td className="num" style={{ fontWeight: 600 }}>
                    {formatGBP(m.computedExpectedNet)}
                  </td>
                  <td className="num">
                    <div>{formatGBP(m.allocatedBankAmount)}</div>
                    {m.matchedBankDate && (
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {m.matchedBankDate}
                      </div>
                    )}
                  </td>
                  <td
                    className={`num ${
                      isVariance ? 'text-red' : 'text-green'
                    }`}
                    style={{ fontWeight: 700 }}
                  >
                    {m.variance === 0 ? '£0.00' : formatGBP(m.variance)}
                  </td>
                  <td>
                    {m.matchType === 'EXACT_SINGLE' && (
                      <span className="badge badge-green">Penny Matched</span>
                    )}
                    {m.matchType === 'BATCHED_MULTI_PROPERTY' && (
                      <div>
                        <span className="badge badge-blue">Batched Match</span>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
                          {m.batchGroupLabel}
                        </div>
                      </div>
                    )}
                    {m.matchType === 'VARIANCE' && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ color: 'var(--status-red)', borderColor: 'var(--status-red-border)' }}
                        onClick={onJumpToExceptions}
                      >
                        Resolve Variance →
                      </button>
                    )}
                    {m.matchType === 'MISSING_BANK' && (
                      <span className="badge badge-red">No Bank Deposit</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {client.directExpenses.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <div className="section-heading">
            <span>Direct Landlord Expenses &amp; Uploaded Receipts (Outside Letting Agent)</span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Auto-audited for duplicates, capital traps &amp; Section 24
            </span>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Vendor &amp; Description</th>
                  <th>Source</th>
                  <th>Initial Coding</th>
                  <th className="num">Amount</th>
                </tr>
              </thead>
              <tbody>
                {client.directExpenses.map((exp) => {
                  const prop = client.properties.find((p) => p.id === exp.propertyId);
                  return (
                    <tr key={exp.id}>
                      <td className="mono">{exp.date}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{exp.vendor}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {exp.description} · <span className="mono">{prop?.postcode}</span>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-neutral">{exp.source}</span>
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {exp.initialCategory}
                      </td>
                      <td className="num" style={{ fontWeight: 600 }}>
                        {formatGBP(exp.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
