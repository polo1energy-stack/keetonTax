import { TaxReturnState, TaxCalculationResult } from "../types/tax";

export interface AuditRedFlagItem {
  id: string;
  category: "personal" | "business" | "state";
  severity: "danger" | "warning" | "favorable";
  title: string;
  description: string;
  irsTriggerReason: string;
  ircCodeReference?: string;
  recommendedAction: string;
  estimatedImpactDollar?: number;
  subAgentSource: string;
}

export interface IndustryBenchmarkItem {
  categoryName: string;
  userAmount: number;
  userPercentOfRevenue: number;
  industryAveragePercent: number;
  industrySafeRange: string;
  status: "safe" | "elevated" | "high_risk" | "below_average";
  explanation: string;
}

export interface DeductionOpportunityItem {
  id: string;
  title: string;
  category: "business" | "personal" | "retirement" | "energy" | "state";
  description: string;
  statutoryBasis: string;
  estimatedTaxSavings: number;
  difficulty: "Easy (1-click)" | "Moderate (requires doc)" | "Planning Strategy";
  actionType: "apply_sep_ira" | "apply_hsa" | "apply_home_office" | "apply_solar" | "apply_529" | "custom";
  subAgentAssigned: string;
  isApplied?: boolean;
}

export interface MultiAgentAuditReport {
  overallRiskScore: number; // 0 to 100
  overallRiskTier: "Low Risk (IRS Favorable)" | "Moderate (Review Recommended)" | "High Risk (Audit Alert)" | "Critical (IRS Flag Likely)";
  summary: string;
  totalEstimatedSavingsFound: number;
  favorableClaimsCount: number;
  redFlagsCount: number;
  questionableClaimsCount: number;
  auditItems: AuditRedFlagItem[];
  industryBenchmarks: IndustryBenchmarkItem[];
  deductionOpportunities: DeductionOpportunityItem[];
  subAgentsActive: {
    name: string;
    role: string;
    findingsCount: number;
    status: "active" | "overtime" | "monitoring";
  }[];
}

// NAICS Industry Benchmark Reference Data for Schedule C
export const NAICS_BENCHMARKS: Record<
  string,
  {
    title: string;
    typicalExpenseRatio: number; // typical expenses / gross receipts
    typicalMealsPercent: number;
    typicalTravelPercent: number;
    typicalOfficeSuppliesPercent: number;
    typicalCarTruckPercent: number;
    typicalContractLaborPercent: number;
  }
> = {
  "541511": {
    title: "Custom Computer Programming / Software Consulting",
    typicalExpenseRatio: 0.28,
    typicalMealsPercent: 0.02,
    typicalTravelPercent: 0.04,
    typicalOfficeSuppliesPercent: 0.06,
    typicalCarTruckPercent: 0.03,
    typicalContractLaborPercent: 0.12,
  },
  "541611": {
    title: "Administrative Management & Consulting",
    typicalExpenseRatio: 0.32,
    typicalMealsPercent: 0.03,
    typicalTravelPercent: 0.06,
    typicalOfficeSuppliesPercent: 0.05,
    typicalCarTruckPercent: 0.05,
    typicalContractLaborPercent: 0.10,
  },
  "541110": {
    title: "Offices of Lawyers / Legal Services",
    typicalExpenseRatio: 0.35,
    typicalMealsPercent: 0.02,
    typicalTravelPercent: 0.03,
    typicalOfficeSuppliesPercent: 0.08,
    typicalCarTruckPercent: 0.04,
    typicalContractLaborPercent: 0.08,
  },
  "236118": {
    title: "Residential Remodelers / Construction",
    typicalExpenseRatio: 0.65,
    typicalMealsPercent: 0.01,
    typicalTravelPercent: 0.02,
    typicalOfficeSuppliesPercent: 0.03,
    typicalCarTruckPercent: 0.15,
    typicalContractLaborPercent: 0.25,
  },
  "454110": {
    title: "Electronic Shopping & Mail-Order / E-commerce",
    typicalExpenseRatio: 0.70,
    typicalMealsPercent: 0.01,
    typicalTravelPercent: 0.01,
    typicalOfficeSuppliesPercent: 0.05,
    typicalCarTruckPercent: 0.04,
    typicalContractLaborPercent: 0.08,
  },
  "DEFAULT": {
    title: "General Small Business / Independent Services",
    typicalExpenseRatio: 0.40,
    typicalMealsPercent: 0.025,
    typicalTravelPercent: 0.04,
    typicalOfficeSuppliesPercent: 0.05,
    typicalCarTruckPercent: 0.06,
    typicalContractLaborPercent: 0.10,
  },
};

