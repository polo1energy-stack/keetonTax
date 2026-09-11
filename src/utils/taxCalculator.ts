import {
  FilingStatus,
  ScheduleCCategory,
  TaxCalculationResult,
  TaxReturnState,
} from "../types/tax";
import { calculateStateTaxReturn } from "./stateTaxEngine";

export const SCHEDULE_C_LINE_METADATA: Record<
  ScheduleCCategory,
  { line: string; label: string; deductibleRatio: number }
> = {
  advertising: { line: "Line 8", label: "Advertising", deductibleRatio: 1.0 },
  car_truck: { line: "Line 9", label: "Car and truck expenses (67¢/mi or actual)", deductibleRatio: 1.0 },
  commissions: { line: "Line 10", label: "Commissions and fees", deductibleRatio: 1.0 },
  contract_labor: { line: "Line 11", label: "Contract labor (1099-NEC paid)", deductibleRatio: 1.0 },
  depletion: { line: "Line 12", label: "Depletion", deductibleRatio: 1.0 },
  depreciation: { line: "Line 13", label: "Depreciation & Sec. 179 expense deduction", deductibleRatio: 1.0 },
  employee_benefits: { line: "Line 14", label: "Employee benefit programs", deductibleRatio: 1.0 },
  insurance: { line: "Line 15", label: "Insurance (other than health)", deductibleRatio: 1.0 },
  mortgage_interest: { line: "Line 16a", label: "Mortgage interest (business real property)", deductibleRatio: 1.0 },
  other_interest: { line: "Line 16b", label: "Other interest (credit card / loan)", deductibleRatio: 1.0 },
  legal_professional: { line: "Line 17", label: "Legal and professional services", deductibleRatio: 1.0 },
  office_expense: { line: "Line 18", label: "Office expense", deductibleRatio: 1.0 },
  pension_profit_sharing: { line: "Line 19", label: "Pension and profit-sharing plans", deductibleRatio: 1.0 },
  rent_vehicles_equipment: { line: "Line 20a", label: "Rent/lease: Vehicles, machinery, equipment", deductibleRatio: 1.0 },
  rent_other_property: { line: "Line 20b", label: "Rent/lease: Other business property", deductibleRatio: 1.0 },
  repairs_maintenance: { line: "Line 21", label: "Repairs and maintenance", deductibleRatio: 1.0 },
  supplies: { line: "Line 22", label: "Supplies (used & consumed)", deductibleRatio: 1.0 },
  taxes_licenses: { line: "Line 23", label: "Taxes and licenses (state/local/biz)", deductibleRatio: 1.0 },
  travel: { line: "Line 24a", label: "Travel (lodging/airfare/transit)", deductibleRatio: 1.0 },
  deductible_meals: { line: "Line 24b", label: "Deductible business meals (IRC § 274(n) 50% rule)", deductibleRatio: 0.5 },
  utilities: { line: "Line 25", label: "Utilities (internet, phone, electricity)", deductibleRatio: 1.0 },
  software_subscriptions: { line: "Line 27a", label: "Other expenses: Software & cloud subscriptions", deductibleRatio: 1.0 },
  merchant_fees: { line: "Line 27a", label: "Other expenses: Merchant & payment processing fees", deductibleRatio: 1.0 },
  other_expenses: { line: "Line 27a", label: "Other miscellaneous allowable business expenses", deductibleRatio: 1.0 },
  non_deductible: { line: "N/A", label: "Non-deductible personal expense", deductibleRatio: 0.0 },
};

// Standard Deduction Formula with Age 65+ and Blindness additions
export function getStandardDeduction(state: TaxReturnState): number {
  const is2023 = state.taxYear === 2023;
  const { filingStatus, isOver65, isBlind, spouseIsOver65, spouseIsBlind } = state.taxpayer;
  
  let base = is2023 ? 13850 : 14600;
  let extraPerFlag = is2023 ? 1850 : 1950;

  switch (filingStatus) {
    case "single":
      base = is2023 ? 13850 : 14600;
      extraPerFlag = is2023 ? 1850 : 1950;
      break;
    case "married_joint":
    case "qualifying_surviving_spouse":
      base = is2023 ? 27700 : 29200;
      extraPerFlag = is2023 ? 1500 : 1550;
      break;
    case "head_of_household":
      base = is2023 ? 20800 : 21900;
      extraPerFlag = is2023 ? 1850 : 1950;
      break;
    case "married_separate":
      base = is2023 ? 13850 : 14600;
      extraPerFlag = is2023 ? 1500 : 1550;
      break;
  }

  let extraFlags = 0;
  if (isOver65) extraFlags++;
  if (isBlind) extraFlags++;
  if (filingStatus === "married_joint") {
    if (spouseIsOver65) extraFlags++;
    if (spouseIsBlind) extraFlags++;
  }

  return base + extraFlags * extraPerFlag;
}

