import { useState } from 'react';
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

interface CsvUploadModalProps {
  onClose: () => void;
  onCreatePortfolio: (portfolio: ClientPortfolio) => void;
}

const SAMPLE_PDF_URLS = [
  { url: '/samples/dexters_e14_may_2027.pdf', name: 'dexters_e14_may_2027.pdf' },
  { url: '/samples/foxtons_sw12_jun_2027.pdf', name: 'foxtons_sw12_jun_2027.pdf' },
  { url: '/samples/chestertons_w14_apr_2027.pdf', name: 'chestertons_w14_apr_2027.pdf' },
];

export function CsvUploadModal({ onClose, onCreatePortfolio }: CsvUploadModalProps) {
  const [mode, setMode] = useState<'pdf' | 'csv'>('pdf');
  const [clientName, setClientName] = useState('London Multi-Agent Portfolio');
  const [ownerSplitPctA, setOwnerSplitPctA] = useState(70);

  // PDF Ingestion state
  const [parsedPdfs, setParsedPdfs] = useState<ParsedPdfStatement[]>([]);
  const [pdfBankCsv, setPdfBankCsv] = useState('');
  const [isParsing, setIsParsing] = useState(false);

  // CSV Sandbox state
  const [agentCsv, setAgentCsv] = useState(SAMPLE_AGENT_CSV);
  const [bankCsv, setBankCsv] = useState(SAMPLE_BANK_CSV);
  const [error, setError] = useState<string | null>(null);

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

  const handlePdfFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setIsParsing(true);
    try {
      const results: ParsedPdfStatement[] = [];
      for (const file of Array.from(fileList)) {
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

  const handleLoadSamplePdfs = async () => {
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
      const bankRes = await fetch('/samples/sample_pdf_batch_bank.csv');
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
  };

  const handleRunPdfReconcile = () => {
    setError(null);
    if (parsedPdfs.length === 0) {
      setError('Upload at least one letting-agent PDF (or load the 3 sample London PDFs).');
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
    >
      <div className="modal-sheet">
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
              Client-side binary PDF extraction (<span className="mono">pdfjs-dist</span>) supporting
              Dexters, Foxtons, Chestertons, Savills, Winkworth, KFH &amp; Alto/Reapit layouts.
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        {/* Mode Switch */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <button
            id="btn-mode-pdf"
            type="button"
            className={`btn btn-sm ${mode === 'pdf' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setMode('pdf')}
          >
            1. Upload Letting-Agent PDFs (Recommended)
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

        {/* Shared Client Settings */}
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
              style={{
                border: '1.5px dashed var(--border-strong)',
                borderRadius: 'var(--radius-md)',
                padding: 18,
                background: 'var(--bg-surface-subtle)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>
                  Select one or more UK Letting-Agent PDF statements
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  Parsed locally in your browser — zero client PII leaves the machine during testing.
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                  Choose .PDF Files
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
                    onClick={() => setParsedPdfs([])}
                  >
                    Clear PDFs
                  </button>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>File &amp; Layout</th>
                        <th>Property &amp; Month</th>
                        <th className="num">Gross</th>
                        <th className="num">Fee + VAT</th>
                        <th className="num">Deduct.</th>
                        <th className="num">Float</th>
                        <th className="num">Net</th>
                        <th>Math Proof</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsedPdfs.map((p, idx) => (
                        <tr key={`${p.fileName}-${idx}`}>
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
                              <span className="badge badge-green">Verified £0.00</span>
                            ) : (
                              <span className="badge badge-red">Check Total</span>
                            )}
                          </td>
                        </tr>
                      ))}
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
                  Matching Bank Feed CSV (optional — auto-loaded with sample PDFs)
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
            {mode === 'pdf'
              ? 'Reconcile Parsed PDFs →'
              : 'Run Reconciliation Engine →'}
          </button>
        </div>
      </div>
    </div>
  );
}
