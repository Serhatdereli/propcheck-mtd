import { useState, type FormEvent } from 'react';
import '../landing.css';
import { formatGBP } from '../engine/reconciler';
import {
  IconAlertOctagon,
  IconArrowRight,
  IconBuilding,
  IconCheckCircle,
  IconCopy,
  IconDownload,
  IconFileText,
  IconShieldCheck,
  IconUpload,
} from './Icons';

export interface LandingViewProps {
  onLaunchDemo: (startTour: boolean) => void;
  onOpenUploadInDemo: () => void;
  totalClients: number;
  totalQ1Gross: number;
  onNotify: (msg: string) => void;
}

type PrimaryLedger = 'Xero' | 'FreeAgent' | 'QuickBooks' | 'TaxCalc / IRIS';

interface FoundingTier {
  id: 'boutique' | 'growth' | 'mid-tier';
  name: string;
  listMonthly: number;
  foundingMonthly: number;
  includedLandlords: number;
  overageRate: number;
  highlights: string;
}

const LONDON_COMPAT_AGENTS: Array<{ name: string; isPlatform?: boolean }> = [
  { name: 'Dexters' },
  { name: 'Foxtons' },
  { name: 'Chestertons' },
  { name: 'Savills' },
  { name: 'Knight Frank' },
  { name: 'Winkworth' },
  { name: 'Hamptons' },
  { name: 'KFH' },
  { name: 'JLL' },
  { name: 'Marsh & Parsons' },
  { name: 'Chase Buchanan' },
  { name: 'Stow Brothers' },
  { name: 'Alto / Reapit / Goodlord', isPlatform: true },
];

const PIPELINE_STAGES = [
  {
    num: 'STAGE 01',
    tag: 'pdfjs-dist Client-Side',
    title: 'Binary PDF Ingestion',
    description:
      'Parses Dexters, Foxtons, Chestertons & Alto/Reapit PDFs locally in browser memory — zero PII leaves the browser. Checks Gross − Fee − VAT − Deductions − Float = Net and resolves batched payouts to exact pence.',
    foot: 'Zero PII leaves browser · Subset-sum bank matching',
    brass: false,
  },
  {
    num: 'STAGE 02',
    tag: 'PIM2030 · PIM3210 · Sec 24',
    title: 'UK Property Tax Triage',
    description:
      'Isolates only items requiring human judgement: capital vs. revenue repairs (PIM2030), replacement domestic items (PIM3210), duplicate expense claims, missing monthly PDFs, and Section 24 finance isolation in Box 44.',
    foot: '1-click reviewer sign-off with full undo audit trail',
    brass: true,
  },
  {
    num: 'STAGE 03',
    tag: '£20k / £30k / £50k Ruler',
    title: 'Form 17 Ownership Splitter & Threshold Ruler',
    description:
      'Applies Form 17 co-owner splits (e.g. 70/30 vs default 50/50) across every SA105 box and plots annualised qualifying gross on a calibrated £20k / £30k / £50k HMRC mandate ruler with dual-stream warnings.',
    foot: 'Live Phase 1, 2 & 3 HMRC cohort classification',
    brass: false,
  },
  {
    num: 'STAGE 04',
    tag: 'Xero OAuth · HMRC v6.0',
    title: 'Xero Draft Journal & HMRC MTD API v6.0 Sandbox',
    description:
      'Exports balanced double-entry Xero Draft Manual Journals (Dr === Cr verified), HMRC Property Business (MTD) API v6.0 cumulative JSON payloads, and auto-drafted client/agent chase emails.',
    foot: 'Balanced Dr = Cr journals & HMRC v6.0 dry-run',
    brass: true,
  },
];

