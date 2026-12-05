import type {
  AgentStatement,
  ClientPortfolio,
  HmrcExpenseCategory,
  StatementLineItem,
} from '../types/mtd';
import { buildPortfolioFromUploadedCsv, fromPence, toPence } from './reconciler';

export interface ParsedPdfStatement {
  fileName: string;
  detectedLayout:
    | 'Dexters'
    | 'Foxtons'
    | 'Chestertons'
    | 'Savills'
    | 'Winkworth'
    | 'KFH'
    | 'Alto / Reapit / Generic';
  propertyAddress: string;
  postcode: string;
  borough: string;
  agentName: string;
  month: string; // YYYY-MM
  statementDate: string; // YYYY-MM-DD
  grossRent: number;
  managementFee: number;
  vatOnFee: number;
  deductions: StatementLineItem[];
  floatDelta: number;
  statedNetPayout: number;
  computedNetPayout: number;
  internalMathConsistent: boolean;
  confidencePct: number;
  rawLines: string[];
  warnings: string[];
}

const KNOWN_AGENTS: {
  pattern: RegExp;
  label: ParsedPdfStatement['detectedLayout'];
  name: string;
}[] = [
  { pattern: /\bdexters\b/i, label: 'Dexters', name: 'Dexters' },
  { pattern: /\bfoxtons\b/i, label: 'Foxtons', name: 'Foxtons' },
  { pattern: /\bchestertons\b/i, label: 'Chestertons', name: 'Chestertons' },
  { pattern: /\bsavills\b/i, label: 'Savills', name: 'Savills' },
  { pattern: /\bwinkworth\b/i, label: 'Winkworth', name: 'Winkworth' },
  {
    pattern: /\b(kinleigh\s+folkard|kfh)\b/i,
    label: 'KFH',
    name: 'Kinleigh Folkard & Hayward',
  },
];

const BOROUGH_BY_POSTCODE_PREFIX: Record<string, string> = {
  E14: 'Tower Hamlets',
  E20: 'Newham',
  E8: 'Hackney',
  SW12: 'Wandsworth',
  SW4: 'Lambeth',
  SW6: 'Hammersmith & Fulham',
  W14: 'Hammersmith & Fulham',
  N8: 'Haringey',
  N1: 'Islington',
  NW1: 'Camden',
  SE1: 'Southwark',
  W2: 'Westminster',
};

const MONTH_NAMES: Record<string, string> = {
  jan: '01',
  january: '01',
  feb: '02',
  february: '02',
  mar: '03',
  march: '03',
  apr: '04',
  april: '04',
  may: '05',
  jun: '06',
  june: '06',
  jul: '07',
  july: '07',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  oct: '10',
  october: '10',
  nov: '11',
  november: '11',
  dec: '12',
  december: '12',
};

