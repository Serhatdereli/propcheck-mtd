import '../landing.css';
import { IconArrowRight, IconUpload } from './Icons';

export interface GuidedTourBarProps {
  step: number; // 0..3
  onGoStep: (step: number) => void;
  onOpenUpload: () => void;
  onClose: () => void;
}

interface TourStepSpec {
  title: string;
  description: string;
}

const TOUR_STEPS: TourStepSpec[] = [
  {
    title: 'Penny-Exact Variance Catch',
    description:
      'Rajesh & Priya Patel (Dexters E14): inspect the auto-expanded £184.50 May shortfall proof equation below.',
  },
  {
    title: 'Resolve 3 UK Tax Traps',
    description:
      'Click the primary actions below to clear the float shortfall, £4,850 capital kitchen (PIM2030), and £264 duplicate — watch the client flip RED -> GREEN live.',
  },
  {
    title: 'Form 17 Split & HMRC Threshold Ruler',
    description:
      'Notice how a 70/30 Form 17 split places Priya in Phase 1 (>£50k) and Rajesh in Phase 2 (>£30k), with Section 24 isolated in Box 44.',
  },
  {
    title: 'Test Xero Push, HMRC Sandbox & Real PDF Upload',
    description:
      "Run the Xero Draft Journal Push & HMRC v6.0 Sandbox Dry-Run below, or click 'Test 3 Real Sample PDFs' to watch client-side pdfjs-dist extraction live.",
  },
];

export function GuidedTourBar({
  step,
  onGoStep,
  onOpenUpload,
  onClose,
}: GuidedTourBarProps) {
  const safeStep = Math.max(0, Math.min(TOUR_STEPS.length - 1, Math.trunc(step)));
  const current = TOUR_STEPS[safeStep];

  return (
    <div className="tour-bar-container">
      <aside className="tour-bar" aria-label="60-Second Guided Walkthrough">
        <div className="tour-bar-content">
          <div className="tour-bar-meta">
            <span className="tour-step-tag">
              GUIDED WALKTHROUGH · STEP {safeStep + 1} OF {TOUR_STEPS.length}
            </span>
            <div className="tour-step-pills" role="group" aria-label="Walkthrough steps">
              {TOUR_STEPS.map((item, idx) => {
                const stateClass =
                  idx === safeStep ? 'is-active' : idx < safeStep ? 'is-done' : '';
                return (
                  <button
                    key={item.title}
                    type="button"
                    className={`tour-step-pill ${stateClass}`}
                    aria-label={`Step ${idx + 1}: ${item.title}`}
                    aria-current={idx === safeStep ? 'step' : undefined}
                    onClick={() => onGoStep(idx)}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="tour-bar-desc">
            <strong className="tour-bar-title">{current.title}</strong>
            <span>{current.description}</span>
          </div>
        </div>

        <div className="tour-bar-actions">
          {safeStep === 3 && (
            <button
              id="btn-tour-sample-pdfs"
              type="button"
              className="btn landing-btn-brass btn-sm"
              onClick={onOpenUpload}
            >
              <IconUpload size={13} />
              Test 3 Real Sample PDFs
            </button>
          )}

          <button
            id="btn-tour-prev"
            type="button"
            className="btn tour-btn-nav btn-sm"
            disabled={safeStep === 0}
            onClick={() => onGoStep(safeStep - 1)}
          >
            <svg
              width={13}
              height={13}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
            Previous
          </button>

          <button
            id="btn-tour-next"
            type="button"
            className="btn tour-btn-nav btn-sm"
            disabled={safeStep === TOUR_STEPS.length - 1}
            onClick={() => onGoStep(safeStep + 1)}
          >
            Next
            <IconArrowRight size={13} />
          </button>

          <button
            id="btn-tour-close"
            type="button"
            className="btn tour-btn-close btn-sm"
            aria-label="Close guided walkthrough"
            onClick={onClose}
          >
            <svg
              width={13}
              height={13}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
            Close
          </button>
        </div>
      </aside>
    </div>
  );
}
