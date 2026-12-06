import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent,
} from 'react';
import type { ClientPortfolio } from '../types/mtd';
import { buildPortfolioFromUploadedCsv, formatGBP } from '../engine/reconciler';
import {
  buildPortfolioFromParsedPdfs,
  extractPdfLinesFromBytes,
  parseLettingAgentPdfFile,
  parseLettingAgentStatementText,
  type ParsedPdfStatement,
} from '../engine/pdfParser';
import { SAMPLE_AGENT_CSV, SAMPLE_BANK_CSV } from '../data/londonFixtures';
import {
  IconArrowRight,
  IconCheckCircle,
  IconChevronDown,
  IconFileText,
  IconUpload,
} from './Icons';

export interface CsvUploadModalProps {
  onClose: () => void;
  onCreatePortfolio: (portfolio: ClientPortfolio) => void;
  autoLoadSamplePdfs?: boolean;
}

const BASE_URL = import.meta.env.BASE_URL || './';
const SAMPLES_DIR = `${BASE_URL.endsWith('/') ? BASE_URL : `${BASE_URL}/`}samples/`;

const SAMPLE_PDF_URLS = [
  { url: `${SAMPLES_DIR}dexters_e14_may_2027.pdf`, name: 'dexters_e14_may_2027.pdf' },
  { url: `${SAMPLES_DIR}foxtons_sw12_jun_2027.pdf`, name: 'foxtons_sw12_jun_2027.pdf' },
  { url: `${SAMPLES_DIR}chestertons_w14_apr_2027.pdf`, name: 'chestertons_w14_apr_2027.pdf' },
];