const FOUNDING_TIERS: FoundingTier[] = [
  {
    id: 'boutique',
    name: 'Boutique',
    listMonthly: 299,
    foundingMonthly: 179,
    includedLandlords: 50,
    overageRate: 5.5,
    highlights: 'PDF & CSV ingestion, penny reconciliation, tax-rule triage, Form 17 splits, Xero CSV & HMRC JSON',
  },
  {
    id: 'growth',
    name: 'Growth',
    listMonthly: 699,
    foundingMonthly: 419,
    includedLandlords: 150,
    overageRate: 4.25,
    highlights: 'Everything in Boutique + priority custom letting-agent PDF templates, multi-user sign-off & Xero OAuth push',
  },
  {
    id: 'mid-tier',
    name: 'Mid-Tier',
    listMonthly: 1499,
    foundingMonthly: 899,
    includedLandlords: 400,
    overageRate: 3.25,
    highlights: 'Everything in Growth + direct HMRC MTD Agent API filing, white-label chase workflows & dedicated onboarding',
  },
];

function formatWholeGBP(amount: number): string {
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? '-' : '';
  return `${sign}£${Math.abs(rounded).toLocaleString('en-GB')}`;
}

function formatCurrencyCompact(amount: number): string {
  const hasPence = Math.round(amount * 100) % 100 !== 0;
  const sign = amount < 0 ? '-' : '';
  return `${sign}£${Math.abs(amount).toLocaleString('en-GB', {
    minimumFractionDigits: hasPence ? 2 : 0,
    maximumFractionDigits: hasPence ? 2 : 0,
  })}`;
}

