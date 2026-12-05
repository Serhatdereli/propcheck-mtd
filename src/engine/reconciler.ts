import type {
  AgentStatement,
  BankTransaction,
  ClientPortfolio,
  DirectExpense,
  HmrcExpenseCategory,
  OwnerHmrcSummary,
  ReconciliationReport,
  ResolutionMap,
  StatementMatchResult,
  TaxException,
  TrafficLight,
} from '../types/mtd';

/** Convert GBP float to exact integer pence */
export function toPence(gbp: number): number {
  return Math.round(gbp * 100);
}

/** Convert integer pence back to exact 2-decimal GBP number */
export function fromPence(pence: number): number {
  return Math.round(pence) / 100;
}

export function formatGBP(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}£${Math.abs(amount).toLocaleString('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function daysBetween(dateA: string, dateB: string): number {
  const a = new Date(dateA + 'T00:00:00Z').getTime();
  const b = new Date(dateB + 'T00:00:00Z').getTime();
  return Math.abs(Math.round((a - b) / (1000 * 60 * 60 * 24)));
}

function normalizeVendor(v?: string): string {
  return (v ?? '')
    .toLowerCase()
    .replace(/\b(ltd|limited|llp|plc|uk)\b/g, '')
    .replace(/[^a-z0-9]/g, '');
}

const CAPITAL_KEYWORDS = [
  'structural',
  'extension',
  'loft conversion',
  'granite',
  'full kitchen replacement',
  'upgrade',
  'new conservatory',
  'initial dilapidation',
  'remodel',
];

const DOMESTIC_ITEM_KEYWORDS = [
  'sofa',
  'washer',
  'washing machine',
  'dryer',
  'fridge',
  'freezer',
  'mattress',
  'bed frame',
  'dishwasher',
  'furnishing',
  'john lewis',
  'ikea',
];

const FINANCE_FEE_KEYWORDS = [
  'mortgage arrangement',
  'product fee',
  'broker arrangement fee',
  'mortgage interest',
  'btl loan interest',
];

function classifyCohort(
  combinedQualifyingAnnual: number
): OwnerHmrcSummary['mtdCohort'] {
  if (combinedQualifyingAnnual > 50000) return 'PHASE_1_APR_2026';
  if (combinedQualifyingAnnual > 30000) return 'PHASE_2_APR_2027';
  if (combinedQualifyingAnnual > 20000) return 'PHASE_3_APR_2028';
  return 'BELOW_THRESHOLD';
}

/**
 * Deterministic UK Landlord Reconciliation & MTD Tax-Rule Engine.
 * Uses integer pence internally to guarantee penny-exact reconciliation.
 */
export function reconcilePortfolio(
  client: ClientPortfolio,
  resolutions: ResolutionMap = {}
): ReconciliationReport {
  const propertyById = new Map(client.properties.map((p) => [p.id, p]));

  // Active adjustments from accountant resolutions
  const categoryOverrides = new Map<string, HmrcExpenseCategory>();
  const excludedItemIds = new Set<string>();
  const confirmedAllowableIds = new Set<string>();
  const floatAdjustmentsPence = new Map<string, number>();

  for (const res of Object.values(resolutions)) {
    const act = res.action;
    if (act.type === 'RECLASSIFY_EXPENSE') {
      categoryOverrides.set(act.itemId, act.newCategory);
    } else if (act.type === 'EXCLUDE_DUPLICATE') {
      excludedItemIds.add(act.itemId);
    } else if (act.type === 'CONFIRM_ALLOWABLE') {
      confirmedAllowableIds.add(act.itemId);
    } else if (act.type === 'RECORD_AGENT_FLOAT') {
      floatAdjustmentsPence.set(
        act.statementId,
        (floatAdjustmentsPence.get(act.statementId) ?? 0) +
          toPence(act.floatDeltaAdjustment)
      );
    }
  }

  // 1. STATEMENT-TO-BANK RECONCILIATION (including multi-property batch subset-sum!)
  const positiveBankTxns = client.bankTransactions.filter((b) => b.amount > 0);
  const usedBankIds = new Set<string>();
  const statementMatches: StatementMatchResult[] = [];
  const exceptions: TaxException[] = [];

  // Precompute expected net for each statement in pence
  const stmtCalc = client.statements.map((st) => {
    const grossP = toPence(st.grossRent);
    const feeP = toPence(st.managementFee);
    const vatP = toPence(st.vatOnFee);
    const dedP = st.deductions.reduce(
      (sum, d) => sum + (d.isFloatMovement ? 0 : toPence(d.amount)),
      0
    );
    const adjFloatP = toPence(st.floatDelta) + (floatAdjustmentsPence.get(st.id) ?? 0);
    const expectedNetP = grossP - feeP - vatP - dedP - adjFloatP;
    const statedNetP = toPence(st.statedNetPayout);
    return {
      st,
      grossP,
      feeAndVatP: feeP + vatP,
      dedP,
      adjFloatP,
      expectedNetP,
      statedNetP,
      internalErrorP: statedNetP - (grossP - feeP - vatP - dedP - toPence(st.floatDelta)),
    };
  });

  // Pass A: Detect exact multi-property batched remittances from the same letting agent in same month
  const matchedStmtIds = new Set<string>();
  const groupsByAgentMonth = new Map<string, typeof stmtCalc>();
  for (const item of stmtCalc) {
    const key = `${item.st.agentName.toLowerCase()}::${item.st.month}`;
    const arr = groupsByAgentMonth.get(key) ?? [];
    arr.push(item);
    groupsByAgentMonth.set(key, arr);
  }

  for (const [, group] of groupsByAgentMonth.entries()) {
    if (group.length < 2) continue;
    const groupExpectedSumP = group.reduce((s, g) => s + g.expectedNetP, 0);
    const agentNorm = normalizeVendor(group[0].st.agentName);

    const batchBank = positiveBankTxns.find(
      (b) =>
        !usedBankIds.has(b.id) &&
        toPence(b.amount) === groupExpectedSumP &&
        (normalizeVendor(b.counterparty).includes(agentNorm) ||
          normalizeVendor(b.description).includes(agentNorm)) &&
        group.every((g) => daysBetween(g.st.statementDate, b.date) <= 10)
    );

    if (batchBank) {
      usedBankIds.add(batchBank.id);
      const batchLabel = `Batched payout (${group.length} properties → ${formatGBP(batchBank.amount)})`;
      for (const g of group) {
        matchedStmtIds.add(g.st.id);
        const prop = propertyById.get(g.st.propertyId);
        statementMatches.push({
          statementId: g.st.id,
          propertyId: g.st.propertyId,
          propertyAddress: prop?.address ?? g.st.propertyId,
          agentName: g.st.agentName,
          month: g.st.month,
          grossRent: fromPence(g.grossP),
          managementFeeAndVat: fromPence(g.feeAndVatP),
          deductionsTotal: fromPence(g.dedP),
          floatDelta: fromPence(g.adjFloatP),
          computedExpectedNet: fromPence(g.expectedNetP),
          statedNetPayout: fromPence(g.statedNetP),
          internalStatementError: fromPence(g.internalErrorP),
          matchedBankIds: [batchBank.id],
          matchedBankDate: batchBank.date,
          matchedBankAmount: batchBank.amount,
          allocatedBankAmount: fromPence(g.expectedNetP),
          variance: 0,
          matchType: 'BATCHED_MULTI_PROPERTY',
          batchGroupLabel: batchLabel,
        });
      }
    }
  }

  // Pass B: Single-statement exact match, then closest agent/property match (variance)
  for (const g of stmtCalc) {
    if (matchedStmtIds.has(g.st.id)) continue;
    const prop = propertyById.get(g.st.propertyId);
    const agentNorm = normalizeVendor(g.st.agentName);

    // 1. Exact amount + date window + agent/property match
    let bankMatch = positiveBankTxns.find(
      (b) =>
        !usedBankIds.has(b.id) &&
        toPence(b.amount) === g.expectedNetP &&
        daysBetween(g.st.statementDate, b.date) <= 10 &&
        (b.propertyId === g.st.propertyId ||
          normalizeVendor(b.counterparty).includes(agentNorm) ||
          normalizeVendor(b.description).includes(agentNorm))
    );

    // 2. Fallback: same property or agent within 10 days (captures unexplained variance!)
    if (!bankMatch) {
      bankMatch = positiveBankTxns.find(
        (b) =>
          !usedBankIds.has(b.id) &&
          daysBetween(g.st.statementDate, b.date) <= 10 &&
          (b.propertyId === g.st.propertyId ||
            (g.st.agentName !== 'Self-Managed' &&
              (normalizeVendor(b.counterparty).includes(agentNorm) ||
                normalizeVendor(b.description).includes(agentNorm))))
      );
    }

    if (bankMatch) {
      usedBankIds.add(bankMatch.id);
      const bankP = toPence(bankMatch.amount);
      const varianceP = bankP - g.expectedNetP;
      const isExact = varianceP === 0;

      statementMatches.push({
        statementId: g.st.id,
        propertyId: g.st.propertyId,
        propertyAddress: prop?.address ?? g.st.propertyId,
        agentName: g.st.agentName,
        month: g.st.month,
        grossRent: fromPence(g.grossP),
        managementFeeAndVat: fromPence(g.feeAndVatP),
        deductionsTotal: fromPence(g.dedP),
        floatDelta: fromPence(g.adjFloatP),
        computedExpectedNet: fromPence(g.expectedNetP),
        statedNetPayout: fromPence(g.statedNetP),
        internalStatementError: fromPence(g.internalErrorP),
        matchedBankIds: [bankMatch.id],
        matchedBankDate: bankMatch.date,
        matchedBankAmount: bankMatch.amount,
        allocatedBankAmount: bankMatch.amount,
        variance: fromPence(varianceP),
        matchType: isExact ? 'EXACT_SINGLE' : 'VARIANCE',
      });

      if (!isExact) {
        const excId = `exc-var-${g.st.id}`;
        const resolved = Boolean(resolutions[excId]);
        const deltaAbs = fromPence(Math.abs(varianceP));
        const direction = varianceP < 0 ? 'shortfall' : 'overpayment';
        exceptions.push({
          id: excId,
          severity: 'RED',
          type: 'BANK_VARIANCE',
          title: `Unexplained Bank ${direction === 'shortfall' ? 'Shortfall' : 'Overpayment'} (${formatGBP(deltaAbs)})`,
          summary: `${g.st.agentName} ${g.st.month} statement for ${prop?.address ?? g.st.propertyId} computes expected net ${formatGBP(fromPence(g.expectedNetP))}, but bank received ${formatGBP(bankMatch.amount)} on ${bankMatch.date}. Check for unitemised maintenance float retention or missing contractor invoice.`,
          hmrcReference: 'HMRC MTD Digital Record Keeping Notice (s.3.2 — Gross & Deduction Completeness)',
          amountAtRisk: deltaAbs,
          propertyAddress: prop?.address ?? g.st.propertyId,
          relatedStatementId: g.st.id,
          resolved,
          resolutionNote: resolutions[excId]?.label,
          options: [
            {
              id: `opt-float-${g.st.id}`,
              label: `Book ${formatGBP(deltaAbs)} as Agent Maintenance Float Retention`,
              effectDescription: 'Records balance on agent client account; reconciles bank payout to £0.00.',
              action: {
                type: 'RECORD_AGENT_FLOAT',
                statementId: g.st.id,
                floatDeltaAdjustment: fromPence(-varianceP),
              },
            },
            {
              id: `opt-chase-var-${g.st.id}`,
              label: 'Flag for Letting Agent Query (Hold in Suspense)',
              effectDescription: 'Adds exact variance to the client/agent chase draft and marks reviewed.',
              action: { type: 'ACKNOWLEDGE_CHASE', refId: g.st.id },
            },
          ],
        });
      }
    } else {
      statementMatches.push({
        statementId: g.st.id,
        propertyId: g.st.propertyId,
        propertyAddress: prop?.address ?? g.st.propertyId,
        agentName: g.st.agentName,
        month: g.st.month,
        grossRent: fromPence(g.grossP),
        managementFeeAndVat: fromPence(g.feeAndVatP),
        deductionsTotal: fromPence(g.dedP),
        floatDelta: fromPence(g.adjFloatP),
        computedExpectedNet: fromPence(g.expectedNetP),
        statedNetPayout: fromPence(g.statedNetP),
        internalStatementError: fromPence(g.internalErrorP),
        matchedBankIds: [],
        matchedBankAmount: 0,
        allocatedBankAmount: 0,
        variance: fromPence(-g.expectedNetP),
        matchType: 'MISSING_BANK',
      });
    }

    // Check Net-vs-Gross client booking error
    if (g.st.clientBookedNetOnly && g.feeAndVatP > 0) {
      const excId = `exc-netgross-${g.st.propertyId}`;
      if (!exceptions.some((e) => e.id === excId)) {
        const resolved = Boolean(resolutions[excId]);
        exceptions.push({
          id: excId,
          severity: 'AMBER',
          type: 'NET_VS_GROSS_BREACH',
          title: `Net-vs-Gross Digital Link Reconstruction (${prop?.address ?? g.st.propertyId})`,
          summary: `Client previously logged net bank deposits (${formatGBP(fromPence(g.statedNetP))}/mo). MTD requires reporting gross rent (${formatGBP(fromPence(g.grossP))}/mo) and itemising management fees + VAT separately — gross receipts also determine the £30k/£50k MTD threshold.`,
          hmrcReference: 'HMRC PIM1051 & Income Tax (Digital Requirements) Regs 2021',
          amountAtRisk: fromPence(g.feeAndVatP * client.monthsInQuarter.length),
          propertyAddress: prop?.address ?? g.st.propertyId,
          resolved,
          resolutionNote: resolutions[excId]?.label,
          options: [
            {
              id: `opt-confirm-gross-${g.st.propertyId}`,
              label: 'Adopt Reconstructed Gross Rent & Agent Fee Split',
              effectDescription: 'Confirms PropCheck gross-up journal for Xero & HMRC SA105 boxes.',
              action: { type: 'CONFIRM_ALLOWABLE', itemId: excId },
            },
          ],
        });
      }
    }
  }

  // 2. DETECT MISSING MONTHLY STATEMENTS (Unmatched agent bank inflow OR missing quarter month)
  const unmatchedRentInflows = positiveBankTxns.filter((b) => !usedBankIds.has(b.id));
  for (const prop of client.properties) {
    for (const month of client.monthsInQuarter) {
      const hasStmt = client.statements.some(
        (s) => s.propertyId === prop.id && s.month === month
      );
      if (!hasStmt) {
        const matchingOrphanBank = unmatchedRentInflows.find(
          (b) =>
            b.date.startsWith(month) &&
            (b.propertyId === prop.id ||
              normalizeVendor(b.counterparty).includes(normalizeVendor(prop.lettingAgent)))
        );
        const excId = `exc-missing-${prop.id}-${month}`;
        const resolved = Boolean(resolutions[excId]);
        exceptions.push({
          id: excId,
          severity: matchingOrphanBank ? 'RED' : 'AMBER',
          type: 'MISSING_STATEMENT',
          title: `Missing ${month} Letting Statement — ${prop.lettingAgent}`,
          summary: matchingOrphanBank
            ? `Bank received ${formatGBP(matchingOrphanBank.amount)} on ${matchingOrphanBank.date} from ${matchingOrphanBank.counterparty}, but no ${month} agent statement was uploaded for ${prop.address}. Cannot report net cash under MTD without gross rent & fee breakdown.`
            : `No ${month} rental statement or rent receipt found for ${prop.address} (${prop.lettingAgent}). Confirm whether the property had a void period or statement is outstanding.`,
          hmrcReference: 'HMRC MTD Quarterly Update Direction (Digital Records per Property)',
          amountAtRisk: matchingOrphanBank?.amount ?? prop.expectedMonthlyRent,
          propertyAddress: prop.address,
          resolved,
          resolutionNote: resolutions[excId]?.label,
          options: [
            {
              id: `opt-chase-miss-${prop.id}-${month}`,
              label: 'Queue Client Chase & Hold Q1 Submission',
              effectDescription: 'Adds missing PDF request to client email draft; flags pending receipt.',
              action: { type: 'ACKNOWLEDGE_CHASE', refId: excId },
            },
          ],
        });
      }
    }
  }

  // 3. TAX RULE AUDIT: DUPLICATES, CAPITAL VS REVENUE, DOMESTIC RELIEF, SECTION 24
  // Gather all statement deductions for duplicate cross-checking
  const stmtDeductions = client.statements.flatMap((st) =>
    st.deductions
      .filter((d) => !d.isFloatMovement)
      .map((d) => ({
        ...d,
        propertyId: st.propertyId,
        agentName: st.agentName,
        statementId: st.id,
      }))
  );

  // Inspect Direct Expenses
  for (const exp of client.directExpenses) {
    const prop = propertyById.get(exp.propertyId);
    const propAddr = prop?.address ?? exp.propertyId;
    const descLower = `${exp.vendor} ${exp.description}`.toLowerCase();

    // 3a. Duplicate check against statement deductions
    const dupMatch = stmtDeductions.find(
      (sd) =>
        sd.propertyId === exp.propertyId &&
        toPence(sd.amount) === toPence(exp.amount) &&
        daysBetween(sd.date, exp.date) <= 14 &&
        (normalizeVendor(sd.vendor) === normalizeVendor(exp.vendor) ||
          sd.description.toLowerCase().includes(exp.vendor.toLowerCase().split(' ')[0]))
    );

    if (dupMatch) {
      const excId = `exc-dup-${exp.id}`;
      const resolved = Boolean(resolutions[excId]);
      exceptions.push({
        id: excId,
        severity: 'AMBER',
        type: 'DUPLICATE_CLAIM',
        title: `Duplicate Expense Risk: ${exp.vendor} (${formatGBP(exp.amount)})`,
        summary: `${formatGBP(exp.amount)} to ${exp.vendor} (${exp.date}) uploaded via ${exp.source} matches an identical deduction already netted on ${dupMatch.agentName}'s statement (${dupMatch.date}). Claiming both overstates repairs.`,
        hmrcReference: 'ITTOIA 2005 s.34 — Wholly & Exclusively / Duplicate Relief Prevention',
        amountAtRisk: exp.amount,
        propertyAddress: propAddr,
        relatedItemId: exp.id,
        resolved,
        resolutionNote: resolutions[excId]?.label,
        options: [
          {
            id: `opt-excl-dup-${exp.id}`,
            label: `Exclude Duplicate Direct Expense (${formatGBP(exp.amount)})`,
            effectDescription: 'Removes direct receipt from SA105 repairs; keeps agent-statement entry only.',
            action: { type: 'EXCLUDE_DUPLICATE', itemId: exp.id },
          },
          {
            id: `opt-keep-dup-${exp.id}`,
            label: 'Confirm Separate Genuine Call-Out (Keep Both)',
            effectDescription: 'Retains both invoices and logs reviewer audit note.',
            action: { type: 'CONFIRM_ALLOWABLE', itemId: exp.id },
          },
        ],
      });
    }

    // 3b. Capital vs Revenue repair trap
    const isCapitalSuspect =
      exp.initialCategory === 'repairsAndMaintenance' &&
      (CAPITAL_KEYWORDS.some((kw) => descLower.includes(kw)) || exp.amount >= 2500);

    if (isCapitalSuspect && !dupMatch) {
      const excId = `exc-cap-${exp.id}`;
      const resolved = Boolean(resolutions[excId]);
      exceptions.push({
        id: excId,
        severity: 'AMBER',
        type: 'CAPITAL_VS_REVENUE',
        title: `Capital vs. Revenue Repair Trap: ${exp.vendor} (${formatGBP(exp.amount)})`,
        summary: `"${exp.description}" was coded to Repairs & Maintenance. Structural alterations or material upgrades are capital expenditure — disallowable against rental income and instead added to CGT base cost.`,
        hmrcReference: 'HMRC PIM2030 / BIM35450 — Repairs vs. Capital Improvements',
        amountAtRisk: exp.amount,
        propertyAddress: propAddr,
        relatedItemId: exp.id,
        resolved,
        resolutionNote: resolutions[excId]?.label,
        options: [
          {
            id: `opt-reclass-cap-${exp.id}`,
            label: `Reclassify ${formatGBP(exp.amount)} as Capital (Exclude from Income Tax → CGT Base)`,
            effectDescription: 'Removes from SA105 Repairs box and logs under CGT enhancement schedule.',
            action: {
              type: 'RECLASSIFY_EXPENSE',
              itemId: exp.id,
              newCategory: 'capitalDisallowable',
            },
          },
          {
            id: `opt-confirm-rev-${exp.id}`,
            label: 'Confirm Like-for-Like Modern Equivalent Repair (Allowable)',
            effectDescription: 'Keeps in SA105 Repairs with PIM2030 modern-equivalent justification.',
            action: { type: 'CONFIRM_ALLOWABLE', itemId: exp.id },
          },
        ],
      });
    }

    // 3c. Replacement of Domestic Items Relief
    const isDomesticSuspect =
      exp.initialCategory !== 'residentialFinancialCost' &&
      exp.initialCategory !== 'capitalDisallowable' &&
      DOMESTIC_ITEM_KEYWORDS.some((kw) => descLower.includes(kw));

    if (isDomesticSuspect && !isCapitalSuspect && !dupMatch) {
      const excId = `exc-dom-${exp.id}`;
      const resolved = Boolean(resolutions[excId]);
      exceptions.push({
        id: excId,
        severity: 'AMBER',
        type: 'DOMESTIC_ITEMS_RELIEF',
        title: `Replacement of Domestic Items Check: ${exp.vendor} (${formatGBP(exp.amount)})`,
        summary: `"${exp.description}" qualifies only if replacing an existing domestic item for tenant use (not initial furnishing of an unfurnished flat, and capped at like-for-like cost).`,
        hmrcReference: 'HMRC PIM3210 — Replacement of Domestic Items Relief (ITTOIA s.311A)',
        amountAtRisk: exp.amount,
        propertyAddress: propAddr,
        relatedItemId: exp.id,
        resolved,
        resolutionNote: resolutions[excId]?.label,
        options: [
          {
            id: `opt-confirm-dom-${exp.id}`,
            label: 'Confirm Like-for-Like Replacement (Allowable under PIM3210)',
            effectDescription: 'Allows deduction in SA105 Repairs / Domestic Replacement.',
            action: { type: 'CONFIRM_ALLOWABLE', itemId: exp.id },
          },
          {
            id: `opt-disall-dom-${exp.id}`,
            label: 'Disallow as Initial Furnishing (Capital)',
            effectDescription: 'Excludes from Income Tax deductible expenses.',
            action: {
              type: 'RECLASSIFY_EXPENSE',
              itemId: exp.id,
              newCategory: 'capitalDisallowable',
            },
          },
        ],
      });
    }

    // 3d. Section 24 finance fee miscoded as professional/other fee
    const isSec24Miscoded =
      exp.initialCategory !== 'residentialFinancialCost' &&
      FINANCE_FEE_KEYWORDS.some((kw) => descLower.includes(kw));

    if (isSec24Miscoded) {
      const excId = `exc-s24-${exp.id}`;
      const resolved = Boolean(resolutions[excId]);
      exceptions.push({
        id: excId,
        severity: 'AMBER',
        type: 'SECTION_24_RECLASS',
        title: `Section 24 Finance Cost Miscoded: ${exp.vendor} (${formatGBP(exp.amount)})`,
        summary: `"${exp.description}" was coded as ${exp.initialCategory}. Residential BTL mortgage interest and arrangement fees are restricted under Section 24 and must be reported in Residential Finance Costs (20% tax credit only).`,
        hmrcReference: 'ITTOIA 2005 s.272A / HMRC PIM2056 — Residential Finance Cost Restriction',
        amountAtRisk: exp.amount,
        propertyAddress: propAddr,
        relatedItemId: exp.id,
        resolved,
        resolutionNote: resolutions[excId]?.label,
        options: [
          {
            id: `opt-move-s24-${exp.id}`,
            label: `Move ${formatGBP(exp.amount)} to Section 24 Residential Finance Costs`,
            effectDescription: 'Removes from deductible fees; adds to 20% basic-rate tax credit pool.',
            action: {
              type: 'RECLASSIFY_EXPENSE',
              itemId: exp.id,
              newCategory: 'residentialFinancialCost',
            },
          },
        ],
      });
    }
  }

  // 4. AGGREGATE BY PROPERTY & SPLIT BY OWNERSHIP / FORM 17 PER TAXPAYER
  const ownerMap = new Map<
    string,
    {
      periodAmountP: number;
      premisesRunningCostsP: number;
      repairsAndMaintenanceP: number;
      professionalFeesP: number;
      costOfServicesP: number;
      otherP: number;
      travelCostsP: number;
      residentialFinancialCostP: number;
      capitalExcludedP: number;
    }
  >();

  for (const owner of client.owners) {
    ownerMap.set(owner.id, {
      periodAmountP: 0,
      premisesRunningCostsP: 0,
      repairsAndMaintenanceP: 0,
      professionalFeesP: 0,
      costOfServicesP: 0,
      otherP: 0,
      travelCostsP: 0,
      residentialFinancialCostP: 0,
      capitalExcludedP: 0,
    });
  }

  const allocateToOwners = (
    propertyId: string,
    amountP: number,
    bucket: keyof NonNullable<ReturnType<typeof ownerMap.get>>
  ) => {
    const prop = propertyById.get(propertyId);
    if (!prop || prop.ownership.length === 0) return;

    // Distribute integer pence cleanly so sum across owners equals exact total pence
    let remainingP = amountP;
    prop.ownership.forEach((o, idx) => {
      const target = ownerMap.get(o.ownerId);
      if (!target) return;
      const shareP =
        idx === prop.ownership.length - 1
          ? remainingP
          : Math.round((amountP * o.sharePct) / 100);
      remainingP -= shareP;
      target[bucket] += shareP;
    });
  };

  let totalGrossRentP = 0;
  let totalAgentFeesAndVatP = 0;

  // Statements → Gross Rent + Agent Fees (inc VAT) + Itemized Deductions
  for (const st of client.statements) {
    const grossP = toPence(st.grossRent);
    const feeVatP = toPence(st.managementFee) + toPence(st.vatOnFee);
    totalGrossRentP += grossP;
    totalAgentFeesAndVatP += feeVatP;

    allocateToOwners(st.propertyId, grossP, 'periodAmountP');
    allocateToOwners(st.propertyId, feeVatP, 'professionalFeesP');

    for (const d of st.deductions) {
      if (d.isFloatMovement || excludedItemIds.has(d.id)) continue;
      const effCat = categoryOverrides.get(d.id) ?? d.category;
      const amtP = toPence(d.amount);
      mapCategoryToBucket(st.propertyId, amtP, effCat, allocateToOwners);
    }
  }

  // Direct Expenses (excluding duplicates / applying reclassifications)
  for (const exp of client.directExpenses) {
    if (excludedItemIds.has(exp.id)) continue;
    const effCat = categoryOverrides.get(exp.id) ?? exp.initialCategory;
    const amtP = toPence(exp.amount);
    mapCategoryToBucket(exp.propertyId, amtP, effCat, allocateToOwners);
  }

  // Bank Mortgage Payments → automatically isolate Section 24 interest portion only!
  for (const b of client.bankTransactions) {
    if (b.isMortgagePayment && b.mortgageInterestPortion && b.propertyId) {
      allocateToOwners(
        b.propertyId,
        toPence(b.mortgageInterestPortion),
        'residentialFinancialCostP'
      );
    }
  }

  // Build Owner HMRC Summaries
  let totalAllowableP = 0;
  let totalSec24P = 0;
  let totalCapitalP = 0;

  const ownerSummaries: OwnerHmrcSummary[] = client.owners.map((owner) => {
    const acc = ownerMap.get(owner.id)!;
    const allowableP =
      acc.premisesRunningCostsP +
      acc.repairsAndMaintenanceP +
      acc.professionalFeesP +
      acc.costOfServicesP +
      acc.otherP +
      acc.travelCostsP;

    totalAllowableP += allowableP;
    totalSec24P += acc.residentialFinancialCostP;
    totalCapitalP += acc.capitalExcludedP;

    const profitP = acc.periodAmountP - allowableP;
    const sec24CreditP = Math.round(acc.residentialFinancialCostP * 0.2);

    // Annualise Q1 gross (4 quarters per year) for MTD threshold cohort test
    const grossQtd = fromPence(acc.periodAmountP);
    const annualisedPropertyGross = fromPence(acc.periodAmountP * 4);
    const combinedQualifyingAnnual =
      annualisedPropertyGross + owner.otherSelfEmploymentGrossAnnual;

    return {
      ownerId: owner.id,
      ownerName: owner.name,
      ninoMasked: owner.ninoMasked,
      hmrcBusinessId: owner.hmrcBusinessId,
      ukPropertyGrossQtd: grossQtd,
      annualisedPropertyGross,
      otherSelfEmploymentGrossAnnual: owner.otherSelfEmploymentGrossAnnual,
      combinedQualifyingAnnual,
      mtdCohort: classifyCohort(combinedQualifyingAnnual),
      requiresMultipleQuarterlyStreams:
        owner.otherSelfEmploymentGrossAnnual > 0 || Boolean(owner.hasForeignProperty),
      ukPropertyBoxes: {
        periodAmount: grossQtd,
        premisesRunningCosts: fromPence(acc.premisesRunningCostsP),
        repairsAndMaintenance: fromPence(acc.repairsAndMaintenanceP),
        professionalFees: fromPence(acc.professionalFeesP),
        costOfServices: fromPence(acc.costOfServicesP),
        other: fromPence(acc.otherP),
        travelCosts: fromPence(acc.travelCostsP),
        residentialFinancialCost: fromPence(acc.residentialFinancialCostP),
      },
      totalAllowableExpenses: fromPence(allowableP),
      taxablePropertyProfit: fromPence(profitP),
      section24TaxCredit20Pct: fromPence(sec24CreditP),
      capitalExcludedForCgt: fromPence(acc.capitalExcludedP),
    };
  });

  const unresolvedRedCount = exceptions.filter(
    (e) => e.severity === 'RED' && !e.resolved
  ).length;
  const unresolvedAmberCount = exceptions.filter(
    (e) => e.severity === 'AMBER' && !e.resolved
  ).length;

  const trafficLight: TrafficLight =
    unresolvedRedCount > 0 ? 'RED' : unresolvedAmberCount > 0 ? 'AMBER' : 'GREEN';

  const totalUnexplainedVarianceP = statementMatches.reduce(
    (sum, m) => sum + Math.abs(toPence(m.variance)),
    0
  );

  const pennyReconciledStatements = statementMatches.filter(
    (m) => toPence(m.variance) === 0 && m.matchedBankIds.length > 0
  ).length;

  return {
    clientId: client.id,
    trafficLight,
    statementMatches,
    exceptions,
    unresolvedRedCount,
    unresolvedAmberCount,
    totalGrossRent: fromPence(totalGrossRentP),
    totalAgentFeesAndVat: fromPence(totalAgentFeesAndVatP),
    totalAllowableExpenses: fromPence(totalAllowableP),
    totalSection24FinanceCosts: fromPence(totalSec24P),
    totalCapitalExcluded: fromPence(totalCapitalP),
    totalUnexplainedVariance: fromPence(totalUnexplainedVarianceP),
    pennyReconciledStatements,
    totalExpectedStatements: client.properties.length * client.monthsInQuarter.length,
    ownerSummaries,
    estimatedMinutesSaved:
      client.statements.length * 14 + client.directExpenses.length * 6 + exceptions.length * 12,
  };
}

function mapCategoryToBucket(
  propertyId: string,
  amtP: number,
  cat: HmrcExpenseCategory,
  allocate: (
    propertyId: string,
    amtP: number,
    bucket:
      | 'premisesRunningCostsP'
      | 'repairsAndMaintenanceP'
      | 'professionalFeesP'
      | 'costOfServicesP'
      | 'otherP'
      | 'travelCostsP'
      | 'residentialFinancialCostP'
      | 'capitalExcludedP'
  ) => void
) {
  switch (cat) {
    case 'premisesRunningCosts':
      allocate(propertyId, amtP, 'premisesRunningCostsP');
      break;
    case 'repairsAndMaintenance':
      allocate(propertyId, amtP, 'repairsAndMaintenanceP');
      break;
    case 'professionalFees':
      allocate(propertyId, amtP, 'professionalFeesP');
      break;
    case 'costOfServices':
      allocate(propertyId, amtP, 'costOfServicesP');
      break;
    case 'travelCosts':
      allocate(propertyId, amtP, 'travelCostsP');
      break;
    case 'residentialFinancialCost':
      allocate(propertyId, amtP, 'residentialFinancialCostP');
      break;
    case 'capitalDisallowable':
      allocate(propertyId, amtP, 'capitalExcludedP');
      break;
    case 'other':
    default:
      allocate(propertyId, amtP, 'otherP');
      break;
  }
}

/**
 * Generates an HMRC MTD Property Business API v6.0 cumulative period summary payload
 * Endpoint: PUT /individuals/business/property/uk/{nino}/{businessId}/cumulative/{taxYear}
 */
export function generateHmrcCumulativeJson(
  client: ClientPortfolio,
  ownerSummary: OwnerHmrcSummary
) {
  const b = ownerSummary.ukPropertyBoxes;
  return {
    _metadata: {
      endpoint: `PUT /individuals/business/property/uk/${ownerSummary.ninoMasked}/${ownerSummary.hmrcBusinessId}/cumulative/${client.taxYear}`,
      apiVersion: 'Property Business (MTD) API v6.0',
      quarter: client.quarter,
      filingDeadline: client.filingDeadline,
      generatedBy: 'PropCheck MTD Reconciliation Engine',
      taxpayer: ownerSummary.ownerName,
      mtdCohort: ownerSummary.mtdCohort,
    },
    fromDate: client.periodStart,
    toDate: client.periodEnd,
    ukProperty: {
      income: {
        periodAmount: b.periodAmount,
      },
      expenses: {
        premisesRunningCosts: b.premisesRunningCosts,
        repairsAndMaintenance: b.repairsAndMaintenance,
        professionalFees: b.professionalFees,
        costOfServices: b.costOfServices,
        other: b.other,
        travelCosts: b.travelCosts,
        residentialFinancialCost: b.residentialFinancialCost,
      },
    },
  };
}

/**
 * Generates a balanced Xero Manual Journal CSV (Debits === Credits verified).
 */
export function generateXeroJournalCsv(
  client: ClientPortfolio,
  report: ReconciliationReport
): string {
  const rows: string[][] = [
    [
      '*Narration',
      '*Date',
      'Description',
      '*AccountCode',
      '*TaxRate',
      '*Amount',
      'TrackingName1',
      'TrackingOption1',
    ],
  ];

  const narration = `PropCheck MTD ${client.quarter} ${client.taxYear} UK Property Gross-Up (${client.displayName})`;
  const date = client.periodEnd;

  // Aggregate across all owners for the portfolio journal
  const totals = report.ownerSummaries.reduce(
    (acc, o) => {
      acc.gross += toPence(o.ukPropertyBoxes.periodAmount);
      acc.premises += toPence(o.ukPropertyBoxes.premisesRunningCosts);
      acc.repairs += toPence(o.ukPropertyBoxes.repairsAndMaintenance);
      acc.profFees += toPence(o.ukPropertyBoxes.professionalFees);
      acc.services += toPence(o.ukPropertyBoxes.costOfServices);
      acc.other += toPence(o.ukPropertyBoxes.other);
      acc.sec24 += toPence(o.ukPropertyBoxes.residentialFinancialCost);
      return acc;
    },
    { gross: 0, premises: 0, repairs: 0, profFees: 0, services: 0, other: 0, sec24: 0 }
  );

  const pushRow = (desc: string, code: string, amountP: number) => {
    if (amountP === 0) return;
    rows.push([
      narration,
      date,
      desc,
      code,
      'No VAT',
      fromPence(amountP).toFixed(2),
      'MTD Quarter',
      `${client.quarter} ${client.taxYear}`,
    ]);
  };

  // Credits are negative in Xero Manual Journal CSV; Debits are positive
  pushRow('Gross UK Residential Rental Income (SA105 Box 20)', '200', -totals.gross);
  pushRow('Letting Agent Management Fees inc. VAT (SA105 Box 27)', '412', totals.profFees);
  pushRow('Property Repairs & Maintenance (SA105 Box 25)', '473', totals.repairs);
  pushRow('Rent, Rates, Insurance & Ground Rent (SA105 Box 24)', '433', totals.premises);
  pushRow('Costs of Services Provided (SA105 Box 28)', '461', totals.services);
  pushRow('Other Allowable Property Expenses (SA105 Box 29)', '429', totals.other);
  pushRow('Section 24 Residential Finance Costs — 20% Tax Credit Pool (SA105 Box 44)', '404', totals.sec24);

  const netClearingP =
    totals.gross -
    (totals.premises +
      totals.repairs +
      totals.profFees +
      totals.services +
      totals.other +
      totals.sec24);

  pushRow(
    'Landlord Bank / Letting Agent Control Clearing Account',
    '805',
    netClearingP
  );

  return rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
}

/**
 * Generates an accountant-ready Client Chase Email covering only unresolved issues.
 */
export function generateClientChaseMessage(
  client: ClientPortfolio,
  report: ReconciliationReport
): string {
  const openItems = report.exceptions.filter((e) => !e.resolved);
  const firstNames = client.owners.map((o) => o.name.split(' ')[0]).join(' & ');

  if (openItems.length === 0) {
    return `Subject: MTD ${client.quarter} (${client.taxYear}) UK Property Update — Ready to File\n\nHi ${firstNames},\n\nGood news — we have reconciled all letting agent statements and bank entries for ${client.quarter} (${client.periodStart} to ${client.periodEnd}) to the penny with no open queries.\n\nTotal Gross Rent: ${formatGBP(report.totalGrossRent)}\nAllowable Expenses: ${formatGBP(report.totalAllowableExpenses)}\nSection 24 Finance Costs (20% credit pool): ${formatGBP(report.totalSection24FinanceCosts)}\n\nUnless you have any additional property receipts to add, we will submit your cumulative HMRC MTD update ahead of the ${client.filingDeadline} deadline.\n\nBest regards,\n${client.accountManager}`;
  }

  const bullets = openItems
    .map(
      (exc, i) =>
        `${i + 1}. [${exc.propertyAddress}] ${exc.title}\n   → ${exc.summary}`
    )
    .join('\n\n');

  return `Subject: Quick Queries Before Your MTD ${client.quarter} Filing (Due ${client.filingDeadline})\n\nHi ${firstNames},\n\nWe have processed your ${client.quarter} (${client.periodStart} to ${client.periodEnd}) property records for Making Tax Digital. Before we lock your cumulative HMRC submission (deadline ${client.filingDeadline}), could you please clarify ${openItems.length} item${openItems.length > 1 ? 's' : ''}:\n\n${bullets}\n\nPlease reply with the missing PDF(s) or a quick note on the items above so we can finalise your quarterly update on time.\n\nBest regards,\n${client.accountManager}`;
}

/**
 * RFC-4180 style CSV line parser for client-side statement & bank uploads.
 */
export function parseCsvRows(csvText: string): Record<string, string>[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitLine(lines[0]).map((h) => h.toLowerCase().trim());
  return lines.slice(1).map((line) => {
    const cols = splitLine(line);
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rec[h] = cols[idx] ?? '';
    });
    return rec;
  });
}

