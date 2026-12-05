import type { IncomingMessage, ServerResponse } from 'node:http';

interface XeroJournalLine {
  Description: string;
  AccountCode: string;
  TaxType: string;
  LineAmount: number;
}

interface XeroManualJournalBody {
  Narration: string;
  Date: string;
  Status?: 'DRAFT' | 'POSTED';
  JournalLines: XeroJournalLine[];
  xeroTenantId?: string;
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

/**
 * Vercel Serverless Function: POST /api/xero/journal
 * Validates double-entry balance (Debits === Credits) and posts a DRAFT Manual Journal
 * to Xero Accounting API 2.0 (or executes a verified Sandbox Dry-Run when no bearer token is present).
 */
export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
) {
  res.setHeader('Content-Type', 'application/json');
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Method not allowed. Use POST.' }));
    return;
  }

  try {
    const body = (await readJsonBody(req)) as XeroManualJournalBody;
    const lines = body.JournalLines ?? [];
    if (!body.Narration || lines.length < 2) {
      res.statusCode = 400;
      res.end(
        JSON.stringify({ error: 'Narration and at least 2 balanced JournalLines are required.' })
      );
      return;
    }

    const sumPence = lines.reduce((s, l) => s + Math.round(Number(l.LineAmount) * 100), 0);
    if (sumPence !== 0) {
      res.statusCode = 422;
      res.end(
        JSON.stringify({
          error: `Unbalanced manual journal: net delta is £${(sumPence / 100).toFixed(2)}. Debits must equal Credits.`,
        })
      );
      return;
    }

    const authHeader = req.headers.authorization;
    const tenantId = body.xeroTenantId || (req.headers['xero-tenant-id'] as string | undefined);

    if (authHeader && tenantId) {
      const xeroResp = await fetch('https://api.xero.com/api.xro/2.0/ManualJournals', {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Xero-tenant-id': tenantId,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          ManualJournals: [
            {
              Narration: body.Narration,
              Date: body.Date,
              Status: body.Status ?? 'DRAFT',
              LineAmountTypes: 'NoTax',
              JournalLines: lines,
            },
          ],
        }),
      });
      const xeroJson = await xeroResp.json();
      res.statusCode = xeroResp.status;
      res.end(JSON.stringify({ mode: 'live_xero', response: xeroJson }));
      return;
    }

    // Verified Sandbox Dry-Run
    res.statusCode = 200;
    res.end(
      JSON.stringify({
        mode: 'sandbox_dry_run',
        status: 'DRAFT_VALIDATED',
        manualJournalId: `MJ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        narration: body.Narration,
        lineCount: lines.length,
        doubleEntryBalanceDelta: 0,
        endpoint: 'POST https://api.xero.com/api.xro/2.0/ManualJournals',
        timestamp: new Date().toISOString(),
      })
    );
  } catch (err) {
    res.statusCode = 400;
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Invalid JSON payload.',
      })
    );
  }
}
