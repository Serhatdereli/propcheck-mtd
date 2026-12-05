import { useState } from 'react';
import type { ClientPortfolio, ReconciliationReport } from '../types/mtd';
import {
  generateClientChaseMessage,
  generateHmrcCumulativeJson,
  generateXeroJournalCsv,
} from '../engine/reconciler';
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <section>
        <div className="section-heading">
          <span>1-Click Ledger &amp; HMRC Filing Exports</span>
          <span className="badge badge-green">
            <IconShieldCheck size={12} />
            Double-Entry Balanced (Dr = Cr)
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <button
            id="btn-download-xero-csv"
            type="button"
            className="btn btn-primary"
            onClick={() => {
              downloadTextFile(
                `xero-journal-${client.practiceRef.toLowerCase()}-${client.quarter.toLowerCase()}.csv`,
                xeroCsv,
                'text/csv;charset=utf-8'
              );
              onNotify(`Downloaded balanced Xero Manual Journal CSV for ${client.displayName}`);
            }}
          >
            <IconDownload size={15} />
            Download Xero Manual Journal (.csv)
          </button>

          {report.ownerSummaries.map((owner) => (
            <button
              key={owner.ownerId}
              id={`btn-download-hmrc-${owner.ownerId}`}
              type="button"
              className="btn btn-secondary"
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
            className="btn btn-secondary"
            onClick={() => void copyToClipboard('xero', xeroCsv, 'Copied Xero Manual Journal CSV')}
          >
            {copiedId === 'xero' ? <IconCheckCircle size={14} /> : <IconCopy size={14} />}
            {copiedId === 'xero' ? 'Copied CSV' : 'Copy Xero CSV'}
          </button>
        </div>

        <pre className="code-box">{xeroCsv}</pre>
      </section>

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
