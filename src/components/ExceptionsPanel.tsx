import type { ReconciliationReport, ResolutionMap, ResolutionOption } from '../types/mtd';
import { formatGBP } from '../engine/reconciler';
import {
  IconAlertOctagon,
  IconAlertTriangle,
  IconArrowRight,
  IconCheckCircle,
  IconShieldCheck,
  IconUndo,
} from './Icons';

interface ExceptionsPanelProps {
  report: ReconciliationReport;
  resolutions: ResolutionMap;
  onResolve: (exceptionId: string, option: ResolutionOption) => void;
  onUndo: (exceptionId: string) => void;
  onJumpToExports: () => void;
}

export function ExceptionsPanel({
  report,
  resolutions,
  onResolve,
  onUndo,
  onJumpToExports,
}: ExceptionsPanelProps) {
  const openCount = report.unresolvedRedCount + report.unresolvedAmberCount;

  if (report.exceptions.length === 0) {
    return (
      <div className="guidance-banner is-green" style={{ marginTop: 0 }}>
        <div className="guidance-left">
          <IconCheckCircle size={18} />
          <div>
            <strong>Zero Exceptions Found:</strong> Every statement, bank deposit, expense category,
            and Section 24 mortgage interest line reconciled cleanly.
          </div>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={onJumpToExports}>
          Proceed to Xero &amp; HMRC Export
          <IconArrowRight size={14} />
        </button>
      </div>
    );
  }

  return (
    <div className="exc-stack">
      {openCount === 0 && (
        <div className="guidance-banner is-green" style={{ marginTop: 0 }}>
          <div className="guidance-left">
            <IconCheckCircle size={18} />
            <div>
              <strong>All {report.exceptions.length} Exceptions Signed Off!</strong> SA105 boxes and
              Xero journal entries have been recalculated live.
            </div>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={onJumpToExports}>
            Export Xero Journal &amp; HMRC JSON
            <IconArrowRight size={14} />
          </button>
        </div>
      )}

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
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span
                    className={`badge ${
                      exc.resolved
                        ? 'badge-green'
                        : exc.severity === 'RED'
                          ? 'badge-red'
                          : 'badge-amber'
                    }`}
                  >
                    {exc.resolved ? (
                      <IconCheckCircle size={12} />
                    ) : exc.severity === 'RED' ? (
                      <IconAlertOctagon size={12} />
                    ) : (
                      <IconAlertTriangle size={12} />
                    )}
                    {exc.resolved
                      ? 'Signed Off'
                      : exc.severity === 'RED'
                        ? 'Critical Blocker'
                        : 'Tax Judgement Required'}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>
                    {exc.propertyAddress}
                  </span>
                </div>
                <h3 className="exc-title">{exc.title}</h3>
              </div>

              <div className="mono" style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
                  AMOUNT AT RISK
                </div>
                <div style={{ fontSize: 17, fontWeight: 700 }}>{formatGBP(exc.amountAtRisk)}</div>
              </div>
            </div>

            <p className="exc-summary">{exc.summary}</p>
            <div className="exc-ref">
              <IconShieldCheck size={13} />
              {exc.hmrcReference}
            </div>

            {exc.resolved && activeRes ? (
              <div
                style={{
                  marginTop: 14,
                  padding: '10px 13px',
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
                <div
                  style={{
                    fontSize: 13,
                    color: 'var(--status-green)',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                  }}
                >
                  <IconCheckCircle size={15} />
                  Reviewer Decision Applied: {activeRes.label}
                </div>
                <button
                  id={`btn-undo-${exc.id}`}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onUndo(exc.id)}
                >
                  <IconUndo size={13} />
                  Undo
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
