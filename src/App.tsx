import { useMemo, useState } from 'react';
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

type WorkspaceTab = 'reconciliation' | 'exceptions' | 'hmrc' | 'exports';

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

  // Recompute deterministic reconciliation reports for every client whenever resolutions change
  const reportsById = useMemo(() => {
    const map: Record<string, ReconciliationReport> = {};
    for (const p of portfolios) {
      map[p.id] = reconcilePortfolio(p, resolutionsByClient[p.id] ?? {});
    }
    return map;
  }, [portfolios, resolutionsByClient]);

  // Practice-wide KPIs
  const practiceStats = useMemo(() => {
    const allReports = Object.values(reportsById);
    return {
      readyCount: allReports.filter((r) => r.trafficLight === 'GREEN').length,
      totalClients: allReports.length,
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

  const handleResolve = (exceptionId: string, option: ResolutionOption) => {
    setResolutionsByClient((prev) => ({
      ...prev,
      [activeClient.id]: {
        ...(prev[activeClient.id] ?? {}),
        [exceptionId]: {
          optionId: option.id,
          label: option.label,
          action: option.action,
        },
      },
    }));
  };

  const handleUndo = (exceptionId: string) => {
    setResolutionsByClient((prev) => {
      const next = { ...(prev[activeClient.id] ?? {}) };
      delete next[exceptionId];
      return { ...prev, [activeClient.id]: next };
    });
  };

  const handleAddUploadedPortfolio = (newPortfolio: ClientPortfolio) => {
    setPortfolios((prev) => [newPortfolio, ...prev]);
    setSelectedId(newPortfolio.id);
    setFilter('ALL');
    setActiveTab('reconciliation');
  };

  const openForActive =
    activeReport.unresolvedRedCount + activeReport.unresolvedAmberCount;

  const activeStatusBadge =
    activeReport.trafficLight === 'GREEN'
      ? { cls: 'badge-green', label: 'Ready for HMRC MTD Submission' }
      : activeReport.trafficLight === 'AMBER'
        ? { cls: 'badge-amber', label: `${openForActive} Tax Query Pending Sign-Off` }
        : { cls: 'badge-red', label: `${openForActive} Variance / Blocker Open` };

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
              <span className="badge badge-green" style={{ fontSize: 10 }}>
                London Practice MVP
              </span>
            </div>
            <span className="brand-sub">
              Letting-Agent Statement Reconciliation &amp; MTD ITSA Tax Triage
            </span>
          </div>
        </div>

        <div className="topbar-meta">
          <div className="quarter-chip mono">
            <span>Q1 2027/28 (£30k Mandate Live)</span>
            <strong>Due 7 Aug 2027</strong>
          </div>
          <button
            id="btn-topbar-upload"
            type="button"
            className="btn btn-dark-outline btn-sm"
            onClick={() => setUploadOpen(true)}
          >
            Upload PDFs / CSVs
          </button>
        </div>
      </header>

      {/* Practice-Wide KPI Strip */}
      <section className="kpi-strip" aria-label="Practice Q1 MTD Summary Metrics">
        <div className="kpi-card">
          <div className="kpi-label">Portfolios Ready to File</div>
          <div className="kpi-value mono">
            {practiceStats.readyCount} / {practiceStats.totalClients}
          </div>
          <div className="kpi-sub">Resolve flags below to turn Green</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Q1 Gross Rent Processed</div>
          <div className="kpi-value mono">{formatGBP(practiceStats.totalGross)}</div>
          <div className="kpi-sub">Grossed up from agent remittances</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Unexplained Bank Variance</div>
          <div
            className={`kpi-value mono ${
              practiceStats.totalVariance > 0 ? 'text-red' : 'text-green'
            }`}
          >
            {formatGBP(practiceStats.totalVariance)}
          </div>
          <div className="kpi-sub">Across all London letting agents</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Open Audit Exceptions</div>
          <div
            className={`kpi-value mono ${
              practiceStats.openExceptions > 0 ? 'text-amber' : 'text-green'
            }`}
          >
            {practiceStats.openExceptions}
          </div>
          <div className="kpi-sub">Capital traps, duplicates &amp; missing PDFs</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Est. Bookkeeper Time Saved</div>
          <div className="kpi-value mono text-green">
            {practiceStats.hoursSaved.toFixed(1)} hrs
          </div>
          <div className="kpi-sub">Q1 prep vs manual PDF keying</div>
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
              <span className={`badge ${activeStatusBadge.cls}`} style={{ padding: '5px 12px', fontSize: 12 }}>
                <span className="badge-dot" />
                {activeStatusBadge.label}
              </span>
            </div>

            <div className="property-pills">
              {activeClient.properties.map((prop) => (
                <span key={prop.id} className="property-pill">
                  <strong>{prop.postcode}</strong> ({prop.borough}) · {prop.lettingAgent} ·{' '}
                  <span className="mono">
                    {prop.ownership.map((o) => `${o.sharePct}%`).join('/')}
                    {prop.ownership.some((o) => o.form17Elected) ? ' Form 17' : ''}
                  </span>
                </span>
              ))}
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
              1. Statement-to-Bank Reconciliation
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
              2. Tax Exceptions &amp; Triage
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
              3. Form 17 &amp; HMRC MTD Boxes
              <span className="tab-count">{activeReport.ownerSummaries.length} owners</span>
            </button>

            <button
              id="tab-exports"
              type="button"
              role="tab"
              aria-selected={activeTab === 'exports'}
              className={`tab-btn ${activeTab === 'exports' ? 'active' : ''}`}
              onClick={() => setActiveTab('exports')}
            >
              4. Xero Export &amp; Client Chase
            </button>
          </nav>

          <div className="tab-body">
            {activeTab === 'reconciliation' && (
              <ReconciliationTable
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
                onUndo={handleUndo}
              />
            )}

            {activeTab === 'hmrc' && (
              <HmrcForm17Panel client={activeClient} report={activeReport} />
            )}

            {activeTab === 'exports' && (
              <ExportsAndChasePanel client={activeClient} report={activeReport} />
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
    </div>
  );
}
