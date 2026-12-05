export type TaxYear = '2026-27' | '2027-28';

export type MtdQuarterId = 'Q1' | 'Q2' | 'Q3' | 'Q4';

export type HmrcExpenseCategory =
  | 'premisesRunningCosts'
  | 'repairsAndMaintenance'
  | 'professionalFees'
  | 'costOfServices'
  | 'other'
  | 'travelCosts'
  | 'residentialFinancialCost'
  | 'capitalDisallowable';

export interface Owner {
  id: string;
  name: string;
  ninoMasked: string;
  hmrcBusinessId: string;
  /** Other annual gross qualifying self-employment income (for MTD threshold check) */
  otherSelfEmploymentGrossAnnual: number;
  hasForeignProperty?: boolean;
}

export interface PropertyOwnership {
  ownerId: string;
  /** Percentage between 0 and 100 */
  sharePct: number;
  form17Elected?: boolean;
}

export interface Property {
  id: string;
  address: string;
  postcode: string;
  borough: string;
  lettingAgent: string; // e.g. "Dexters", "Foxtons", "Chestertons", "Self-Managed"
  expectedMonthlyRent: number; // GBP
  managementFeePct: number; // e.g. 10 for 10%
  vatOnManagementFee: boolean; // 20% VAT on agent fee
  ownership: PropertyOwnership[];
}

export interface StatementLineItem {
  id: string;
  description: string;
  vendor?: string;
  amount: number; // Positive GBP expense or deduction
  category: HmrcExpenseCategory;
  date: string; // YYYY-MM-DD
  /** If true, this was a float retention or release rather than a P&L expense */
  isFloatMovement?: boolean;
  /** Positive = retained by agent (reduces payout), negative = released to landlord */
  floatDelta?: number;
}

export interface AgentStatement {
  id: string;
  propertyId: string;
  agentName: string;
  month: string; // YYYY-MM
  statementDate: string; // YYYY-MM-DD
  grossRent: number;
  managementFee: number;
  vatOnFee: number;
  /** Maintenance / contractor deductions itemized on the statement */
  deductions: StatementLineItem[];
  /** Net change in maintenance float held by agent (+ve = held back, -ve = released) */
  floatDelta: number;
  /** Stated net remittance shown on the agent PDF */
  statedNetPayout: number;
  /** Flag if the client originally booked net cash instead of gross */
  clientBookedNetOnly?: boolean;
}

export interface BankTransaction {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  counterparty: string;
  /** Positive = inflow (rent/remittance), Negative = outflow (mortgage/expense) */
  amount: number;
  propertyId?: string;
  /** Optional hint for mortgage interest vs capital */
  isMortgagePayment?: boolean;
  mortgageInterestPortion?: number;
  mortgageCapitalPortion?: number;
  /** Direct expense metadata when paid outside letting agent */
  directExpenseCategory?: HmrcExpenseCategory;
}

export interface DirectExpense {
  id: string;
  propertyId: string;
  date: string;
  vendor: string;
  description: string;
  amount: number;
  initialCategory: HmrcExpenseCategory;
  source: 'Bank Feed' | 'Uploaded Receipt' | 'Mortgage Statement';
}

export interface ClientPortfolio {
  id: string;
  displayName: string;
  practiceRef: string;
  accountManager: string;
  taxYear: TaxYear;
  quarter: MtdQuarterId;
  periodStart: string; // e.g. 2027-04-06
  periodEnd: string; // e.g. 2027-07-05
  filingDeadline: string; // e.g. 2027-08-07
  monthsInQuarter: string[]; // ['2027-04', '2027-05', '2027-06']
  owners: Owner[];
  properties: Property[];
  statements: AgentStatement[];
  bankTransactions: BankTransaction[];
  directExpenses: DirectExpense[];
}

export type MatchType = 'EXACT_SINGLE' | 'BATCHED_MULTI_PROPERTY' | 'VARIANCE' | 'MISSING_BANK';