function parseAmount(raw: string): number {
  const cleaned = raw.replace(/[£,\s()]/g, '');
  const n = Number.parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function extractLastMoneyOnLine(line: string): number | null {
  const matches = line.match(/-?£?\s*\d{1,3}(?:,\d{3})*\.\d{2}\b/g);
  if (!matches || matches.length === 0) return null;
  return parseAmount(matches[matches.length - 1]);
}

function detectDate(lines: string[]): { statementDate: string; month: string } {
  const fullText = lines.join('\n');

  // 1. ISO date: 2027-05-11
  const iso = fullText.match(/\b(202\d)-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/);
  if (iso) {
    return { statementDate: iso[0], month: `${iso[1]}-${iso[2]}` };
  }

  // 2. UK slash date: 11/05/2027
  const ukSlash = fullText.match(/\b(0?[1-9]|[12]\d|3[01])\/(0?[1-9]|1[0-2])\/(202\d)\b/);
  if (ukSlash) {
    const dd = ukSlash[1].padStart(2, '0');
    const mm = ukSlash[2].padStart(2, '0');
    const yyyy = ukSlash[3];
    return { statementDate: `${yyyy}-${mm}-${dd}`, month: `${yyyy}-${mm}` };
  }

  // 3. Written date: 11 May 2027
  const written = fullText.match(
    /\b(0?[1-9]|[12]\d|3[01])\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(202\d)\b/i
  );
  if (written) {
    const dd = written[1].padStart(2, '0');
    const mm = MONTH_NAMES[written[2].toLowerCase()] ?? '04';
    const yyyy = written[3];
    return { statementDate: `${yyyy}-${mm}-${dd}`, month: `${yyyy}-${mm}` };
  }

  return { statementDate: '2027-04-10', month: '2027-04' };
}

function inferCategory(description: string): HmrcExpenseCategory {
  const d = description.toLowerCase();
  if (
    d.includes('gas safety') ||
    d.includes('cp12') ||
    d.includes('eicr') ||
    d.includes('insurance') ||
    d.includes('service charge') ||
    d.includes('ground rent')
  ) {
    return 'premisesRunningCosts';
  }
  if (d.includes('legal') || d.includes('inventory') || d.includes('tenancy renewal')) {
    return 'professionalFees';
  }
  return 'repairsAndMaintenance';
}

/**
 * Extracts visually ordered text lines from a binary PDF ArrayBuffer/Uint8Array using pdfjs-dist.
 * Reconstructs tabular rows by clustering text items by Y coordinate.
 */
export async function extractPdfLinesFromBytes(
  data: Uint8Array | ArrayBuffer
): Promise<string[]> {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');

  if (typeof window !== 'undefined' && pdfjs.GlobalWorkerOptions) {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/legacy/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();
  }

  const loadingTask = pdfjs.getDocument({
    data: bytes,
    useSystemFonts: true,
    isEvalSupported: false,
    disableWorker: typeof window === 'undefined',
  } as Parameters<typeof pdfjs.getDocument>[0]);

  const doc = await loadingTask.promise;
  const allLines: string[] = [];

  for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const textContent = await page.getTextContent();

    // Cluster text spans by Y-coordinate (tolerance 3.5pt)
    const rowBuckets: { y: number; items: { x: number; text: string }[] }[] = [];

    for (const rawItem of textContent.items) {
      if (!('str' in rawItem) || !rawItem.str.trim()) continue;
      const x = rawItem.transform[4];
      const y = rawItem.transform[5];
      let bucket = rowBuckets.find((b) => Math.abs(b.y - y) <= 3.5);
      if (!bucket) {
        bucket = { y, items: [] };
        rowBuckets.push(bucket);
      }
      bucket.items.push({ x, text: rawItem.str.trim() });
    }

    // Sort top-to-bottom (higher Y first in PDF coordinates), left-to-right within each row
    rowBuckets.sort((a, b) => b.y - a.y);
    for (const bucket of rowBuckets) {
      bucket.items.sort((a, b) => a.x - b.x);
      allLines.push(bucket.items.map((i) => i.text).join(' '));
    }
  }

  return allLines;
}

/**
 * Deterministic UK Letting-Agent Statement Parser (supports Dexters, Foxtons, Chestertons,
 * Savills, Winkworth, KFH, and Alto/Reapit/Goodlord tabular PDF layouts).
 */