// Progressive Federal Income Tax Brackets
interface TaxBracket {
  limit: number;
  rate: number;
}

const BRACKETS_2024: Record<FilingStatus, TaxBracket[]> = {
  single: [
    { limit: 11600, rate: 0.10 },
    { limit: 47150, rate: 0.12 },
    { limit: 100525, rate: 0.22 },
    { limit: 191950, rate: 0.24 },
    { limit: 243725, rate: 0.32 },
    { limit: 609350, rate: 0.35 },
    { limit: Infinity, rate: 0.37 },
  ],
  married_joint: [
    { limit: 23200, rate: 0.10 },
    { limit: 94300, rate: 0.12 },
    { limit: 201050, rate: 0.22 },
    { limit: 383900, rate: 0.24 },
    { limit: 487450, rate: 0.32 },
    { limit: 731200, rate: 0.35 },
    { limit: Infinity, rate: 0.37 },
  ],
  qualifying_surviving_spouse: [
    { limit: 23200, rate: 0.10 },
    { limit: 94300, rate: 0.12 },
    { limit: 201050, rate: 0.22 },
    { limit: 383900, rate: 0.24 },
    { limit: 487450, rate: 0.32 },
    { limit: 731200, rate: 0.35 },
    { limit: Infinity, rate: 0.37 },
  ],
  head_of_household: [
    { limit: 16550, rate: 0.10 },
    { limit: 63100, rate: 0.12 },
    { limit: 100500, rate: 0.22 },
    { limit: 191950, rate: 0.24 },
    { limit: 243700, rate: 0.32 },
    { limit: 609350, rate: 0.35 },
    { limit: Infinity, rate: 0.37 },
  ],
  married_separate: [
    { limit: 11600, rate: 0.10 },
    { limit: 47150, rate: 0.12 },
    { limit: 100525, rate: 0.22 },
    { limit: 191950, rate: 0.24 },
    { limit: 243725, rate: 0.32 },
    { limit: 365600, rate: 0.35 },
    { limit: Infinity, rate: 0.37 },
  ],
};

const BRACKETS_2023: Record<FilingStatus, TaxBracket[]> = {
  single: [
    { limit: 11000, rate: 0.10 },
    { limit: 44725, rate: 0.12 },
    { limit: 95375, rate: 0.22 },
    { limit: 182100, rate: 0.24 },
    { limit: 231250, rate: 0.32 },
    { limit: 578125, rate: 0.35 },
    { limit: Infinity, rate: 0.37 },
  ],
  married_joint: [
    { limit: 22000, rate: 0.10 },
    { limit: 89450, rate: 0.12 },
    { limit: 190750, rate: 0.22 },
    { limit: 364200, rate: 0.24 },
    { limit: 462500, rate: 0.32 },
    { limit: 693750, rate: 0.35 },
    { limit: Infinity, rate: 0.37 },
  ],
  qualifying_surviving_spouse: [
    { limit: 22000, rate: 0.10 },
    { limit: 89450, rate: 0.12 },
    { limit: 190750, rate: 0.22 },
    { limit: 364200, rate: 0.24 },
    { limit: 462500, rate: 0.32 },
    { limit: 693750, rate: 0.35 },
    { limit: Infinity, rate: 0.37 },
  ],
  head_of_household: [
    { limit: 15700, rate: 0.10 },
    { limit: 59850, rate: 0.12 },
    { limit: 95350, rate: 0.22 },
    { limit: 182100, rate: 0.24 },
    { limit: 231250, rate: 0.32 },
    { limit: 578100, rate: 0.35 },
    { limit: Infinity, rate: 0.37 },
  ],
  married_separate: [
    { limit: 11000, rate: 0.10 },
    { limit: 44725, rate: 0.12 },
    { limit: 95375, rate: 0.22 },
    { limit: 182100, rate: 0.24 },
    { limit: 231250, rate: 0.32 },
    { limit: 346875, rate: 0.35 },
    { limit: Infinity, rate: 0.37 },
  ],
};