export interface StatementMatchResult {
  statementId: string;
  propertyId: string;
  propertyAddress: string;
  agentName: string;
  month: string;
  grossRent: number;
  managementFeeAndVat: number;
  deductionsTotal: number;
  floatDelta: number;
  computedExpectedNet: number;
  statedNetPayout: number;
  internalStatementError: number;
  matchedBankIds: string[];
  matchedBankDate?: string;
  matchedBankAmount: number;
  /** For batched payouts, the share allocated to this statement */
  allocatedBankAmount: number;
  variance: number; // allocatedBankAmount - computedExpectedNet
  matchType: MatchType;
  batchGroupLabel?: string;
}

export type ExceptionSeverity = 'RED' | 'AMBER';

export type ExceptionType =
  | 'BANK_VARIANCE'
  | 'MISSING_STATEMENT'
  | 'CAPITAL_VS_REVENUE'
  | 'DUPLICATE_CLAIM'
  | 'DOMESTIC_ITEMS_RELIEF'
  | 'SECTION_24_RECLASS'
  | 'NET_VS_GROSS_BREACH';

export interface ResolutionOption {
  id: string;
  label: string;
  effectDescription: string;
  action:
    | { type: 'RECLASSIFY_EXPENSE'; itemId: string; newCategory: HmrcExpenseCategory }
    | { type: 'EXCLUDE_DUPLICATE'; itemId: string }
    | { type: 'CONFIRM_ALLOWABLE'; itemId: string }
    | { type: 'RECORD_AGENT_FLOAT'; statementId: string; floatDeltaAdjustment: number }
    | { type: 'ACKNOWLEDGE_CHASE'; refId: string };
}

export interface TaxException {
  id: string;
  severity: ExceptionSeverity;
  type: ExceptionType;
  title: string;
  summary: string;
  hmrcReference: string;
  amountAtRisk: number;
  propertyAddress: string;
  relatedItemId?: string;
  relatedStatementId?: string;
  resolved: boolean;
  resolutionNote?: string;
  options: ResolutionOption[];
}

export type ResolutionMap = Record<
  string,
  {
    optionId: string;
    label: string;
    action: ResolutionOption['action'];
  }
>;

export interface OwnerHmrcSummary {
  ownerId: string;
  ownerName: string;
  ninoMasked: string;
  hmrcBusinessId: string;
  ukPropertyGrossQtd: number;
  annualisedPropertyGross: number;
  otherSelfEmploymentGrossAnnual: number;
  combinedQualifyingAnnual: number;
  mtdCohort: 'PHASE_1_APR_2026' | 'PHASE_2_APR_2027' | 'PHASE_3_APR_2028' | 'BELOW_THRESHOLD';
  requiresMultipleQuarterlyStreams: boolean;
  ukPropertyBoxes: {
    periodAmount: number; // Gross rent
    premisesRunningCosts: number;
    repairsAndMaintenance: number;
    professionalFees: number;
    costOfServices: number;
    other: number;
    travelCosts: number;
    residentialFinancialCost: number; // Section 24 (not deducted from profit; 20% credit)
  };
  totalAllowableExpenses: number;
  taxablePropertyProfit: number;
  section24TaxCredit20Pct: number;
  capitalExcludedForCgt: number;
}

export type TrafficLight = 'GREEN' | 'AMBER' | 'RED';

export interface ReconciliationReport {
  clientId: string;
  trafficLight: TrafficLight;
  statementMatches: StatementMatchResult[];
  exceptions: TaxException[];
  unresolvedRedCount: number;
  unresolvedAmberCount: number;
  totalGrossRent: number;
  totalAgentFeesAndVat: number;
  totalAllowableExpenses: number;
  totalSection24FinanceCosts: number;
  totalCapitalExcluded: number;
  totalUnexplainedVariance: number;
  pennyReconciledStatements: number;
  totalExpectedStatements: number;
  ownerSummaries: OwnerHmrcSummary[];
  estimatedMinutesSaved: number;
}
