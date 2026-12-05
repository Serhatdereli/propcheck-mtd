import type { ClientPortfolio } from '../types/mtd';

export const LONDON_PORTFOLIOS: ClientPortfolio[] = [
  // =========================================================================
  // 1. RAJESH & PRIYA PATEL — RED (Bank shortfall + Capital trap + Duplicate + Form 17)
  // =========================================================================
  {
    id: 'patel-portfolio',
    displayName: 'Rajesh & Priya Patel',
    practiceRef: 'LON-1042',
    accountManager: 'Sophie Bennett ACA',
    taxYear: '2027-28',
    quarter: 'Q1',
    periodStart: '2027-04-06',
    periodEnd: '2027-07-05',
    filingDeadline: '2027-08-07',
    monthsInQuarter: ['2027-04', '2027-05', '2027-06'],
    owners: [
      {
        id: 'priya-patel',
        name: 'Priya Patel',
        ninoMasked: 'JX 48 21 90 C',
        hmrcBusinessId: 'XAIS00000148219',
        otherSelfEmploymentGrossAnnual: 0,
      },
      {
        id: 'rajesh-patel',
        name: 'Rajesh Patel',
        ninoMasked: 'JX 48 21 91 D',
        hmrcBusinessId: 'XAIS00000148220',
        otherSelfEmploymentGrossAnnual: 0,
      },
    ],
    properties: [
      {
        id: 'prop-e14',
        address: 'Flat 4B, Pan Peninsula West, E14 9HA',
        postcode: 'E14 9HA',
        borough: 'Tower Hamlets',
        lettingAgent: 'Dexters',
        expectedMonthlyRent: 2850,
        managementFeePct: 10,
        vatOnManagementFee: true,
        ownership: [
          { ownerId: 'priya-patel', sharePct: 70, form17Elected: true },
          { ownerId: 'rajesh-patel', sharePct: 30, form17Elected: true },
        ],
      },
      {
        id: 'prop-sw12',
        address: '112 Balham High Road, Flat 2, SW12 9AA',
        postcode: 'SW12 9AA',
        borough: 'Wandsworth',
        lettingAgent: 'Foxtons',
        expectedMonthlyRent: 2400,
        managementFeePct: 11,
        vatOnManagementFee: true,
        ownership: [
          { ownerId: 'priya-patel', sharePct: 50, form17Elected: false },
          { ownerId: 'rajesh-patel', sharePct: 50, form17Elected: false },
        ],
      },
      {
        id: 'prop-n8',
        address: '18B Turnpike Lane, N8 0PS',
        postcode: 'N8 0PS',
        borough: 'Haringey',
        lettingAgent: 'Self-Managed',
        expectedMonthlyRent: 1950,
        managementFeePct: 0,
        vatOnManagementFee: false,
        ownership: [
          { ownerId: 'priya-patel', sharePct: 70, form17Elected: true },
          { ownerId: 'rajesh-patel', sharePct: 30, form17Elected: true },
        ],
      },
    ],
    statements: [
      {
        id: 'st-patel-e14-04',
        propertyId: 'prop-e14',
        agentName: 'Dexters',
        month: '2027-04',
        statementDate: '2027-04-11',
        grossRent: 2850,
        managementFee: 285,
        vatOnFee: 57,
        deductions: [
          {
            id: 'ded-e14-04-gas',
            description: 'Annual CP12 Gas Safety Certificate',
            vendor: 'Docklands Gas Engineers Ltd',
            amount: 95,
            category: 'premisesRunningCosts',
            date: '2027-04-09',
          },
        ],
        floatDelta: 300,
        statedNetPayout: 2113,
      },
      {
        id: 'st-patel-e14-05',
        propertyId: 'prop-e14',
        agentName: 'Dexters',
        month: '2027-05',
        statementDate: '2027-05-11',
        grossRent: 2850,
        managementFee: 285,
        vatOnFee: 57,
        deductions: [
          {
            id: 'ded-e14-05-tap',
            description: 'Kitchen mixer tap cartridge replacement',
            vendor: 'Canary Maintenance Services',
            amount: 143,
            category: 'repairsAndMaintenance',
            date: '2027-05-08',
          },
        ],
        floatDelta: 0,
        statedNetPayout: 2365,
      },
      {
        id: 'st-patel-e14-06',
        propertyId: 'prop-e14',
        agentName: 'Dexters',
        month: '2027-06',
        statementDate: '2027-06-11',
        grossRent: 2850,
        managementFee: 285,
        vatOnFee: 57,
        deductions: [],
        floatDelta: -150,
        statedNetPayout: 2658,
      },
      {
        id: 'st-patel-sw12-04',
        propertyId: 'prop-sw12',
        agentName: 'Foxtons',
        month: '2027-04',
        statementDate: '2027-04-14',
        grossRent: 2400,
        managementFee: 264,
        vatOnFee: 52.8,
        deductions: [],
        floatDelta: 0,
        statedNetPayout: 2083.2,
      },
      {
        id: 'st-patel-sw12-05',
        propertyId: 'prop-sw12',
        agentName: 'Foxtons',
        month: '2027-05',
        statementDate: '2027-05-14',
        grossRent: 2400,
        managementFee: 264,
        vatOnFee: 52.8,
        deductions: [],
        floatDelta: 0,
        statedNetPayout: 2083.2,
      },
      {
        id: 'st-patel-sw12-06',
        propertyId: 'prop-sw12',
        agentName: 'Foxtons',
        month: '2027-06',
        statementDate: '2027-06-14',
        grossRent: 2400,
        managementFee: 264,
        vatOnFee: 52.8,
        deductions: [
          {
            id: 'ded-sw12-06-plumb',
            description: 'Emergency stopcock & under-sink leak repair',
            vendor: 'Pimlico Plumbers Ltd',
            amount: 264,
            category: 'repairsAndMaintenance',
            date: '2027-06-10',
          },
        ],
        floatDelta: 0,
        statedNetPayout: 1819.2,
      },
      {
        id: 'st-patel-n8-04',
        propertyId: 'prop-n8',
        agentName: 'Self-Managed',
        month: '2027-04',
        statementDate: '2027-04-07',
        grossRent: 1950,
        managementFee: 0,
        vatOnFee: 0,
        deductions: [],
        floatDelta: 0,
        statedNetPayout: 1950,
      },
      {
        id: 'st-patel-n8-05',
        propertyId: 'prop-n8',
        agentName: 'Self-Managed',
        month: '2027-05',
        statementDate: '2027-05-07',
        grossRent: 1950,
        managementFee: 0,
        vatOnFee: 0,
        deductions: [],
        floatDelta: 0,
        statedNetPayout: 1950,
      },
      {
        id: 'st-patel-n8-06',
        propertyId: 'prop-n8',
        agentName: 'Self-Managed',
        month: '2027-06',
        statementDate: '2027-06-07',
        grossRent: 1950,
        managementFee: 0,
        vatOnFee: 0,
        deductions: [],
        floatDelta: 0,
        statedNetPayout: 1950,
      },
    ],
    bankTransactions: [
      { id: 'bnk-p-1', date: '2027-04-12', counterparty: 'Dexters Client Account', description: 'DEXTERS CLIENT ACC E14 APR', amount: 2113, propertyId: 'prop-e14' },
      { id: 'bnk-p-2', date: '2027-05-14', counterparty: 'Dexters Client Account', description: 'DEXTERS CLIENT ACC E14 MAY', amount: 2180.5, propertyId: 'prop-e14' },
      { id: 'bnk-p-3', date: '2027-06-12', counterparty: 'Dexters Client Account', description: 'DEXTERS CLIENT ACC E14 JUN', amount: 2658, propertyId: 'prop-e14' },
      { id: 'bnk-p-4', date: '2027-04-15', counterparty: 'Foxtons Ltd', description: 'FOXTONS RENT SW12 APR', amount: 2083.2, propertyId: 'prop-sw12' },
      { id: 'bnk-p-5', date: '2027-05-15', counterparty: 'Foxtons Ltd', description: 'FOXTONS RENT SW12 MAY', amount: 2083.2, propertyId: 'prop-sw12' },
      { id: 'bnk-p-6', date: '2027-06-15', counterparty: 'Foxtons Ltd', description: 'FOXTONS RENT SW12 JUN', amount: 1819.2, propertyId: 'prop-sw12' },
      { id: 'bnk-p-7', date: '2027-04-07', counterparty: 'M. Kowalski', description: 'RENT 18B TURNPIKE LN', amount: 1950, propertyId: 'prop-n8' },
      { id: 'bnk-p-8', date: '2027-05-07', counterparty: 'M. Kowalski', description: 'RENT 18B TURNPIKE LN', amount: 1950, propertyId: 'prop-n8' },
      { id: 'bnk-p-9', date: '2027-06-07', counterparty: 'M. Kowalski', description: 'RENT 18B TURNPIKE LN', amount: 1950, propertyId: 'prop-n8' },
      { id: 'bnk-p-m1', date: '2027-04-28', counterparty: 'The Mortgage Works', description: 'TMW BTL MORTGAGE E14', amount: -1480, propertyId: 'prop-e14', isMortgagePayment: true, mortgageInterestPortion: 1120, mortgageCapitalPortion: 360 },
      { id: 'bnk-p-m2', date: '2027-05-28', counterparty: 'The Mortgage Works', description: 'TMW BTL MORTGAGE E14', amount: -1480, propertyId: 'prop-e14', isMortgagePayment: true, mortgageInterestPortion: 1120, mortgageCapitalPortion: 360 },
      { id: 'bnk-p-m3', date: '2027-06-28', counterparty: 'The Mortgage Works', description: 'TMW BTL MORTGAGE E14', amount: -1480, propertyId: 'prop-e14', isMortgagePayment: true, mortgageInterestPortion: 1120, mortgageCapitalPortion: 360 },
      { id: 'bnk-p-m4', date: '2027-04-28', counterparty: 'BM Solutions', description: 'BM SOLUTIONS BTL SW12', amount: -890, propertyId: 'prop-sw12', isMortgagePayment: true, mortgageInterestPortion: 890, mortgageCapitalPortion: 0 },
      { id: 'bnk-p-m5', date: '2027-05-28', counterparty: 'BM Solutions', description: 'BM SOLUTIONS BTL SW12', amount: -890, propertyId: 'prop-sw12', isMortgagePayment: true, mortgageInterestPortion: 890, mortgageCapitalPortion: 0 },
      { id: 'bnk-p-m6', date: '2027-06-28', counterparty: 'BM Solutions', description: 'BM SOLUTIONS BTL SW12', amount: -890, propertyId: 'prop-sw12', isMortgagePayment: true, mortgageInterestPortion: 890, mortgageCapitalPortion: 0 },
    ],
    directExpenses: [
      {
        id: 'exp-patel-kitchen',
        propertyId: 'prop-n8',
        date: '2027-05-22',
        vendor: 'Thames Valley Kitchens Ltd',
        description: 'Full kitchen replacement with granite worktops & structural wall removal',
        amount: 4850,
        initialCategory: 'repairsAndMaintenance',
        source: 'Uploaded Receipt',
      },
      {
        id: 'exp-patel-dup-plumb',
        propertyId: 'prop-sw12',
        date: '2027-06-12',
        vendor: 'Pimlico Plumbers Ltd',
        description: 'Stopcock & under-sink leak callout invoice #PP-88241',
        amount: 264,
        initialCategory: 'repairsAndMaintenance',
        source: 'Uploaded Receipt',
      },
      {
        id: 'exp-patel-svc',
        propertyId: 'prop-e14',
        date: '2027-04-20',
        vendor: 'Ballymore Estate Management',
        description: 'Q1 Residential Service Charge & Buildings Insurance',
        amount: 1185,
        initialCategory: 'premisesRunningCosts',
        source: 'Bank Feed',
      },
    ],
  },

  // =========================================================================
  // 2. DR. HANNAH VANCE — RED (Batched Payouts + Missing Jun PDF + Domestic Relief + Mixed Sole-Trade)
  // =========================================================================
  {
    id: 'vance-portfolio',
    displayName: 'Dr. Hannah Vance',
    practiceRef: 'LON-1189',
    accountManager: 'Daniel Okafor ACCA',
    taxYear: '2027-28',
    quarter: 'Q1',
    periodStart: '2027-04-06',
    periodEnd: '2027-07-05',
    filingDeadline: '2027-08-07',
    monthsInQuarter: ['2027-04', '2027-05', '2027-06'],
    owners: [
      {
        id: 'hannah-vance',
        name: 'Dr. Hannah Vance',
        ninoMasked: 'NZ 77 14 02 A',
        hmrcBusinessId: 'XAIS00000277140',
        otherSelfEmploymentGrossAnnual: 18400,
      },
    ],
    properties: [
      {
        id: 'prop-w14',
        address: 'Flat 9, Sinclair Road, W14 0NS',
        postcode: 'W14 0NS',
        borough: 'Hammersmith & Fulham',
        lettingAgent: 'Chestertons',
        expectedMonthlyRent: 2200,
        managementFeePct: 10,
        vatOnManagementFee: true,
        ownership: [{ ownerId: 'hannah-vance', sharePct: 100 }],
      },
      {
        id: 'prop-sw6',
        address: '44A Munster Road, Fulham, SW6 4EN',
        postcode: 'SW6 4EN',
        borough: 'Hammersmith & Fulham',
        lettingAgent: 'Chestertons',
        expectedMonthlyRent: 2450,
        managementFeePct: 10,
        vatOnManagementFee: true,
        ownership: [{ ownerId: 'hannah-vance', sharePct: 100 }],
      },
    ],
    statements: [
      { id: 'st-vance-w14-04', propertyId: 'prop-w14', agentName: 'Chestertons', month: '2027-04', statementDate: '2027-04-10', grossRent: 2200, managementFee: 220, vatOnFee: 44, deductions: [], floatDelta: 0, statedNetPayout: 1936 },
      { id: 'st-vance-sw6-04', propertyId: 'prop-sw6', agentName: 'Chestertons', month: '2027-04', statementDate: '2027-04-10', grossRent: 2450, managementFee: 245, vatOnFee: 49, deductions: [], floatDelta: 0, statedNetPayout: 2156 },
      { id: 'st-vance-w14-05', propertyId: 'prop-w14', agentName: 'Chestertons', month: '2027-05', statementDate: '2027-05-10', grossRent: 2200, managementFee: 220, vatOnFee: 44, deductions: [], floatDelta: 0, statedNetPayout: 1936 },
      {
        id: 'st-vance-sw6-05',
        propertyId: 'prop-sw6',
        agentName: 'Chestertons',
        month: '2027-05',
        statementDate: '2027-05-10',
        grossRent: 2450,
        managementFee: 245,
        vatOnFee: 49,
        deductions: [
          { id: 'ded-sw6-05-eicr', description: '5-Year EICR Electrical Safety Inspection', vendor: 'Fulham Sparks Electrical', amount: 180, category: 'premisesRunningCosts', date: '2027-05-06' },
        ],
        floatDelta: 0,
        statedNetPayout: 1976,
      },
      { id: 'st-vance-w14-06', propertyId: 'prop-w14', agentName: 'Chestertons', month: '2027-06', statementDate: '2027-06-10', grossRent: 2200, managementFee: 220, vatOnFee: 44, deductions: [], floatDelta: 0, statedNetPayout: 1936 },
    ],
    bankTransactions: [
      { id: 'bnk-v-1', date: '2027-04-12', counterparty: 'Chestertons Global Ltd', description: 'CHESTERTONS PORTFOLIO PAYOUT APR', amount: 4092 },
      { id: 'bnk-v-2', date: '2027-05-12', counterparty: 'Chestertons Global Ltd', description: 'CHESTERTONS PORTFOLIO PAYOUT MAY', amount: 3912 },
      { id: 'bnk-v-3', date: '2027-06-12', counterparty: 'Chestertons Global Ltd', description: 'CHESTERTONS W14 JUN', amount: 1936, propertyId: 'prop-w14' },
      { id: 'bnk-v-4', date: '2027-06-12', counterparty: 'Chestertons Global Ltd', description: 'CHESTERTONS SW6 JUN (NO PDF)', amount: 2156, propertyId: 'prop-sw6' },
      { id: 'bnk-v-m1', date: '2027-04-25', counterparty: 'Paragon Bank', description: 'PARAGON BTL W14', amount: -760, propertyId: 'prop-w14', isMortgagePayment: true, mortgageInterestPortion: 760, mortgageCapitalPortion: 0 },
      { id: 'bnk-v-m2', date: '2027-05-25', counterparty: 'Paragon Bank', description: 'PARAGON BTL W14', amount: -760, propertyId: 'prop-w14', isMortgagePayment: true, mortgageInterestPortion: 760, mortgageCapitalPortion: 0 },
      { id: 'bnk-v-m3', date: '2027-06-25', counterparty: 'Paragon Bank', description: 'PARAGON BTL W14', amount: -760, propertyId: 'prop-w14', isMortgagePayment: true, mortgageInterestPortion: 760, mortgageCapitalPortion: 0 },
    ],
    directExpenses: [
      { id: 'exp-vance-jl', propertyId: 'prop-w14', date: '2027-05-19', vendor: 'John Lewis Partnership', description: 'Bosch Series 6 Washer-Dryer & 2-Seater Sofa Bed', amount: 1420, initialCategory: 'repairsAndMaintenance', source: 'Uploaded Receipt' },
      { id: 'exp-vance-ins', propertyId: 'prop-sw6', date: '2027-04-18', vendor: 'Simply Business Insurance', description: 'Annual Landlord Buildings & Liability Insurance (SW6)', amount: 412, initialCategory: 'premisesRunningCosts', source: 'Bank Feed' },
    ],
  },

  // =========================================================================
  // 3. MARCUS & CLAIRE OSEI — GREEN (100% Penny-Reconciled, Ready to File)
  // =========================================================================
  {
    id: 'osei-portfolio',
    displayName: 'Marcus & Claire Osei',
    practiceRef: 'LON-1204',
    accountManager: 'Sophie Bennett ACA',
    taxYear: '2027-28',
    quarter: 'Q1',
    periodStart: '2027-04-06',
    periodEnd: '2027-07-05',
    filingDeadline: '2027-08-07',
    monthsInQuarter: ['2027-04', '2027-05', '2027-06'],
    owners: [
      { id: 'marcus-osei', name: 'Marcus Osei', ninoMasked: 'PB 31 88 12 B', hmrcBusinessId: 'XAIS00000331881', otherSelfEmploymentGrossAnnual: 12000 },
      { id: 'claire-osei', name: 'Claire Osei', ninoMasked: 'PB 31 88 13 C', hmrcBusinessId: 'XAIS00000331882', otherSelfEmploymentGrossAnnual: 0 },
    ],
    properties: [
      { id: 'prop-e15', address: 'Flat 14, East Village, Stratford, E20 1DB', postcode: 'E20 1DB', borough: 'Newham', lettingAgent: 'Savills', expectedMonthlyRent: 2350, managementFeePct: 10, vatOnManagementFee: true, ownership: [{ ownerId: 'marcus-osei', sharePct: 50 }, { ownerId: 'claire-osei', sharePct: 50 }] },
      { id: 'prop-e8', address: '62 Mare Street, Hackney, E8 4RT', postcode: 'E8 4RT', borough: 'Hackney', lettingAgent: 'Hackney Lettings Ltd', expectedMonthlyRent: 2150, managementFeePct: 8, vatOnManagementFee: true, ownership: [{ ownerId: 'marcus-osei', sharePct: 50 }, { ownerId: 'claire-osei', sharePct: 50 }] },
    ],
    statements: [
      { id: 'st-osei-e15-04', propertyId: 'prop-e15', agentName: 'Savills', month: '2027-04', statementDate: '2027-04-09', grossRent: 2350, managementFee: 235, vatOnFee: 47, deductions: [{ id: 'ded-e15-04-boiler', description: 'Annual Vaillant Boiler Service', vendor: 'East London Heating', amount: 145, category: 'repairsAndMaintenance', date: '2027-04-07' }], floatDelta: 0, statedNetPayout: 1923 },
      { id: 'st-osei-e15-05', propertyId: 'prop-e15', agentName: 'Savills', month: '2027-05', statementDate: '2027-05-09', grossRent: 2350, managementFee: 235, vatOnFee: 47, deductions: [], floatDelta: 0, statedNetPayout: 2068 },
      { id: 'st-osei-e15-06', propertyId: 'prop-e15', agentName: 'Savills', month: '2027-06', statementDate: '2027-06-09', grossRent: 2350, managementFee: 235, vatOnFee: 47, deductions: [], floatDelta: 0, statedNetPayout: 2068 },
      { id: 'st-osei-e8-04', propertyId: 'prop-e8', agentName: 'Hackney Lettings Ltd', month: '2027-04', statementDate: '2027-04-12', grossRent: 2150, managementFee: 172, vatOnFee: 34.4, deductions: [], floatDelta: 0, statedNetPayout: 1943.6 },
      { id: 'st-osei-e8-05', propertyId: 'prop-e8', agentName: 'Hackney Lettings Ltd', month: '2027-05', statementDate: '2027-05-12', grossRent: 2150, managementFee: 172, vatOnFee: 34.4, deductions: [{ id: 'ded-e8-05-lock', description: 'Yale front door cylinder lock replacement', vendor: 'Hackney Locksmiths', amount: 118, category: 'repairsAndMaintenance', date: '2027-05-10' }], floatDelta: 0, statedNetPayout: 1825.6 },
      { id: 'st-osei-e8-06', propertyId: 'prop-e8', agentName: 'Hackney Lettings Ltd', month: '2027-06', statementDate: '2027-06-12', grossRent: 2150, managementFee: 172, vatOnFee: 34.4, deductions: [], floatDelta: 0, statedNetPayout: 1943.6 },
    ],
    bankTransactions: [
      { id: 'bnk-o-1', date: '2027-04-10', counterparty: 'Savills UK Ltd', description: 'SAVILLS RENT E20 APR', amount: 1923, propertyId: 'prop-e15' },
      { id: 'bnk-o-2', date: '2027-05-10', counterparty: 'Savills UK Ltd', description: 'SAVILLS RENT E20 MAY', amount: 2068, propertyId: 'prop-e15' },
      { id: 'bnk-o-3', date: '2027-06-10', counterparty: 'Savills UK Ltd', description: 'SAVILLS RENT E20 JUN', amount: 2068, propertyId: 'prop-e15' },
      { id: 'bnk-o-4', date: '2027-04-13', counterparty: 'Hackney Lettings Ltd', description: 'HACKNEY LETTINGS E8 APR', amount: 1943.6, propertyId: 'prop-e8' },
      { id: 'bnk-o-5', date: '2027-05-13', counterparty: 'Hackney Lettings Ltd', description: 'HACKNEY LETTINGS E8 MAY', amount: 1825.6, propertyId: 'prop-e8' },
      { id: 'bnk-o-6', date: '2027-06-13', counterparty: 'Hackney Lettings Ltd', description: 'HACKNEY LETTINGS E8 JUN', amount: 1943.6, propertyId: 'prop-e8' },
      { id: 'bnk-o-m1', date: '2027-04-27', counterparty: 'Santander UK', description: 'SANTANDER BTL E20', amount: -810, propertyId: 'prop-e15', isMortgagePayment: true, mortgageInterestPortion: 810, mortgageCapitalPortion: 0 },
      { id: 'bnk-o-m2', date: '2027-05-27', counterparty: 'Santander UK', description: 'SANTANDER BTL E20', amount: -810, propertyId: 'prop-e15', isMortgagePayment: true, mortgageInterestPortion: 810, mortgageCapitalPortion: 0 },
      { id: 'bnk-o-m3', date: '2027-06-27', counterparty: 'Santander UK', description: 'SANTANDER BTL E20', amount: -810, propertyId: 'prop-e15', isMortgagePayment: true, mortgageInterestPortion: 810, mortgageCapitalPortion: 0 },
    ],
    directExpenses: [
      { id: 'exp-osei-svc', propertyId: 'prop-e15', date: '2027-04-16', vendor: 'Get Living Management', description: 'Quarterly Estate Service Charge', amount: 680, initialCategory: 'premisesRunningCosts', source: 'Bank Feed' },
    ],
  },

  // =========================================================================
  // 4. DAVID THORNE — AMBER (Apr 2027 £30k Cliff + Net-vs-Gross Error + Sec 24 Fee Miscode)
  // =========================================================================
  {
    id: 'thorne-portfolio',
    displayName: 'David Thorne',
    practiceRef: 'LON-1315',
    accountManager: 'Daniel Okafor ACCA',
    taxYear: '2027-28',
    quarter: 'Q1',
    periodStart: '2027-04-06',
    periodEnd: '2027-07-05',
    filingDeadline: '2027-08-07',
    monthsInQuarter: ['2027-04', '2027-05', '2027-06'],
    owners: [
      { id: 'david-thorne', name: 'David Thorne', ninoMasked: 'SL 94 05 33 D', hmrcBusinessId: 'XAIS00000494053', otherSelfEmploymentGrossAnnual: 0 },
    ],
    properties: [
      { id: 'prop-sw4', address: 'Flat 3, 88 Clapham High Street, SW4 7UL', postcode: 'SW4 7UL', borough: 'Lambeth', lettingAgent: 'Kinleigh Folkard & Hayward', expectedMonthlyRent: 2750, managementFeePct: 12, vatOnManagementFee: true, ownership: [{ ownerId: 'david-thorne', sharePct: 100 }] },
    ],
    statements: [
      { id: 'st-thorne-04', propertyId: 'prop-sw4', agentName: 'Kinleigh Folkard & Hayward', month: '2027-04', statementDate: '2027-04-08', grossRent: 2750, managementFee: 330, vatOnFee: 66, deductions: [], floatDelta: 0, statedNetPayout: 2354, clientBookedNetOnly: true },
      { id: 'st-thorne-05', propertyId: 'prop-sw4', agentName: 'Kinleigh Folkard & Hayward', month: '2027-05', statementDate: '2027-05-08', grossRent: 2750, managementFee: 330, vatOnFee: 66, deductions: [], floatDelta: 0, statedNetPayout: 2354, clientBookedNetOnly: true },
      { id: 'st-thorne-06', propertyId: 'prop-sw4', agentName: 'Kinleigh Folkard & Hayward', month: '2027-06', statementDate: '2027-06-08', grossRent: 2750, managementFee: 330, vatOnFee: 66, deductions: [], floatDelta: 0, statedNetPayout: 2354, clientBookedNetOnly: true },
    ],
    bankTransactions: [
      { id: 'bnk-t-1', date: '2027-04-10', counterparty: 'Kinleigh Folkard & Hayward', description: 'KFH CLIENT ACC SW4 APR', amount: 2354, propertyId: 'prop-sw4' },
      { id: 'bnk-t-2', date: '2027-05-10', counterparty: 'Kinleigh Folkard & Hayward', description: 'KFH CLIENT ACC SW4 MAY', amount: 2354, propertyId: 'prop-sw4' },
      { id: 'bnk-t-3', date: '2027-06-10', counterparty: 'Kinleigh Folkard & Hayward', description: 'KFH CLIENT ACC SW4 JUN', amount: 2354, propertyId: 'prop-sw4' },
      { id: 'bnk-t-m1', date: '2027-04-28', counterparty: 'NatWest BTL', description: 'NATWEST BTL INTEREST SW4', amount: -1620, propertyId: 'prop-sw4', isMortgagePayment: true, mortgageInterestPortion: 1620, mortgageCapitalPortion: 0 },
      { id: 'bnk-t-m2', date: '2027-05-28', counterparty: 'NatWest BTL', description: 'NATWEST BTL INTEREST SW4', amount: -1620, propertyId: 'prop-sw4', isMortgagePayment: true, mortgageInterestPortion: 1620, mortgageCapitalPortion: 0 },
      { id: 'bnk-t-m3', date: '2027-06-28', counterparty: 'NatWest BTL', description: 'NATWEST BTL INTEREST SW4', amount: -1620, propertyId: 'prop-sw4', isMortgagePayment: true, mortgageInterestPortion: 1620, mortgageCapitalPortion: 0 },
    ],
    directExpenses: [
      { id: 'exp-thorne-arr', propertyId: 'prop-sw4', date: '2027-04-15', vendor: 'NatWest Mortgage Services', description: '2-Year Fixed BTL Mortgage Arrangement / Product Fee', amount: 995, initialCategory: 'professionalFees', source: 'Mortgage Statement' },
    ],
  },

  // =========================================================================
  // 5. TARIQ AL-MANSOOR — RED (Prime Central London W2/SW7 + £350 Hamptons Shortfall + £6,200 Capital Joinery)
  // =========================================================================
  {
    id: 'almansoor-portfolio',
    displayName: 'Tariq Al-Mansoor',
    practiceRef: 'LON-1402',
    accountManager: 'Sophie Bennett ACA',
    taxYear: '2027-28',
    quarter: 'Q1',
    periodStart: '2027-04-06',
    periodEnd: '2027-07-05',
    filingDeadline: '2027-08-07',
    monthsInQuarter: ['2027-04', '2027-05', '2027-06'],
    owners: [
      {
        id: 'tariq-almansoor',
        name: 'Tariq Al-Mansoor',
        ninoMasked: 'KM 52 91 44 A',
        hmrcBusinessId: 'XAIS00000552914',
        otherSelfEmploymentGrossAnnual: 0,
        hasForeignProperty: true,
      },
    ],
    properties: [
      {
        id: 'prop-w2',
        address: 'Flat 6, Lancaster Gate Mansions, W2 3LP',
        postcode: 'W2 3LP',
        borough: 'Westminster',
        lettingAgent: 'Savills',
        expectedMonthlyRent: 4200,
        managementFeePct: 12,
        vatOnManagementFee: true,
        ownership: [{ ownerId: 'tariq-almansoor', sharePct: 100 }],
      },
      {
        id: 'prop-sw7',
        address: '19B Queens Gate Terrace, SW7 5PR',
        postcode: 'SW7 5PR',
        borough: 'Kensington & Chelsea',
        lettingAgent: 'Hamptons',
        expectedMonthlyRent: 3850,
        managementFeePct: 12,
        vatOnManagementFee: true,
        ownership: [{ ownerId: 'tariq-almansoor', sharePct: 100 }],
      },
    ],
    statements: [
      { id: 'st-alm-w2-04', propertyId: 'prop-w2', agentName: 'Savills', month: '2027-04', statementDate: '2027-04-08', grossRent: 4200, managementFee: 504, vatOnFee: 100.8, deductions: [], floatDelta: 0, statedNetPayout: 3595.2 },
      { id: 'st-alm-w2-05', propertyId: 'prop-w2', agentName: 'Savills', month: '2027-05', statementDate: '2027-05-08', grossRent: 4200, managementFee: 504, vatOnFee: 100.8, deductions: [{ id: 'ded-w2-05-ac', description: 'Air-conditioning unit annual servicing', vendor: 'Westminster Climate Ltd', amount: 240, category: 'repairsAndMaintenance', date: '2027-05-04' }], floatDelta: 0, statedNetPayout: 3355.2 },
      { id: 'st-alm-w2-06', propertyId: 'prop-w2', agentName: 'Savills', month: '2027-06', statementDate: '2027-06-08', grossRent: 4200, managementFee: 504, vatOnFee: 100.8, deductions: [], floatDelta: 0, statedNetPayout: 3595.2 },
      { id: 'st-alm-sw7-04', propertyId: 'prop-sw7', agentName: 'Hamptons', month: '2027-04', statementDate: '2027-04-11', grossRent: 3850, managementFee: 462, vatOnFee: 92.4, deductions: [], floatDelta: 0, statedNetPayout: 3295.6 },
      { id: 'st-alm-sw7-05', propertyId: 'prop-sw7', agentName: 'Hamptons', month: '2027-05', statementDate: '2027-05-11', grossRent: 3850, managementFee: 462, vatOnFee: 92.4, deductions: [], floatDelta: 0, statedNetPayout: 3295.6 },
      // June Hamptons statement expects £3,295.60, bank received £2,945.60 -> £350.00 shortfall!
      { id: 'st-alm-sw7-06', propertyId: 'prop-sw7', agentName: 'Hamptons', month: '2027-06', statementDate: '2027-06-11', grossRent: 3850, managementFee: 462, vatOnFee: 92.4, deductions: [], floatDelta: 0, statedNetPayout: 3295.6 },
    ],
    bankTransactions: [
      { id: 'bnk-a-1', date: '2027-04-10', counterparty: 'Savills UK Ltd', description: 'SAVILLS W2 RENT APR', amount: 3595.2, propertyId: 'prop-w2' },
      { id: 'bnk-a-2', date: '2027-05-10', counterparty: 'Savills UK Ltd', description: 'SAVILLS W2 RENT MAY', amount: 3355.2, propertyId: 'prop-w2' },
      { id: 'bnk-a-3', date: '2027-06-10', counterparty: 'Savills UK Ltd', description: 'SAVILLS W2 RENT JUN', amount: 3595.2, propertyId: 'prop-w2' },
      { id: 'bnk-a-4', date: '2027-04-13', counterparty: 'Hamptons International', description: 'HAMPTONS SW7 RENT APR', amount: 3295.6, propertyId: 'prop-sw7' },
      { id: 'bnk-a-5', date: '2027-05-13', counterparty: 'Hamptons International', description: 'HAMPTONS SW7 RENT MAY', amount: 3295.6, propertyId: 'prop-sw7' },
      { id: 'bnk-a-6', date: '2027-06-14', counterparty: 'Hamptons International', description: 'HAMPTONS SW7 RENT JUN', amount: 2945.6, propertyId: 'prop-sw7' },
      { id: 'bnk-a-m1', date: '2027-04-28', counterparty: 'Coutts Private Bank', description: 'COUTTS BTL INTEREST W2', amount: -1950, propertyId: 'prop-w2', isMortgagePayment: true, mortgageInterestPortion: 1950, mortgageCapitalPortion: 0 },
      { id: 'bnk-a-m2', date: '2027-05-28', counterparty: 'Coutts Private Bank', description: 'COUTTS BTL INTEREST W2', amount: -1950, propertyId: 'prop-w2', isMortgagePayment: true, mortgageInterestPortion: 1950, mortgageCapitalPortion: 0 },
      { id: 'bnk-a-m3', date: '2027-06-28', counterparty: 'Coutts Private Bank', description: 'COUTTS BTL INTEREST W2', amount: -1950, propertyId: 'prop-w2', isMortgagePayment: true, mortgageInterestPortion: 1950, mortgageCapitalPortion: 0 },
    ],
    directExpenses: [
      {
        id: 'exp-alm-joinery',
        propertyId: 'prop-sw7',
        date: '2027-05-18',
        vendor: 'Mayfair Interiors & Joinery Ltd',
        description: 'Bespoke fitted wardrobes & structural partition upgrade (SW7)',
        amount: 6200,
        initialCategory: 'repairsAndMaintenance',
        source: 'Uploaded Receipt',
      },
      {
        id: 'exp-alm-svc',
        propertyId: 'prop-w2',
        date: '2027-04-14',
        vendor: 'Grosvenor Block Management',
        description: 'Q1 Porterage, Lift & Estate Service Charge (W2)',
        amount: 2150,
        initialCategory: 'premisesRunningCosts',
        source: 'Bank Feed',
      },
    ],
  },

  // =========================================================================
  // 6. AISHA & KWAME MENSAH — AMBER (JLL Batched Payouts + Domestic Items + Duplicate)
  // =========================================================================
  {
    id: 'mensah-portfolio',
    displayName: 'Aisha & Kwame Mensah',
    practiceRef: 'LON-1448',
    accountManager: 'Priya Sharma CTA',
    taxYear: '2027-28',
    quarter: 'Q1',
    periodStart: '2027-04-06',
    periodEnd: '2027-07-05',
    filingDeadline: '2027-08-07',
    monthsInQuarter: ['2027-04', '2027-05', '2027-06'],
    owners: [
      { id: 'kwame-mensah', name: 'Kwame Mensah', ninoMasked: 'TR 64 19 88 C', hmrcBusinessId: 'XAIS00000664198', otherSelfEmploymentGrossAnnual: 22000 },
      { id: 'aisha-mensah', name: 'Aisha Mensah', ninoMasked: 'TR 64 19 89 D', hmrcBusinessId: 'XAIS00000664199', otherSelfEmploymentGrossAnnual: 0 },
    ],
    properties: [
      { id: 'prop-se10', address: 'Flat 22, Greenwich Peninsula, SE10 0ES', postcode: 'SE10 0ES', borough: 'Greenwich', lettingAgent: 'JLL Residential', expectedMonthlyRent: 2500, managementFeePct: 10, vatOnManagementFee: true, ownership: [{ ownerId: 'kwame-mensah', sharePct: 50 }, { ownerId: 'aisha-mensah', sharePct: 50 }] },
      { id: 'prop-se1', address: '18 Bermondsey Street, Flat 5, SE1 3UD', postcode: 'SE1 3UD', borough: 'Southwark', lettingAgent: 'JLL Residential', expectedMonthlyRent: 2700, managementFeePct: 10, vatOnManagementFee: true, ownership: [{ ownerId: 'kwame-mensah', sharePct: 50 }, { ownerId: 'aisha-mensah', sharePct: 50 }] },
    ],
    statements: [
      { id: 'st-men-se10-04', propertyId: 'prop-se10', agentName: 'JLL Residential', month: '2027-04', statementDate: '2027-04-09', grossRent: 2500, managementFee: 250, vatOnFee: 50, deductions: [], floatDelta: 0, statedNetPayout: 2200 },
      { id: 'st-men-se1-04', propertyId: 'prop-se1', agentName: 'JLL Residential', month: '2027-04', statementDate: '2027-04-09', grossRent: 2700, managementFee: 270, vatOnFee: 54, deductions: [], floatDelta: 0, statedNetPayout: 2376 },
      {
        id: 'st-men-se10-05',
        propertyId: 'prop-se10',
        agentName: 'JLL Residential',
        month: '2027-05',
        statementDate: '2027-05-09',
        grossRent: 2500,
        managementFee: 250,
        vatOnFee: 50,
        deductions: [{ id: 'ded-se10-05-gas', description: 'CP12 Gas Safety & smart thermostat call-out', vendor: 'Thames Gas & Heating Ltd', amount: 195, category: 'repairsAndMaintenance', date: '2027-05-06' }],
        floatDelta: 0,
        statedNetPayout: 2005,
      },
      { id: 'st-men-se1-05', propertyId: 'prop-se1', agentName: 'JLL Residential', month: '2027-05', statementDate: '2027-05-09', grossRent: 2700, managementFee: 270, vatOnFee: 54, deductions: [], floatDelta: 0, statedNetPayout: 2376 },
      { id: 'st-men-se10-06', propertyId: 'prop-se10', agentName: 'JLL Residential', month: '2027-06', statementDate: '2027-06-09', grossRent: 2500, managementFee: 250, vatOnFee: 50, deductions: [], floatDelta: 0, statedNetPayout: 2200 },
      { id: 'st-men-se1-06', propertyId: 'prop-se1', agentName: 'JLL Residential', month: '2027-06', statementDate: '2027-06-09', grossRent: 2700, managementFee: 270, vatOnFee: 54, deductions: [], floatDelta: 0, statedNetPayout: 2376 },
    ],
    bankTransactions: [
      // Batched single JLL payouts for both SE10 + SE1 flats!
      { id: 'bnk-m-1', date: '2027-04-11', counterparty: 'JLL Residential Client Acc', description: 'JLL BATCH REMITTANCE APR', amount: 4576 },
      { id: 'bnk-m-2', date: '2027-05-11', counterparty: 'JLL Residential Client Acc', description: 'JLL BATCH REMITTANCE MAY', amount: 4381 },
      { id: 'bnk-m-3', date: '2027-06-11', counterparty: 'JLL Residential Client Acc', description: 'JLL BATCH REMITTANCE JUN', amount: 4576 },
      { id: 'bnk-m-m1', date: '2027-04-26', counterparty: 'HSBC BTL', description: 'HSBC BTL SE10 & SE1', amount: -1340, propertyId: 'prop-se1', isMortgagePayment: true, mortgageInterestPortion: 1340, mortgageCapitalPortion: 0 },
      { id: 'bnk-m-m2', date: '2027-05-26', counterparty: 'HSBC BTL', description: 'HSBC BTL SE10 & SE1', amount: -1340, propertyId: 'prop-se1', isMortgagePayment: true, mortgageInterestPortion: 1340, mortgageCapitalPortion: 0 },
      { id: 'bnk-m-m3', date: '2027-06-26', counterparty: 'HSBC BTL', description: 'HSBC BTL SE10 & SE1', amount: -1340, propertyId: 'prop-se1', isMortgagePayment: true, mortgageInterestPortion: 1340, mortgageCapitalPortion: 0 },
    ],
    directExpenses: [
      { id: 'exp-men-ikea', propertyId: 'prop-se10', date: '2027-05-15', vendor: 'IKEA Greenwich', description: 'New Bosch Fridge-Freezer & King Mattress Replacement', amount: 1680, initialCategory: 'repairsAndMaintenance', source: 'Uploaded Receipt' },
      { id: 'exp-men-dup', propertyId: 'prop-se10', date: '2027-05-08', vendor: 'Thames Gas & Heating Ltd', description: 'CP12 Gas Safety & smart thermostat invoice #TG-4102', amount: 195, initialCategory: 'repairsAndMaintenance', source: 'Uploaded Receipt' },
    ],
  },

  // =========================================================================
  // 7. NADIA & VIKRAM KAPOOR — RED (North-West London N3/HA1/HA3 + Missing May PDF + Sec 24 Fee + Net-vs-Gross)
  // =========================================================================
  {
    id: 'kapoor-portfolio',
    displayName: 'Nadia & Vikram Kapoor',
    practiceRef: 'LON-1510',
    accountManager: 'Priya Sharma CTA',
    taxYear: '2027-28',
    quarter: 'Q1',
    periodStart: '2027-04-06',
    periodEnd: '2027-07-05',
    filingDeadline: '2027-08-07',
    monthsInQuarter: ['2027-04', '2027-05', '2027-06'],
    owners: [
      { id: 'nadia-kapoor', name: 'Nadia Kapoor', ninoMasked: 'AB 19 42 70 B', hmrcBusinessId: 'XAIS00000719427', otherSelfEmploymentGrossAnnual: 0 },
      { id: 'vikram-kapoor', name: 'Vikram Kapoor', ninoMasked: 'AB 19 42 71 C', hmrcBusinessId: 'XAIS00000719428', otherSelfEmploymentGrossAnnual: 0 },
    ],
    properties: [
      { id: 'prop-n3', address: 'Flat 1, 74 Ballards Lane, Finchley, N3 2BU', postcode: 'N3 2BU', borough: 'Barnet', lettingAgent: 'Winkworth', expectedMonthlyRent: 2150, managementFeePct: 10, vatOnManagementFee: true, ownership: [{ ownerId: 'nadia-kapoor', sharePct: 60, form17Elected: true }, { ownerId: 'vikram-kapoor', sharePct: 40, form17Elected: true }] },
      { id: 'prop-ha1', address: '28 Station Road, Flat 4, Harrow, HA1 2SL', postcode: 'HA1 2SL', borough: 'Harrow', lettingAgent: 'Harrow Lettings', expectedMonthlyRent: 2060, managementFeePct: 10, vatOnManagementFee: true, ownership: [{ ownerId: 'nadia-kapoor', sharePct: 60, form17Elected: true }, { ownerId: 'vikram-kapoor', sharePct: 40, form17Elected: true }] },
    ],
    statements: [
      { id: 'st-kap-n3-04', propertyId: 'prop-n3', agentName: 'Winkworth', month: '2027-04', statementDate: '2027-04-10', grossRent: 2150, managementFee: 215, vatOnFee: 43, deductions: [], floatDelta: 0, statedNetPayout: 1892, clientBookedNetOnly: true },
      { id: 'st-kap-n3-05', propertyId: 'prop-n3', agentName: 'Winkworth', month: '2027-05', statementDate: '2027-05-10', grossRent: 2150, managementFee: 215, vatOnFee: 43, deductions: [], floatDelta: 0, statedNetPayout: 1892, clientBookedNetOnly: true },
      { id: 'st-kap-n3-06', propertyId: 'prop-n3', agentName: 'Winkworth', month: '2027-06', statementDate: '2027-06-10', grossRent: 2150, managementFee: 215, vatOnFee: 43, deductions: [], floatDelta: 0, statedNetPayout: 1892, clientBookedNetOnly: true },
      { id: 'st-kap-ha1-04', propertyId: 'prop-ha1', agentName: 'Harrow Lettings', month: '2027-04', statementDate: '2027-04-12', grossRent: 2060, managementFee: 206, vatOnFee: 41.2, deductions: [], floatDelta: 0, statedNetPayout: 1812.8 },
      // May HA1 statement MISSING despite bank receipt!
      { id: 'st-kap-ha1-06', propertyId: 'prop-ha1', agentName: 'Harrow Lettings', month: '2027-06', statementDate: '2027-06-12', grossRent: 2060, managementFee: 206, vatOnFee: 41.2, deductions: [], floatDelta: 0, statedNetPayout: 1812.8 },
    ],
    bankTransactions: [
      { id: 'bnk-k-1', date: '2027-04-12', counterparty: 'Winkworth Finchley', description: 'WINKWORTH N3 APR', amount: 1892, propertyId: 'prop-n3' },
      { id: 'bnk-k-2', date: '2027-05-12', counterparty: 'Winkworth Finchley', description: 'WINKWORTH N3 MAY', amount: 1892, propertyId: 'prop-n3' },
      { id: 'bnk-k-3', date: '2027-06-12', counterparty: 'Winkworth Finchley', description: 'WINKWORTH N3 JUN', amount: 1892, propertyId: 'prop-n3' },
      { id: 'bnk-k-4', date: '2027-04-13', counterparty: 'Harrow Lettings', description: 'HARROW LETTINGS HA1 APR', amount: 1812.8, propertyId: 'prop-ha1' },
      { id: 'bnk-k-5', date: '2027-05-13', counterparty: 'Harrow Lettings', description: 'HARROW LETTINGS HA1 MAY (NO PDF)', amount: 1812.8, propertyId: 'prop-ha1' },
      { id: 'bnk-k-6', date: '2027-06-13', counterparty: 'Harrow Lettings', description: 'HARROW LETTINGS HA1 JUN', amount: 1812.8, propertyId: 'prop-ha1' },
      { id: 'bnk-k-m1', date: '2027-04-28', counterparty: 'Aldermore Bank', description: 'ALDERMORE BTL HA1', amount: -940, propertyId: 'prop-ha1', isMortgagePayment: true, mortgageInterestPortion: 940, mortgageCapitalPortion: 0 },
      { id: 'bnk-k-m2', date: '2027-05-28', counterparty: 'Aldermore Bank', description: 'ALDERMORE BTL HA1', amount: -940, propertyId: 'prop-ha1', isMortgagePayment: true, mortgageInterestPortion: 940, mortgageCapitalPortion: 0 },
      { id: 'bnk-k-m3', date: '2027-06-28', counterparty: 'Aldermore Bank', description: 'ALDERMORE BTL HA1', amount: -940, propertyId: 'prop-ha1', isMortgagePayment: true, mortgageInterestPortion: 940, mortgageCapitalPortion: 0 },
    ],
    directExpenses: [
      { id: 'exp-kap-arr', propertyId: 'prop-ha1', date: '2027-04-17', vendor: 'Aldermore Mortgages', description: '5-Year Fixed BTL Mortgage Arrangement / Product Fee', amount: 1495, initialCategory: 'professionalFees', source: 'Mortgage Statement' },
    ],
  },

  // =========================================================================
  // 8. ELENA & MATTEO ROSSI — GREEN (80/20 Form 17 Keeps Matteo Below £20k!)
  // =========================================================================
  {
    id: 'rossi-portfolio',
    displayName: 'Elena & Matteo Rossi',
    practiceRef: 'LON-1588',
    accountManager: 'Sophie Bennett ACA',
    taxYear: '2027-28',
    quarter: 'Q1',
    periodStart: '2027-04-06',
    periodEnd: '2027-07-05',
    filingDeadline: '2027-08-07',
    monthsInQuarter: ['2027-04', '2027-05', '2027-06'],
    owners: [
      { id: 'elena-rossi', name: 'Elena Rossi', ninoMasked: 'ER 81 30 15 A', hmrcBusinessId: 'XAIS00000881301', otherSelfEmploymentGrossAnnual: 0 },
      { id: 'matteo-rossi', name: 'Matteo Rossi', ninoMasked: 'ER 81 30 16 B', hmrcBusinessId: 'XAIS00000881302', otherSelfEmploymentGrossAnnual: 0 },
    ],
    properties: [
      { id: 'prop-nw1', address: 'Flat 5, Parkway Mansions, Camden, NW1 7PN', postcode: 'NW1 7PN', borough: 'Camden', lettingAgent: 'Knight Frank', expectedMonthlyRent: 3100, managementFeePct: 12, vatOnManagementFee: true, ownership: [{ ownerId: 'elena-rossi', sharePct: 80, form17Elected: true }, { ownerId: 'matteo-rossi', sharePct: 20, form17Elected: true }] },
      { id: 'prop-n1', address: '84 Essex Road, Islington, N1 8LU', postcode: 'N1 8LU', borough: 'Islington', lettingAgent: 'Winkworth', expectedMonthlyRent: 2650, managementFeePct: 10, vatOnManagementFee: true, ownership: [{ ownerId: 'elena-rossi', sharePct: 80, form17Elected: true }, { ownerId: 'matteo-rossi', sharePct: 20, form17Elected: true }] },
    ],
    statements: [
      { id: 'st-ros-nw1-04', propertyId: 'prop-nw1', agentName: 'Knight Frank', month: '2027-04', statementDate: '2027-04-09', grossRent: 3100, managementFee: 372, vatOnFee: 74.4, deductions: [], floatDelta: 0, statedNetPayout: 2653.6 },
      { id: 'st-ros-nw1-05', propertyId: 'prop-nw1', agentName: 'Knight Frank', month: '2027-05', statementDate: '2027-05-09', grossRent: 3100, managementFee: 372, vatOnFee: 74.4, deductions: [], floatDelta: 0, statedNetPayout: 2653.6 },
      { id: 'st-ros-nw1-06', propertyId: 'prop-nw1', agentName: 'Knight Frank', month: '2027-06', statementDate: '2027-06-09', grossRent: 3100, managementFee: 372, vatOnFee: 74.4, deductions: [], floatDelta: 0, statedNetPayout: 2653.6 },
      { id: 'st-ros-n1-04', propertyId: 'prop-n1', agentName: 'Winkworth', month: '2027-04', statementDate: '2027-04-11', grossRent: 2650, managementFee: 265, vatOnFee: 53, deductions: [], floatDelta: 0, statedNetPayout: 2332 },
      { id: 'st-ros-n1-05', propertyId: 'prop-n1', agentName: 'Winkworth', month: '2027-05', statementDate: '2027-05-11', grossRent: 2650, managementFee: 265, vatOnFee: 53, deductions: [{ id: 'ded-n1-05-drain', description: 'Unblock kitchen waste trap', vendor: 'Islington Plumbing Co', amount: 110, category: 'repairsAndMaintenance', date: '2027-05-08' }], floatDelta: 0, statedNetPayout: 2222 },
      { id: 'st-ros-n1-06', propertyId: 'prop-n1', agentName: 'Winkworth', month: '2027-06', statementDate: '2027-06-11', grossRent: 2650, managementFee: 265, vatOnFee: 53, deductions: [], floatDelta: 0, statedNetPayout: 2332 },
    ],
    bankTransactions: [
      { id: 'bnk-r-1', date: '2027-04-10', counterparty: 'Knight Frank LLP', description: 'KNIGHT FRANK NW1 APR', amount: 2653.6, propertyId: 'prop-nw1' },
      { id: 'bnk-r-2', date: '2027-05-10', counterparty: 'Knight Frank LLP', description: 'KNIGHT FRANK NW1 MAY', amount: 2653.6, propertyId: 'prop-nw1' },
      { id: 'bnk-r-3', date: '2027-06-10', counterparty: 'Knight Frank LLP', description: 'KNIGHT FRANK NW1 JUN', amount: 2653.6, propertyId: 'prop-nw1' },
      { id: 'bnk-r-4', date: '2027-04-12', counterparty: 'Winkworth Islington', description: 'WINKWORTH N1 APR', amount: 2332, propertyId: 'prop-n1' },
      { id: 'bnk-r-5', date: '2027-05-12', counterparty: 'Winkworth Islington', description: 'WINKWORTH N1 MAY', amount: 2222, propertyId: 'prop-n1' },
      { id: 'bnk-r-6', date: '2027-06-12', counterparty: 'Winkworth Islington', description: 'WINKWORTH N1 JUN', amount: 2332, propertyId: 'prop-n1' },
      { id: 'bnk-r-m1', date: '2027-04-27', counterparty: 'Barclays BTL', description: 'BARCLAYS BTL NW1', amount: -1190, propertyId: 'prop-nw1', isMortgagePayment: true, mortgageInterestPortion: 1190, mortgageCapitalPortion: 0 },
      { id: 'bnk-r-m2', date: '2027-05-27', counterparty: 'Barclays BTL', description: 'BARCLAYS BTL NW1', amount: -1190, propertyId: 'prop-nw1', isMortgagePayment: true, mortgageInterestPortion: 1190, mortgageCapitalPortion: 0 },
      { id: 'bnk-r-m3', date: '2027-06-27', counterparty: 'Barclays BTL', description: 'BARCLAYS BTL NW1', amount: -1190, propertyId: 'prop-nw1', isMortgagePayment: true, mortgageInterestPortion: 1190, mortgageCapitalPortion: 0 },
    ],
    directExpenses: [
      { id: 'exp-ros-svc', propertyId: 'prop-nw1', date: '2027-04-19', vendor: 'Camden Block Services', description: 'Q1 Buildings Insurance & Ground Rent', amount: 540, initialCategory: 'premisesRunningCosts', source: 'Bank Feed' },
    ],
  },

  // =========================================================================
  // 9. OWEN & MEI-LING DAVIES — GREEN (Richmond TW9 & Ealing W5 + Clean Float Release)
  // =========================================================================
  {
    id: 'davies-portfolio',
    displayName: 'Owen & Mei-Ling Davies',
    practiceRef: 'LON-1621',
    accountManager: 'Daniel Okafor ACCA',
    taxYear: '2027-28',
    quarter: 'Q1',
    periodStart: '2027-04-06',
    periodEnd: '2027-07-05',
    filingDeadline: '2027-08-07',
    monthsInQuarter: ['2027-04', '2027-05', '2027-06'],
    owners: [
      { id: 'owen-davies', name: 'Owen Davies', ninoMasked: 'DW 44 61 09 A', hmrcBusinessId: 'XAIS00000944610', otherSelfEmploymentGrossAnnual: 0 },
      { id: 'meiling-davies', name: 'Mei-Ling Davies', ninoMasked: 'DW 44 61 10 B', hmrcBusinessId: 'XAIS00000944611', otherSelfEmploymentGrossAnnual: 0 },
    ],
    properties: [
      { id: 'prop-tw9', address: 'Flat 2, Kew Road, Richmond, TW9 2NQ', postcode: 'TW9 2NQ', borough: 'Richmond', lettingAgent: 'Chase Buchanan', expectedMonthlyRent: 2950, managementFeePct: 10, vatOnManagementFee: true, ownership: [{ ownerId: 'owen-davies', sharePct: 60, form17Elected: true }, { ownerId: 'meiling-davies', sharePct: 40, form17Elected: true }] },
      { id: 'prop-w5', address: '41 The Mall, Ealing Broadway, W5 3TJ', postcode: 'W5 3TJ', borough: 'Ealing', lettingAgent: 'Marsh & Parsons', expectedMonthlyRent: 2450, managementFeePct: 11, vatOnManagementFee: true, ownership: [{ ownerId: 'owen-davies', sharePct: 60, form17Elected: true }, { ownerId: 'meiling-davies', sharePct: 40, form17Elected: true }] },
    ],
    statements: [
      { id: 'st-dav-tw9-04', propertyId: 'prop-tw9', agentName: 'Chase Buchanan', month: '2027-04', statementDate: '2027-04-09', grossRent: 2950, managementFee: 295, vatOnFee: 59, deductions: [], floatDelta: 250, statedNetPayout: 2346 },
      { id: 'st-dav-tw9-05', propertyId: 'prop-tw9', agentName: 'Chase Buchanan', month: '2027-05', statementDate: '2027-05-09', grossRent: 2950, managementFee: 295, vatOnFee: 59, deductions: [], floatDelta: 0, statedNetPayout: 2596 },
      { id: 'st-dav-tw9-06', propertyId: 'prop-tw9', agentName: 'Chase Buchanan', month: '2027-06', statementDate: '2027-06-09', grossRent: 2950, managementFee: 295, vatOnFee: 59, deductions: [], floatDelta: -250, statedNetPayout: 2846 },
      { id: 'st-dav-w5-04', propertyId: 'prop-w5', agentName: 'Marsh & Parsons', month: '2027-04', statementDate: '2027-04-12', grossRent: 2450, managementFee: 269.5, vatOnFee: 53.9, deductions: [], floatDelta: 0, statedNetPayout: 2126.6 },
      { id: 'st-dav-w5-05', propertyId: 'prop-w5', agentName: 'Marsh & Parsons', month: '2027-05', statementDate: '2027-05-12', grossRent: 2450, managementFee: 269.5, vatOnFee: 53.9, deductions: [], floatDelta: 0, statedNetPayout: 2126.6 },
      { id: 'st-dav-w5-06', propertyId: 'prop-w5', agentName: 'Marsh & Parsons', month: '2027-06', statementDate: '2027-06-12', grossRent: 2450, managementFee: 269.5, vatOnFee: 53.9, deductions: [], floatDelta: 0, statedNetPayout: 2126.6 },
    ],
    bankTransactions: [
      { id: 'bnk-d-1', date: '2027-04-10', counterparty: 'Chase Buchanan Ltd', description: 'CHASE BUCHANAN TW9 APR', amount: 2346, propertyId: 'prop-tw9' },
      { id: 'bnk-d-2', date: '2027-05-10', counterparty: 'Chase Buchanan Ltd', description: 'CHASE BUCHANAN TW9 MAY', amount: 2596, propertyId: 'prop-tw9' },
      { id: 'bnk-d-3', date: '2027-06-10', counterparty: 'Chase Buchanan Ltd', description: 'CHASE BUCHANAN TW9 JUN', amount: 2846, propertyId: 'prop-tw9' },
      { id: 'bnk-d-4', date: '2027-04-14', counterparty: 'Marsh & Parsons Ltd', description: 'MARSH PARSONS W5 APR', amount: 2126.6, propertyId: 'prop-w5' },
      { id: 'bnk-d-5', date: '2027-05-14', counterparty: 'Marsh & Parsons Ltd', description: 'MARSH PARSONS W5 MAY', amount: 2126.6, propertyId: 'prop-w5' },
      { id: 'bnk-d-6', date: '2027-06-14', counterparty: 'Marsh & Parsons Ltd', description: 'MARSH PARSONS W5 JUN', amount: 2126.6, propertyId: 'prop-w5' },
      { id: 'bnk-d-m1', date: '2027-04-28', counterparty: 'Virgin Money BTL', description: 'VIRGIN BTL TW9', amount: -1020, propertyId: 'prop-tw9', isMortgagePayment: true, mortgageInterestPortion: 1020, mortgageCapitalPortion: 0 },
      { id: 'bnk-d-m2', date: '2027-05-28', counterparty: 'Virgin Money BTL', description: 'VIRGIN BTL TW9', amount: -1020, propertyId: 'prop-tw9', isMortgagePayment: true, mortgageInterestPortion: 1020, mortgageCapitalPortion: 0 },
      { id: 'bnk-d-m3', date: '2027-06-28', counterparty: 'Virgin Money BTL', description: 'VIRGIN BTL TW9', amount: -1020, propertyId: 'prop-tw9', isMortgagePayment: true, mortgageInterestPortion: 1020, mortgageCapitalPortion: 0 },
    ],
    directExpenses: [],
  },

  // =========================================================================
  // 10. SARAH JENKINS — GREEN (Phase 3 Apr 2028 >£20k Early Onboarding Monitor · Walthamstow E17)
  // =========================================================================
  {
    id: 'jenkins-portfolio',
    displayName: 'Sarah Jenkins',
    practiceRef: 'LON-1695',
    accountManager: 'Priya Sharma CTA',
    taxYear: '2027-28',
    quarter: 'Q1',
    periodStart: '2027-04-06',
    periodEnd: '2027-07-05',
    filingDeadline: '2027-08-07',
    monthsInQuarter: ['2027-04', '2027-05', '2027-06'],
    owners: [
      { id: 'sarah-jenkins', name: 'Sarah Jenkins', ninoMasked: 'SJ 28 73 41 C', hmrcBusinessId: 'XAIS00000992873', otherSelfEmploymentGrossAnnual: 0 },
    ],
    properties: [
      { id: 'prop-e17', address: '14 Orford Road, Walthamstow Village, E17 9NJ', postcode: 'E17 9NJ', borough: 'Waltham Forest', lettingAgent: 'Stow Brothers', expectedMonthlyRent: 2100, managementFeePct: 9, vatOnManagementFee: true, ownership: [{ ownerId: 'sarah-jenkins', sharePct: 100 }] },
    ],
    statements: [
      { id: 'st-jen-e17-04', propertyId: 'prop-e17', agentName: 'Stow Brothers', month: '2027-04', statementDate: '2027-04-08', grossRent: 2100, managementFee: 189, vatOnFee: 37.8, deductions: [], floatDelta: 0, statedNetPayout: 1873.2 },
      { id: 'st-jen-e17-05', propertyId: 'prop-e17', agentName: 'Stow Brothers', month: '2027-05', statementDate: '2027-05-08', grossRent: 2100, managementFee: 189, vatOnFee: 37.8, deductions: [{ id: 'ded-e17-05-epc', description: 'EPC Renewal Assessment', vendor: 'East London Energy Certs', amount: 85, category: 'premisesRunningCosts', date: '2027-05-05' }], floatDelta: 0, statedNetPayout: 1788.2 },
      { id: 'st-jen-e17-06', propertyId: 'prop-e17', agentName: 'Stow Brothers', month: '2027-06', statementDate: '2027-06-08', grossRent: 2100, managementFee: 189, vatOnFee: 37.8, deductions: [], floatDelta: 0, statedNetPayout: 1873.2 },
    ],
    bankTransactions: [
      { id: 'bnk-j-1', date: '2027-04-10', counterparty: 'Stow Brothers Ltd', description: 'STOW BROTHERS E17 APR', amount: 1873.2, propertyId: 'prop-e17' },
      { id: 'bnk-j-2', date: '2027-05-10', counterparty: 'Stow Brothers Ltd', description: 'STOW BROTHERS E17 MAY', amount: 1788.2, propertyId: 'prop-e17' },
      { id: 'bnk-j-3', date: '2027-06-10', counterparty: 'Stow Brothers Ltd', description: 'STOW BROTHERS E17 JUN', amount: 1873.2, propertyId: 'prop-e17' },
      { id: 'bnk-j-m1', date: '2027-04-28', counterparty: 'Coventry Building Society', description: 'COVENTRY BTL E17', amount: -880, propertyId: 'prop-e17', isMortgagePayment: true, mortgageInterestPortion: 880, mortgageCapitalPortion: 0 },
      { id: 'bnk-j-m2', date: '2027-05-28', counterparty: 'Coventry Building Society', description: 'COVENTRY BTL E17', amount: -880, propertyId: 'prop-e17', isMortgagePayment: true, mortgageInterestPortion: 880, mortgageCapitalPortion: 0 },
      { id: 'bnk-j-m3', date: '2027-06-28', counterparty: 'Coventry Building Society', description: 'COVENTRY BTL E17', amount: -880, propertyId: 'prop-e17', isMortgagePayment: true, mortgageInterestPortion: 880, mortgageCapitalPortion: 0 },
    ],
    directExpenses: [
      { id: 'exp-jen-ins', propertyId: 'prop-e17', date: '2027-04-14', vendor: 'Direct Line for Business', description: 'Landlord Buildings Insurance Policy (E17)', amount: 348, initialCategory: 'premisesRunningCosts', source: 'Bank Feed' },
    ],
  },
];

