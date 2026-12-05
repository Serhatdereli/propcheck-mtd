import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const OUT_DIR = join(process.cwd(), 'public', 'samples');
mkdirSync(OUT_DIR, { recursive: true });

async function buildStatementPdf(spec) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const ink = rgb(0.08, 0.12, 0.1);
  const muted = rgb(0.35, 0.4, 0.38);
  const accent = spec.accentColor;

  // Header band
  page.drawRectangle({ x: 0, y: 760, width: 595.28, height: 82, color: accent });
  page.drawText(spec.agentHeader, {
    x: 42,
    y: 798,
    size: 18,
    font: bold,
    color: rgb(1, 1, 1),
  });
  page.drawText('LANDLORD MONTHLY RENT & DISBURSEMENT STATEMENT', {
    x: 42,
    y: 778,
    size: 9.5,
    font,
    color: rgb(0.9, 0.94, 0.92),
  });

  // Metadata block
  let y = 728;
  const metaRows = [
    [`Landlord: ${spec.landlord}`, `Statement Date: ${spec.statementDate}`],
    [`Property: ${spec.property}`, `Statement Ref: ${spec.ref}`],
    [`Rent Period: ${spec.period}`, `Client Account: ${spec.clientAcc}`],
  ];
  for (const [left, right] of metaRows) {
    page.drawText(left, { x: 42, y, size: 10, font: bold, color: ink });
    page.drawText(right, { x: 375, y, size: 10, font, color: muted });
    y -= 18;
  }

  // Table header
  y -= 16;
  page.drawRectangle({ x: 42, y: y - 6, width: 511, height: 22, color: rgb(0.94, 0.95, 0.94) });
  page.drawText('Description', { x: 50, y: y + 1, size: 9.5, font: bold, color: ink });
  page.drawText('Amount (GBP)', { x: 468, y: y + 1, size: 9.5, font: bold, color: ink });
  y -= 28;

  for (const row of spec.lines) {
    page.drawText(row.label, {
      x: 50,
      y,
      size: 10,
      font: row.bold ? bold : font,
      color: ink,
    });
    page.drawText(row.amount, {
      x: 468,
      y,
      size: 10,
      font: row.bold ? bold : font,
      color: ink,
    });
    y -= 22;
  }

  // Divider + Net Payable
  page.drawLine({
    start: { x: 42, y: y + 8 },
    end: { x: 553, y: y + 8 },
    thickness: 1,
    color: muted,
  });
  y -= 12;
  page.drawText('Net Payable to Landlord', { x: 50, y, size: 11.5, font: bold, color: ink });
  page.drawText(spec.netPayable, { x: 468, y, size: 11.5, font: bold, color: accent });

  // Footer
  page.drawText(
    `${spec.agentHeader} — Regulated by RICS / Propertymark Client Money Protection · Generated Synthetic Test Fixture`,
    { x: 42, y: 42, size: 8, font, color: muted }
  );

  const bytes = await doc.save();
  const outPath = join(OUT_DIR, spec.filename);
  writeFileSync(outPath, bytes);
  console.log(`Generated ${outPath} (${bytes.length} bytes)`);
}

await buildStatementPdf({
  filename: 'dexters_e14_may_2027.pdf',
  agentHeader: 'DEXTERS LONDON LETTINGS',
  accentColor: rgb(0.08, 0.25, 0.2),
  landlord: 'Priya & Rajesh Patel',
  property: 'Flat 4B, Pan Peninsula West, E14 9HA',
  statementDate: '11/05/2027',
  ref: 'DEX-E14-202705',
  period: '01 May 2027 - 31 May 2027',
  clientAcc: 'CMP-88412',
  lines: [
    { label: 'Rent Received (Monthly AST)', amount: '£2,850.00', bold: true },
    { label: 'Management Commission (10%)', amount: '-£285.00' },
    { label: 'VAT @ 20% on Management Fee', amount: '-£57.00' },
    { label: 'Canary Maintenance Services - Kitchen mixer tap cartridge repair', amount: '-£143.00' },
  ],
  netPayable: '£2,365.00',
});

await buildStatementPdf({
  filename: 'foxtons_sw12_jun_2027.pdf',
  agentHeader: 'FOXTONS PROPERTY MANAGEMENT',
  accentColor: rgb(0.0, 0.35, 0.29),
  landlord: 'Priya & Rajesh Patel',
  property: '112 Balham High Road, Flat 2, SW12 9AA',
  statementDate: '14 June 2027',
  ref: 'FOX-SW12-202706',
  period: '01 June 2027 - 30 June 2027',
  clientAcc: 'FOX-CA-9902',
  lines: [
    { label: 'Gross Rent Collected', amount: '£2,400.00', bold: true },
    { label: 'Full Management Fee (11%)', amount: '-£264.00' },
    { label: 'VAT at 20% on Fee', amount: '-£52.80' },
    { label: 'Pimlico Plumbers Ltd - Emergency stopcock & under-sink leak repair', amount: '-£264.00' },
  ],
  netPayable: '£1,819.20',
});

await buildStatementPdf({
  filename: 'chestertons_w14_apr_2027.pdf',
  agentHeader: 'CHESTERTONS GLOBAL LETTINGS',
  accentColor: rgb(0.14, 0.2, 0.34),
  landlord: 'Dr. Hannah Vance',
  property: 'Flat 9, Sinclair Road, W14 0NS',
  statementDate: '2027-04-10',
  ref: 'CHS-W14-202704',
  period: '01 April 2027 - 30 April 2027',
  clientAcc: 'CHS-LDN-441',
  lines: [
    { label: 'Monthly Rent Collected', amount: '£2,200.00', bold: true },
    { label: 'Management Fee (inc. VAT)', amount: '-£264.00' },
    { label: 'Maintenance Float Retained', amount: '-£200.00' },
  ],
  netPayable: '£1,736.00',
});

const matchingBankCsv = `date,counterparty,description,amount,property_address,mortgage_interest
2027-05-14,Dexters Client Account,DEXTERS CLIENT ACC E14 MAY,2180.50,"Flat 4B, Pan Peninsula West, E14 9HA",0
2027-06-15,Foxtons Ltd,FOXTONS RENT SW12 JUN,1819.20,"112 Balham High Road, Flat 2, SW12 9AA",0
2027-04-12,Chestertons Global Ltd,CHESTERTONS W14 APR,1736.00,"Flat 9, Sinclair Road, W14 0NS",0
2027-05-28,The Mortgage Works,TMW BTL MORTGAGE E14,-1480.00,"Flat 4B, Pan Peninsula West, E14 9HA",1120.00
2027-06-16,Pimlico Plumbers Ltd,Emergency stopcock & under-sink leak repair,-264.00,"112 Balham High Road, Flat 2, SW12 9AA",0
2027-05-22,Thames Valley Kitchens Ltd,Full kitchen replacement with granite worktops & structural wall removal,-4850.00,"Flat 4B, Pan Peninsula West, E14 9HA",0`;

writeFileSync(join(OUT_DIR, 'sample_pdf_batch_bank.csv'), matchingBankCsv);
console.log('Generated sample_pdf_batch_bank.csv');