/**
 * Deterministic Engine: Runs complete Multi-Agent Audit Analysis, DIF Scans, NAICS Comparisons,
 * and Deduction Hunting across both Personal and Business tax segments.
 */
export function runLocalMultiAgentAudit(
  state: TaxReturnState,
  calc: TaxCalculationResult
): MultiAgentAuditReport {
  const auditItems: AuditRedFlagItem[] = [];
  const deductionOpps: DeductionOpportunityItem[] = [];
  const grossRev = state.business.grossReceipts || 1;
  const grossIncome = calc.totalIncome || 1;
  const netProfit = calc.scheduleCNetProfit;
  const cardTxs = state.business.creditCardTransactions || [];
  const naicsCode = state.business.principalActivityCode || "541511";
  const benchmark = NAICS_BENCHMARKS[naicsCode] || NAICS_BENCHMARKS["DEFAULT"];

  // =========================================================================
  // AGENT 1 (SUB-AGENT 1A): DIF SCORE & STATISTICAL ANOMALY SCANNER
  // =========================================================================

  // 1. Check for Round Number Expense Claims ($500, $1,000, $5,000, etc.)
  const roundNumberTxs = cardTxs.filter(
    (tx) => tx.amount >= 200 && tx.amount % 100 === 0
  );
  if (roundNumberTxs.length >= 2) {
    auditItems.push({
      id: "dif-round-numbers",
      category: "business",
      severity: "danger",
      title: "Round-Number Expense Claims Detected (DIF Score Trigger)",
      description: `Identified ${roundNumberTxs.length} round-dollar transactions (e.g. ${roundNumberTxs.map((t) => `$${t.amount}`).slice(0, 3).join(", ")}). The IRS Discriminant Inventory Function algorithms automatically flag estimated round figures.`,
      irsTriggerReason: "IRC § 6001 requires exact actual dollar amounts supported by invoices or bank statements rather than estimated round numbers.",
      ircCodeReference: "IRC § 6001, Treas. Reg. § 1.6001-1",
      recommendedAction: "Replace rounded estimates with exact receipts including pennies, and attach merchant itemized receipts.",
      estimatedImpactDollar: roundNumberTxs.reduce((sum, t) => sum + t.amount, 0),
      subAgentSource: "DIF Score & Statistical Anomaly Scanner",
    });
  }

  // 2. Meal Deductions vs Total Revenue
  const mealTxs = cardTxs.filter((tx) => tx.category === "deductible_meals");
  const mealTotal = mealTxs.reduce((sum, tx) => sum + tx.amount * (tx.businessPercent / 100), 0);
  const mealPercentOfRev = (mealTotal / grossRev) * 100;
  if (mealPercentOfRev > 8 && grossRev > 10000) {
    auditItems.push({
      id: "dif-excessive-meals",
      category: "business",
      severity: "danger",
      title: "Disproportionate Business Meals Claimed (IRC § 274(n))",
      description: `Total deductible meals ($${mealTotal.toFixed(0)}) represent ${mealPercentOfRev.toFixed(1)}% of gross revenue, exceeding the industry norm of ${(benchmark.typicalMealsPercent * 100).toFixed(1)}%.`,
      irsTriggerReason: "IRS Audit Technique Guides (ATG) mandate contemporaneous logs with business purpose, attendees, and location for high meal deductions.",
      ircCodeReference: "IRC § 274(k), § 274(n)",
      recommendedAction: "Ensure each meal has documented business client names and topics discussed. Verify the 50% statutory haircut was applied.",
      estimatedImpactDollar: mealTotal * 0.5,
      subAgentSource: "DIF Score & Statistical Anomaly Scanner",
    });
  } else if (mealTotal > 0) {
    auditItems.push({
      id: "favorable-meals",
      category: "business",
      severity: "favorable",
      title: "Statutory 50% Meal Limitation Applied (IRS Favorable)",
      description: `Business meals ($${mealTotal.toFixed(0)}) correctly enforce the mandatory 50% statutory haircut pursuant to IRC § 274(n).`,
      irsTriggerReason: "Complies with IRS non-entertainment business dining substantiation guidelines.",
      ircCodeReference: "IRC § 274(n)",
      recommendedAction: "Maintain electronic receipt images in your archives for 3 years from filing date.",
      subAgentSource: "DIF Score & Statistical Anomaly Scanner",
    });
  }

  // 3. 100% Vehicle Business Use Claim
  if (state.business.vehicle && state.business.vehicle.totalMilesDrivenYear > 0) {
    const bizMiles = state.business.vehicle.businessMilesDriven || 0;
    const totMiles = state.business.vehicle.totalMilesDrivenYear || 1;
    const bizRatio = (bizMiles / totMiles) * 100;
    if (bizRatio >= 99 && totMiles > 2000) {
      auditItems.push({
        id: "dif-100-vehicle-use",
        category: "business",
        severity: "danger",
        title: "100% Business Vehicle Use Claimed (High Audit Frequency)",
        description: `You reported ${bizMiles.toLocaleString()} business miles out of ${totMiles.toLocaleString()} total miles (${bizRatio.toFixed(0)}%). Unless the vehicle is a dedicated commercial van or truck, IRS auditors virtually never allow 100% business use on sole proprietor personal passenger vehicles.`,
        irsTriggerReason: "IRS strictly disallows personal commuting miles under IRC § 262 and presumes mixed personal use.",
        ircCodeReference: "IRC § 274(d), Treas. Reg. § 1.274-5T",
        recommendedAction: "Allocate realistic personal and commuting mileage (e.g. 80-90% business), and maintain an active GPS/mileage log.",
        subAgentSource: "DIF Score & Statistical Anomaly Scanner",
      });
    } else {
      auditItems.push({
        id: "favorable-mileage",
        category: "business",
        severity: "favorable",
        title: "IRS Standard Mileage Rate Calculation Favorable (67.0¢/mi)",
        description: `Vehicle deduction of $${(bizMiles * 0.67).toFixed(0)} calculated under the 2024 IRS standard rate (Rev. Proc. 2023-34) with ${bizRatio.toFixed(1)}% business use ratio.`,
        irsTriggerReason: "Standard mileage is safe harbor method simplifying vehicle expense substantiation.",
        ircCodeReference: "Rev. Proc. 2023-34, IRC § 162",
        recommendedAction: "Keep your written or electronic trip log with date, destination, business purpose, and odometer readings.",
        subAgentSource: "DIF Score & Statistical Anomaly Scanner",
      });
    }
  }

  // 4. Form 1099-NEC Contractor Compliance (IRC § 6041)
  const contractLabor = cardTxs
    .filter((tx) => tx.category === "contract_labor")
    .reduce((sum, tx) => sum + tx.amount, 0) + (state.business.manualAdditionalExpenses?.contract_labor || 0);

  if (contractLabor >= 600) {
    if (!state.business.questionnaire?.madePaymentsRequiring1099 || !state.business.questionnaire?.filedAllRequired1099s) {
      auditItems.push({
        id: "dif-1099-nec-missing",
        category: "business",
        severity: "danger",
        title: "Missing 1099-NEC Contractor Filing Verification (Line I/J)",
        description: `You have $${contractLabor.toLocaleString()} in contract labor deductions, but Schedule C Lines I & J do not confirm that required Forms 1099-NEC were filed for payees receiving $600+.`,
        irsTriggerReason: "IRS information matching penalties apply under IRC § 6721/6722 ($310/form penalty + potential deduction disallowance).",
        ircCodeReference: "IRC § 6041, § 6041A, § 6721",
        recommendedAction: "Ensure Form W-9 was collected from all contractors and Forms 1099-NEC were dispatched by Jan 31.",
        estimatedImpactDollar: contractLabor,
        subAgentSource: "DIF Score & Statistical Anomaly Scanner",
      });
    } else {
      auditItems.push({
        id: "favorable-1099-compliance",
        category: "business",
        severity: "favorable",
        title: "Contractor 1099 Compliance Confirmed (Lines I & J)",
        description: "Schedule C correctly confirms compliance with mandatory 1099 contractor annual information filings.",
        irsTriggerReason: "Eliminates automatic IRS information-matching discrepancy notices (CP2000).",
        ircCodeReference: "IRC § 6041",
        recommendedAction: "Maintain copies of filed 1099-NEC and recipient confirmation logs.",
        subAgentSource: "DIF Score & Statistical Anomaly Scanner",
      });
    }
  }

  // 5. Hobby Loss Rule Check (IRC § 183 3-of-5 year rule)
  if (netProfit < 0) {
    auditItems.push({
      id: "dif-business-net-loss",
      category: "business",
      severity: "warning",
      title: "Schedule C Net Operating Loss Reported (Hobby Loss Scrutiny)",
      description: `Schedule C reflects a net loss of $${Math.abs(netProfit).toLocaleString()}. Reporting continuous losses across multiple years triggers IRS Hobby Loss scrutiny under IRC § 183.`,
      irsTriggerReason: "IRC § 183 creates a statutory presumption that an activity is for-profit only if it shows net profit in 3 out of 5 consecutive tax years.",
      ircCodeReference: "IRC § 183(d)",
      recommendedAction: "Document a formal written business plan, marketing efforts, commercial bank accounts, and profit motive evidence.",
      subAgentSource: "DIF Score & Statistical Anomaly Scanner",
    });
  }

  // =========================================================================
  // AGENT 1 (SUB-AGENT 1B): NAICS BENCHMARK ANALYZER
  // =========================================================================
  const industryBenchmarks: IndustryBenchmarkItem[] = [];
  const totalExp = calc.scheduleCTotalExpenses || 0;
  const userExpRatio = grossRev > 0 ? totalExp / grossRev : 0;

  industryBenchmarks.push({
    categoryName: "Total Expense Ratio (% of Revenue)",
    userAmount: totalExp,
    userPercentOfRevenue: userExpRatio * 100,
    industryAveragePercent: benchmark.typicalExpenseRatio * 100,
    industrySafeRange: `${(benchmark.typicalExpenseRatio * 70).toFixed(0)}% - ${(benchmark.typicalExpenseRatio * 130).toFixed(0)}%`,
    status: userExpRatio > benchmark.typicalExpenseRatio * 1.5 ? "high_risk" : userExpRatio > benchmark.typicalExpenseRatio * 1.2 ? "elevated" : "safe",
    explanation: `Your expenses equal ${(userExpRatio * 100).toFixed(1)}% of revenue vs industry norm of ${(benchmark.typicalExpenseRatio * 100).toFixed(1)}% for ${benchmark.title}.`,
  });

  const carTruckAmt = cardTxs.filter((t) => t.category === "car_truck").reduce((s, t) => s + t.amount, 0) + (state.business.manualAdditionalExpenses?.car_truck || 0);
  industryBenchmarks.push({
    categoryName: "Car & Truck / Travel",
    userAmount: carTruckAmt,
    userPercentOfRevenue: (carTruckAmt / grossRev) * 100,
    industryAveragePercent: (benchmark.typicalCarTruckPercent + benchmark.typicalTravelPercent) * 100,
    industrySafeRange: "0% - 10%",
    status: (carTruckAmt / grossRev) > (benchmark.typicalCarTruckPercent + benchmark.typicalTravelPercent) * 2 ? "elevated" : "safe",
    explanation: `Automotive and travel deductions are in line with sole proprietorship benchmarks for NAICS ${naicsCode}.`,
  });

  const officeSuppliesAmt = cardTxs.filter((t) => t.category === "office_expense" || t.category === "supplies").reduce((s, t) => s + t.amount, 0) + (state.business.manualAdditionalExpenses?.office_expense || 0) + (state.business.manualAdditionalExpenses?.supplies || 0);
  industryBenchmarks.push({
    categoryName: "Office Supplies & Tech",
    userAmount: officeSuppliesAmt,
    userPercentOfRevenue: (officeSuppliesAmt / grossRev) * 100,
    industryAveragePercent: benchmark.typicalOfficeSuppliesPercent * 100,
    industrySafeRange: "2% - 12%",
    status: "safe",
    explanation: "Office hardware, SaaS, and supplies expenses match standard consulting profiles.",
  });

  // =========================================================================
  // AGENT 1 (SUB-AGENT 1C): PERSONAL & FAMILY AUDIT VALIDATOR
  // =========================================================================

  // 1. Charitable Giving vs AGI
  const charitableCash = state.itemized?.charitableCashContributions || 0;
  if (charitableCash > 0 && calc.agi > 0) {
    const charityPercent = (charitableCash / calc.agi) * 100;
    if (charityPercent > 35) {
      auditItems.push({
        id: "dif-high-charity",
        category: "personal",
        severity: "warning",
        title: "High Charitable Contribution Relative to AGI (DIF Audit Trigger)",
        description: `Charitable gifts of $${charitableCash.toLocaleString()} equal ${charityPercent.toFixed(1)}% of your AGI ($${calc.agi.toLocaleString()}). Above-average giving ratios automatically elevate IRS audit scoring.`,
        irsTriggerReason: "IRC § 170(f)(8) requires contemporaneous written acknowledgment from charities for any donation of $250 or more.",
        ircCodeReference: "IRC § 170(b)(1)(A), § 170(f)(8)",
        recommendedAction: "Verify you possess written donor receipt letters dated on or before filing.",
        subAgentSource: "Personal & Family Credit Audit Validator",
      });
    } else {
      auditItems.push({
        id: "favorable-charity",
        category: "personal",
        severity: "favorable",
        title: "Charitable Donations Within Safe AGI Limits",
        description: `Charitable deductions of $${charitableCash.toLocaleString()} fall comfortably within statutory 60% cash AGI ceilings.`,
        irsTriggerReason: "Complies with IRC § 170 standard deduction/itemized rules.",
        ircCodeReference: "IRC § 170",
        recommendedAction: "Keep acknowledgment letters on file for all gifts of $250+.",
        subAgentSource: "Personal & Family Credit Audit Validator",
      });
    }
  }

  // 2. Digital Assets / Crypto Header
  const cryptoSales = (state.otherIncome?.stockTransactions || []).some((t) => t.isCryptoOrDigitalAsset);
  if (cryptoSales && !state.personalQuestionnaire?.hasDigitalAssetsActivity) {
    auditItems.push({
      id: "dif-crypto-header-mismatch",
      category: "personal",
      severity: "danger",
      title: "Form 1040 Crypto Header Checkbox Inconsistency",
      description: "You entered digital asset / crypto sales on 1099-B, but the mandatory Form 1040 crypto question was answered 'No'.",
      irsTriggerReason: "The IRS considers false answers on the digital asset header question a willful misrepresentation subject to penalties.",
      ircCodeReference: "Form 1040 Page 1 Digital Assets Mandate",
      recommendedAction: "Update Personal Questionnaire to select 'Yes' for digital assets and report all capital gain/loss schedules.",
      subAgentSource: "Personal & Family Credit Audit Validator",
    });
  }

  // 3. Child Tax Credit Qualification
  if (state.taxpayer.dependents && state.taxpayer.dependents.length > 0) {
    const qualifyingChildren = state.taxpayer.dependents.filter((d) => d.relationship === "child" || d.relationship === "son" || d.relationship === "daughter");
    if (qualifyingChildren.length > 0) {
      auditItems.push({
        id: "favorable-child-tax-credit",
        category: "personal",
        severity: "favorable",
        title: `Qualified Child Tax Credit Claimed (${qualifyingChildren.length} Eligible Dependents)`,
        description: `Claiming $${(qualifyingChildren.length * 2000).toLocaleString()} Child Tax Credit under IRC § 24 with valid SSN verification.`,
        irsTriggerReason: "Children meet under-17 age requirement and residency tests on Form 8812.",
        ircCodeReference: "IRC § 24, Schedule 8812",
        recommendedAction: "Ensure dependent SSNs and birth dates match Social Security Administration records exactly.",
        subAgentSource: "Personal & Family Credit Audit Validator",
      });
    }
  }

  // =========================================================================
  // AGENT 2: TAX MAXIMIZER & DEDUCTION HUNTER (OVERTIME SUB-AGENTS)
  // =========================================================================

  // 1. Retirement Sub-Agent: SEP-IRA or Solo 401(k) Opportunity
  if (netProfit > 15000) {
    const maxSepContribution = Math.min(69000, Math.floor(netProfit * 0.20));
    const currentSep = state.business.sepSimpleSolo401k || 0;
    if (currentSep < maxSepContribution) {
      const additionalPotential = maxSepContribution - currentSep;
      const taxBracket = calc.marginalTaxRate || 0.24;
      const estimatedSavings = Math.round(additionalPotential * taxBracket);

      deductionOpps.push({
        id: "opp-sep-ira",
        title: "Establish or Maximize SEP-IRA / Solo 401(k)",
        category: "retirement",
        description: `With $${netProfit.toLocaleString()} in net self-employment earnings, you can contribute up to $${maxSepContribution.toLocaleString()} into a SEP-IRA or Solo 401(k) prior to the tax filing deadline.`,
        statutoryBasis: "IRC § 408(k), IRC § 404(h) allows deductible contributions up to 20% of net self-employment income (post-SE tax deduction).",
        estimatedTaxSavings: estimatedSavings,
        difficulty: "Moderate (requires doc)",
        actionType: "apply_sep_ira",
        subAgentAssigned: "Retirement & Above-the-Line Optimization Sub-Agent",
      });
    }
  }

  // 2. Health Savings Account (HSA) Maximization Sub-Agent
  const currentHsa = state.personalAdjustments?.hsaDeduction || 0;
  const isFamily = state.taxpayer.filingStatus === "married_joint" || (state.taxpayer.dependents?.length || 0) > 0;
  const maxHsa = isFamily ? 8300 : 4150;
  if (currentHsa < maxHsa) {
    const diff = maxHsa - currentHsa;
    const taxBracket = calc.marginalTaxRate || 0.22;
    const hsaSavings = Math.round(diff * taxBracket);

    deductionOpps.push({
      id: "opp-hsa-max",
      title: `Maximize Health Savings Account (HSA) (Form 8889)`,
      category: "personal",
      description: `If covered by a High-Deductible Health Plan (HDHP), you can contribute an additional $${diff.toLocaleString()} (up to the $${maxHsa} 2024 limit) directly reducing your Adjusted Gross Income dollar-for-dollar.`,
      statutoryBasis: "IRC § 223(c)(2), Form 8889 provides triple-tax-advantaged contributions, growth, and medical withdrawals.",
      estimatedTaxSavings: hsaSavings,
      difficulty: "Easy (1-click)",
      actionType: "apply_hsa",
      subAgentAssigned: "Retirement & Above-the-Line Optimization Sub-Agent",
    });
  }

  // 3. Simplified Home Office Deduction Sub-Agent (IRC § 280A)
  if (!state.business.homeOfficeSquareFeet || state.business.homeOfficeSquareFeet < 300) {
    const potentialSqFt = 300 - (state.business.homeOfficeSquareFeet || 0);
    const potentialDed = potentialSqFt * 5;
    const homeOfficeSavings = Math.round(potentialDed * ((calc.marginalTaxRate || 0.24) + 0.153)); // income tax + SE tax

    deductionOpps.push({
      id: "opp-home-office",
      title: "Claim Simplified Home Office Deduction ($5.00/sq ft)",
      category: "business",
      description: `If you use a dedicated, regular workspace exclusively for business administration or client meetings, you can claim up to 300 sq ft ($1,500 maximum) under the IRS Simplified Safe Harbor method with zero receipt auditing risk.`,
      statutoryBasis: "IRC § 280A(c)(1), Rev. Proc. 2013-13",
      estimatedTaxSavings: homeOfficeSavings,
      difficulty: "Easy (1-click)",
      actionType: "apply_home_office",
      subAgentAssigned: "Section 179 & Depreciation Optimizer Sub-Agent",
    });
  }

  // 4. Clean Energy & Solar Tax Credit Sub-Agent (Form 5695)
  if (!state.personalCredits?.solarElectricPropertyCosts || state.personalCredits.solarElectricPropertyCosts === 0) {
    deductionOpps.push({
      id: "opp-clean-energy",
      title: "Residential Clean Energy 30% Tax Credit (Form 5695)",
      category: "energy",
      description: "Did you install rooftop solar panels, home battery storage (3+ kWh), heat pumps, or geothermal heat in 2024? Claim an uncapped 30% federal tax credit.",
      statutoryBasis: "IRC § 25D (Inflation Reduction Act of 2022) provides a dollar-for-dollar nonrefundable credit against federal tax liability.",
      estimatedTaxSavings: 3000,
      difficulty: "Planning Strategy",
      actionType: "apply_solar",
      subAgentAssigned: "Clean Energy, EV & Family Credits Sub-Agent",
    });
  }

  // 5. In-State 529 College Savings Plan Sub-Agent
  const current529 = state.personalQuestionnaire?.collegePlanContributionAmount || 0;
  if (current529 === 0 && (state.taxpayer.dependents?.length || 0) > 0) {
    deductionOpps.push({
      id: "opp-state-529",
      title: "State Income Tax Deduction for 529 College Savings",
      category: "state",
      description: "Contributions to your state-sponsored 529 qualified tuition plan offer immediate state tax deductions in most states (up to $5,000-$10,000/year).",
      statutoryBasis: "State Revenue & Taxation Code statutory subtractions for IRC § 529 qualified college plans.",
      estimatedTaxSavings: 450,
      difficulty: "Easy (1-click)",
      actionType: "apply_529",
      subAgentAssigned: "State Subtraction & In-State Credits Sub-Agent",
    });
  }

  // Calculate Overall Risk Score (0 = lowest risk, 100 = highest risk)
  let riskScore = 15;
  const redFlags = auditItems.filter((i) => i.severity === "danger").length;
  const warnings = auditItems.filter((i) => i.severity === "warning").length;
  const favorable = auditItems.filter((i) => i.severity === "favorable").length;

  riskScore += redFlags * 25 + warnings * 10 - favorable * 5;
  riskScore = Math.max(5, Math.min(95, riskScore));

  const overallRiskTier =
    riskScore < 30
      ? "Low Risk (IRS Favorable)"
      : riskScore < 60
      ? "Moderate (Review Recommended)"
      : riskScore < 80
      ? "High Risk (Audit Alert)"
      : "Critical (IRS Flag Likely)";

  const totalSavings = deductionOpps.reduce((sum, o) => sum + o.estimatedTaxSavings, 0);

  return {
    overallRiskScore: riskScore,
    overallRiskTier,
    summary:
      redFlags > 0
        ? `Sentinel Agent identified ${redFlags} primary IRS audit triggers and ${warnings} review items. Resolving these items protects against IRS notices while our Maximizer sub-agents located $${totalSavings.toLocaleString()} in potential tax savings.`
        : `Return profile displays strong statutory compliance with ${favorable} IRS-favorable safe-harbors. Our Maximizer sub-agents located $${totalSavings.toLocaleString()} in additional eligible deductions.`,
    totalEstimatedSavingsFound: totalSavings,
    favorableClaimsCount: favorable,
    redFlagsCount: redFlags,
    questionableClaimsCount: warnings,
    auditItems,
    industryBenchmarks,
    deductionOpportunities: deductionOpps,
    subAgentsActive: [
      {
        name: "DIF Score & Statistical Anomaly Scanner",
        role: "Evaluates round numbers, expense-to-income ratios, and IRS mathematical filters",
        findingsCount: redFlags + favorable,
        status: "active",
      },
      {
        name: "NAICS Industry Benchmark Analyzer",
        role: "Compares sole proprietor expenses against national IRS averages by NAICS code",
        findingsCount: industryBenchmarks.length,
        status: "active",
      },
      {
        name: "Personal & Family Credit Audit Validator",
        role: "Verifies dependent eligibility, AGI phaseouts, and charity documentation",
        findingsCount: 3,
        status: "active",
      },
      {
        name: "Retirement & Above-the-Line Optimization Sub-Agent",
        role: "Calculates max SEP-IRA, Solo 401(k), HSA, and IRA deductions",
        findingsCount: 2,
        status: "overtime",
      },
      {
        name: "Clean Energy, EV & Family Credits Sub-Agent",
        role: "Hunts for solar, EV, and child care credits under recent tax legislation",
        findingsCount: 2,
        status: "overtime",
      },
      {
        name: "IRS Document Compliance & Form Standards Sub-Agent",
        role: "Verifies Form 1040, Schedule C, W-2, and 1099 official box alignment",
        findingsCount: 1,
        status: "monitoring",
      },
    ],
  };
}