export const SAMPLE_AGENT_CSV = `month,statement_date,property_address,borough,agent_name,gross_rent,management_fee,vat_on_fee,repair_desc,repair_vendor,repair_amount,float_delta,stated_net_payout
2027-04,2027-04-10,"Flat 7, 210 Upper Street, N1 1RL",Islington,Winkworth,2600.00,260.00,52.00,Annual Gas Safety CP12,Islington Plumb Ltd,90.00,0.00,2198.00
2027-05,2027-05-10,"Flat 7, 210 Upper Street, N1 1RL",Islington,Winkworth,2600.00,260.00,52.00,Extractor fan repair,Islington Plumb Ltd,135.00,0.00,2153.00
2027-06,2027-06-10,"Flat 7, 210 Upper Street, N1 1RL",Islington,Winkworth,2600.00,260.00,52.00,,,0.00,0.00,2288.00`;

export const SAMPLE_BANK_CSV = `date,counterparty,description,amount,property_address,mortgage_interest
2027-04-12,Winkworth Islington,WINKWORTH RENT N1 APR,2198.00,"Flat 7, 210 Upper Street, N1 1RL",0
2027-05-12,Winkworth Islington,WINKWORTH RENT N1 MAY,2003.00,"Flat 7, 210 Upper Street, N1 1RL",0
2027-06-12,Winkworth Islington,WINKWORTH RENT N1 JUN,2288.00,"Flat 7, 210 Upper Street, N1 1RL",0
2027-04-28,Barclays BTL,BARCLAYS BTL MORTGAGE N1,-1150.00,"Flat 7, 210 Upper Street, N1 1RL",1150.00
2027-05-28,Barclays BTL,BARCLAYS BTL MORTGAGE N1,-1150.00,"Flat 7, 210 Upper Street, N1 1RL",1150.00
2027-06-28,Barclays BTL,BARCLAYS BTL MORTGAGE N1,-1150.00,"Flat 7, 210 Upper Street, N1 1RL",1150.00
2027-05-20,Bespoke Builders London,Full kitchen upgrade & structural island,-3400.00,"Flat 7, 210 Upper Street, N1 1RL",0`;