export function CsvUploadModal({
  onClose,
  onCreatePortfolio,
  autoLoadSamplePdfs = false,
}: CsvUploadModalProps) {
  const [mode, setMode] = useState<'pdf' | 'csv'>('pdf');
  const [clientName, setClientName] = useState('London Multi-Agent Portfolio');
  const [ownerSplitPctA, setOwnerSplitPctA] = useState(70);

  const [parsedPdfs, setParsedPdfs] = useState<ParsedPdfStatement[]>([]);
  const [expandedPdfIdx, setExpandedPdfIdx] = useState<number | null>(null);
  const [pdfBankCsv, setPdfBankCsv] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [agentCsv, setAgentCsv] = useState(SAMPLE_AGENT_CSV);
  const [bankCsv, setBankCsv] = useState(SAMPLE_BANK_CSV);
  const [error, setError] = useState<string | null>(null);
  const autoLoadedRef = useRef(false);

  const handleTextFileLoad = (
    file: File | undefined,
    setter: (text: string) => void
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsText(file);
  };

  const handlePdfFiles = async (fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).filter((f) =>
      f.name.toLowerCase().endsWith('.pdf') || f.type === 'application/pdf'
    );
    if (files.length === 0) {
      setError('Please drop or select .pdf letting-agent statement files.');
      return;
    }
    setError(null);
    setIsParsing(true);
    try {
      const results: ParsedPdfStatement[] = [];
      for (const file of files) {
        const parsed = await parseLettingAgentPdfFile(file);
        results.push(parsed);
      }
      setParsedPdfs((prev) => [...prev, ...results]);
    } catch (err) {
      setError(
        err instanceof Error ? `PDF extraction failed: ${err.message}` : 'PDF extraction failed.'
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    void handlePdfFiles(e.dataTransfer.files);
  };

  const handleLoadSamplePdfs = useCallback(async () => {
    setError(null);
    setIsParsing(true);
    try {
      const results: ParsedPdfStatement[] = [];
      for (const sample of SAMPLE_PDF_URLS) {
        const res = await fetch(sample.url);
        if (!res.ok) throw new Error(`Could not fetch ${sample.name}`);
        const buf = await res.arrayBuffer();
        const lines = await extractPdfLinesFromBytes(new Uint8Array(buf));
        results.push(parseLettingAgentStatementText(lines, sample.name));
      }
      const bankRes = await fetch(`${SAMPLES_DIR}sample_pdf_batch_bank.csv`);
      if (bankRes.ok) {
        setPdfBankCsv(await bankRes.text());
      }
      setParsedPdfs(results);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load sample London PDFs.'
      );
    } finally {
      setIsParsing(false);
    }
  }, []);

  useEffect(() => {
    if (!autoLoadSamplePdfs || autoLoadedRef.current) return;
    autoLoadedRef.current = true;
    void handleLoadSamplePdfs();
  }, [autoLoadSamplePdfs, handleLoadSamplePdfs]);

  const handleRunPdfReconcile = () => {
    setError(null);
    if (parsedPdfs.length === 0) {
      setError('Upload at least one letting-agent PDF (or click "Load 3 Sample London PDFs").');
      return;
    }
    const portfolio = buildPortfolioFromParsedPdfs(
      clientName.trim() || 'Uploaded PDF Client',
      ownerSplitPctA,
      parsedPdfs,
      pdfBankCsv
    );
    onCreatePortfolio(portfolio);
    onClose();
  };

  const handleRunCsvReconcile = () => {
    setError(null);
    try {
      const portfolio = buildPortfolioFromUploadedCsv(
        clientName.trim() || 'Uploaded CSV Client',
        ownerSplitPctA,
        agentCsv,
        bankCsv
      );
      if (portfolio.statements.length === 0) {
        setError('Could not parse any letting-agent statement rows. Check CSV headers.');
        return;
      }
      onCreatePortfolio(portfolio);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse CSV data.');
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-upload-title"
      onClick={onClose}
    >
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: 14,
            gap: 12,
          }}
        >
          <div>
            <h2 id="modal-upload-title" style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>
              Ingest Letting-Agent PDFs &amp; Bank Statements
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
              Runs locally in your browser via <span className="mono">pdfjs-dist</span> — supports
              Dexters, Foxtons, Chestertons, Savills, Winkworth, KFH &amp; Alto/Reapit.
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Esc · Close
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <button
            id="btn-mode-pdf"
            type="button"
            className={`btn btn-sm ${mode === 'pdf' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setMode('pdf')}
          >
            <IconFileText size={14} />
            1. Upload Letting-Agent PDFs
          </button>
          <button
            id="btn-mode-csv"
            type="button"
            className={`btn btn-sm ${mode === 'csv' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setMode('csv')}
          >
            2. Bulk CSV Sandbox
          </button>
        </div>

        <div className="form-grid-2" style={{ marginBottom: 14 }}>
          <div>
            <label className="field-label" htmlFor="upload-client-name">
              Landlord / Portfolio Name
            </label>
            <input
              id="upload-client-name"
              className="search-input"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
            />
          </div>

          <div>
            <label className="field-label" htmlFor="upload-split-range">
              Form 17 Ownership Split:{' '}
              <span className="mono">
                {ownerSplitPctA === 100
                  ? '100% Sole Owner'
                  : `${ownerSplitPctA}% / ${100 - ownerSplitPctA}%`}
              </span>
            </label>
            <input
              id="upload-split-range"
              type="range"
              min={50}
              max={100}
              step={5}
              value={ownerSplitPctA}
              onChange={(e) => setOwnerSplitPctA(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--brand-forest)', marginTop: 8 }}
            />
          </div>
        </div>

        {mode === 'pdf' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div
              className={`dropzone ${isDragging ? 'dragging' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 9,
                    background: 'var(--brand-forest-tint)',
                    color: 'var(--brand-forest)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <IconUpload size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                    {isDragging
                      ? 'Drop letting-agent PDFs to extract now…'
                      : 'Drag & drop UK Letting-Agent PDFs here'}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                    Zero server upload during pilot evaluation — click any parsed PDF below to
                    inspect raw extracted lines.
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                  Browse .PDFs
                  <input
                    id="input-pdf-files"
                    type="file"
                    accept="application/pdf,.pdf"
                    multiple
                    style={{ display: 'none' }}
                    onChange={(e) => void handlePdfFiles(e.target.files)}
                  />
                </label>
                <button
                  id="btn-load-sample-pdfs"
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={isParsing}
                  onClick={() => void handleLoadSamplePdfs()}
                >
                  {isParsing ? 'Extracting PDFs…' : 'Load 3 Sample London PDFs'}
                </button>
              </div>
            </div>

            {parsedPdfs.length > 0 && (
              <div>
                <div className="section-heading" style={{ marginBottom: 8 }}>
                  <span>Extracted PDF Statements ({parsedPdfs.length})</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setParsedPdfs([]);
                      setExpandedPdfIdx(null);
                    }}
                  >
                    Clear PDFs
                  </button>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th style={{ width: 26 }} />
                        <th>File &amp; Layout</th>
                        <th>Property &amp; Month</th>
                        <th className="num">Gross</th>
                        <th className="num">Fee + VAT</th>
                        <th className="num">Deduct.</th>
                        <th className="num">Float</th>
                        <th className="num">Net</th>
                        <th>Proof</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsedPdfs.map((p, idx) => {
                        const isOpen = expandedPdfIdx === idx;
                        return (
                          <Fragment key={`${p.fileName}-${idx}`}>
                            <tr
                              className="clickable-row"
                              onClick={() => setExpandedPdfIdx(isOpen ? null : idx)}
                            >
                              <td style={{ paddingRight: 0 }}>
                                <span className={`chevron-icon ${isOpen ? 'open' : ''}`}>
                                  <IconChevronDown size={14} />
                                </span>
                              </td>
                              <td>
                                <div className="mono" style={{ fontSize: 11.5, fontWeight: 600 }}>
                                  {p.fileName}
                                </div>
                                <span className="badge badge-blue" style={{ marginTop: 3 }}>
                                  {p.detectedLayout} ({p.confidencePct}%)
                                </span>
                              </td>
                              <td>
                                <div style={{ fontSize: 12 }}>{p.propertyAddress}</div>
                                <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                  {p.month} · {p.borough}
                                </div>
                              </td>
                              <td className="num">{formatGBP(p.grossRent)}</td>
                              <td className="num">{formatGBP(p.managementFee + p.vatOnFee)}</td>
                              <td className="num">
                                {formatGBP(p.deductions.reduce((s, d) => s + d.amount, 0))}
                              </td>
                              <td className="num">
                                {p.floatDelta === 0 ? '—' : formatGBP(p.floatDelta)}
                              </td>
                              <td className="num" style={{ fontWeight: 700 }}>
                                {formatGBP(p.statedNetPayout)}
                              </td>
                              <td>
                                {p.internalMathConsistent ? (
                                  <span className="badge badge-green">
                                    <IconCheckCircle size={11} />
                                    £0.00
                                  </span>
                                ) : (
                                  <span className="badge badge-red">Check Total</span>
                                )}
                              </td>
                            </tr>
                            {isOpen && (
                              <tr className="proof-row">
                                <td colSpan={9}>
                                  <div style={{ fontSize: 11.5, fontWeight: 600, marginBottom: 6 }}>
                                    Raw Extracted Text Lines from {p.fileName} ({p.rawLines.length} lines):
                                  </div>
                                  <pre className="code-box" style={{ maxHeight: 160, fontSize: 11 }}>
                                    {p.rawLines.join('\n')}
                                  </pre>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 6,
                }}
              >
                <label className="field-label" style={{ margin: 0 }} htmlFor="pdf-bank-csv-input">
                  Matching Bank Feed CSV (auto-loaded with sample PDFs)
                </label>
                <input
                  type="file"
                  accept=".csv,.txt"
                  style={{ fontSize: 11, maxWidth: 180 }}
                  onChange={(e) => handleTextFileLoad(e.target.files?.[0], setPdfBankCsv)}
                />
              </div>
              <textarea
                id="pdf-bank-csv-input"
                className="csv-textarea"
                style={{ minHeight: 110 }}
                placeholder="date,counterparty,description,amount,property_address,mortgage_interest"
                value={pdfBankCsv}
                onChange={(e) => setPdfBankCsv(e.target.value)}
              />
            </div>
          </div>
        ) : (
          <div className="form-grid-2">
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 6,
                }}
              >
                <label className="field-label" style={{ margin: 0 }} htmlFor="csv-agent-input">
                  Letting-Agent Statements CSV
                </label>
                <input
                  type="file"
                  accept=".csv,.txt"
                  style={{ fontSize: 11, maxWidth: 160 }}
                  onChange={(e) => handleTextFileLoad(e.target.files?.[0], setAgentCsv)}
                />
              </div>
              <textarea
                id="csv-agent-input"
                className="csv-textarea"
                value={agentCsv}
                onChange={(e) => setAgentCsv(e.target.value)}
              />
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 6,
                }}
              >
                <label className="field-label" style={{ margin: 0 }} htmlFor="csv-bank-input">
                  Landlord Bank Feed CSV
                </label>
                <input
                  type="file"
                  accept=".csv,.txt"
                  style={{ fontSize: 11, maxWidth: 160 }}
                  onChange={(e) => handleTextFileLoad(e.target.files?.[0], setBankCsv)}
                />
              </div>
              <textarea
                id="csv-bank-input"
                className="csv-textarea"
                value={bankCsv}
                onChange={(e) => setBankCsv(e.target.value)}
              />
            </div>
          </div>
        )}

        {error && (
          <div style={{ marginTop: 12, color: 'var(--status-red)', fontSize: 13, fontWeight: 600 }}>
            {error}
          </div>
        )}

        <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          {mode === 'csv' && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setAgentCsv(SAMPLE_AGENT_CSV);
                setBankCsv(SAMPLE_BANK_CSV);
              }}
            >
              Reset Islington Sample
            </button>
          )}
          <button
            id="btn-run-csv-reconcile"
            type="button"
            className="btn btn-primary"
            onClick={mode === 'pdf' ? handleRunPdfReconcile : handleRunCsvReconcile}
          >
            {mode === 'pdf' ? 'Reconcile Parsed PDFs' : 'Run Reconciliation Engine'}
            <IconArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
