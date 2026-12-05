import { Fragment, useState } from 'react';
import type { ClientPortfolio, ReconciliationReport } from '../types/mtd';
import { formatGBP } from '../engine/reconciler';
import {
  IconArrowRight,
  IconChevronDown,
  IconFileText,
  IconShieldCheck,
} from './Icons';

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
  // Auto-expand the first variance row if one exists so the accountant sees the penny proof immediately
  const firstVarId =
    report.statementMatches.find((m) => m.variance !== 0)?.statementId ?? null;
  const [expandedId, setExpandedId] = useState<string | null>(firstVarId);

  const hasBatched = report.statementMatches.some(
    (m) => m.matchType === 'BATCHED_MULTI_PROPERTY'
  );

  const toggleRow = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div>
      {hasBatched && (
        <div className="callout-banner">
          <IconShieldCheck size={17} />
          <div>
            <strong>Multi-Property Subset-Sum Matching Active:</strong> Combined bank transfers from
            letting agents covering multiple London flats have been proven to the exact penny.
          </div>
        </div>
      )}

      <div className="section-heading">
        <span>
          Letting-Agent Statement to Bank Reconciliation ({client.quarter} {client.taxYear})
        </span>
        <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>
          Click any statement row to inspect the penny-level reconciliation proof
        </span>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 28 }} />
              <th>Month &amp; Property</th>
              <th>Letting Agent</th>
              <th className="num">Gross Rent</th>
              <th className="num">Fee + VAT</th>
              <th className="num">Deductions</th>
              <th className="num">Float Δ</th>
              <th className="num">Expected Net</th>
              <th className="num">Bank Received</th>
              <th className="num">Variance</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {report.statementMatches.map((m) => {
              const isVariance = m.variance !== 0;
              const isOpen = expandedId === m.statementId;
              const rawStmt = client.statements.find((s) => s.id === m.statementId);

              return (
                <Fragment key={m.statementId}>
                  <tr
                    className={`clickable-row ${isVariance ? 'row-variance' : ''}`}
                    onClick={() => toggleRow(m.statementId)}
                  >
                    <td style={{ paddingRight: 0 }}>
                      <span className={`chevron-icon ${isOpen ? 'open' : ''}`}>
                        <IconChevronDown size={15} />
                      </span>
                    </td>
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
                          ? `+${formatGBP(m.floatDelta)}`
                          : formatGBP(m.floatDelta)}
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
                      className={`num ${isVariance ? 'text-red' : 'text-green'}`}
                      style={{ fontWeight: 700 }}
                    >
                      {m.variance === 0 ? '£0.00' : formatGBP(m.variance)}
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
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
                          style={{
                            color: 'var(--status-red)',
                            borderColor: 'var(--status-red-border)',
                          }}
                          onClick={onJumpToExceptions}
                        >
                          Resolve
                          <IconArrowRight size={13} />
                        </button>
                      )}
                      {m.matchType === 'MISSING_BANK' && (
                        <span className="badge badge-red">No Bank Deposit</span>
                      )}
                    </td>
                  </tr>

                  {isOpen && rawStmt && (
                    <tr className="proof-row">
                      <td colSpan={11}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: 8,
                            }}
                          >
                            <span
                              style={{
                                fontSize: 12,
                                fontWeight: 700,
                                color: 'var(--text-secondary)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                              }}
                            >
                              <IconFileText size={14} />
                              Penny-Exact Statement Audit Proof ({rawStmt.agentName} · {rawStmt.statementDate})
                            </span>
                            {isVariance && (
                              <span className="badge badge-red">
                                Shortfall / Variance: {formatGBP(m.variance)} — requires float or invoice adjustment
                              </span>
                            )}
                          </div>

                          <div className="proof-equation">
                            <span className="proof-term">
                              <small>Gross Rent</small>
                              <strong>{formatGBP(rawStmt.grossRent)}</strong>
                            </span>
                            <span className="proof-op">−</span>
                            <span className="proof-term">
                              <small>Agent Fee</small>
                              <span>{formatGBP(rawStmt.managementFee)}</span>
                            </span>
                            <span className="proof-op">−</span>
                            <span className="proof-term">
                              <small>VAT (20%)</small>
                              <span>{formatGBP(rawStmt.vatOnFee)}</span>
                            </span>
                            <span className="proof-op">−</span>
                            <span className="proof-term">
                              <small>Deductions</small>
                              <span>{formatGBP(m.deductionsTotal)}</span>
                            </span>
                            <span className="proof-op">−</span>
                            <span className="proof-term">
                              <small>Float Δ</small>
                              <span>{formatGBP(m.floatDelta)}</span>
                            </span>
                            <span className="proof-op">=</span>
                            <span className="proof-term">
                              <small>Expected Net</small>
                              <strong>{formatGBP(m.computedExpectedNet)}</strong>
                            </span>
                            <span className="proof-op">vs</span>
                            <span className="proof-term">
                              <small>Bank Credit</small>
                              <strong className={isVariance ? 'text-red' : 'text-green'}>
                                {formatGBP(m.allocatedBankAmount)}
                              </strong>
                            </span>
                          </div>

                          {rawStmt.deductions.length > 0 && (
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                              <strong style={{ color: 'var(--text-primary)' }}>
                                Itemised Statement Deductions:
                              </strong>{' '}
                              {rawStmt.deductions.map((d) => (
                                <span
                                  key={d.id}
                                  style={{
                                    display: 'inline-block',
                                    marginLeft: 8,
                                    padding: '2px 8px',
                                    borderRadius: 4,
                                    background: 'var(--bg-surface)',
                                    border: '1px solid var(--border-hairline)',
                                  }}
                                >
                                  {d.vendor ? `${d.vendor} — ` : ''}
                                  {d.description}{' '}
                                  <strong className="mono">{formatGBP(d.amount)}</strong>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {client.directExpenses.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <div className="section-heading">
            <span>Direct Landlord Expenses &amp; Uploaded Receipts (Outside Letting Agent)</span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>
              Cross-checked for duplicates, capital traps &amp; Section 24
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
