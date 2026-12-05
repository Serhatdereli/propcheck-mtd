import type { ReconciliationReport, ResolutionMap, ResolutionOption } from '../types/mtd';
import { formatGBP } from '../engine/reconciler';

interface ExceptionsPanelProps {
  report: ReconciliationReport;
  resolutions: ResolutionMap;
  onResolve: (exceptionId: string, option: ResolutionOption) => void;
  onUndo: (exceptionId: string) => void;
}

export function ExceptionsPanel({
  report,
  resolutions,
  onResolve,
  onUndo,
}: ExceptionsPanelProps) {
  if (report.exceptions.length === 0) {
    return (
      <div className="callout-banner" style={{ marginBottom: 0 }}>
        <strong>Zero Exceptions Found:</strong> Every statement, bank transfer, expense category,
        and Section 24 mortgage interest line reconciled cleanly. This client is ready for Xero
        posting and HMRC MTD quarterly submission.
      </div>
    );
  }

  return (
    <div className="exc-stack">
      {report.exceptions.map((exc) => {
        const activeRes = resolutions[exc.id];
        const cardClass = exc.resolved
          ? 'is-resolved'
          : exc.severity === 'RED'
            ? 'is-red'
            : 'is-amber';

        return (
          <article key={exc.id} id={`exception-card-${exc.id}`} className={`exc-card ${cardClass}`}>
            <div className="exc-header">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                  <span
                    className={`badge ${
                      exc.resolved
                        ? 'badge-green'
                        : exc.severity === 'RED'
                          ? 'badge-red'
                          : 'badge-amber'
                    }`}
                  >
                    <span className="badge-dot" />
                    {exc.resolved
                      ? 'Resolved'
                      : exc.severity === 'RED'
                        ? 'Critical Variance / Blocker'
                        : 'Tax Judgement Required'}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {exc.propertyAddress}
                  </span>
                </div>
                <h3 className="exc-title">{exc.title}</h3>
              </div>

              <div className="mono" style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>AMOUNT AT RISK</div>
                <div style={{ fontSize: 16, fontWeight: 700 }}>{formatGBP(exc.amountAtRisk)}</div>
              </div>
            </div>

            <p className="exc-summary">{exc.summary}</p>
            <div className="exc-ref">{exc.hmrcReference}</div>

            {exc.resolved && activeRes ? (
              <div
                style={{
                  marginTop: 14,
                  padding: '10px 12px',
                  background: 'var(--status-green-bg)',
                  border: '1px solid var(--status-green-border)',
                  borderRadius: 'var(--radius-sm)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ fontSize: 13, color: 'var(--status-green)', fontWeight: 600 }}>
                  ✓ Reviewer Decision Applied: {activeRes.label}
                </div>
                <button
                  id={`btn-undo-${exc.id}`}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onUndo(exc.id)}
                >
                  Undo Decision
                </button>
              </div>
            ) : (
              <div className="exc-actions">
                {exc.options.map((opt, idx) => (
                  <button
                    key={opt.id}
                    id={`btn-resolve-${opt.id}`}
                    type="button"
                    className={`btn btn-sm ${idx === 0 ? 'btn-primary' : 'btn-secondary'}`}
                    title={opt.effectDescription}
                    onClick={() => onResolve(exc.id, opt)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