export function calculateIncomeTax(
  taxableIncome: number,
  filingStatus: FilingStatus,
  taxYear = 2024
): { tax: number; marginalRate: number } {
  if (taxableIncome <= 0) {
    return { tax: 0, marginalRate: 0.10 };
  }

  const bracketTable = taxYear === 2023 ? BRACKETS_2023 : BRACKETS_2024;
  const brackets = bracketTable[filingStatus] || bracketTable.single;
  let tax = 0;
  let previousLimit = 0;
  let marginalRate = 0.10;

  for (const bracket of brackets) {
    if (taxableIncome > bracket.limit) {
      tax += (bracket.limit - previousLimit) * bracket.rate;
      previousLimit = bracket.limit;
    } else {
      tax += (taxableIncome - previousLimit) * bracket.rate;
      marginalRate = bracket.rate;
      break;
    }
  }

  return { tax: Math.round(tax), marginalRate };
}

/**
 * THE KEETON TAXFLOW: Master Dual-Segment & State Tax Calculation Engine
 */
export function calculateTaxReturn(state: TaxReturnState): TaxCalculationResult {
  const taxYear = state.taxYear || 2024;
  const is2023 = taxYear === 2023;

  // 1. W-2 Personal Wages & Withholding
  const w2WagesTotal = (state.w2s || []).reduce((acc, w) => acc + (Number(w.wages) || 0), 0);
  const w2FederalTaxWithheld = (state.w2s || []).reduce(
    (acc, w) => acc + (Number(w.federalTaxWithheld) || 0),
    0
  );
  const w2SsWagesTotal = (state.w2s || []).reduce(
    (acc, w) => acc + (Number(w.socialSecurityWages) || 0),
    0
  );

  // 1099-NEC Non-employee Compensation (Business)
  const form1099TotalComp = (state.form1099NECs || []).reduce(
    (acc, f) => acc + (Number(f.nonemployeeCompensation) || 0),
    0
  );
  const form1099FederalTaxWithheld = (state.form1099NECs || []).reduce(
    (acc, f) => acc + (Number(f.federalTaxWithheld) || 0),
    0
  );

  // 2. Schedule C Calculations & Expense Ledger
  const lineBreakdown: { [line: string]: { label: string; amount: number; count: number } } = {};

  // Aggregate credit card transactions
  let totalCreditCardDeductions = 0;
  (state.business?.creditCardTransactions || []).forEach((tx) => {
    if (tx.isDeductible && tx.category !== "non_deductible") {
      const meta = SCHEDULE_C_LINE_METADATA[tx.category] || {
        line: "Line 27a",
        label: "Other expenses",
        deductibleRatio: 1.0,
      };
      const deductibleAmt =
        Number(tx.amount || 0) * ((Number(tx.businessPercent) || 0) / 100) * meta.deductibleRatio;
      totalCreditCardDeductions += deductibleAmt;

      if (!lineBreakdown[meta.line]) {
        lineBreakdown[meta.line] = { label: meta.label, amount: 0, count: 0 };
      }
      lineBreakdown[meta.line].amount += deductibleAmt;
      lineBreakdown[meta.line].count += 1;
    }
  });

  // Aggregate manual additional business expenses
  let totalManualExpenses = 0;
  if (state.business?.manualAdditionalExpenses) {
    Object.entries(state.business.manualAdditionalExpenses).forEach(([catKey, amount]) => {
      const cat = catKey as ScheduleCCategory;
      const meta = SCHEDULE_C_LINE_METADATA[cat];
      const val = Number(amount) || 0;
      if (meta && val > 0 && cat !== "non_deductible") {
        const deductibleAmt = val * meta.deductibleRatio;
        totalManualExpenses += deductibleAmt;

        if (!lineBreakdown[meta.line]) {
          lineBreakdown[meta.line] = { label: meta.label, amount: 0, count: 0 };
        }
        lineBreakdown[meta.line].amount += deductibleAmt;
        lineBreakdown[meta.line].count += 1;
      }
    });
  }

  // Home office deduction (simplified: $5 per sq ft up to 300 sq ft = $1,500 max)
  let homeOfficeDeduction = 0;
  if (state.business?.homeOfficeSquareFeet && state.business.homeOfficeSquareFeet > 0) {
    if (state.business.homeOfficeUseSimplified) {
      homeOfficeDeduction = Math.min(300, Number(state.business.homeOfficeSquareFeet)) * 5;
    } else {
      homeOfficeDeduction = Math.min(1500, Number(state.business.homeOfficeSquareFeet)) * 5;
    }
    lineBreakdown["Line 30"] = {
      label: "Expenses for business use of your home",
      amount: homeOfficeDeduction,
      count: 1,
    };
  }

  // Vehicle & Mileage deduction (Standard Mileage Rate: 67 cents/mile in 2024, 65.5 cents in 2023)
  let vehicleDeduction = 0;
  if (state.business?.vehicle) {
    const v = state.business.vehicle;
    if (v.calculationMethod === "standard_mileage" && v.businessMilesDriven > 0) {
      const mileageRate = is2023 ? 0.655 : 0.67;
      vehicleDeduction = Math.round(v.businessMilesDriven * mileageRate + (Number(v.parkingAndTolls) || 0));
    } else if (v.calculationMethod === "actual_expenses") {
      const totalMiles = Math.max(1, v.totalMilesDrivenYear || v.businessMilesDriven);
      const bizRatio = Math.min(1, Math.max(0, v.businessMilesDriven / totalMiles));
      vehicleDeduction = Math.round(
        (Number(v.actualGasRepairsInsurance) || 0) * bizRatio + (Number(v.parkingAndTolls) || 0)
      );
    }
    if (vehicleDeduction > 0) {
      lineBreakdown["Line 9"] = {
        label: "Car and truck expenses (Vehicle Log)",
        amount: vehicleDeduction,
        count: 1,
      };
    }
  }

  const scheduleCTotalExpenses = Math.round(
    totalCreditCardDeductions + totalManualExpenses + homeOfficeDeduction + vehicleDeduction
  );

  // Business Gross Revenue
  const businessGross = (Number(state.business?.grossReceipts) || 0) + form1099TotalComp;
  const businessGrossIncome = Math.max(
    0,
    businessGross -
      (Number(state.business?.returnsAndAllowances) || 0) -
      (Number(state.business?.costOfGoodsSold) || 0) +
      (Number(state.business?.otherIncome) || 0)
  );

  const scheduleCNetProfit = businessGrossIncome - scheduleCTotalExpenses;

  // 3. Personal Other Income Items
  const personalInc = state.personalIncome || {
    taxableInterest: 0,
    taxExemptInterest: 0,
    ordinaryDividends: 0,
    qualifiedDividends: 0,
    stockTransactions: [],
    retirementDistributions: [],
    unemployment: { payerState: "", unemploymentCompensation: 0, federalTaxWithheld: 0, stateTaxWithheld: 0, stateOrLocalTaxRefunds: 0 },
    socialSecurity: { grossSocialSecurityBenefits: 0, federalTaxWithheld: 0 },
    otherSchedule1Income: 0,
  };

  const taxableInterest = Number(personalInc.taxableInterest) || 0;
  const ordinaryDividends = Number(personalInc.ordinaryDividends) || 0;
  const qualifiedDividends = Number(personalInc.qualifiedDividends) || 0;
  
  // Calculate capital gains/losses from stock & crypto transactions
  let netCapitalGainsFromTransactions = 0;
  if (personalInc.stockTransactions && personalInc.stockTransactions.length > 0) {
    netCapitalGainsFromTransactions = personalInc.stockTransactions.reduce(
      (sum, tx) => sum + (Number(tx.gainOrLoss) || 0),
      0
    );
  }
  // Max capital loss deduction is $3,000 ($1,500 MFS) per year
  const maxLoss = state.taxpayer?.filingStatus === "married_separate" ? -1500 : -3000;
  const capitalGains = Math.max(maxLoss, netCapitalGainsFromTransactions);

  // Retirement distributions taxable
  let retirementTaxable = 0;
  if (personalInc.retirementDistributions) {
    retirementTaxable = personalInc.retirementDistributions.reduce(
      (sum, r) => sum + (r.isDirectRollover ? 0 : Number(r.taxableAmount) || 0),
      0
    );
  }

  // Unemployment compensation
  const unemploymentTaxable = Number(personalInc.unemployment?.unemploymentCompensation) || 0;

  // Social Security Taxable (Provisional income test)
  const ssGross = Number(personalInc.socialSecurity?.grossSocialSecurityBenefits) || 0;
  let ssTaxable = 0;
  if (ssGross > 0) {
    const provisionalThreshold = state.taxpayer.filingStatus === "married_joint" ? 32000 : 25000;
    const provisionalIncome =
      w2WagesTotal +
      scheduleCNetProfit +
      taxableInterest +
      ordinaryDividends +
      capitalGains +
      ssGross * 0.5;
    if (provisionalIncome > provisionalThreshold) {
      ssTaxable = Math.round(Math.min(ssGross * 0.85, (provisionalIncome - provisionalThreshold) * 0.5));
    }
  }

  const otherSchedule1IncomeTotal =
    (Number(personalInc.otherSchedule1Income) || 0) + unemploymentTaxable;

  const totalSchedule1Income = scheduleCNetProfit + otherSchedule1IncomeTotal;

  // Form 1040 Line 9: Total Income
  const totalIncome =
    w2WagesTotal +
    taxableInterest +
    ordinaryDividends +
    capitalGains +
    retirementTaxable +
    ssTaxable +
    totalSchedule1Income;

  // 4. Self-Employment Tax (Schedule SE)
  const ssWageCap = is2023 ? 160200 : 168600;
  let selfEmploymentTax = 0;
  let socialSecuritySEPortion = 0;
  let medicareSEPortion = 0;

  if (scheduleCNetProfit >= 400) {
    const netEarningsSE = scheduleCNetProfit * 0.9235; // 92.35% of net profit
    const remainingSSWageBase = Math.max(0, ssWageCap - w2SsWagesTotal);
    const ssSubjectEarnings = Math.min(netEarningsSE, remainingSSWageBase);

    socialSecuritySEPortion = ssSubjectEarnings * 0.124; // 12.4% OASDI
    medicareSEPortion = netEarningsSE * 0.029; // 2.9% HI

    selfEmploymentTax = Math.round(socialSecuritySEPortion + medicareSEPortion);
  }

  // 5. Adjustments to Income (Schedule 1 Part II)
  const seTaxDeduction = Math.round(selfEmploymentTax * 0.5);
  const personalAdj = state.personalAdjustments || {
    educatorExpenses: 0,
    hsaDeduction: 0,
    studentLoanInterest: 0,
    iraDeduction: 0,
    alimonyPaidPre2019: 0,
  };

  const educatorExpenses = Math.min(300, Number(personalAdj.educatorExpenses) || 0);
  const hsaDeduction = Number(personalAdj.hsaDeduction) || 0;
  const seHealthInsurance = Number(state.business?.selfEmployedHealthInsurance) || 0;
  const sepRetirement = Number(state.business?.sepSimpleSolo401k) || 0;
  const studentLoanInterest = Math.min(2500, Number(personalAdj.studentLoanInterest) || 0);
  const iraDeduction = Number(personalAdj.iraDeduction) || 0;
  const alimonyPaid = Number(personalAdj.alimonyPaidPre2019) || 0;

  const totalAdjustments =
    seTaxDeduction +
    educatorExpenses +
    hsaDeduction +
    seHealthInsurance +
    sepRetirement +
    studentLoanInterest +
    iraDeduction +
    alimonyPaid;

  // Form 1040 Line 11: Adjusted Gross Income (AGI)
  const agi = Math.max(0, totalIncome - totalAdjustments);

  // 6. Deductions: Standard vs Itemized (Schedule A)
  const standardDeduction = getStandardDeduction(state);

  const saltCap = state.taxpayer.filingStatus === "married_separate" ? 5000 : 10000;
  const rawSalt =
    (Number(state.itemized?.stateAndLocalIncomeTaxes) || 0) +
    (Number(state.itemized?.stateAndLocalRealEstateTaxes) || 0) +
    (Number(state.itemized?.stateAndLocalSalesTaxes) || 0);
  const allowedSalt = Math.min(saltCap, rawSalt);

  const medicalFloor = agi * 0.075;
  const allowedMedical = Math.max(
    0,
    (Number(state.itemized?.medicalDentalExpenses) || 0) - medicalFloor
  );

  const itemizedDeductionTotal = Math.round(
    allowedMedical +
      allowedSalt +
      (Number(state.itemized?.mortgageInterest) || 0) +
      (Number(state.itemized?.charitableCashContributions) || 0) +
      (Number(state.itemized?.charitableNonCashContributions) || 0) +
      (Number(state.itemized?.casualtyTheftLosses) || 0)
  );

  let deductionTypeUsed: "standard" | "itemized" = "standard";
  let effectiveDeduction = standardDeduction;

  if (state.useItemizedDeduction || itemizedDeductionTotal > standardDeduction) {
    deductionTypeUsed = "itemized";
    effectiveDeduction = itemizedDeductionTotal;
  }

  // 7. Qualified Business Income Deduction (QBI / Section 199A)
  let qbiDeduction = 0;
  if (scheduleCNetProfit > 0) {
    const qualifiedBusinessIncome = Math.max(
      0,
      scheduleCNetProfit - seTaxDeduction - seHealthInsurance - sepRetirement
    );
    const potentialQbi = qualifiedBusinessIncome * 0.20;
    const taxableBeforeQbi = Math.max(0, agi - effectiveDeduction);
    const netCapGain = Math.max(0, capitalGains + qualifiedDividends);
    const taxableIncomeCap = Math.max(0, (taxableBeforeQbi - netCapGain) * 0.20);
    qbiDeduction = Math.round(Math.min(potentialQbi, taxableIncomeCap));
  }

  // Line 14: Total deductions
  const totalDeductions = effectiveDeduction + qbiDeduction;

  // Line 15: Taxable Income
  const taxableIncome = Math.max(0, agi - totalDeductions);

  // Line 16: Base Income Tax
  const { tax: baseIncomeTax, marginalRate: marginalTaxRate } = calculateIncomeTax(
    taxableIncome,
    state.taxpayer.filingStatus,
    taxYear
  );

  // 8. Additional Taxes: NIIT (Form 8960) & Additional Medicare Tax (Form 8959)
  const niitThreshold =
    state.taxpayer.filingStatus === "married_joint"
      ? 250000
      : state.taxpayer.filingStatus === "married_separate"
      ? 125000
      : 200000;

  const netInvestmentIncome = Math.max(0, taxableInterest + ordinaryDividends + Math.max(0, capitalGains));
  let netInvestmentIncomeTax = 0;
  if (agi > niitThreshold && netInvestmentIncome > 0) {
    const excessMAGI = agi - niitThreshold;
    netInvestmentIncomeTax = Math.round(Math.min(netInvestmentIncome, excessMAGI) * 0.038);
  }

  let additionalMedicareTax = 0;
  const netEarnedForMedicare = w2WagesTotal + (scheduleCNetProfit >= 400 ? scheduleCNetProfit * 0.9235 : 0);
  if (netEarnedForMedicare > niitThreshold) {
    additionalMedicareTax = Math.round((netEarnedForMedicare - niitThreshold) * 0.009);
  }

  // 9. Personal Tax Credits Calculations
  const qualifyingChildrenCount = (state.taxpayer?.dependents || []).filter(
    (d) => d.isChildTaxCredit
  ).length;
  const otherDependentsCount = (state.taxpayer?.dependents || []).filter(
    (d) => d.isOtherDependentCredit && !d.isChildTaxCredit
  ).length;

  let childTaxCredit = qualifyingChildrenCount * 2000;
  let otherDependentCredit = otherDependentsCount * 500;

  // Phaseout: $50 reduction per $1,000 MAGI over $200k single / $400k married
  const ctcPhaseoutThreshold =
    state.taxpayer.filingStatus === "married_joint" ? 400000 : 200000;
  if (agi > ctcPhaseoutThreshold) {
    const excessThousands = Math.ceil((agi - ctcPhaseoutThreshold) / 1000);
    const phaseoutReduction = excessThousands * 50;
    const totalPotentialCredits = childTaxCredit + otherDependentCredit;
    const remainingCredits = Math.max(0, totalPotentialCredits - phaseoutReduction);

    if (childTaxCredit + otherDependentCredit > 0) {
      const ratio = childTaxCredit / (childTaxCredit + otherDependentCredit);
      childTaxCredit = Math.round(remainingCredits * ratio);
      otherDependentCredit = Math.round(remainingCredits * (1 - ratio));
    }
  }

  // Child & Dependent Care Credit (Form 2441)
  let childCareCredit = 0;
  const pCredits = state.personalCredits || {
    childCareTotalExpensePaid: 0,
    educationCreditType: "none",
    qualifiedTuitionAndBooks: 0,
    eligibleStudentCount: 0,
    solarElectricPropertyCosts: 0,
    solarWaterHeatingCosts: 0,
    batteryStorageTechnologyCosts: 0,
    heatPumpOrHeatPumpWaterHeater: 0,
    newEvPurchased: false,
    cleanVehicleCreditAmount: 0,
    retirementContributionForSaversCredit: 0,
    foreignTaxesPaidOnInvestments: 0,
  };

  if (pCredits.childCareTotalExpensePaid > 0 && (qualifyingChildrenCount > 0 || otherDependentsCount > 0)) {
    const expenseLimit = qualifyingChildrenCount > 1 ? 6000 : 3000;
    const allowedExpenses = Math.min(expenseLimit, pCredits.childCareTotalExpensePaid);
    // Rate ranges from 20% to 35% based on AGI
    let careRate = 0.35;
    if (agi > 43000) careRate = 0.20;
    else if (agi > 15000) careRate = 0.35 - Math.floor((agi - 15000) / 2000) * 0.01;
    childCareCredit = Math.round(allowedExpenses * careRate);
  }

  // Education Credits (Form 8863 - AOTC vs LLC)
  let educationCredit = 0;
  if (pCredits.educationCreditType === "aotc" && pCredits.qualifiedTuitionAndBooks > 0) {
    const students = Math.max(1, pCredits.eligibleStudentCount || 1);
    const costPerStudent = pCredits.qualifiedTuitionAndBooks / students;
    const aotcPerStudent = Math.min(2000, costPerStudent) + Math.min(500, Math.max(0, costPerStudent - 2000) * 0.25);
    educationCredit = Math.round(aotcPerStudent * students);
  } else if (pCredits.educationCreditType === "llc" && pCredits.qualifiedTuitionAndBooks > 0) {
    educationCredit = Math.round(Math.min(10000, pCredits.qualifiedTuitionAndBooks) * 0.20);
  }

  // Residential Clean Energy Credit (Form 5695 - 30% solar/battery + up to $2k heat pumps)
  const cleanEnergyTotal =
    (pCredits.solarElectricPropertyCosts || 0) +
    (pCredits.solarWaterHeatingCosts || 0) +
    (pCredits.batteryStorageTechnologyCosts || 0);
  const cleanEnergyCredit = Math.round(cleanEnergyTotal * 0.30 + Math.min(2000, (pCredits.heatPumpOrHeatPumpWaterHeater || 0) * 0.30));

  // Clean Vehicle EV Credit (Form 8936)
  const cleanVehicleCredit = pCredits.newEvPurchased ? Math.min(7500, pCredits.cleanVehicleCreditAmount || 7500) : 0;

  // Saver's Credit (Form 8880)
  let saversCredit = 0;
  if (pCredits.retirementContributionForSaversCredit > 0) {
    const eligibleContrib = Math.min(2000, pCredits.retirementContributionForSaversCredit);
    let saverRate = 0;
    if (state.taxpayer.filingStatus === "married_joint") {
      if (agi <= 46000) saverRate = 0.50;
      else if (agi <= 50000) saverRate = 0.20;
      else if (agi <= 76500) saverRate = 0.10;
    } else {
      if (agi <= 23000) saverRate = 0.50;
      else if (agi <= 25000) saverRate = 0.20;
      else if (agi <= 38250) saverRate = 0.10;
    }
    saversCredit = Math.round(eligibleContrib * saverRate);
  }

  // Total Non-Refundable Credits (capped at Base Income Tax)
  const totalPotentialNonRefundable =
    childTaxCredit +
    otherDependentCredit +
    childCareCredit +
    educationCredit +
    cleanEnergyCredit +
    cleanVehicleCredit +
    saversCredit;

  const totalNonRefundableCredits = Math.min(baseIncomeTax, totalPotentialNonRefundable);

  // Line 24: Total Federal Tax
  const totalTax =
    Math.max(0, baseIncomeTax - totalNonRefundableCredits) +
    selfEmploymentTax +
    netInvestmentIncomeTax +
    additionalMedicareTax;

  const effectiveTaxRate = totalIncome > 0 ? (totalTax / totalIncome) * 100 : 0;

  // 10. Payments & Refundable Credits
  const totalTaxWithheld = w2FederalTaxWithheld + form1099FederalTaxWithheld;
  const estimatedTaxPaymentsTotal =
    (Number(state.payments?.estimatedFederalTaxesPaid) || 0) +
    (Number(state.payments?.priorYearOverpaymentApplied) || 0) +
    (Number(state.payments?.otherPayments) || 0);

  // Additional Child Tax Credit (refundable part under ACTC Form 8812)
  const maxRefundablePerChild = is2023 ? 1600 : 1700;
  const unusedCTC = Math.max(0, qualifyingChildrenCount * 2000 - childTaxCredit);
  const earnedIncomeForACTC = Math.max(0, w2WagesTotal + Math.max(0, scheduleCNetProfit));
  const additionalChildTaxCredit =
    earnedIncomeForACTC > 2500
      ? Math.round(
          Math.min(
            unusedCTC,
            (earnedIncomeForACTC - 2500) * 0.15,
            qualifyingChildrenCount * maxRefundablePerChild
          )
        )
      : 0;

  // Earned Income Tax Credit (EITC)
  let earnedIncomeCredit = 0;
  const isMFJ = state.taxpayer.filingStatus === "married_joint";
  const eitcEarned = Math.max(0, w2WagesTotal + Math.max(0, scheduleCNetProfit));
  const investmentLimit = is2023 ? 11000 : 11600;
  const investmentIncome = taxableInterest + ordinaryDividends + Math.max(0, capitalGains);

  if (investmentIncome <= investmentLimit && eitcEarned > 0) {
    if (qualifyingChildrenCount === 0) {
      const maxAgi = isMFJ ? (is2023 ? 24210 : 25511) : (is2023 ? 17640 : 18591);
      const maxCredit = is2023 ? 600 : 632;
      if (agi < maxAgi && eitcEarned < maxAgi) {
        earnedIncomeCredit = Math.min(maxCredit, Math.round(Math.min(eitcEarned, agi) * 0.0765));
      }
    } else if (qualifyingChildrenCount === 1) {
      const maxAgi = isMFJ ? (is2023 ? 53120 : 56004) : (is2023 ? 46560 : 49084);
      const maxCredit = is2023 ? 3995 : 4213;
      if (agi < maxAgi && eitcEarned < maxAgi) {
        earnedIncomeCredit = Math.min(maxCredit, Math.round(Math.min(eitcEarned, agi) * 0.34));
      }
    } else if (qualifyingChildrenCount === 2) {
      const maxAgi = isMFJ ? (is2023 ? 59478 : 62688) : (is2023 ? 52918 : 55768);
      const maxCredit = is2023 ? 6604 : 6960;
      if (agi < maxAgi && eitcEarned < maxAgi) {
        earnedIncomeCredit = Math.min(maxCredit, Math.round(Math.min(eitcEarned, agi) * 0.40));
      }
    } else {
      const maxAgi = isMFJ ? (is2023 ? 63398 : 66819) : (is2023 ? 56838 : 59899);
      const maxCredit = is2023 ? 7430 : 7830;
      if (agi < maxAgi && eitcEarned < maxAgi) {
        earnedIncomeCredit = Math.min(maxCredit, Math.round(Math.min(eitcEarned, agi) * 0.45));
      }
    }
  }

  // Line 33: Total Payments
  const totalPayments =
    totalTaxWithheld +
    estimatedTaxPaymentsTotal +
    additionalChildTaxCredit +
    earnedIncomeCredit;

  // Line 34 / 37: Refund or Amount Owed
  const refundAmount = totalPayments > totalTax ? totalPayments - totalTax : 0;
  const amountOwed = totalTax > totalPayments ? totalTax - totalPayments : 0;

  // 11. State Tax Calculation Integration
  const stateReturnObj = state.stateReturn || {
    stateCode: state.taxpayer?.state || "TX",
    residencyStatus: "full_year_resident",
    residencyPercentage: 100,
    outOfStateMuniBondInterest: 0,
    otherStateAdditions: 0,
    usTreasuryBondInterest: 0,
    stateCollege529Deduction: 0,
    statePensionRetirementExclusion: 0,
    socialSecurityStateExemption: 0,
    otherStateSubtractions: 0,
    stateSpecificCredits: [],
    hasLocalTax: false,
    stateTaxWithheldW2s: (state.w2s || []).reduce((acc, w) => acc + (Number(w.stateTaxWithheld) || 0), 0),
    stateTaxWithheld1099s: 0,
    stateEstimatedPaymentsPaid: 0,
  };

  const stateResult = calculateStateTaxReturn(stateReturnObj, agi, state.taxpayer);

  return {
    w2WagesTotal,
    taxableInterest,
    ordinaryDividends,
    qualifiedDividends,
    capitalGains,
    scheduleCNetProfit,
    scheduleCTotalExpenses,
    totalCreditCardDeductions: Math.round(totalCreditCardDeductions),
    vehicleDeduction,
    homeOfficeDeduction,
    otherSchedule1IncomeTotal,
    totalSchedule1Income,
    totalIncome,
    seTaxDeduction,
    totalAdjustments,
    agi,
    standardDeduction,
    itemizedDeductionTotal,
    effectiveDeduction,
    deductionTypeUsed,
    qbiDeduction,
    totalDeductions,
    taxableIncome,
    baseIncomeTax,
    marginalTaxRate,
    effectiveTaxRate: Number(effectiveTaxRate.toFixed(1)),
    selfEmploymentTax,
    socialSecuritySEPortion: Math.round(socialSecuritySEPortion),
    medicareSEPortion: Math.round(medicareSEPortion),
    childTaxCredit,
    otherDependentCredit,
    childCareCredit,
    educationCredit,
    cleanEnergyCredit,
    cleanVehicleCredit,
    saversCredit,
    totalNonRefundableCredits,
    netInvestmentIncomeTax,
    additionalMedicareTax,
    totalTax,
    w2FederalTaxWithheld,
    form1099FederalTaxWithheld,
    totalTaxWithheld,
    estimatedTaxPaymentsTotal,
    earnedIncomeCredit,
    additionalChildTaxCredit,
    totalPayments,
    refundAmount,
    amountOwed,
    stateResult,
    scheduleCLineBreakdown: lineBreakdown,
  };
}

export function formatCurrency(amount: number | undefined | null): string {
  if (amount === undefined || amount === null || isNaN(amount)) return "$0";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}