function computeTierMonthlyCost(tier: FoundingTier, landlords: number): number {
  const extra = Math.max(0, landlords - tier.includedLandlords);
  return tier.foundingMonthly + extra * tier.overageRate;
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LandingView({
  onLaunchDemo,
  onOpenUploadInDemo,
  totalClients,
  totalQ1Gross,
  onNotify,
}: LandingViewProps) {
  // ROI & Founding Pricing Calculator State
  const [landlords, setLandlords] = useState(120);
  const [hourlyRate, setHourlyRate] = useState(70);

  // Pilot Intake State
  const [practiceName, setPracticeName] = useState('');
  const [contactName, setContactName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [primaryLedger, setPrimaryLedger] = useState<PrimaryLedger>('Xero');
  const [approxLandlords, setApproxLandlords] = useState('120');
  const [topAgents, setTopAgents] = useState('Dexters, Foxtons, Chestertons, Alto');
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedBrief, setSubmittedBrief] = useState(false);

  // Calculator math
  const hoursSavedYr = landlords * 2;
  const staffSavingsYr = hoursSavedYr * hourlyRate;

  const tierBreakdowns = FOUNDING_TIERS.map((tier) => {
    const monthlyCost = computeTierMonthlyCost(tier, landlords);
    const annualCost = monthlyCost * 12;
    const extraCount = Math.max(0, landlords - tier.includedLandlords);
    return { tier, monthlyCost, annualCost, extraCount };
  });

  const recommended = tierBreakdowns.reduce((best, candidate) =>
    candidate.annualCost < best.annualCost ? candidate : best
  );

  const annualCost = recommended.annualCost;
  const netAnnualGain = staffSavingsYr - annualCost;
  const roiMultiple = annualCost > 0 ? (staffSavingsYr / annualCost).toFixed(1) : '0.0';

  const scrollToPilot = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    document.getElementById('pilot-section')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const pilotSummaryText = [
    'PROPCHECK MTD — FEBRUARY 2027 10-STATEMENT PILOT BRIEF',
    '====================================================',
    `Practice Name:          ${practiceName.trim()}`,
    `Partner / Tax Manager:  ${contactName.trim() || 'Not specified'}`,
    `Work Email:             ${workEmail.trim()}`,
    `Primary Ledger:         ${primaryLedger}`,
    `Approx. Landlord Base:  ${approxLandlords.trim() || `${landlords} landlords`}`,
    `Top Letting Agents:     ${topAgents.trim() || 'Dexters, Foxtons, Chestertons'}`,
    `Calculator Benchmark:   ${recommended.tier.name} Founding Tier (${formatCurrencyCompact(recommended.monthlyCost)}/mo, ${roiMultiple}x projected ROI)`,
    'Requested Slot:         10-minute review in Week 1 of February 2027 (zero Jan SA interruption)',
    'Pilot Scope:            10 anonymised landlord statements + bank CSV stress-test (free, no obligation)',
    'Privacy Guardrail:      Names/NINOs redacted (CLIENT-01); client-side pdfjs-dist extraction; 14-day deletion',
  ].join('\n');

  const mailtoSubject = `Feb 2027 10-Statement MTD Pilot — ${practiceName.trim() || 'London Practice'}`;
  const mailtoHref = `mailto:pilot@propcheck-mtd.co.uk?subject=${encodeURIComponent(
    mailtoSubject
  )}&body=${encodeURIComponent(pilotSummaryText)}`;

  const handlePilotSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!practiceName.trim()) {
      setFormError('Please enter your Practice Name to generate your February pilot brief.');
      return;
    }
    if (!EMAIL_REGEX.test(workEmail.trim())) {
      setFormError('Please enter a valid work email address.');
      return;
    }
    setFormError(null);
    setSubmittedBrief(true);
    onNotify(`Pilot brief prepared for ${practiceName.trim()}`);
  };

  const handleCopyPilotBrief = async () => {
    try {
      await navigator.clipboard.writeText(pilotSummaryText);
      onNotify('Copied February 2027 pilot brief to clipboard');
    } catch {
      onNotify('Clipboard unavailable — use Open Pre-Filled Email below');
    }
  };

  const handleDownloadConfidentiality = () => {
    const confidentialityText = [
      'PROPCHECK MTD — 1-PAGE MUTUAL PILOT CONFIDENTIALITY SUMMARY',
      'Governed by the laws of England and Wales',
      '========================================================================',
      '',
      `Prepared for: ${practiceName.trim() || 'Evaluating UK Accountancy Practice'}`,
      `Contact:      ${contactName.trim() || 'Tax / Practice Partner'} (${workEmail.trim() || 'Evaluated via Pilot'})`,
      'Pilot Window: February 2027 (10 anonymised landlord statements, zero cost & zero obligation)',
      '',
      '1. UK GDPR DATA MINIMISATION & ANONYMISATION STANDARD',
      '   - All sample letting-agent statements and bank CSV rows provided during the pilot',
      '     must be anonymised prior to sharing (client names, National Insurance Numbers,',
      '     exact residential unit numbers where sensitive, and bank account numbers redacted',
      '     using synthetic references such as CLIENT-01).',
      '   - PropCheck MTD processes pilot inputs solely to demonstrate penny-exact',
      '     reconciliation, HMRC PIM2030/PIM3210/Section 24 triage, Form 17 splits,',
      '     and Xero/HMRC export outputs.',
      '',
      '2. CLIENT-SIDE BROWSER PDF PARSING (ZERO SERVER PII EXPOSURE)',
      '   - PropCheck MTD runs binary PDF text and table extraction locally in the',
      '     reviewer browser via pdfjs-dist. Raw letting-agent PDFs need not leave',
      '     your local device or touch any third-party server during evaluation.',
      '',
      '3. MUTUAL CONFIDENTIALITY & 14-DAY DELETION GUARANTEE',
      '   - Both parties agree to treat shared sample agent statement layouts, fee',
      '     structures, and product roadmap materials as strictly confidential.',
      '   - Any anonymised sample PDFs, CSVs, or reconciliation schedules shared with',
      '     PropCheck MTD for bespoke parser tuning will be permanently deleted within',
      '     14 days of pilot completion (or immediately upon written request).',
      '',
      '4. ZERO FINANCIAL OBLIGATION',
      '   - Participation in the 10-statement February 2027 stress test carries zero fee,',
      '     no auto-renewal, and no commitment unless your practice elects to lock a',
      '     Founding Partner plan (40% off Year 1) prior to 31 March 2027.',
      '',
    ].join('\n');

    downloadTextFile(
      'PropCheck_MTD_Mutual_Pilot_Confidentiality_Summary.txt',
      confidentialityText
    );
    onNotify('Downloaded 1-Page Mutual Pilot Confidentiality Summary (.txt)');
  };

  return (
    <div className="landing-shell">
      {/* 1. Editorial Hero Section */}
      <section className="landing-hero" aria-label="PropCheck MTD London Practice Overview">
        <div className="landing-hero-top">
          <div className="landing-eyebrow">
            <span className="landing-eyebrow-dot" aria-hidden="true" />
            <span>6 April 2027 (£30k Gross) MTD ITSA Cliff · Pre-Filing Layer</span>
          </div>
          <div className="landing-dataset-pill">
            <span>LIVE DEMO DATASET:</span>
            <strong>
              {totalClients} London Portfolios · {formatGBP(totalQ1Gross)} Q1 Gross
            </strong>
          </div>
        </div>

        <div className="landing-brass-rule" aria-hidden="true" />

        <div className="landing-hero-grid">
          <div>
            <h1 className="landing-hero-h1">
              Reconcile London Letting-Agent PDFs to the Penny — Before Xero &amp; HMRC Filing
            </h1>

            <p className="landing-hero-sub">
              On <strong>6 April 2027</strong>, HMRC’s <strong>£30,000 gross threshold</strong>{' '}
              pulls <strong>1.08M+ more sole traders and landlords</strong> into Making Tax Digital
              for Income Tax — where a single <strong>£2,600/mo London flat (£31,200/yr)</strong>{' '}
              triggers 5x the annual filings.
            </p>

            <p className="landing-hero-sub-secondary">
              Built for UK accountancy practices drowning in Dexters, Foxtons, and Chestertons
              PDFs. Inspect our live sandbox of{' '}
              <strong>
                {totalClients} London landlord portfolios ({formatGBP(totalQ1Gross)} Q1 gross rent)
              </strong>{' '}
              with automated PIM2030/Section 24 triage and Form 17 ownership splits.
            </p>

            <div className="landing-cta-row">
              <button
                id="btn-hero-guided-demo"
                type="button"
                className="btn landing-btn-brass"
                onClick={() => onLaunchDemo(true)}
              >
                Start 60-Sec Guided Demo
                <IconArrowRight size={15} />
              </button>

              <button
                id="btn-hero-workbench"
                type="button"
                className="btn landing-btn-emerald"
                onClick={() => onLaunchDemo(false)}
              >
                Explore 10-Client Workbench
              </button>

              <button
                id="btn-hero-upload-pdf"
                type="button"
                className="btn btn-dark-outline"
                onClick={onOpenUploadInDemo}
              >
                <IconUpload size={14} />
                Test Live PDF Extraction
              </button>

              <a
                href="#pilot-section"
                className="landing-anchor-link"
                onClick={scrollToPilot}
              >
                Book Free Feb Pilot
              </a>
            </div>

            <div className="landing-hero-guarantees">
              <span className="landing-guarantee-item">
                <IconShieldCheck size={14} />
                Client-side pdfjs-dist extraction (zero PII leaves browser)
              </span>
              <span className="landing-guarantee-item">
                <IconCheckCircle size={14} />
                Integer-pence subset-sum bank matching
              </span>
              <span className="landing-guarantee-item">
                <IconBuilding size={14} />
                Balanced Xero Draft Journals &amp; HMRC MTD v6.0 JSON
              </span>
            </div>
          </div>

          {/* Specimen Penny-Proof Preview */}
          <aside className="landing-proof-panel" aria-label="Specimen Dexters E14 Penny Proof">
            <div className="landing-proof-header">
              <span className="landing-proof-title">
                Live Demo Catch · Patel Portfolio (Dexters E14)
              </span>
              <span className="landing-proof-badge">-£184.50 VARIANCE</span>
            </div>

            <div className="landing-proof-rows mono">
              <div className="landing-proof-row">
                <span>May 2027 Gross Rent</span>
                <span>£2,850.00</span>
              </div>
              <div className="landing-proof-row">
                <span>Management Fee + 20% VAT</span>
                <span>-£342.00</span>
              </div>
              <div className="landing-proof-row">
                <span>Contractor Deduction (Canary Maint.)</span>
                <span>-£143.00</span>
              </div>
              <div className="landing-proof-row is-total">
                <span>Expected Agent Remittance</span>
                <span>£2,365.00</span>
              </div>
              <div className="landing-proof-row">
                <span>Matched Bank Credit (14 May 2027)</span>
                <span>£2,180.50</span>
              </div>
              <div className="landing-proof-row is-variance">
                <span>Unexplained Shortfall Flagged</span>
                <span>-£184.50</span>
              </div>
            </div>

            <div className="landing-proof-foot">
              <div>
                <strong>Also Caught in Stage 02:</strong> £4,850 granite kitchen (PIM2030 capital)
                + £264 Pimlico Plumbers duplicate.
              </div>
              <div>
                <strong>Form 17 70/30 Split:</strong> Priya Phase 1 (&gt;£50k) · Rajesh Phase 2
                (&gt;£30k) · Sec 24 Box 44 isolated.
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* 2. London Letting-Agent Compatibility Strip */}
      <section className="landing-compat-card" aria-label="London Letting-Agent Compatibility">
        <div className="landing-compat-top">
          <div className="landing-kicker" style={{ marginBottom: 0 }}>
            LONDON LETTING-AGENT &amp; PROPERTY PLATFORM COMPATIBILITY
          </div>
          <span className="badge badge-neutral">
            <IconFileText size={12} />
            PDF Tables · Bank CSVs · Batched Multi-Property Remittances
          </span>
        </div>

        <div className="landing-agent-strip">
          {LONDON_COMPAT_AGENTS.map((agent) => (
            <span
              key={agent.name}
              className={`landing-agent-chip ${agent.isPlatform ? 'is-platform' : ''}`}
            >
              <IconBuilding size={13} />
              {agent.name}
            </span>
          ))}
        </div>

        <p className="landing-compat-note">
          Need a bespoke layout for a local North, East, South, or West London agency? Founding
          pilot practices get custom statement templates tuned within 48 hours.
        </p>
      </section>

      {/* 3. 4-Stage Filing Pipeline Visual Cards */}
      <section className="landing-card" aria-label="4-Stage MTD Filing Pipeline">
        <div className="landing-section-head">
          <div>
            <div className="landing-kicker">PRE-LEDGER RECONCILIATION ARCHITECTURE</div>
            <h2 className="landing-h2">
              Four Deterministic Stages Before Anything Touches Xero or HMRC
            </h2>
            <p className="landing-section-sub">
              Replace 45 minutes of manual PDF splitting and spreadsheet checking per landlord with
              an auditable review queue built around UK property tax law.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onLaunchDemo(true)}
          >
            Walk Through Stages 01–04
            <IconArrowRight size={14} />
          </button>
        </div>

        <div className="landing-pipeline-grid">
          {PIPELINE_STAGES.map((stage) => (
            <article
              key={stage.num}
              className={`landing-stage-card ${stage.brass ? 'is-brass' : ''}`}
            >
              <div>
                <div className="landing-stage-top">
                  <span className="landing-stage-num">{stage.num}</span>
                  <span className="badge badge-blue">{stage.tag}</span>
                </div>
                <h3 className="landing-stage-title">{stage.title}</h3>
                <p className="landing-stage-desc">{stage.description}</p>
              </div>
              <div className="landing-stage-foot">
                <IconCheckCircle size={13} />
                <span>{stage.foot}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 4. Interactive Practice ROI & Founding Pricing Calculator */}
      <section
        id="roi-calculator"
        className="landing-card"
        aria-label="Practice ROI and Founding Pricing Calculator"
      >
        <div className="landing-section-head">
          <div>
            <div className="landing-kicker">PRACTICE ROI &amp; FOUNDING PARTNER PRICING</div>
            <h2 className="landing-h2">
              Model Staff Hours Recovered vs. 40% Off Year 1 Founding Rates
            </h2>
            <p className="landing-section-sub">
              Conservative benchmark: saving 30 minutes per landlord per quarter (2 hours/year)
              against fully loaded London bookkeeper/tax senior cost.
            </p>
          </div>
          <span className="badge badge-amber">Founding Offer · 40% Off Year 1 (First 10 Firms)</span>
        </div>

        <div className="landing-roi-grid">
          <div className="landing-sliders-box">
            <div className="landing-slider-group">
              <div className="landing-slider-header">
                <label htmlFor="slider-landlords" className="landing-slider-label">
                  Active Landlord Clients
                </label>
                <span className="landing-slider-val">{landlords} landlords</span>
              </div>
              <input
                id="slider-landlords"
                type="range"
                min={20}
                max={500}
                step={1}
                value={landlords}
                onChange={(e) => setLandlords(Number(e.target.value))}
                className="landing-range"
              />
              <div className="landing-slider-bounds">
                <span>20</span>
                <span>150</span>
                <span>300</span>
                <span>500</span>
              </div>
            </div>

            <div className="landing-slider-group">
              <div className="landing-slider-header">
                <label htmlFor="slider-hourly-rate" className="landing-slider-label">
                  Blended Staff Hourly Cost (£)
                </label>
                <span className="landing-slider-val">£{hourlyRate} / hr</span>
              </div>
              <input
                id="slider-hourly-rate"
                type="range"
                min={40}
                max={120}
                step={1}
                value={hourlyRate}
                onChange={(e) => setHourlyRate(Number(e.target.value))}
                className="landing-range"
              />
              <div className="landing-slider-bounds">
                <span>£40/hr</span>
                <span>£70/hr</span>
                <span>£95/hr</span>
                <span>£120/hr</span>
              </div>
            </div>

            <div className="landing-roi-kpis">
              <div className="landing-roi-kpi">
                <div className="kpi-label">Staff Hours Saved / Yr</div>
                <div className="landing-roi-kpi-val text-green">
                  {hoursSavedYr.toLocaleString('en-GB')} hrs
                </div>
                <div className="kpi-sub">{landlords} landlords × 2 hrs/yr</div>
              </div>

              <div className="landing-roi-kpi">
                <div className="kpi-label">Gross Staff Cost Saved / Yr</div>
                <div className="landing-roi-kpi-val text-green">
                  {formatWholeGBP(staffSavingsYr)}
                </div>
                <div className="kpi-sub">At £{hourlyRate}/hr blended cost</div>
              </div>

              <div className="landing-roi-kpi">
                <div className="kpi-label">Recommended Tier Annual Cost</div>
                <div className="landing-roi-kpi-val">
                  {formatWholeGBP(annualCost)}
                </div>
                <div className="kpi-sub">
                  {recommended.tier.name} ({formatCurrencyCompact(recommended.monthlyCost)}/mo)
                </div>
              </div>

              <div className="landing-roi-kpi is-highlight">
                <div className="kpi-label">Net Annual Gain · ROI Multiple</div>
                <div className="landing-roi-kpi-val">
                  {formatWholeGBP(netAnnualGain)}{' '}
                  <span style={{ color: 'var(--brand-brass-bright)', fontSize: 16 }}>
                    ({roiMultiple}x)
                  </span>
                </div>
                <div className="kpi-sub">
                  {netAnnualGain >= 0
                    ? 'Immediate Year 1 practice margin expansion'
                    : 'Increase portfolio volume above 25 clients for net gain'}
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="landing-tier-stack">
              {tierBreakdowns.map(({ tier, monthlyCost, annualCost: tierAnnual, extraCount }) => {
                const isRec = tier.id === recommended.tier.id;
                return (
                  <div
                    key={tier.id}
                    className={`landing-tier-card ${isRec ? 'is-recommended' : ''}`}
                  >
                    <div className="landing-tier-top">
                      <div>
                        <h3 className="landing-tier-name">
                          {tier.name} Practice
                          {isRec && (
                            <span className="badge badge-green">Recommended for {landlords}</span>
                          )}
                        </h3>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                          Up to <strong>{tier.includedLandlords}</strong> landlords ·{' '}
                          <span className="mono">£{tier.overageRate.toFixed(2)}/extra</span>
                        </div>
                      </div>

                      <div className="landing-tier-price">
                        <div>
                          <span className="landing-tier-list-price">£{tier.listMonthly}</span>
                          <span className="landing-tier-founding-price">
                            £{tier.foundingMonthly}/mo
                          </span>
                        </div>
                        <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          40% off Year 1 Founding
                        </div>
                      </div>
                    </div>

                    <div className="landing-tier-meta">
                      <span>{tier.highlights}</span>
                      <span className="landing-tier-calc">
                        {extraCount > 0
                          ? `With ${extraCount} extra: ${formatCurrencyCompact(monthlyCost)}/mo (${formatWholeGBP(tierAnnual)}/yr)`
                          : `Flat ${formatCurrencyCompact(monthlyCost)}/mo (${formatWholeGBP(tierAnnual)}/yr)`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="landing-roi-footer">
              <span>
                Founding rates lock in before 31 March 2027 alongside anonymised agent template
                onboarding.
              </span>
              <a
                href="#pilot-section"
                className="btn btn-secondary btn-sm"
                style={{ textDecoration: 'none' }}
                onClick={scrollToPilot}
              >
                Lock Founding Rate via Feb Pilot
                <IconArrowRight size={13} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Free 10-Statement February 2027 Pilot Intake Section */}
      <section
        id="pilot-section"
        className="landing-pilot-card"
        aria-label="Free 10-Statement February 2027 Pilot"
      >
        <div className="landing-section-head">
          <div>
            <div className="landing-kicker">
              FEBRUARY 2027 PILOT · ZERO JANUARY SA DISRUPTION
            </div>
            <h2 className="landing-h2">
              Book a Free 10-Statement February 2027 Stress Test
            </h2>
            <p className="landing-section-sub">
              We never ask for a January meeting during Self Assessment crunch. Reserve a
              10-minute slot in the first week of February 2027 to test 10 anonymised landlord
              statements with zero cost or obligation.
            </p>
          </div>
          <span className="badge badge-green">
            <IconShieldCheck size={12} />
            UK GDPR Data Minimisation
          </span>
        </div>

        <div className="landing-pilot-grid">
          <aside className="landing-pilot-guardrails">
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
              Built for Cautious ICAEW &amp; ACCA Practices
            </div>
            <ul className="landing-pilot-list">
              <li>
                <IconCheckCircle size={15} />
                <span>
                  <strong>Anonymised Statements Only:</strong> Redact client names, NINOs, and bank
                  account numbers using synthetic refs like <span className="mono">CLIENT-01</span>.
                </span>
              </li>
              <li>
                <IconCheckCircle size={15} />
                <span>
                  <strong>Client-Side PDF Parsing:</strong> <span className="mono">pdfjs-dist</span>{' '}
                  extracts statement rows locally in your browser — raw PDFs never need to leave
                  your machine during evaluation.
                </span>
              </li>
              <li>
                <IconCheckCircle size={15} />
                <span>
                  <strong>14-Day Deletion Guarantee:</strong> Any anonymised sample layouts shared
                  for parser calibration are permanently purged within 14 days.
                </span>
              </li>
              <li>
                <IconCheckCircle size={15} />
                <span>
                  <strong>24-Hour Turnaround Benchmark:</strong> Receive penny-reconciled schedules,
                  PIM2030/Sec 24 exception notes, and balanced Xero manual journal CSVs.
                </span>
              </li>
            </ul>
          </aside>

          {!submittedBrief ? (
            <form className="landing-pilot-form" onSubmit={handlePilotSubmit} noValidate>
              {formError && (
                <div className="landing-form-error" role="alert">
                  <IconAlertOctagon size={15} />
                  <span>{formError}</span>
                </div>
              )}

              <div className="form-grid-2">
                <div>
                  <label htmlFor="pilot-practice-name" className="field-label">
                    Practice Name *
                  </label>
                  <input
                    id="pilot-practice-name"
                    type="text"
                    className="landing-input"
                    placeholder="e.g. Finchley Tax & Advisory LLP"
                    value={practiceName}
                    onChange={(e) => setPracticeName(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="pilot-contact-name" className="field-label">
                    Partner / Tax Manager Name
                  </label>
                  <input
                    id="pilot-contact-name"
                    type="text"
                    className="landing-input"
                    placeholder="e.g. Sarah Patel ACA"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="pilot-work-email" className="field-label">
                    Work Email *
                  </label>
                  <input
                    id="pilot-work-email"
                    type="email"
                    className="landing-input"
                    placeholder="e.g. s.patel@practice.co.uk"
                    value={workEmail}
                    onChange={(e) => setWorkEmail(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="pilot-ledger" className="field-label">
                    Primary Ledger
                  </label>
                  <select
                    id="pilot-ledger"
                    className="landing-input"
                    value={primaryLedger}
                    onChange={(e) => setPrimaryLedger(e.target.value as PrimaryLedger)}
                  >
                    <option value="Xero">Xero</option>
                    <option value="FreeAgent">FreeAgent</option>
                    <option value="QuickBooks">QuickBooks</option>
                    <option value="TaxCalc / IRIS">TaxCalc / IRIS</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pilot-landlord-count" className="field-label">
                    Approx. Landlord Clients
                  </label>
                  <input
                    id="pilot-landlord-count"
                    type="text"
                    className="landing-input"
                    placeholder="e.g. 120"
                    value={approxLandlords}
                    onChange={(e) => setApproxLandlords(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="pilot-agents" className="field-label">
                    Top Letting Agents Seen
                  </label>
                  <input
                    id="pilot-agents"
                    type="text"
                    className="landing-input"
                    placeholder="e.g. Dexters, Foxtons, Chestertons, Alto"
                    value={topAgents}
                    onChange={(e) => setTopAgents(e.target.value)}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                  marginTop: 4,
                }}
              >
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Generates an instant pilot brief, pre-filled email &amp; 1-page Mutual
                  Confidentiality Summary.
                </span>
                <button id="btn-submit-pilot" type="submit" className="btn btn-primary">
                  Prepare Feb 2027 Pilot Brief
                  <IconArrowRight size={14} />
                </button>
              </div>
            </form>
          ) : (
            <div className="landing-pilot-confirm" role="status" aria-live="polite">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <IconCheckCircle size={18} style={{ color: 'var(--status-green)' }} />
                  <strong style={{ fontSize: 15, color: 'var(--text-primary)' }}>
                    February 2027 Pilot Brief Ready — {practiceName.trim()}
                  </strong>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSubmittedBrief(false)}
                >
                  Edit Details
                </button>
              </div>

              <pre className="code-box" style={{ maxHeight: 220 }}>
                {pilotSummaryText}
              </pre>

              <div className="landing-confirm-actions">
                <button
                  id="btn-copy-pilot-brief"
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => void handleCopyPilotBrief()}
                >
                  <IconCopy size={14} />
                  Copy Pilot Brief to Clipboard
                </button>

                <a
                  id="btn-mailto-pilot"
                  href={mailtoHref}
                  className="btn landing-btn-brass btn-sm"
                  style={{ textDecoration: 'none' }}
                >
                  Open Pre-Filled Email
                  <IconArrowRight size={13} />
                </a>

                <button
                  id="btn-download-confidentiality"
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleDownloadConfidentiality}
                >
                  <IconDownload size={14} />
                  Download 1-Page Mutual Pilot Confidentiality Summary (.txt)
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
