import { useEffect, useMemo, useRef, useState } from 'react';
import { LONDON_PORTFOLIOS } from './data/londonFixtures';
import { formatGBP, reconcilePortfolio } from './engine/reconciler';
import type {
  ClientPortfolio,
  ReconciliationReport,
  ResolutionMap,
  ResolutionOption,
  TrafficLight,
} from './types/mtd';
import { PortfolioSidebar } from './components/PortfolioSidebar';
import { ReconciliationTable } from './components/ReconciliationTable';
import { ExceptionsPanel } from './components/ExceptionsPanel';
import { HmrcForm17Panel } from './components/HmrcForm17Panel';
import { ExportsAndChasePanel } from './components/ExportsAndChasePanel';
import { CsvUploadModal } from './components/CsvUploadModal';
import {
  IconAlertOctagon,
  IconAlertTriangle,
  IconArrowRight,
  IconBuilding,
  IconCheckCircle,
  IconUndo,
  IconUpload,
} from './components/Icons';

type WorkspaceTab = 'reconciliation' | 'exceptions' | 'hmrc' | 'exports';

interface ToastState {
  message: string;
  undo?: () => void;
}

export default function App() {
  const [portfolios, setPortfolios] = useState<ClientPortfolio[]>(LONDON_PORTFOLIOS);
  const [selectedId, setSelectedId] = useState<string>(LONDON_PORTFOLIOS[0].id);
  const [filter, setFilter] = useState<'ALL' | TrafficLight>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('reconciliation');
  const [resolutionsByClient, setResolutionsByClient] = useState<
    Record<string, ResolutionMap>
  >({});
  const [uploadOpen, setUploadOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (message: string, undo?: () => void) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ message, undo });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4500);
  };

  const reportsById = useMemo(() => {
    const map: Record<string, ReconciliationReport> = {};
    for (const p of portfolios) {
      map[p.id] = reconcilePortfolio(p, resolutionsByClient[p.id] ?? {});
    }
    return map;
  }, [portfolios, resolutionsByClient]);

  const practiceStats = useMemo(() => {
    const allReports = Object.values(reportsById);
    const readyCount = allReports.filter((r) => r.trafficLight === 'GREEN').length;
    const totalClients = allReports.length;
    return {
      readyCount,
      totalClients,
      readyPct: totalClients > 0 ? Math.round((readyCount / totalClients) * 100) : 0,
      totalGross: allReports.reduce((s, r) => s + r.totalGrossRent, 0),
      totalVariance: allReports.reduce((s, r) => s + r.totalUnexplainedVariance, 0),
      openExceptions: allReports.reduce(
        (s, r) => s + r.unresolvedRedCount + r.unresolvedAmberCount,
        0
      ),
      hoursSaved: allReports.reduce((s, r) => s + r.estimatedMinutesSaved, 0) / 60,
    };
  }, [reportsById]);

  const activeClient =
    portfolios.find((p) => p.id === selectedId) ?? portfolios[0];
  const activeReport = reportsById[activeClient.id];
  const activeResolutions = resolutionsByClient[activeClient.id] ?? {};

  // Keyboard shortcuts for fast practitioner triage (1-4 tabs, ↑/↓ clients, Esc close modal)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (e.key === 'Escape' && uploadOpen) {
        setUploadOpen(false);
        return;
      }
      if (tag === 'INPUT' || tag === 'TEXTAREA' || uploadOpen) return;

      if (e.key === '1') setActiveTab('reconciliation');
      else if (e.key === '2') setActiveTab('exceptions');
      else if (e.key === '3') setActiveTab('hmrc');
      else if (e.key === '4') setActiveTab('exports');
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const idx = portfolios.findIndex((p) => p.id === activeClient.id);
        if (idx === -1) return;
        const nextIdx =
          e.key === 'ArrowDown'
            ? (idx + 1) % portfolios.length
            : (idx - 1 + portfolios.length) % portfolios.length;
        setSelectedId(portfolios[nextIdx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeClient.id, portfolios, uploadOpen]);

  const handleResolve = (exceptionId: string, option: ResolutionOption) => {
    const clientId = activeClient.id;
    setResolutionsByClient((prev) => ({
      ...prev,
      [clientId]: {
        ...(prev[clientId] ?? {}),
        [exceptionId]: {
          optionId: option.id,
          label: option.label,
          action: option.action,
        },
      },
    }));
    showToast(`Applied: ${option.label}`, () => handleUndo(exceptionId, clientId));
  };

  const handleUndo = (exceptionId: string, targetClientId = activeClient.id) => {
    setResolutionsByClient((prev) => {
      const next = { ...(prev[targetClientId] ?? {}) };
      delete next[exceptionId];
      return { ...prev, [targetClientId]: next };
    });
    showToast('Reviewer decision reverted');
  };

  const handleAddUploadedPortfolio = (newPortfolio: ClientPortfolio) => {
    setPortfolios((prev) => [newPortfolio, ...prev]);
    setSelectedId(newPortfolio.id);
    setFilter('ALL');
    setActiveTab('reconciliation');
    showToast(`Reconciled ${newPortfolio.statements.length} uploaded statements for ${newPortfolio.displayName}`);
  };

  const openForActive =
    activeReport.unresolvedRedCount + activeReport.unresolvedAmberCount;

  const activeStatusBadge =
    activeReport.trafficLight === 'GREEN'
      ? { cls: 'badge-green', label: 'Ready for HMRC MTD' }
      : activeReport.trafficLight === 'AMBER'
        ? { cls: 'badge-amber', label: `${openForActive} Tax Query Open` }
        : { cls: 'badge-red', label: `${openForActive} Action Required` };

  const guidanceClass =
    activeReport.trafficLight === 'GREEN'
      ? 'is-green'
      : activeReport.trafficLight === 'AMBER'
        ? 'is-amber'
        : 'is-red';

  return (
    <div>
      {/* Top Practice Bar */}
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true">
            PC
          </div>
          <div>
            <div className="brand-title">
              PropCheck MTD
              <span className="brand-tag">London Practice</span>
            </div>
            <span className="brand-sub">
              Letting-Agent PDF Reconciliation &amp; UK Property Tax Triage
            </span>
          </div>
        </div>

        <div className="topbar-meta">
          <div className="quarter-chip mono">
            <span>Q1 2027/28 (£30k Mandate)</span>
            <strong>Due 7 Aug 2027</strong>
          </div>
          <button
            id="btn-topbar-upload"
            type="button"
            className="btn btn-dark-outline btn-sm"
            onClick={() => setUploadOpen(true)}
          >
            <IconUpload size={14} />
            Upload PDFs / CSVs
          </button>
        </div>
      </header>

      {/* Unified Practice Command Strip */}
      <section className="command-strip" aria-label="Practice Q1 MTD Readiness">
        <div className="command-bar">
          <div className="readiness-block">
            <div className="readiness-top">
              <span className="kpi-label">Q1 Practice Filing Readiness</span>
              <span className="mono" style={{ fontSize: 13, fontWeight: 700 }}>
                {practiceStats.readyCount}/{practiceStats.totalClients} Ready ({practiceStats.readyPct}%)
              </span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${practiceStats.readyPct}%` }}
              />
            </div>
            <div className="kpi-sub">Sign off open flags below to unlock 1-click Xero &amp; HMRC export</div>
          </div>

          <div className="metric-cell">
            <div className="kpi-label">Q1 Gross Rent</div>
            <div className="kpi-value mono">{formatGBP(practiceStats.totalGross)}</div>
            <div className="kpi-sub">Grossed up from agent PDFs</div>
          </div>

          <div className="metric-cell">
            <div className="kpi-label">Bank Variance</div>
            <div
              className={`kpi-value mono ${
                practiceStats.totalVariance > 0 ? 'text-red' : 'text-green'
              }`}
            >
              {formatGBP(practiceStats.totalVariance)}
            </div>
            <div className="kpi-sub">Unexplained remittance deltas</div>
          </div>

          <div className="metric-cell">
            <div className="kpi-label">Open Audit Flags</div>
            <div
              className={`kpi-value mono ${
                practiceStats.openExceptions > 0 ? 'text-amber' : 'text-green'
              }`}
            >
              {practiceStats.openExceptions}
            </div>
            <div className="kpi-sub">Capital traps &amp; missing PDFs</div>
          </div>

          <div className="metric-cell">
            <div className="kpi-label">Est. Staff Saved</div>
            <div className="kpi-value mono text-green">
              {practiceStats.hoursSaved.toFixed(1)} hrs
            </div>
            <div className="kpi-sub">vs manual statement keying</div>
          </div>
        </div>
      </section>

      {/* Main 2-Pane Workbench */}
      <main className="workbench">
        <PortfolioSidebar
          portfolios={portfolios}
          reportsById={reportsById}
          selectedId={activeClient.id}
          filter={filter}
          searchQuery={searchQuery}
          onSelect={(id) => {
            setSelectedId(id);
            setActiveTab('reconciliation');
          }}
          onFilterChange={setFilter}
          onSearchChange={setSearchQuery}
          onOpenUpload={() => setUploadOpen(true)}
        />

        <section className="workspace" aria-label="Client Reconciliation Workspace">
          <div className="workspace-header">
            <div className="workspace-title-row">
              <div>
                <h1 className="workspace-h1">{activeClient.displayName}</h1>
                <p className="workspace-subtitle">
                  Ref <span className="mono">{activeClient.practiceRef}</span> · Manager:{' '}
                  {activeClient.accountManager} · Period{' '}
                  <span className="mono">
                    {activeClient.periodStart} → {activeClient.periodEnd}
                  </span>
                </p>
              </div>
              <span
                className={`badge ${activeStatusBadge.cls}`}
                style={{ padding: '5px 12px', fontSize: 12 }}
              >
                <span className="badge-dot" />
                {activeStatusBadge.label}
              </span>
            </div>

            <div className="property-pills">
              {activeClient.properties.map((prop) => (
                <span key={prop.id} className="property-pill">
                  <IconBuilding size={13} />
                  <strong>{prop.postcode}</strong> ({prop.borough}) · {prop.lettingAgent} ·{' '}
                  <span className="mono">
                    {prop.ownership.map((o) => `${o.sharePct}%`).join('/')}
                    {prop.ownership.some((o) => o.form17Elected) ? ' Form 17' : ''}
                  </span>
                </span>
              ))}
            </div>

            {/* Guided Next-Step Banner */}
            <div className={`guidance-banner ${guidanceClass}`}>
              <div className="guidance-left">
                {activeReport.trafficLight === 'GREEN' ? (
                  <IconCheckCircle size={17} />
                ) : activeReport.trafficLight === 'RED' ? (
                  <IconAlertOctagon size={17} />
                ) : (
                  <IconAlertTriangle size={17} />
                )}
                <div>
                  {activeReport.trafficLight === 'GREEN' ? (
                    <>
                      <strong>Verified &amp; Ready to File:</strong> All statements reconciled to
                      £0.00 variance and SA105 boxes are locked for Xero &amp; HMRC MTD export.
                    </>
                  ) : (
                    <>
                      <strong>
                        {openForActive} {openForActive === 1 ? 'item' : 'items'} blocking Q1 sign-off:
                      </strong>{' '}
                      {activeReport.exceptions
                        .filter((e) => !e.resolved)
                        .slice(0, 2)
                        .map((e) => e.title)
                        .join(' · ')}
                      {openForActive > 2 ? ` (+${openForActive - 2} more)` : ''}
                    </>
                  )}
                </div>
              </div>

              {activeReport.trafficLight === 'GREEN' ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setActiveTab('exports')}
                >
                  Open Xero &amp; HMRC Exports
                  <IconArrowRight size={13} />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setActiveTab('exceptions')}
                >
                  Review Exceptions
                  <IconArrowRight size={13} />
                </button>
              )}
            </div>

            <div className="workspace-summary-bar">
              <div className="mini-stat">
                <div className="mini-stat-label">Q1 Gross Rental Income</div>
                <div className="mini-stat-val mono">{formatGBP(activeReport.totalGrossRent)}</div>
              </div>
              <div className="mini-stat">
                <div className="mini-stat-label">Allowable Expenses (SA105)</div>
                <div className="mini-stat-val mono">
                  {formatGBP(activeReport.totalAllowableExpenses)}
                </div>
              </div>
              <div className="mini-stat">
                <div className="mini-stat-label">Section 24 Finance Costs</div>
                <div className="mini-stat-val mono" style={{ color: 'var(--status-blue)' }}>
                  {formatGBP(activeReport.totalSection24FinanceCosts)}
                </div>
              </div>
              <div className="mini-stat">
                <div className="mini-stat-label">Unexplained Bank Variance</div>
                <div
                  className={`mini-stat-val mono ${
                    activeReport.totalUnexplainedVariance > 0 ? 'text-red' : 'text-green'
                  }`}
                >
                  {formatGBP(activeReport.totalUnexplainedVariance)}
                </div>
              </div>
            </div>
          </div>

          <nav className="tab-bar" role="tablist" aria-label="Client audit views">
            <button
              id="tab-reconciliation"
              type="button"
              role="tab"
              aria-selected={activeTab === 'reconciliation'}
              className={`tab-btn ${activeTab === 'reconciliation' ? 'active' : ''}`}
              onClick={() => setActiveTab('reconciliation')}
            >
              <span className="kbd">1</span>
              Statement-to-Bank Proof
              <span className="tab-count">{activeReport.statementMatches.length}</span>
            </button>

            <button
              id="tab-exceptions"
              type="button"
              role="tab"
              aria-selected={activeTab === 'exceptions'}
              className={`tab-btn ${activeTab === 'exceptions' ? 'active' : ''}`}
              onClick={() => setActiveTab('exceptions')}
            >
              <span className="kbd">2</span>
              Tax Exceptions
              <span className={`tab-count ${openForActive > 0 ? 'alert' : ''}`}>
                {openForActive} open
              </span>
            </button>

            <button
              id="tab-hmrc"
              type="button"
              role="tab"
              aria-selected={activeTab === 'hmrc'}
              className={`tab-btn ${activeTab === 'hmrc' ? 'active' : ''}`}
              onClick={() => setActiveTab('hmrc')}
            >
              <span className="kbd">3</span>
              Form 17 &amp; HMRC Boxes
              <span className="tab-count">{activeReport.ownerSummaries.length}</span>
            </button>

            <button
              id="tab-exports"
              type="button"
              role="tab"
              aria-selected={activeTab === 'exports'}
              className={`tab-btn ${activeTab === 'exports' ? 'active' : ''}`}
              onClick={() => setActiveTab('exports')}
            >
              <span className="kbd">4</span>
              Xero Export &amp; Chase
            </button>
          </nav>

          <div className="tab-body">
            {activeTab === 'reconciliation' && (
              <ReconciliationTable
                key={activeClient.id}
                client={activeClient}
                report={activeReport}
                onJumpToExceptions={() => setActiveTab('exceptions')}
              />
            )}

            {activeTab === 'exceptions' && (
              <ExceptionsPanel
                report={activeReport}
                resolutions={activeResolutions}
                onResolve={handleResolve}
                onUndo={(excId) => handleUndo(excId)}
                onJumpToExports={() => setActiveTab('exports')}
              />
            )}

            {activeTab === 'hmrc' && (
              <HmrcForm17Panel
                client={activeClient}
                report={activeReport}
                onNotify={(msg) => showToast(msg)}
              />
            )}

            {activeTab === 'exports' && (
              <ExportsAndChasePanel
                client={activeClient}
                report={activeReport}
                onNotify={(msg) => showToast(msg)}
              />
            )}
          </div>
        </section>
      </main>

      {uploadOpen && (
        <CsvUploadModal
          onClose={() => setUploadOpen(false)}
          onCreatePortfolio={handleAddUploadedPortfolio}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <IconCheckCircle size={16} style={{ color: '#8fe8c7', flexShrink: 0 }} />
          <span style={{ flex: 1 }}>{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              className="btn btn-dark-outline btn-sm"
              onClick={() => {
                toast.undo?.();
                setToast(null);
              }}
            >
              <IconUndo size={12} />
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