export function parseLettingAgentStatementText(
  lines: string[],
  fileName: string
): ParsedPdfStatement {
  const fullText = lines.join('\n');
  const warnings: string[] = [];

  // 1. Identify Agent / Layout
  let detectedLayout: ParsedPdfStatement['detectedLayout'] = 'Alto / Reapit / Generic';
  let agentName = 'Letting Agent';
  for (const a of KNOWN_AGENTS) {
    if (a.pattern.test(fullText)) {
      detectedLayout = a.label;
      agentName = a.name;
      break;
    }
  }

  // 2. Identify Property Address & UK Postcode
  const postcodeMatch = fullText.match(
    /\b([A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})\b/i
  );
  const postcode = postcodeMatch ? postcodeMatch[1].toUpperCase() : 'LONDON';
  const outcode = postcode.split(/\s+/)[0];
  const borough = BOROUGH_BY_POSTCODE_PREFIX[outcode] ?? 'Greater London';

  let propertyAddress = '';
  const propLine = lines.find(
    (l) =>
      /^(property|premises|rental address|flat|apartment)\s*[:-]/i.test(l) ||
      (postcodeMatch && l.toUpperCase().includes(postcode))
  );
  if (propLine) {
    propertyAddress = propLine
      .replace(/^(property|premises|rental address)\s*[:-]\s*/i, '')
      .replace(/\s+(statement\s*(ref|date|no)|client\s*account|landlord|rent\s*period)\s*[:-].*$/i, '')
      .trim();
  } else {
    propertyAddress = `London Property (${postcode})`;
    warnings.push('Property address inferred from postcode — verify full address.');
  }

  // 3. Date & Period
  const { statementDate, month } = detectDate(lines);

  // 4. Financial Line-Item Extraction
  let grossRentP = 0;
  let managementFeeP = 0;
  let vatOnFeeP = 0;
  let floatDeltaP = 0;
  let statedNetP = 0;
  const deductions: StatementLineItem[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lower = line.toLowerCase();
    const money = extractLastMoneyOnLine(line);
    if (money === null) continue;
    const absP = Math.abs(toPence(money));

    // Skip totals/headers that are pure subtotals unless net payable
    if (
      /\b(net payable|net remittance|balance remitted|paid to landlord|net payment to landlord|amount remitted)\b/i.test(
        lower
      )
    ) {
      statedNetP = absP;
      continue;
    }

    if (
      grossRentP === 0 &&
      /\b(rent received|gross rent|monthly rent|rent collected|rental income)\b/i.test(
        lower
      ) &&
      !lower.includes('ground rent')
    ) {
      grossRentP = absP;
      continue;
    }

    if (
      /\bvat\b/i.test(lower) &&
      !/\b(inc\.?\s*vat|incl\.?\s*vat|including vat)\b/i.test(lower) &&
      (/\b20\s*%/i.test(lower) || /\bvat\s+on\s+(management|fee|commission)/i.test(lower))
    ) {
      vatOnFeeP += absP;
      continue;
    }

    if (
      /\b(management fee|management commission|agency fee|letting fee|full management)\b/i.test(
        lower
      )
    ) {
      if (/\b(inc\.?\s*vat|incl\.?\s*vat|including vat)\b/i.test(lower)) {
        const netFeeP = Math.round(absP / 1.2);
        managementFeeP += netFeeP;
        vatOnFeeP += absP - netFeeP;
      } else {
        managementFeeP += absP;
      }
      continue;
    }

    if (
      /\b(float|retention|maintenance reserve|working balance)\b/i.test(lower)
    ) {
      if (/\b(release|released|refund|returned)\b/i.test(lower)) {
        floatDeltaP -= absP;
      } else {
        floatDeltaP += absP;
      }
      continue;
    }

    // Ignore summary lines like "Total Deductions", "Subtotal", "Opening Balance"
    if (
      /\b(total deductions|total charges|subtotal|opening balance|closing balance|gross total)\b/i.test(
        lower
      )
    ) {
      continue;
    }

    // Otherwise treat as an itemized maintenance / contractor / compliance deduction
    if (
      /\b(repair|plumb|electric|boiler|gas safety|cp12|eicr|maintenance|contractor|locksmith|clean|handyman|tap|leak|service charge|insurance|inventory|renewal|works)\b/i.test(
        lower
      )
    ) {
      const cleanedDesc = line
        .replace(/-?£?\s*\d{1,3}(?:,\d{3})*\.\d{2}\b/g, '')
        .replace(/^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\s*/, '')
        .trim();

      // Try to split "Vendor — Description" or "Description (Vendor)"
      const dashSplit = cleanedDesc.split(/\s+[—–-]\s+/);
      const vendor =
        dashSplit.length >= 2 ? dashSplit[0].trim() : `${agentName} Contractor`;
      const desc =
        dashSplit.length >= 2
          ? dashSplit.slice(1).join(' - ').trim()
          : cleanedDesc || 'Agent Maintenance Deduction';

      deductions.push({
        id: `pdf-ded-${fileName.replace(/[^a-z0-9]/gi, '')}-${i}`,
        description: desc,
        vendor,
        amount: fromPence(absP),
        category: inferCategory(desc),
        date: statementDate,
      });
    }
  }

  const dedSumP = deductions.reduce((s, d) => s + toPence(d.amount), 0);
  const computedNetP = grossRentP - managementFeeP - vatOnFeeP - dedSumP - floatDeltaP;

  if (statedNetP === 0) {
    statedNetP = computedNetP;
    warnings.push('Net remittance line not explicitly found — derived from Gross less deductions.');
  }

  const internalMathConsistent = computedNetP === statedNetP && grossRentP > 0;
  if (!internalMathConsistent) {
    warnings.push(
      `PDF internal arithmetic mismatch: computed net £${fromPence(computedNetP).toFixed(2)} vs stated net £${fromPence(statedNetP).toFixed(2)}.`
    );
  }

  let confidencePct = 98;
  if (detectedLayout === 'Alto / Reapit / Generic') confidencePct -= 4;
  if (!internalMathConsistent) confidencePct -= 18;
  if (warnings.length > 0) confidencePct -= warnings.length * 4;
  confidencePct = Math.max(45, Math.min(99, confidencePct));

  return {
    fileName,
    detectedLayout,
    propertyAddress,
    postcode,
    borough,
    agentName,
    month,
    statementDate,
    grossRent: fromPence(grossRentP),
    managementFee: fromPence(managementFeeP),
    vatOnFee: fromPence(vatOnFeeP),
    deductions,
    floatDelta: fromPence(floatDeltaP),
    statedNetPayout: fromPence(statedNetP),
    computedNetPayout: fromPence(computedNetP),
    internalMathConsistent,
    confidencePct,
    rawLines: lines,
    warnings,
  };
}

