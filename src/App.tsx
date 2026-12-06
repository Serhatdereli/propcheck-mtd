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
import { LandingView } from './components/LandingView';
import { GuidedTourBar } from './components/GuidedTourBar';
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
type AppView = 'overview' | 'demo';

interface ToastState {
  message: string;
  undo?: () => void;
}

const STAGE_ORDER: WorkspaceTab[] = ['reconciliation', 'exceptions', 'hmrc', 'exports'];
const TOUR_DEMO_CLIENT_ID = 'patel-portfolio';

interface ParsedHashRoute {
  view: AppView;
  tour: boolean;
  scrollToPilot: boolean;
}

function parseHashRoute(hash: string): ParsedHashRoute {
  const clean = hash.replace(/^#/, '').trim();
  if (clean === 'demo' || clean.startsWith('demo?')) {
    const queryIdx = clean.indexOf('?');
    const params = new URLSearchParams(queryIdx >= 0 ? clean.slice(queryIdx + 1) : '');
    const tourParam = params.get('tour');
    return {
      view: 'demo',
      tour: tourParam === '1' || tourParam === 'true',
      scrollToPilot: false,
    };
  }
  if (clean === 'pilot' || clean === 'pilot-section') {
    return { view: 'overview', tour: false, scrollToPilot: true };
  }
  return { view: 'overview', tour: false, scrollToPilot: false };
}

export default function App() {
  const initialRoute = useMemo(
    () => parseHashRoute(typeof window !== 'undefined' ? window.location.hash : ''),
    []
  );
  const [portfolios, setPortfolios] = useState<ClientPortfolio[]>(LONDON_PORTFOLIOS);
  const [view, setView] = useState<AppView>(initialRoute.view);
  const [tourStep, setTourStep] = useState<number | null>(initialRoute.tour ? 0 : null);
  const [selectedId, setSelectedId] = useState<string>(
    initialRoute.tour ? TOUR_DEMO_CLIENT_ID : LONDON_PORTFOLIOS[0].id
  );
  const [filter, setFilter] = useState<'ALL' | TrafficLight>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('reconciliation');
  const [resolutionsByClient, setResolutionsByClient] = useState<
    Record<string, ResolutionMap>
  >({});
  const [uploadOpen, setUploadOpen] = useState(false);
  const [autoLoadUploadPdfs, setAutoLoadUploadPdfs] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (message: string, undo?: () => void) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ message, undo });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4500);
  };

  useEffect(() => {
    if (initialRoute.scrollToPilot) {
      window.setTimeout(() => {
        document.getElementById('pilot-section')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 80);
    }

    const onHashChange = () => {
      const next = parseHashRoute(window.location.hash);
      setView(next.view);
      if (next.tour) {
        setTourStep(0);
        setFilter('ALL');
        setSearchQuery('');
        setSelectedId(TOUR_DEMO_CLIENT_ID);
        setActiveTab('reconciliation');
      } else {
        setTourStep(null);
      }
      if (next.scrollToPilot) {
        window.setTimeout(() => {
          document.getElementById('pilot-section')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 60);
      }
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [initialRoute.scrollToPilot]);

  const goToOverview = () => {
    setView('overview');
    setTourStep(null);
    window.history.replaceState(null, '', '#overview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const launchDemo = (startTour: boolean) => {
    setView('demo');
    setFilter('ALL');
    setSearchQuery('');
    if (startTour) {
      setSelectedId(TOUR_DEMO_CLIENT_ID);
      setActiveTab('reconciliation');
      setTourStep(0);
      window.history.replaceState(null, '', '#demo?tour=1');
    } else {
      setTourStep(null);
      window.history.replaceState(null, '', '#demo');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTourGoStep = (nextStep: number) => {
    const clamped = Math.max(0, Math.min(STAGE_ORDER.length - 1, Math.trunc(nextStep)));
    setTourStep(clamped);
    setSelectedId(TOUR_DEMO_CLIENT_ID);
    setActiveTab(STAGE_ORDER[clamped]);
  };

  const handleCloseTour = () => {
    setTourStep(null);
    window.history.replaceState(null, '', '#demo');
  };

  const handleOpenUploadWithSamples = () => {
    setView('demo');
    setAutoLoadUploadPdfs(true);
    setUploadOpen(true);
    if (!window.location.hash.startsWith('#demo')) {
      window.history.replaceState(null, '', '#demo');
    }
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (e.key === 'Escape' && uploadOpen) {
        setUploadOpen(false);
        setAutoLoadUploadPdfs(false);
        return;
      }
      if (
        view !== 'demo' ||
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        uploadOpen
      ) {
        return;
      }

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
  }, [activeClient.id, portfolios, uploadOpen, view]);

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
    setView('demo');
    setTourStep(null);
    setAutoLoadUploadPdfs(false);
    window.history.replaceState(null, '', '#demo');
    setSelectedId(newPortfolio.id);
    setFilter('ALL');
    setActiveTab('reconciliation');
    showToast(
      `Reconciled ${newPortfolio.statements.length} uploaded statements for ${newPortfolio.displayName}`
    );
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

  // Waterfall proportions
  const gross = Math.max(1, activeReport.totalGrossRent);
  const netProfit = Math.max(
    0,
    activeReport.totalGrossRent - activeReport.totalAllowableExpenses
  );
  const expPct = Math.min(100, Math.round((activeReport.totalAllowableExpenses / gross) * 100));
  const profitPct = Math.max(0, 100 - expPct);

  const stage1Done =
    activeReport.totalUnexplainedVariance === 0 &&
    activeReport.pennyReconciledStatements === activeReport.totalExpectedStatements;
  const stage2Done = openForActive === 0;
  const stage3Done = activeReport.ownerSummaries.length > 0;
  const stage4Ready = activeReport.trafficLight === 'GREEN';

  const currentStageIdx = STAGE_ORDER.indexOf(activeTab);
  const nextStage =
    currentStageIdx < STAGE_ORDER.length - 1 ? STAGE_ORDER[currentStageIdx + 1] : null;
  const nextStageLabels: Record<WorkspaceTab, string> = {
    reconciliation: 'Stage 01 · Statement Proof',
    exceptions: 'Stage 02 · Tax Triage',
    hmrc: 'Stage 03 · Form 17 & SA105',
    exports: 'Stage 04 · Xero & HMRC Filing',
  };

  return (
    <div>
      {/* Top Practice Bar with Bespoke Architectural Crest */}
      <header className="topbar">
        <button
          type="button"
          className="brand-lockup brand-lockup-btn"
          onClick={goToOverview}
          aria-label="Return to PropCheck MTD Overview"
        >
          <div className="brand-crest" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 10.5 12 3l9 7.5" />
              <path d="M5 9.5V20h14V9.5" />
              <path d="m9 14.5 2 2 4.5-4.5" />
            </svg>
          </div>
          <div>
            <div className="brand-title">
              PropCheck MTD
              <span className="brand-tag">London Practice</span>
            </div>
            <span className="brand-sub">
              Letting-Agent PDF Reconciliation &amp; UK Property Tax Workbench
            </span>
          </div>
        </button>

        <div className="topbar-meta">
          <nav className="topbar-nav" aria-label="Primary View Switcher">
            <button
              id="nav-overview"
              type="button"
              className={`topbar-nav-btn ${view === 'overview' ? 'is-active' : ''}`}
              aria-current={view === 'overview' ? 'page' : undefined}
              onClick={goToOverview}
            >
              Overview
            </button>
            <button
              id="nav-demo"
              type="button"
              className={`topbar-nav-btn ${view === 'demo' && tourStep === null ? 'is-active' : ''}`}
              aria-current={view === 'demo' && tourStep === null ? 'page' : undefined}
              onClick={() => launchDemo(false)}
            >
              Live Demo ({portfolios.length} Clients)
            </button>
            <button
              id="nav-tour"
              type="button"
              className={`topbar-nav-btn is-tour-cta ${tourStep !== null ? 'is-active' : ''}`}
              aria-current={tourStep !== null ? 'page' : undefined}
              onClick={() => launchDemo(true)}
            >
              60s Tour
            </button>
          </nav>

          <div className="quarter-chip mono">
            <span>Q1 2027/28 (£30k Mandate)</span>
            <strong>Due 7 Aug 2027</strong>
          </div>
          <button
            id="btn-topbar-upload"
            type="button"
            className="btn btn-dark-outline btn-sm"
            onClick={() => {
              setAutoLoadUploadPdfs(false);
              setUploadOpen(true);
            }}
          >
            <IconUpload size={14} />
            Upload PDFs / CSVs
          </button>
        </div>
      </header>

      {view === 'overview' ? (
        <LandingView
          onLaunchDemo={launchDemo}
          onOpenUploadInDemo={handleOpenUploadWithSamples}
          totalClients={practiceStats.totalClients}
          totalQ1Gross={practiceStats.totalGross}
          onNotify={(msg) => showToast(msg)}
        />
      ) : (
        <>
          {tourStep !== null && (
            <GuidedTourBar
              step={tourStep}
              onGoStep={handleTourGoStep}
              onOpenUpload={handleOpenUploadWithSamples}
              onClose={handleCloseTour}
            />
          )}

          {/* Unified Practice Command Strip */}
          <section className="command-strip" aria-label="Practice Q1 MTD Readiness">
        <div className="command-bar">
          <div className="readiness-block">
            <div className="readiness-top">
              <span className="kpi-label">Q1 Filing Readiness</span>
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
            <div className="kpi-sub">Clear open flags to unlock Xero &amp; HMRC filing</div>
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

        <section className="workspace" aria-label="Client Reconciliation Pipeline">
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

            {/* Q1 Cashflow & Tax Waterfall Strip */}
            <div className="waterfall-box">
              <div className="waterfall-header">
                <span>Q1 UK Property Economics Waterfall</span>
                <span className="mono" style={{ color: 'var(--text-primary)' }}>
                  Gross Rent: {formatGBP(activeReport.totalGrossRent)}
                </span>
              </div>
              <div className="waterfall-track" aria-label="Profit vs Allowable Expenses breakdown">
                <div className="wf-seg profit" style={{ width: `${profitPct}%` }} />
                <div className="wf-seg expenses" style={{ width: `${expPct}%` }} />
              </div>
              <div className="waterfall-legend">
                <span className="legend-item">
                  <span className="legend-swatch" style={{ background: '#0a523b' }} />
                  Taxable Profit (Pre-Sec 24):{' '}
                  <strong className="mono">{formatGBP(netProfit)}</strong> ({profitPct}%)
                </span>
                <span className="legend-item">
                  <span className="legend-swatch" style={{ background: '#c59132' }} />
                  Allowable SA105 Expenses:{' '}
                  <strong className="mono">{formatGBP(activeReport.totalAllowableExpenses)}</strong> ({expPct}%)
                </span>
                <span className="legend-item">
                  <span className="legend-swatch" style={{ background: '#2563eb' }} />
                  Sec 24 Finance Costs (Box 44):{' '}
                  <strong className="mono">{formatGBP(activeReport.totalSection24FinanceCosts)}</strong>
                </span>
                {activeReport.totalUnexplainedVariance > 0 && (
                  <span className="legend-item text-red">
                    <strong>
                      Bank Variance: {formatGBP(activeReport.totalUnexplainedVariance)}
                    </strong>
                  </span>
                )}
              </div>
            </div>

            {/* Guided Next-Step Action Banner */}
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
                      £0.00 variance. Proceed to Stage 04 to test Xero push &amp; HMRC Sandbox dry-run.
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
                  Stage 04 · Filing
                  <IconArrowRight size={13} />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setActiveTab('exceptions')}
                >
                  Stage 02 · Resolve
                  <IconArrowRight size={13} />
                </button>
              )}
            </div>
          </div>

          {/* Explicit 4-Stage Filing Pipeline Stepper */}
          <nav className="pipeline-rail" role="tablist" aria-label="4-Stage MTD Filing Pipeline">
            <button
              id="tab-reconciliation"
              type="button"
              role="tab"
              aria-selected={activeTab === 'reconciliation'}
              className={`pipeline-step ${activeTab === 'reconciliation' ? 'active' : ''}`}
              onClick={() => setActiveTab('reconciliation')}
            >
              <div className="pipeline-step-top">
                <span className="pipeline-num">STAGE 01</span>
                {stage1Done ? (
                  <span className="badge badge-green">Matched</span>
                ) : (
                  <span className="badge badge-red">Variance</span>
                )}
              </div>
              <span className="pipeline-title">Statement-to-Bank Proof</span>
              <span className="pipeline-meta mono">
                {activeReport.pennyReconciledStatements}/{activeReport.totalExpectedStatements} penny-matched
              </span>
            </button>

            <button
              id="tab-exceptions"
              type="button"
              role="tab"
              aria-selected={activeTab === 'exceptions'}
              className={`pipeline-step ${activeTab === 'exceptions' ? 'active' : ''}`}
              onClick={() => setActiveTab('exceptions')}
            >
              <div className="pipeline-step-top">
                <span className="pipeline-num">STAGE 02</span>
                {stage2Done ? (
                  <span className="badge badge-green">Cleared</span>
                ) : (
                  <span className="badge badge-amber">{openForActive} Open</span>
                )}
              </div>
              <span className="pipeline-title">UK Tax Triage</span>
              <span className="pipeline-meta">PIM2030 · Sec 24 · Duplicates</span>
            </button>

            <button
              id="tab-hmrc"
              type="button"
              role="tab"
              aria-selected={activeTab === 'hmrc'}
              className={`pipeline-step ${activeTab === 'hmrc' ? 'active' : ''}`}
              onClick={() => setActiveTab('hmrc')}
            >
              <div className="pipeline-step-top">
                <span className="pipeline-num">STAGE 03</span>
                {stage3Done && <span className="badge badge-blue">{activeReport.ownerSummaries.length} Owners</span>}
              </div>
              <span className="pipeline-title">Form 17 &amp; SA105 Boxes</span>
              <span className="pipeline-meta">Threshold ruler &amp; HMRC JSON</span>
            </button>

            <button
              id="tab-exports"
              type="button"
              role="tab"
              aria-selected={activeTab === 'exports'}
              className={`pipeline-step ${activeTab === 'exports' ? 'active' : ''}`}
              onClick={() => setActiveTab('exports')}
            >
              <div className="pipeline-step-top">
                <span className="pipeline-num">STAGE 04</span>
                {stage4Ready ? (
                  <span className="badge badge-green">Ready</span>
                ) : (
                  <span className="badge badge-neutral">Draft</span>
                )}
              </div>
              <span className="pipeline-title">Xero &amp; HMRC Filing</span>
              <span className="pipeline-meta">OAuth push &amp; Sandbox dry-run</span>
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

            {/* Guided Pipeline Footer */}
            {nextStage && (
              <div className="stage-footer">
                <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  Keyboard tip: press <span className="kbd">1</span>–<span className="kbd">4</span>{' '}
                  to move across pipeline stages.
                </span>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setActiveTab(nextStage)}
                >
                  Continue to {nextStageLabels[nextStage]}
                  <IconArrowRight size={14} />
                </button>
              </div>
            )}
          </div>
        </section>
      </main>
        </>
      )}

      {uploadOpen && (
        <CsvUploadModal
          onClose={() => {
            setUploadOpen(false);
            setAutoLoadUploadPdfs(false);
          }}
          onCreatePortfolio={handleAddUploadedPortfolio}
          autoLoadSamplePdfs={autoLoadUploadPdfs}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <IconCheckCircle size={16} style={{ color: '#d9aa4b', flexShrink: 0 }} />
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
