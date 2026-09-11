import {
  FilingStatus,
  StateCalculationResult,
  StateResidencyStatus,
  StateTaxModel,
  StateTaxReturn,
  StateTaxRuleDefinition,
  TaxpayerInfo,
} from "../types/tax";

export const ALL_US_STATES: StateTaxRuleDefinition[] = [
  // ---------------- No Income Tax States ----------------
  {
    stateCode: "AK",
    stateName: "Alaska",
    taxModel: "no_tax",
    standardDeductionSingle: 0,
    standardDeductionJoint: 0,
    personalExemptionPerPerson: 0,
    stateFormName: "No Individual State Income Tax",
    hasLocalCityTaxes: false,
    notes: "Alaska has no individual state income tax or state sales tax. Permanent Fund Dividends are subject to federal tax only.",
  },
  {
    stateCode: "FL",
    stateName: "Florida",
    taxModel: "no_tax",
    standardDeductionSingle: 0,
    standardDeductionJoint: 0,
    personalExemptionPerPerson: 0,
    stateFormName: "No Individual State Income Tax",
    hasLocalCityTaxes: false,
    notes: "Florida constitutional amendment prohibits personal income taxes on wages, salaries, and business income.",
  },
  {
    stateCode: "NV",
    stateName: "Nevada",
    taxModel: "no_tax",
    standardDeductionSingle: 0,
    standardDeductionJoint: 0,
    personalExemptionPerPerson: 0,
    stateFormName: "No Individual State Income Tax",
    hasLocalCityTaxes: false,
    notes: "Nevada does not levy personal income taxes.",
  },
  {
    stateCode: "NH",
    stateName: "New Hampshire",
    taxModel: "no_tax",
    standardDeductionSingle: 0,
    standardDeductionJoint: 0,
    personalExemptionPerPerson: 0,
    stateFormName: "Form DP-10 (Interest & Dividends Only - Phasing Out)",
    hasLocalCityTaxes: false,
    notes: "New Hampshire has no earned wage or business income tax; interest & dividend tax is phasing down to 0% by 2027.",
  },
  {
    stateCode: "SD",
    stateName: "South Dakota",
    taxModel: "no_tax",
    standardDeductionSingle: 0,
    standardDeductionJoint: 0,
    personalExemptionPerPerson: 0,
    stateFormName: "No Individual State Income Tax",
    hasLocalCityTaxes: false,
    notes: "South Dakota has no individual personal income tax.",
  },
  {
    stateCode: "TN",
    stateName: "Tennessee",
    taxModel: "no_tax",
    standardDeductionSingle: 0,
    standardDeductionJoint: 0,
    personalExemptionPerPerson: 0,
    stateFormName: "No Individual State Income Tax",
    hasLocalCityTaxes: false,
    notes: "Tennessee Hall Income Tax was fully repealed; 0% state income tax.",
  },
  {
    stateCode: "TX",
    stateName: "Texas",
    taxModel: "no_tax",
    standardDeductionSingle: 0,
    standardDeductionJoint: 0,
    personalExemptionPerPerson: 0,
    stateFormName: "No Individual State Income Tax",
    hasLocalCityTaxes: false,
    notes: "Texas constitution forbids individual personal income tax.",
  },
  {
    stateCode: "WA",
    stateName: "Washington",
    taxModel: "no_tax",
    standardDeductionSingle: 0,
    standardDeductionJoint: 0,
    personalExemptionPerPerson: 0,
    stateFormName: "No Personal Income Tax (7% High-Value Cap Gains Only > $250k)",
    hasLocalCityTaxes: false,
    notes: "No personal earned income tax. Standard W-2 and Schedule C business profits are 0% state income tax.",
  },
  {
    stateCode: "WY",
    stateName: "Wyoming",
    taxModel: "no_tax",
    standardDeductionSingle: 0,
    standardDeductionJoint: 0,
    personalExemptionPerPerson: 0,
    stateFormName: "No Individual State Income Tax",
    hasLocalCityTaxes: false,
    notes: "Wyoming does not levy personal income taxes.",
  },

  // ---------------- Flat Tax Rate States ----------------
  {
    stateCode: "AZ",
    stateName: "Arizona",
    taxModel: "flat",
    flatRatePercent: 2.5,
    standardDeductionSingle: 14600,
    standardDeductionJoint: 29200,
    personalExemptionPerPerson: 0,
    stateFormName: "Form 140",
    hasLocalCityTaxes: false,
    notes: "Arizona transitioned to a flat 2.50% individual income tax rate.",
  },
  {
    stateCode: "CO",
    stateName: "Colorado",
    taxModel: "flat",
    flatRatePercent: 4.4,
    standardDeductionSingle: 14600,
    standardDeductionJoint: 29200,
    personalExemptionPerPerson: 0,
    stateFormName: "Form DR 0104",
    hasLocalCityTaxes: false,
    notes: "Colorado uses flat 4.40% rate based directly on Federal Taxable Income.",
  },
  {
    stateCode: "GA",
    stateName: "Georgia",
    taxModel: "flat",
    flatRatePercent: 5.49,
    standardDeductionSingle: 12000,
    standardDeductionJoint: 24000,
    personalExemptionPerPerson: 3700,
    stateFormName: "Form 500",
    hasLocalCityTaxes: false,
    notes: "Georgia enacted a flat 5.49% tax with a generous $65,000 retirement income exclusion per spouse for age 62+.",
  },
  {
    stateCode: "ID",
    stateName: "Idaho",
    taxModel: "flat",
    flatRatePercent: 5.695,
    standardDeductionSingle: 14600,
    standardDeductionJoint: 29200,
    personalExemptionPerPerson: 0,
    stateFormName: "Form 40",
    hasLocalCityTaxes: false,
    notes: "Idaho flat individual income tax rate of 5.695%.",
  },
  {
    stateCode: "IL",
    stateName: "Illinois",
    taxModel: "flat",
    flatRatePercent: 4.95,
    standardDeductionSingle: 2775,
    standardDeductionJoint: 5550,
    personalExemptionPerPerson: 2775,
    stateFormName: "Form IL-1040",
    hasLocalCityTaxes: false,
    notes: "Illinois flat rate 4.95%. Features a 5% Property Tax Credit on primary residence property taxes.",
  },
  {
    stateCode: "IN",
    stateName: "Indiana",
    taxModel: "flat",
    flatRatePercent: 3.05,
    standardDeductionSingle: 1000,
    standardDeductionJoint: 2000,
    personalExemptionPerPerson: 1000,
    stateFormName: "Form IT-40",
    hasLocalCityTaxes: true,
    notes: "Indiana state rate is flat 3.05%. County income tax rates (typically 1.0% to 2.9%) apply based on county of residence.",
  },
  {
    stateCode: "KY",
    stateName: "Kentucky",
    taxModel: "flat",
    flatRatePercent: 4.0,
    standardDeductionSingle: 3160,
    standardDeductionJoint: 3160,
    personalExemptionPerPerson: 0,
    stateFormName: "Form 740",
    hasLocalCityTaxes: true,
    notes: "Kentucky flat rate 4.0%. Local occupational license taxes may apply.",
  },
  {
    stateCode: "MI",
    stateName: "Michigan",
    taxModel: "flat",
    flatRatePercent: 4.25,
    standardDeductionSingle: 5400,
    standardDeductionJoint: 10800,
    personalExemptionPerPerson: 5400,
    stateFormName: "Form MI-1040",
    hasLocalCityTaxes: true,
    notes: "Michigan flat 4.25% state rate. 24 cities levy local income taxes (Detroit is 2.4% resident / 1.2% non-resident).",
  },
  {
    stateCode: "MS",
    stateName: "Mississippi",
    taxModel: "flat",
    flatRatePercent: 4.7,
    standardDeductionSingle: 2300,
    standardDeductionJoint: 4600,
    personalExemptionPerPerson: 6000,
    stateFormName: "Form 80-105",
    hasLocalCityTaxes: false,
    notes: "Mississippi flat rate 4.7% on income exceeding statutory exemption limits.",
  },
  {
    stateCode: "NC",
    stateName: "North Carolina",
    taxModel: "flat",
    flatRatePercent: 4.5,
    standardDeductionSingle: 12750,
    standardDeductionJoint: 25500,
    personalExemptionPerPerson: 0,
    stateFormName: "Form D-400",
    hasLocalCityTaxes: false,
    notes: "North Carolina flat individual income tax rate 4.50%.",
  },
  {
    stateCode: "PA",
    stateName: "Pennsylvania",
    taxModel: "flat",
    flatRatePercent: 3.07,
    standardDeductionSingle: 0,
    standardDeductionJoint: 0,
    personalExemptionPerPerson: 0,
    stateFormName: "Form PA-40",
    hasLocalCityTaxes: true,
    notes: "Pennsylvania flat rate 3.07% on 8 classes of taxable income. No standard deduction. Local EIT / Philadelphia Wage Tax applies.",
  },
  {
    stateCode: "UT",
    stateName: "Utah",
    taxModel: "flat",
    flatRatePercent: 4.65,
    standardDeductionSingle: 14600,
    standardDeductionJoint: 29200,
    personalExemptionPerPerson: 0,
    stateFormName: "Form TC-40",
    hasLocalCityTaxes: false,
    notes: "Utah flat rate 4.65% with a 6% state taxpayer credit phased out against higher incomes.",
  },

  // ---------------- Progressive / Graduated Tax States ----------------
  {
    stateCode: "CA",
    stateName: "California",
    taxModel: "progressive",
    progressiveBracketsSingle: [
      { threshold: 0, rate: 0.01 },
      { threshold: 10412, rate: 0.02 },
      { threshold: 24684, rate: 0.04 },
      { threshold: 38959, rate: 0.06 },
      { threshold: 54081, rate: 0.08 },
      { threshold: 68350, rate: 0.093 },
      { threshold: 349137, rate: 0.103 },
      { threshold: 418961, rate: 0.113 },
      { threshold: 698271, rate: 0.123 },
      { threshold: 1000000, rate: 0.133 }, // 1% Mental Health Services Surtax over $1M
    ],
    progressiveBracketsJoint: [
      { threshold: 0, rate: 0.01 },
      { threshold: 20824, rate: 0.02 },
      { threshold: 49368, rate: 0.04 },
      { threshold: 77918, rate: 0.06 },
      { threshold: 108162, rate: 0.08 },
      { threshold: 136700, rate: 0.093 },
      { threshold: 698274, rate: 0.103 },
      { threshold: 837922, rate: 0.113 },
      { threshold: 1396542, rate: 0.123 },
      { threshold: 1000000, rate: 0.133 },
    ],
    standardDeductionSingle: 5363,
    standardDeductionJoint: 10726,
    personalExemptionPerPerson: 144, // Nonrefundable tax credit
    stateFormName: "Form 540",
    hasLocalCityTaxes: false,
    notes: "California progressive brackets from 1% to 13.3%. Includes Renter's Credit ($60 single / $120 joint for AGI < $50k).",
  },
  {
    stateCode: "NY",
    stateName: "New York",
    taxModel: "progressive",
    progressiveBracketsSingle: [
      { threshold: 0, rate: 0.04 },
      { threshold: 8500, rate: 0.045 },
      { threshold: 11700, rate: 0.0525 },
      { threshold: 13900, rate: 0.0585 },
      { threshold: 80650, rate: 0.0625 },
      { threshold: 215400, rate: 0.0685 },
      { threshold: 1077550, rate: 0.0965 },
      { threshold: 5000000, rate: 0.103 },
      { threshold: 25000000, rate: 0.109 },
    ],
    progressiveBracketsJoint: [
      { threshold: 0, rate: 0.04 },
      { threshold: 17150, rate: 0.045 },
      { threshold: 23600, rate: 0.0525 },
      { threshold: 27900, rate: 0.0585 },
      { threshold: 161550, rate: 0.0625 },
      { threshold: 323200, rate: 0.0685 },
      { threshold: 2155350, rate: 0.0965 },
      { threshold: 5000000, rate: 0.103 },
      { threshold: 25000000, rate: 0.109 },
    ],
    standardDeductionSingle: 8000,
    standardDeductionJoint: 16050,
    personalExemptionPerPerson: 0,
    stateFormName: "Form IT-201",
    hasLocalCityTaxes: true,
    notes: "New York progressive tax rates (4.0% - 10.9%). NYC residents pay additional 3.078% - 3.876% NYC resident personal income tax.",
  },
  {
    stateCode: "NJ",
    stateName: "New Jersey",
    taxModel: "progressive",
    progressiveBracketsSingle: [
      { threshold: 0, rate: 0.014 },
      { threshold: 20000, rate: 0.0175 },
      { threshold: 35000, rate: 0.035 },
      { threshold: 40000, rate: 0.05525 },
      { threshold: 75000, rate: 0.0637 },
      { threshold: 500000, rate: 0.0897 },
      { threshold: 1000000, rate: 0.1075 },
    ],
    progressiveBracketsJoint: [
      { threshold: 0, rate: 0.014 },
      { threshold: 20000, rate: 0.0175 },
      { threshold: 50000, rate: 0.0245 },
      { threshold: 70000, rate: 0.035 },
      { threshold: 80000, rate: 0.05525 },
      { threshold: 150000, rate: 0.0637 },
      { threshold: 500000, rate: 0.0897 },
      { threshold: 1000000, rate: 0.1075 },
    ],
    standardDeductionSingle: 1000,
    standardDeductionJoint: 2000,
    personalExemptionPerPerson: 1000,
    stateFormName: "Form NJ-1040",
    hasLocalCityTaxes: false,
    notes: "New Jersey graduated rates up to 10.75%. Generous property tax deduction up to $15,000.",
  },
  {
    stateCode: "MA",
    stateName: "Massachusetts",
    taxModel: "progressive",
    progressiveBracketsSingle: [
      { threshold: 0, rate: 0.05 },
      { threshold: 1000000, rate: 0.09 }, // 4% Surtax on income over $1M (Fair Share Amendment)
    ],
    progressiveBracketsJoint: [
      { threshold: 0, rate: 0.05 },
      { threshold: 1000000, rate: 0.09 },
    ],
    standardDeductionSingle: 4400,
    standardDeductionJoint: 8800,
    personalExemptionPerPerson: 1000,
    stateFormName: "Form 1",
    hasLocalCityTaxes: false,
    notes: "Massachusetts flat 5.0% base rate + 4.0% constitutional surtax on income exceeding $1,000,000.",
  },
  {
    stateCode: "VA",
    stateName: "Virginia",
    taxModel: "progressive",
    progressiveBracketsSingle: [
      { threshold: 0, rate: 0.02 },
      { threshold: 3000, rate: 0.03 },
      { threshold: 5000, rate: 0.05 },
      { threshold: 17000, rate: 0.0575 },
    ],
    progressiveBracketsJoint: [
      { threshold: 0, rate: 0.02 },
      { threshold: 3000, rate: 0.03 },
      { threshold: 5000, rate: 0.05 },
      { threshold: 17000, rate: 0.0575 },
    ],
    standardDeductionSingle: 8500,
    standardDeductionJoint: 17000,
    personalExemptionPerPerson: 930,
    stateFormName: "Form 760",
    hasLocalCityTaxes: false,
    notes: "Virginia top tax bracket of 5.75% applies to taxable income over $17,000.",
  },
  {
    stateCode: "OH",
    stateName: "Ohio",
    taxModel: "progressive",
    progressiveBracketsSingle: [
      { threshold: 0, rate: 0.0 },
      { threshold: 26050, rate: 0.0275 },
      { threshold: 100000, rate: 0.035 },
    ],
    progressiveBracketsJoint: [
      { threshold: 0, rate: 0.0 },
      { threshold: 26050, rate: 0.0275 },
      { threshold: 100000, rate: 0.035 },
    ],
    standardDeductionSingle: 0,
    standardDeductionJoint: 0,
    personalExemptionPerPerson: 2400,
    stateFormName: "Form IT 1040",
    hasLocalCityTaxes: true,
    notes: "Ohio state top rate 3.50%. Generous Ohio Business Investor Deduction (BID) excludes first $250k of Schedule C income. Municipal (RITA/CCA) income taxes apply.",
  },
  {
    stateCode: "MD",
    stateName: "Maryland",
    taxModel: "progressive",
    progressiveBracketsSingle: [
      { threshold: 0, rate: 0.02 },
      { threshold: 1000, rate: 0.03 },
      { threshold: 2000, rate: 0.04 },
      { threshold: 3000, rate: 0.0475 },
      { threshold: 100000, rate: 0.05 },
      { threshold: 125000, rate: 0.0525 },
      { threshold: 150000, rate: 0.055 },
      { threshold: 250000, rate: 0.0575 },
    ],
    progressiveBracketsJoint: [
      { threshold: 0, rate: 0.02 },
      { threshold: 1000, rate: 0.03 },
      { threshold: 2000, rate: 0.04 },
      { threshold: 3000, rate: 0.0475 },
      { threshold: 150000, rate: 0.05 },
      { threshold: 175000, rate: 0.0525 },
      { threshold: 225000, rate: 0.055 },
      { threshold: 300000, rate: 0.0575 },
    ],
    standardDeductionSingle: 2550,
    standardDeductionJoint: 5150,
    personalExemptionPerPerson: 3200,
    stateFormName: "Form 502",
    hasLocalCityTaxes: true,
    notes: "Maryland state rate 2.0% - 5.75% plus mandatory county income tax (2.25% to 3.20%).",
  },
  {
    stateCode: "CT",
    stateName: "Connecticut",
    taxModel: "progressive",
    progressiveBracketsSingle: [
      { threshold: 0, rate: 0.02 },
      { threshold: 10000, rate: 0.045 },
      { threshold: 50000, rate: 0.055 },
      { threshold: 100000, rate: 0.06 },
      { threshold: 200000, rate: 0.065 },
      { threshold: 250000, rate: 0.069 },
      { threshold: 500000, rate: 0.0699 },
    ],
    progressiveBracketsJoint: [
      { threshold: 0, rate: 0.02 },
      { threshold: 20000, rate: 0.045 },
      { threshold: 100000, rate: 0.055 },
      { threshold: 200000, rate: 0.06 },
      { threshold: 400000, rate: 0.065 },
      { threshold: 500000, rate: 0.069 },
      { threshold: 1000000, rate: 0.0699 },
    ],
    standardDeductionSingle: 15000,
    standardDeductionJoint: 24000,
    personalExemptionPerPerson: 0,
    stateFormName: "Form CT-1040",
    hasLocalCityTaxes: false,
    notes: "Connecticut progressive tax rates 2.0% to 6.99% with standard deduction phaseout on high incomes.",
  },
  {
    stateCode: "MN",
    stateName: "Minnesota",
    taxModel: "progressive",
    progressiveBracketsSingle: [
      { threshold: 0, rate: 0.0535 },
      { threshold: 30070, rate: 0.068 },
      { threshold: 98760, rate: 0.0785 },
      { threshold: 183340, rate: 0.0985 },
    ],
    progressiveBracketsJoint: [
      { threshold: 0, rate: 0.0535 },
      { threshold: 43950, rate: 0.068 },
      { threshold: 174610, rate: 0.0785 },
      { threshold: 304970, rate: 0.0985 },
    ],
    standardDeductionSingle: 14575,
    standardDeductionJoint: 29150,
    personalExemptionPerPerson: 4950,
    stateFormName: "Form M1",
    hasLocalCityTaxes: false,
    notes: "Minnesota top bracket of 9.85% applies to taxable income over $183k single / $304k joint.",
  },
  {
    stateCode: "OR",
    stateName: "Oregon",
    taxModel: "progressive",
    progressiveBracketsSingle: [
      { threshold: 0, rate: 0.0475 },
      { threshold: 4050, rate: 0.0675 },
      { threshold: 10200, rate: 0.0875 },
      { threshold: 125000, rate: 0.099 },
    ],
    progressiveBracketsJoint: [
      { threshold: 0, rate: 0.0475 },
      { threshold: 8100, rate: 0.0675 },
      { threshold: 20400, rate: 0.0875 },
      { threshold: 250000, rate: 0.099 },
    ],
    standardDeductionSingle: 2745,
    standardDeductionJoint: 5495,
    personalExemptionPerPerson: 236,
    stateFormName: "Form OR-40",
    hasLocalCityTaxes: true,
    notes: "Oregon top rate is 9.9%. Allows deduction of up to $7,800 of federal taxes paid.",
  },
  {
    stateCode: "DC",
    stateName: "District of Columbia",
    taxModel: "progressive",
    progressiveBracketsSingle: [
      { threshold: 0, rate: 0.04 },
      { threshold: 10000, rate: 0.06 },
      { threshold: 40000, rate: 0.065 },
      { threshold: 60000, rate: 0.085 },
      { threshold: 250000, rate: 0.0925 },
      { threshold: 500000, rate: 0.0975 },
      { threshold: 1000000, rate: 0.1075 },
    ],
    progressiveBracketsJoint: [
      { threshold: 0, rate: 0.04 },
      { threshold: 10000, rate: 0.06 },
      { threshold: 40000, rate: 0.065 },
      { threshold: 60000, rate: 0.085 },
      { threshold: 250000, rate: 0.0925 },
      { threshold: 500000, rate: 0.0975 },
      { threshold: 1000000, rate: 0.1075 },
    ],
    standardDeductionSingle: 14600,
    standardDeductionJoint: 29200,
    personalExemptionPerPerson: 0,
    stateFormName: "Form D-40",
    hasLocalCityTaxes: false,
    notes: "DC progressive rates from 4.0% to 10.75% for income over $1,000,000.",
  },
];