/**
 * Builds a complete ClientPortfolio from uploaded Agent Statement CSV + Bank Feed CSV.
 * Agent CSV columns: month,statement_date,property_address,borough,agent_name,gross_rent,management_fee,vat_on_fee,repair_desc,repair_vendor,repair_amount,float_delta,stated_net_payout
 * Bank CSV columns: date,counterparty,description,amount,property_address,mortgage_interest
 */
export function buildPortfolioFromUploadedCsv(
  clientName: string,
  ownerSplitPctA: number,
  agentCsvText: string,
  bankCsvText: string
): ClientPortfolio {
  const agentRows = parseCsvRows(agentCsvText);
  const bankRows = parseCsvRows(bankCsvText);

  const propMap = new Map<string, { id: string; address: string; borough: string; agent: string; rent: number }>();
  const monthsSet = new Set<string>();

  const num = (val?: string) => {
    const cleaned = (val ?? '').replace(/[£,\s]/g, '');
    const parsed = Number.parseFloat(cleaned);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const owners =
    ownerSplitPctA < 100
      ? [
          {
            id: 'custom-owner-a',
            name: `${clientName} (Owner A)`,
            ninoMasked: 'QQ 12 34 56 A',
            hmrcBusinessId: 'XAIS00000900111',
            otherSelfEmploymentGrossAnnual: 0,
          },
          {
            id: 'custom-owner-b',
            name: `${clientName} (Owner B — Form 17)`,
            ninoMasked: 'QQ 12 34 57 B',
            hmrcBusinessId: 'XAIS00000900112',
            otherSelfEmploymentGrossAnnual: 0,
          },
        ]
      : [
          {
            id: 'custom-owner-a',
            name: clientName,
            ninoMasked: 'QQ 12 34 56 A',
            hmrcBusinessId: 'XAIS00000900111',
            otherSelfEmploymentGrossAnnual: 0,
          },
        ];

  const statements: AgentStatement[] = agentRows.map((r, idx) => {
    const address = r.property_address || `London Property ${idx + 1}`;
    const borough = r.borough || 'Greater London';
    const agentName = r.agent_name || 'Letting Agent';
    const grossRent = num(r.gross_rent);
    const month = r.month || (r.statement_date ? r.statement_date.slice(0, 7) : '2027-04');
    monthsSet.add(month);

    if (!propMap.has(address)) {
      propMap.set(address, {
        id: `custom-prop-${propMap.size + 1}`,
        address,
        borough,
        agent: agentName,
        rent: grossRent,
      });
    }
    const prop = propMap.get(address)!;
    const repairAmt = num(r.repair_amount);
    const deductions =
      repairAmt > 0
        ? [
            {
              id: `custom-ded-${idx + 1}`,
              description: r.repair_desc || 'Agent Maintenance Deduction',
              vendor: r.repair_vendor || agentName,
              amount: repairAmt,
              category: 'repairsAndMaintenance' as HmrcExpenseCategory,
              date: r.statement_date || `${month}-10`,
            },
          ]
        : [];

    const mgmtFee = num(r.management_fee);
    const vatFee = num(r.vat_on_fee);
    const floatDelta = num(r.float_delta);
    const statedNet =
      r.stated_net_payout !== '' && r.stated_net_payout !== undefined
        ? num(r.stated_net_payout)
        : fromPence(
            toPence(grossRent) -
              toPence(mgmtFee) -
              toPence(vatFee) -
              toPence(repairAmt) -
              toPence(floatDelta)
          );

    return {
      id: `custom-st-${idx + 1}`,
      propertyId: prop.id,
      agentName,
      month,
      statementDate: r.statement_date || `${month}-10`,
      grossRent,
      managementFee: mgmtFee,
      vatOnFee: vatFee,
      deductions,
      floatDelta,
      statedNetPayout: statedNet,
    };
  });

  const extractPostcode = (s?: string) =>
    s?.match(/\b([A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})\b/i)?.[1]?.replace(/\s+/g, '').toUpperCase();

  const findPropertyForRow = (rowAddr?: string, rowDesc?: string) => {
    if (rowAddr && propMap.has(rowAddr)) return propMap.get(rowAddr);
    const targetPc = extractPostcode(rowAddr) ?? extractPostcode(rowDesc);
    if (targetPc) {
      for (const p of propMap.values()) {
        if (extractPostcode(p.address) === targetPc) return p;
      }
    }
    return undefined;
  };

  const directExpenses: DirectExpense[] = [];
  const bankTransactions: BankTransaction[] = bankRows.map((r, idx) => {
    const amount = num(r.amount);
    const prop = findPropertyForRow(r.property_address, r.description);
    const mortgageInt = num(r.mortgage_interest);
    const desc = r.description || r.counterparty || 'Bank Transaction';

    // Capture direct landlord expenses (negative non-mortgage bank rows)
    if (amount < 0 && mortgageInt === 0) {
      directExpenses.push({
        id: `custom-exp-${idx + 1}`,
        propertyId: prop?.id ?? Array.from(propMap.values())[0]?.id ?? 'custom-prop-1',
        date: r.date || '2027-05-15',
        vendor: r.counterparty || 'Contractor',
        description: desc,
        amount: Math.abs(amount),
        initialCategory: 'repairsAndMaintenance',
        source: 'Bank Feed',
      });
    }

    return {
      id: `custom-bank-${idx + 1}`,
      date: r.date || '2027-04-12',
      counterparty: r.counterparty || 'Counterparty',
      description: desc,
      amount,
      propertyId: prop?.id,
      isMortgagePayment: mortgageInt > 0,
      mortgageInterestPortion: mortgageInt > 0 ? mortgageInt : undefined,
    };
  });

  const properties = Array.from(propMap.values()).map((p) => ({
    id: p.id,
    address: p.address,
    postcode: p.address.match(/[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}/i)?.[0] ?? 'London',
    borough: p.borough,
    lettingAgent: p.agent,
    expectedMonthlyRent: p.rent,
    managementFeePct: 10,
    vatOnManagementFee: true,
    ownership:
      ownerSplitPctA < 100
        ? [
            { ownerId: 'custom-owner-a', sharePct: ownerSplitPctA, form17Elected: ownerSplitPctA !== 50 },
            { ownerId: 'custom-owner-b', sharePct: 100 - ownerSplitPctA, form17Elected: ownerSplitPctA !== 50 },
          ]
        : [{ ownerId: 'custom-owner-a', sharePct: 100 }],
  }));

  const sortedMonths = Array.from(monthsSet).sort();

  return {
    id: `custom-${Date.now()}`,
    displayName: `${clientName} (Uploaded CSV)`,
    practiceRef: 'UPLOAD-LIVE',
    accountManager: 'Practice Reviewer',
    taxYear: '2027-28',
    quarter: 'Q1',
    periodStart: '2027-04-06',
    periodEnd: '2027-07-05',
    filingDeadline: '2027-08-07',
    monthsInQuarter: sortedMonths.length > 0 ? sortedMonths : ['2027-04', '2027-05', '2027-06'],
    owners,
    properties,
    statements,
    bankTransactions,
    directExpenses,
  };
}
