import { useState } from 'react';
import type { ClientPortfolio, ReconciliationReport } from '../types/mtd';
import {
  generateClientChaseMessage,
  generateHmrcCumulativeJson,
  generateXeroJournalCsv,
} from '../engine/reconciler';
import {
  checkXeroOAuthConnection,
  runHmrcSandboxSubmission,
  runXeroSandboxPush,
  type SandboxReceipt,
} from '../engine/integrations';
import { IconCheckCircle, IconCopy, IconDownload, IconShieldCheck } from './Icons';

interface ExportsAndChasePanelProps {
  client: ClientPortfolio;
  report: ReconciliationReport;
  onNotify: (msg: string) => void;
}

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ExportsAndChasePanel({
  client,
  report,
  onNotify,
}: ExportsAndChasePanelProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [xeroReceipt, setXeroReceipt] = useState<SandboxReceipt | null>(null);
  const [hmrcReceipt, setHmrcReceipt] = useState<SandboxReceipt | null>(null);
  const [runningProvider, setRunningProvider] = useState<'XERO' | 'HMRC' | null>(null);
  const [checkingXeroOAuth, setCheckingXeroOAuth] = useState(false);
  const [xeroOauthNotice, setXeroOauthNotice] = useState<string | null>(null);

  const xeroCsv = generateXeroJournalCsv(client, report);
  const chaseEmail = generateClientChaseMessage(client, report);

  const copyToClipboard = async (id: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onNotify(label);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  const handleXeroPush = async () => {
    setRunningProvider('XERO');
    const receipt = await runXeroSandboxPush(client, report);
    setXeroReceipt(receipt);
    setRunningProvider(null);
    onNotify(
      receipt.status === 'PASSED'
        ? `Xero Draft Journal validated (${receipt.referenceId})`
        : 'Xero journal balance check failed'
    );
  };

  const handleConnectXeroOAuth = async () => {
    setCheckingXeroOAuth(true);
    try {
      const res = await checkXeroOAuthConnection();
      if (res.mode === 'live_redirect') {
        setXeroOauthNotice(null);
        window.open(res.redirectUrl ?? '/api/xero/connect', '_blank', 'noopener,noreferrer');
        onNotify(res.message);
        return;
      }
      setXeroOauthNotice(res.message);
      onNotify(res.message);
    } finally {
      setCheckingXeroOAuth(false);
    }
  };

  const handleHmrcDryRun = async () => {
    const primaryOwner = report.ownerSummaries[0];
    if (!primaryOwner) return;
    setRunningProvider('HMRC');
    const receipt = await runHmrcSandboxSubmission(client, primaryOwner);
    setHmrcReceipt(receipt);
    setRunningProvider(null);
    onNotify(
      receipt.status === 'PASSED'
        ? `HMRC MTD v6.0 Sandbox Dry-Run PASSED (${receipt.referenceId.slice(0, 8)})`
        : 'HMRC MTD schema validation failed'
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Live API Pipeline Connectors: Xero OAuth 2.0 + HMRC MTD Sandbox v6.0 */}
      <section>
        <div className="section-heading">
          <span>Stage 04 · Live Filing Connectors (Vercel API Endpoints Wired)</span>
          <span className="badge badge-blue">Xero OAuth 2.0 &amp; HMRC MTD v6.0</span>
        </div>

        <div className="connector-grid">
          <div className="connector-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 14 }}>Xero Accounting API 2.0</strong>
              <span className="badge badge-green">
                <IconShieldCheck size={11} />
                Dr = Cr Balanced
              </span>
            </div>
            <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              GET /api/xero/connect · POST /api/xero/journal
            </div>
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Posts a double-entry <strong>DRAFT Manual Journal</strong> grossing up rent, letting
              fees, VAT, repairs, and isolating Section 24 finance costs to Account 404.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
              <button
                id="btn-test-xero-push"
                type="button"
                className="btn btn-primary btn-sm"
                disabled={runningProvider === 'XERO'}
                onClick={() => void handleXeroPush()}
              >
                {runningProvider === 'XERO' ? 'Validating…' : 'Test Xero Draft Journal Push'}
              </button>
              <button
                id="btn-connect-xero-oauth"
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={checkingXeroOAuth}
                onClick={() => void handleConnectXeroOAuth()}
              >
                {checkingXeroOAuth ? 'Checking OAuth…' : 'Connect Xero OAuth'}
              </button>
            </div>
            {xeroOauthNotice && (
              <div
                id="xero-oauth-status-notice"
                role="status"
                style={{
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--status-amber-bg)',
                  border: '1px solid var(--status-amber-border)',
                  color: '#6b3403',
                  fontSize: 12,
                  lineHeight: 1.45,
                }}
              >
                {xeroOauthNotice}
              </div>
            )}
            {xeroReceipt && (
              <div className="receipt-box">
                <div>
                  <strong>{xeroReceipt.status}</strong> · {xeroReceipt.referenceId} ({xeroReceipt.mode})
                </div>
                <div style={{ opacity: 0.78, marginTop: 3 }}>{xeroReceipt.endpoint}</div>
                <ul style={{ margin: '6px 0 0', paddingLeft: 16 }}>
                  {xeroReceipt.checks.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="connector-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 14 }}>HMRC Property Business (MTD) v6.0</strong>
              <span className="badge badge-amber">Sandbox Ready</span>
            </div>
            <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              POST /api/hmrc/submit-property
            </div>
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Validates UK NINO, HMRC Business ID, cumulative period boundaries, and submits
              cumulative SA105 boxes to <span className="mono">test-api.service.hmrc.gov.uk</span>.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
              <button
                id="btn-test-hmrc-submit"
                type="button"
                className="btn btn-brass btn-sm"
                disabled={runningProvider === 'HMRC'}
                onClick={() => void handleHmrcDryRun()}
              >
                {runningProvider === 'HMRC' ? 'Validating…' : 'Run HMRC Sandbox Dry-Run'}
              </button>
            </div>
            {hmrcReceipt && (
              <div className="receipt-box">
                <div>
                  <strong>HTTP 200 {hmrcReceipt.status}</strong> · X-CorrelationId: {hmrcReceipt.referenceId}
                </div>
                <div style={{ opacity: 0.78, marginTop: 3, wordBreak: 'break-all' }}>
                  {hmrcReceipt.endpoint}
                </div>
                <ul style={{ margin: '6px 0 0', paddingLeft: 16 }}>
                  {hmrcReceipt.checks.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Direct File Downloads */}
      <section>
        <div className="section-heading">
          <span>Offline Ledger CSV &amp; HMRC JSON Downloads</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <button
            id="btn-download-xero-csv"
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              downloadTextFile(
                `xero-journal-${client.practiceRef.toLowerCase()}-${client.quarter.toLowerCase()}.csv`,
                xeroCsv,
                'text/csv;charset=utf-8'
              );
              onNotify(`Downloaded balanced Xero Manual Journal CSV for ${client.displayName}`);
            }}
          >
            <IconDownload size={14} />
            Download Xero Journal (.csv)
          </button>

          {report.ownerSummaries.map((owner) => (
            <button
              key={owner.ownerId}
              id={`btn-download-hmrc-${owner.ownerId}`}
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                downloadTextFile(
                  `hmrc-mtd-${owner.ownerId}-${client.quarter.toLowerCase()}.json`,
                  JSON.stringify(generateHmrcCumulativeJson(client, owner), null, 2),
                  'application/json'
                );
                onNotify(`Downloaded HMRC MTD JSON for ${owner.ownerName}`);
              }}
            >
              <IconDownload size={14} />
              HMRC JSON ({owner.ownerName.split(' ')[0]})
            </button>
          ))}

          <button
            id="btn-copy-xero-csv"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => void copyToClipboard('xero', xeroCsv, 'Copied Xero Manual Journal CSV')}
          >
            {copiedId === 'xero' ? <IconCheckCircle size={13} /> : <IconCopy size={13} />}
            {copiedId === 'xero' ? 'Copied CSV' : 'Copy Xero CSV'}
          </button>
        </div>

        <pre className="code-box">{xeroCsv}</pre>
      </section>

      {/* Auto-Drafted Client Chase Email */}
      <section>
        <div className="section-heading">
          <span>Auto-Drafted Client / Letting Agent Chase Email</span>
          <button
            id="btn-copy-chase-email"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() =>
              void copyToClipboard('chase', chaseEmail, 'Copied client chase email draft')
            }
          >
            {copiedId === 'chase' ? <IconCheckCircle size={13} /> : <IconCopy size={13} />}
            {copiedId === 'chase' ? 'Copied Draft' : 'Copy Email Draft'}
          </button>
        </div>
        <textarea
          id="textarea-chase-email"
          className="chase-box"
          readOnly
          value={chaseEmail}
        />
      </section>
    </div>
  );
}