export async function parseLettingAgentPdfFile(
  file: File
): Promise<ParsedPdfStatement> {
  const buf = await file.arrayBuffer();
  const lines = await extractPdfLinesFromBytes(new Uint8Array(buf));
  return parseLettingAgentStatementText(lines, file.name);
}

/**
 * Converts parsed binary PDF statements + optional bank CSV into a full ClientPortfolio
 * ready for deterministic reconciliation and HMRC MTD reporting.
 */
export function buildPortfolioFromParsedPdfs(
  clientName: string,
  ownerSplitPctA: number,
  parsedPdfs: ParsedPdfStatement[],
  bankCsvText: string
): ClientPortfolio {
  // First leverage the CSV bank parser for bank rows + direct expenses, then inject exact PDF statements
  const synthAgentCsvHeader =
    'month,statement_date,property_address,borough,agent_name,gross_rent,management_fee,vat_on_fee,repair_desc,repair_vendor,repair_amount,float_delta,stated_net_payout';
  const synthAgentRows = parsedPdfs.map((p) =>
    [
      p.month,
      p.statementDate,
      `"${p.propertyAddress.replace(/"/g, '""')}"`,
      `"${p.borough}"`,
      `"${p.agentName}"`,
      p.grossRent.toFixed(2),
      p.managementFee.toFixed(2),
      p.vatOnFee.toFixed(2),
      '',
      '',
      '0.00',
      p.floatDelta.toFixed(2),
      p.statedNetPayout.toFixed(2),
    ].join(',')
  );

  const base = buildPortfolioFromUploadedCsv(
    clientName,
    ownerSplitPctA,
    [synthAgentCsvHeader, ...synthAgentRows].join('\n'),
    bankCsvText
  );

  // Restore multi-item deductions extracted from each PDF statement cleanly
  const propByAddr = new Map(base.properties.map((pr) => [pr.address, pr]));
  const statements: AgentStatement[] = parsedPdfs.map((p, idx) => {
    const prop = propByAddr.get(p.propertyAddress) ?? base.properties[0];
    return {
      id: `pdf-st-${idx + 1}`,
      propertyId: prop.id,
      agentName: p.agentName,
      month: p.month,
      statementDate: p.statementDate,
      grossRent: p.grossRent,
      managementFee: p.managementFee,
      vatOnFee: p.vatOnFee,
      deductions: p.deductions,
      floatDelta: p.floatDelta,
      statedNetPayout: p.statedNetPayout,
    };
  });

  return {
    ...base,
    displayName: `${clientName} (PDF Batch)`,
    practiceRef: 'PDF-LIVE',
    statements,
  };
}