// Helper to look up state definition
export function getStateRuleDefinition(stateCode: string): StateTaxRuleDefinition {
  const code = (stateCode || "TX").toUpperCase();
  const match = ALL_US_STATES.find((s) => s.stateCode === code);
  if (match) return match;

  // Default fallback for any other state code: standard 4.5% estimate
  return {
    stateCode: code,
    stateName: code,
    taxModel: "flat",
    flatRatePercent: 4.5,
    standardDeductionSingle: 10000,
    standardDeductionJoint: 20000,
    personalExemptionPerPerson: 1000,
    stateFormName: `Form ${code}-1040`,
    hasLocalCityTaxes: false,
    notes: `State tax rules for ${code}.`,
  };
}

// ----------------------------------------------------
// Comprehensive State Tax Calculation Engine
// ----------------------------------------------------
export function calculateStateTaxReturn(
  stateReturn: StateTaxReturn,
  federalAGI: number,
  taxpayer: TaxpayerInfo
): StateCalculationResult {
  const rule = getStateRuleDefinition(stateReturn.stateCode);
  const isJoint = taxpayer.filingStatus === "married_joint";
  const explanation: string[] = [];

  explanation.push(`Starting with Federal Adjusted Gross Income (AGI): $${federalAGI.toLocaleString()}`);

  // Step 1: Apportionment based on residency status
  let stateStartingAGI = federalAGI;
  if (stateReturn.residencyStatus === "part_year_resident" || stateReturn.residencyStatus === "non_resident") {
    const allocPercent = Math.max(0, Math.min(100, stateReturn.residencyPercentage || 100));
    stateStartingAGI = (federalAGI * allocPercent) / 100;
    explanation.push(
      `Apportioned ${allocPercent}% for ${stateReturn.residencyStatus.replace(/_/g, " ")}: $${stateStartingAGI.toLocaleString()}`
    );
  }

  // Step 2: State Additions
  const stateAdditions =
    (stateReturn.outOfStateMuniBondInterest || 0) + (stateReturn.otherStateAdditions || 0);
  if (stateAdditions > 0) {
    explanation.push(`Added state additions (muni bond interest / add-backs): +$${stateAdditions.toLocaleString()}`);
  }

  // Step 3: State Subtractions
  const stateSubtractions =
    (stateReturn.usTreasuryBondInterest || 0) +
    (stateReturn.stateCollege529Deduction || 0) +
    (stateReturn.statePensionRetirementExclusion || 0) +
    (stateReturn.socialSecurityStateExemption || 0) +
    (stateReturn.otherStateSubtractions || 0);
  if (stateSubtractions > 0) {
    explanation.push(
      `Deducted state subtractions (US Treasury interest / 529 / pension exclusion): -$${stateSubtractions.toLocaleString()}`
    );
  }

  // Step 4: State AGI
  const stateAGI = Math.max(0, stateStartingAGI + stateAdditions - stateSubtractions);

  // Step 5: State Standard Deduction & Exemptions
  const stateDeduction = isJoint
    ? rule.standardDeductionJoint
    : rule.standardDeductionSingle;
  
  const dependentCount = taxpayer.dependents?.length || 0;
  const exemptionPersons = (isJoint ? 2 : 1) + dependentCount;
  const stateExemptions = rule.personalExemptionPerPerson * exemptionPersons;

  explanation.push(
    `State Standard Deduction: $${stateDeduction.toLocaleString()} + Personal Exemptions (${exemptionPersons} persons): $${stateExemptions.toLocaleString()}`
  );

  // Step 6: State Taxable Income
  const stateTaxableIncome = Math.max(0, stateAGI - stateDeduction - stateExemptions);

  // Step 7: Calculate Base State Income Tax
  let stateBaseTax = 0;

  if (rule.taxModel === "no_tax") {
    stateBaseTax = 0;
    explanation.push(`${rule.stateName} has no individual state income tax. State Tax: $0`);
  } else if (rule.taxModel === "flat") {
    const rate = (rule.flatRatePercent || 4.5) / 100;
    stateBaseTax = stateTaxableIncome * rate;
    explanation.push(
      `Applied ${rule.stateName} Flat Tax Rate of ${rule.flatRatePercent}% to taxable income: $${Math.round(stateBaseTax).toLocaleString()}`
    );
  } else if (rule.taxModel === "progressive") {
    const brackets = isJoint
      ? rule.progressiveBracketsJoint || rule.progressiveBracketsSingle || []
      : rule.progressiveBracketsSingle || [];

    let tax = 0;
    let remainingIncome = stateTaxableIncome;

    for (let i = 0; i < brackets.length; i++) {
      const current = brackets[i];
      const next = brackets[i + 1];
      const bracketFloor = current.threshold;
      const bracketCeiling = next ? next.threshold : Infinity;
      const bracketSize = bracketCeiling - bracketFloor;

      if (stateTaxableIncome > bracketFloor) {
        const taxableInBracket = Math.min(stateTaxableIncome - bracketFloor, bracketSize);
        tax += taxableInBracket * current.rate;
      }
    }
    stateBaseTax = tax;
    explanation.push(
      `Calculated progressive brackets for ${rule.stateName}: $${Math.round(stateBaseTax).toLocaleString()}`
    );
  }

  // Step 8: Local / City Income Taxes (e.g. NYC, Philadelphia, Detroit)
  let localCityTax = 0;
  if (stateReturn.hasLocalTax && stateReturn.localTaxRatePercent) {
    const localRate = (stateReturn.localTaxRatePercent || 0) / 100;
    localCityTax = stateTaxableIncome * localRate;
    explanation.push(
      `Added Local / City Tax (${stateReturn.localJurisdictionName || "City"} @ ${stateReturn.localTaxRatePercent}%): +$${Math.round(localCityTax).toLocaleString()}`
    );
  }

  // Step 9: State-Specific Credits
  let stateCreditsTotal = 0;
  if (stateReturn.stateSpecificCredits && stateReturn.stateSpecificCredits.length > 0) {
    stateCreditsTotal = stateReturn.stateSpecificCredits.reduce((acc, c) => acc + (c.amount || 0), 0);
    explanation.push(`Subtracted state tax credits: -$${stateCreditsTotal.toLocaleString()}`);
  }

  // Final Net State Tax Liability
  const stateTaxAfterCredits = Math.max(0, stateBaseTax + localCityTax - stateCreditsTotal);

  // Step 10: Total State Withholding and Estimated Payments
  const totalStateWithholdingAndPayments =
    (stateReturn.stateTaxWithheldW2s || 0) +
    (stateReturn.stateTaxWithheld1099s || 0) +
    (stateReturn.stateEstimatedPaymentsPaid || 0);

  explanation.push(`Total State Withholding & Estimated Tax Payments: $${totalStateWithholdingAndPayments.toLocaleString()}`);

  const stateRefund = Math.max(0, totalStateWithholdingAndPayments - stateTaxAfterCredits);
  const stateAmountOwed = Math.max(0, stateTaxAfterCredits - totalStateWithholdingAndPayments);

  if (stateRefund > 0) {
    explanation.push(`Final State Settlement: OVERPAID — State Refund of $${Math.round(stateRefund).toLocaleString()}`);
  } else {
    explanation.push(`Final State Settlement: Balance Due of $${Math.round(stateAmountOwed).toLocaleString()}`);
  }

  return {
    stateCode: rule.stateCode,
    stateName: rule.stateName,
    formName: rule.stateFormName,
    taxModel: rule.taxModel,
    federalAGI,
    stateAdditions,
    stateSubtractions,
    stateAGI: Math.round(stateAGI),
    stateDeduction: Math.round(stateDeduction),
    stateExemptions: Math.round(stateExemptions),
    stateTaxableIncome: Math.round(stateTaxableIncome),
    stateBaseTax: Math.round(stateBaseTax),
    localCityTax: Math.round(localCityTax),
    stateCreditsTotal: Math.round(stateCreditsTotal),
    stateTaxAfterCredits: Math.round(stateTaxAfterCredits),
    totalStateWithholdingAndPayments: Math.round(totalStateWithholdingAndPayments),
    stateRefund: Math.round(stateRefund),
    stateAmountOwed: Math.round(stateAmountOwed),
    calculationExplanation: explanation,
  };
}

export const STATE_TAX_DEFINITIONS = ALL_US_STATES;

export function getStateTaxRule(stateCode: string): StateTaxRuleDefinition {
  const found = ALL_US_STATES.find((s) => s.stateCode.toUpperCase() === stateCode.toUpperCase());
  if (found) return found;
  // Default to California if state not explicitly found
  return ALL_US_STATES.find((s) => s.stateCode === "CA") || ALL_US_STATES[0];
}

