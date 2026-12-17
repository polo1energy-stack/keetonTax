export type FilingStatus =
  | "single"
  | "married_joint"
  | "married_separate"
  | "head_of_household"
  | "qualifying_surviving_spouse";

export type TaxSegment =
  | "personal"
  | "business"
  | "state"
  | "summary"
  | "ai_advisor"
  | "forms"
  | "documentation";

export type TaxWorkflowStep =
  // Segments
  | "personal"
  | "business"
  | "state_return"
  // Personal segment steps
  | "personal_profile"
  | "personal_questionnaire"
  | "personal_income"
  | "personal_deductions"
  | "personal_credits"
  // Business segment steps
  | "business_profile"
  | "business_revenue"
  | "business_expenses"
  | "business_home_vehicle"
  | "business_summary"
  // State segment steps
  | "state_selection"
  | "state_questionnaire"
  | "state_credits_local"
  | "state_calculation"
  // Master & Output steps
  | "summary"
  | "ai_advisor"
  | "form1040"
  | "documentation"
  | "cloud_sync"
  | "pipeline"
  // Legacy aliases for backward compatibility
  | "taxpayer"
  | "credit_cards"
  | "income";

export type StateCode = string;
export type OtherIncomeAdjustments = any;

export interface Dependent {
  id: string;
  firstName: string;
  lastName: string;
  ssn: string;
  relationship: string;
  dob: string;
  isChildTaxCredit: boolean;
  isOtherDependentCredit: boolean;
  monthsLivedWithTaxpayer: number;
}

export interface TaxpayerInfo {
  firstName: string;
  lastName: string;
  ssn: string;
  dob: string;
  occupation: string;
  phone: string;
  email: string;
  streetAddress: string;
  aptNumber: string;
  city: string;
  state: string;
  zipCode: string;
  isOver65: boolean;
  isBlind: boolean;
  canBeClaimedAsDependent: boolean;
  spouseFirstName: string;
  spouseLastName: string;
  spouseSsn: string;
  spouseDob: string;
  spouseOccupation: string;
  spouseIsOver65: boolean;
  spouseIsBlind: boolean;
  spouseCanBeClaimedAsDependent: boolean;
  filingStatus: FilingStatus;
  dependents: Dependent[];
  bankRoutingNumber: string;
  bankAccountNumber: string;
  bankAccountType: "checking" | "savings";
}

// ----------------------------------------------------
// Personal Taxes Questionnaire & Advanced Life Events
// ----------------------------------------------------
export interface PersonalQuestionnaire {
  // Digital Assets / Cryptocurrency (IRS Form 1040 Mandated Question)
  hasDigitalAssetsActivity: boolean; // Did you sell, exchange, send or acquire financial interest in digital asset/crypto?
  digitalAssetDetails?: string;

  // Foreign Accounts & Assets (FBAR / FinCEN 114 / Form 8938)
  hasForeignFinancialAccounts: boolean; // Over $10,000 aggregate in foreign bank/brokerage?
  foreignAccountCountry?: string;

  // Health Coverage (Form 1095-A / Premium Tax Credit)
  hadMarketplaceInsurance: boolean; // Form 1095-A received from HealthCare.gov or state exchange?
  form1095APremium?: number;
  form1095AAdvanceCredit?: number;

  // Life Events
  boughtOrSoldHome: boolean;
  homeSaleGain?: number;
  homeSaleExclusionEligible?: boolean; // Section 121 $250k/$500k exclusion
  contributedTo529CollegePlan: boolean;
  collegePlanContributionAmount?: number;
  experiencedFederallyDeclaredDisaster: boolean;
  disasterDeclarationNumber?: string;
  paidHigherEducationTuition: boolean;
  studentName?: string;
  tuitionPaidAmount?: number;
  hadAdoptionExpenses: boolean;
  adoptionExpenseAmount?: number;
  receivedChildCareBenefits: boolean; // W-2 Box 10
  childCareDependentCareCost?: number;
}

// ----------------------------------------------------
// Personal Income: W-2, 1099-INT, 1099-DIV, 1099-B, 1099-R, SSA, 1099-G
// ----------------------------------------------------
export interface W2Entry {
  id: string;
  employerName: string;
  employerEin: string;
  wages: number; // Box 1
  federalTaxWithheld: number; // Box 2
  socialSecurityWages: number; // Box 3
  socialSecurityTaxWithheld: number; // Box 4
  medicareWages: number; // Box 5
  medicareTaxWithheld: number; // Box 6
  box10DependentCareBenefits?: number; // Box 10
  box12Code?: string; // e.g. D (401k), W (HSA), AA (Roth 401k)
  box12Amount?: number;
  stateCode: string; // Box 15
  stateWages: number; // Box 16
  stateTaxWithheld: number; // Box 17
  localWages?: number; // Box 18
  localTaxWithheld?: number; // Box 19
  localityName?: string; // Box 20
}

export interface Form1099NEC {
  id: string;
  payerName: string;
  payerTin: string;
  nonemployeeCompensation: number; // Box 1
  federalTaxWithheld: number; // Box 4
  stateTaxWithheld?: number;
  stateCode?: string;
}

export interface Form1099BStockTransaction {
  id: string;
  description: string; // e.g. "100 shares AAPL" or "0.5 BTC"
  dateAcquired: string;
  dateSold: string;
  proceeds: number; // Gross sales price
  costBasis: number;
  isShortTerm: boolean; // Held <= 1 year vs Long Term (> 1 year)
  gainOrLoss: number; // proceeds - costBasis
  isCryptoOrDigitalAsset: boolean;
}

export interface Form1099RDistribution {
  id: string;
  payerName: string;
  grossDistribution: number; // Box 1
  taxableAmount: number; // Box 2a
  federalTaxWithheld: number; // Box 4
  stateTaxWithheld?: number;
  distributionCode: string; // Box 7 (e.g. 7 Normal, 1 Early, G Direct Rollover)
  isDirectRollover: boolean; // Non-taxable rollover
  isRothConversion: boolean;
}

export interface Form1099GUnemployment {
  payerState: string;
  unemploymentCompensation: number; // Box 1
  federalTaxWithheld: number; // Box 4
  stateTaxWithheld: number; // Box 11
  stateOrLocalTaxRefunds: number; // Box 2 (taxable only if itemized prior year)
}

export interface SSA1099SocialSecurity {
  grossSocialSecurityBenefits: number; // Box 5
  federalTaxWithheld: number; // Box 6
  taxableBenefitsCalculated?: number; // 0%, 50%, or 85% based on provisional income
}

export interface OtherPersonalIncome {
  taxableInterest: number; // Line 2b
  taxExemptInterest: number; // Line 2a (e.g. Municipal bonds)
  ordinaryDividends: number; // Line 3b
  qualifiedDividends: number; // Line 3a (Preferential 0/15/20% rates)
  stockTransactions: Form1099BStockTransaction[];
  retirementDistributions: Form1099RDistribution[];
  unemployment: Form1099GUnemployment;
  socialSecurity: SSA1099SocialSecurity;
  otherSchedule1Income: number; // Gambling winnings, jury duty, etc.
  gamblingLosses?: number; // Deductible on Schedule A up to winnings
}

// ----------------------------------------------------
// Personal Deductions & Adjustments
// ----------------------------------------------------
export interface PersonalAdjustments {
  educatorExpenses: number; // Up to $300 ($600 MFJ both teachers)
  hsaDeduction: number; // Form 8889 ($4,150 individual / $8,300 family + $1k 55+)
  studentLoanInterest: number; // Form 1098-E (Up to $2,500 with phaseout)
  iraDeduction: number; // Traditional IRA contribution deduction
  alimonyPaidPre2019: number; // Divorces finalized before 2019
  alimonyRecipientSsn?: string;
  alimonyAgreementDate?: string;
  movingExpensesMilitaryOnly?: number; // Active duty military only
}

export interface ItemizedDeductions {
  medicalDentalExpenses: number; // Only excess over 7.5% of AGI
  stateAndLocalIncomeTaxes: number; // SALT
  stateAndLocalRealEstateTaxes: number; // Property taxes
  stateAndLocalSalesTaxes: number; // Option to deduct sales instead of income
  useSalesTaxInsteadOfIncomeTax: boolean;
  mortgageInterest: number; // Form 1098 (Debt up to $750k post-2017)
  mortgageInsurancePremiums: number;
  charitableCashContributions: number; // Up to 60% of AGI
  charitableNonCashContributions: number; // Form 8283 (clothing, goods, vehicles)
  casualtyTheftLosses: number; // Federally declared disaster areas only
}

// ----------------------------------------------------
// Personal Tax Credits
// ----------------------------------------------------
export interface PersonalTaxCredits {
  // Child & Dependent Care Credit (Form 2441)
  childCareCaregiverName?: string;
  childCareCaregiverEinOrSsn?: string;
  childCareTotalExpensePaid: number; // Max $3,000 (1 child) or $6,000 (2+ children)
  
  // Education Credits (Form 8863)
  educationCreditType: "none" | "aotc" | "llc"; // American Opportunity ($2,500) vs Lifetime Learning ($2,000)
  qualifiedTuitionAndBooks: number;
  eligibleStudentCount: number;

  // Residential Clean Energy Credit (Form 5695 - 30% uncapped)
  solarElectricPropertyCosts: number;
  solarWaterHeatingCosts: number;
  batteryStorageTechnologyCosts: number; // 3kWh or more
  heatPumpOrHeatPumpWaterHeater: number; // Energy efficient home improvement up to $2,000

  // Clean Vehicle Credit (Form 8936 / IRC § 30D)
  newEvPurchased: boolean;
  evPurchaseDate?: string;
  evVin?: string;
  evMSRP?: number; // Must be under $80k SUV/van or $55k sedan
  cleanVehicleCreditAmount: number; // Up to $7,500 new / $4,000 used

  // Retirement Savings Contribution Credit (Saver's Credit Form 8880)
  retirementContributionForSaversCredit: number; // Up to $2,000 eligible

  // Foreign Tax Credit (Form 1116)
  foreignTaxesPaidOnInvestments: number;
}

// ----------------------------------------------------
// Business Taxes: Schedule C, Cards, Vehicle, Home Office
// ----------------------------------------------------
export interface BusinessQuestionnaire {
  // 1099 Issuance Requirement
  madePaymentsRequiring1099: boolean; // Did you make payments > $600 to contractors/attorneys?
  filedAllRequired1099s: boolean; // Did you file Forms 1099-NEC / 1099-MISC?

  // Material Participation (IRC § 469)
  materialParticipationTestMet: boolean; // 500+ hours or principal manager?

  // Profit Motive & Hobby Loss Rules (IRC § 183)
  hadProfitIn3OfLast5Years: boolean;
  businessPurposeStatement?: string;

  // Inventory Accounting (IRC § 471)
  hasInventoryCOGS: boolean;
  inventoryValuationMethod: "cost" | "lower_of_cost_or_market" | "other";

  // Startup Expenses (IRC § 195)
  isFirstYearOperating: boolean;
  startupExpensesIncurred?: number; // Up to $5,000 expensed, remainder amortized over 180 months
}

export interface CreditCardAccount {
  id: string;
  cardName: string;
  cardLast4: string;
  cardType: "business" | "personal";
  issuer: string;
  currentBalance?: number;
}

export type ScheduleCCategory =
  | "advertising" // Line 8
  | "car_truck" // Line 9
  | "commissions" // Line 10
  | "contract_labor" // Line 11
  | "depletion" // Line 12
  | "depreciation" // Line 13
  | "employee_benefits" // Line 14
  | "insurance" // Line 15
  | "mortgage_interest" // Line 16a
  | "other_interest" // Line 16b
  | "legal_professional" // Line 17
  | "office_expense" // Line 18
  | "pension_profit_sharing" // Line 19
  | "rent_vehicles_equipment" // Line 20a
  | "rent_other_property" // Line 20b
  | "repairs_maintenance" // Line 21
  | "supplies" // Line 22
  | "taxes_licenses" // Line 23
  | "travel" // Line 24a
  | "deductible_meals" // Line 24b (50%)
  | "utilities" // Line 25
  | "software_subscriptions" // Line 27a (Other)
  | "merchant_fees" // Line 27a (Other)
  | "other_expenses" // Line 27a (Other)
  | "non_deductible"; // 0%

export interface CreditCardTransaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  cardLast4: string;
  category: ScheduleCCategory;
  scheduleCLine: string;
  businessPercent: number;
  deductibleAmount: number;
  taxNotes: string;
  receiptAttached: boolean;
  isDeductible: boolean;
}

export interface VehicleExpense {
  vehicleDescription: string; // e.g. "2022 Ford F-150" or "2023 Tesla Model Y"
  datePlacedInService: string;
  totalMilesDrivenYear: number;
  businessMilesDriven: number;
  commutingMiles: number;
  personalOtherMiles: number;
  calculationMethod: "standard_mileage" | "actual_expenses"; // 67 cents/mile in 2024
  actualGasRepairsInsurance?: number;
  parkingAndTolls: number; // 100% deductible on Line 9
  evidenceToSupportDeduction: "written_log" | "mileage_app" | "calendar" | "none";
}

export interface BusinessInfo {
  businessName: string;
  businessActivity: string;
  principalActivityCode: string; // 6-digit NAICS
  businessEin: string;
  businessAddress: string;
  accountingMethod: "cash" | "accrual" | "other";
  grossReceipts: number; // Line 1
  returnsAndAllowances: number; // Line 2
  costOfGoodsSold: number; // Line 4
  otherIncome: number; // Line 6
  
  // Questionnaires
  questionnaire: BusinessQuestionnaire;
  
  // Credit Cards & Expenses
  creditCards: CreditCardAccount[];
  creditCardTransactions: CreditCardTransaction[];
  manualAdditionalExpenses: {
    [key in ScheduleCCategory]?: number;
  };
  
  // Home Office (Line 30 / Form 8829)
  homeOfficeSquareFeet?: number;
  totalHomeSquareFeet?: number;
  homeOfficeUseSimplified: boolean; // $5/sq ft up to 300 sq ft ($1,500 max)
  actualHomeOfficeRentUtilities?: number; // Actual method
  
  // Vehicle & Mileage
  vehicle: VehicleExpense;

  // Self-Employed Health Insurance & Retirement (Schedule 1 adjustments)
  selfEmployedHealthInsurance: number;
  sepSimpleSolo401k: number;

  // Legacy fields
  materialParticipation?: boolean;
  startedThisYear?: boolean;
}

// ----------------------------------------------------
// State Tax Return & Multi-State Engine
// ----------------------------------------------------
export type StateTaxModel = "no_tax" | "flat" | "progressive";

export type StateResidencyStatus = "full_year_resident" | "part_year_resident" | "non_resident";

export interface StateTaxRuleDefinition {
  stateCode: string;
  stateName: string;
  taxModel: StateTaxModel;
  flatRatePercent?: number; // e.g. 4.95 for IL, 3.07 for PA
  progressiveBracketsSingle?: { threshold: number; rate: number }[];
  progressiveBracketsJoint?: { threshold: number; rate: number }[];
  standardDeductionSingle: number;
  standardDeductionJoint: number;
  personalExemptionPerPerson: number;
  stateFormName: string; // e.g. "Form 540" (CA), "Form IT-201" (NY), "Form 500" (GA)
  hasLocalCityTaxes: boolean;
  notes: string;
}

export interface StateTaxReturn {
  stateCode: string;
  residencyStatus: StateResidencyStatus;
  residencyPercentage: number; // 100 for full year, or allocation %
  stateGrossIncomeOverride?: number;
  
  // State Additions to Federal AGI
  outOfStateMuniBondInterest: number;
  otherStateAdditions: number;

  // State Subtractions / Exclusions from Federal AGI
  usTreasuryBondInterest: number; // Exempt from state tax
  stateCollege529Deduction: number;
  statePensionRetirementExclusion: number;
  socialSecurityStateExemption: number;
  otherStateSubtractions: number;

  // State-Specific Credits & Deductions
  stateSpecificCredits: {
    creditName: string;
    amount: number;
  }[];
  
  // Local / City Income Tax
  hasLocalTax: boolean;
  localJurisdictionName?: string; // e.g. "New York City", "Philadelphia", "Detroit", "RITA Ohio"
  localTaxRatePercent?: number;

  // State Payments & Withholding
  stateTaxWithheldW2s: number;
  stateTaxWithheld1099s: number;
  stateEstimatedPaymentsPaid: number;
}

export interface StateCalculationResult {
  stateCode: string;
  stateName: string;
  formName: string;
  taxModel: StateTaxModel;
  federalAGI: number;
  stateAdditions: number;
  stateSubtractions: number;
  stateAGI: number;
  stateDeduction: number;
  stateExemptions: number;
  stateTaxableIncome: number;
  stateBaseTax: number;
  localCityTax: number;
  stateCreditsTotal: number;
  stateTaxAfterCredits: number;
  totalStateWithholdingAndPayments: number;
  stateRefund: number;
  stateAmountOwed: number;
  calculationExplanation: string[];
}

// ----------------------------------------------------
// Unified Tax Return State
// ----------------------------------------------------
export interface TaxPaymentsEstimated {
  estimatedFederalTaxesPaid: number;
  priorYearOverpaymentApplied: number;
  otherPayments: number;
}

export interface TaxReturnState {
  taxYear: number;
  activeSegment: TaxSegment;
  
  // Personal Taxes Segment
  taxpayer: TaxpayerInfo;
  personalQuestionnaire: PersonalQuestionnaire;
  w2s: W2Entry[];
  personalIncome: OtherPersonalIncome;
  personalAdjustments: PersonalAdjustments;
  itemized: ItemizedDeductions;
  useItemizedDeduction: boolean;
  personalCredits: PersonalTaxCredits;
  
  // Business Taxes Segment
  business: BusinessInfo;
  form1099NECs: Form1099NEC[];

  // State Tax Return Segment
  stateReturn: StateTaxReturn;

  // Federal Payments
  payments: TaxPaymentsEstimated;

  // Legacy mappings for backward compatibility
  otherIncome?: any;
}

// ----------------------------------------------------
// Master Calculation Results (Federal + Business + State)
// ----------------------------------------------------
export interface TaxCalculationResult {
  // Line 1: Wages, salaries, tips (from W-2s)
  w2WagesTotal: number;
  // Line 2b: Taxable interest
  taxableInterest: number;
  // Line 3b: Ordinary dividends & Qualified Dividends
  ordinaryDividends: number;
  qualifiedDividends: number;
  // Line 7: Capital gain or (loss)
  capitalGains: number;
  // Line 8 (Schedule 1 Line 10): Additional income (including Schedule C Net Profit)
  scheduleCNetProfit: number;
  scheduleCTotalExpenses: number;
  totalCreditCardDeductions: number;
  vehicleDeduction: number;
  homeOfficeDeduction: number;
  otherSchedule1IncomeTotal: number;
  totalSchedule1Income: number;
  // Line 9: Total income
  totalIncome: number;
  // Line 10: Adjustments to income (Schedule 1 Line 26)
  seTaxDeduction: number; // 50% of self employment tax
  totalAdjustments: number;
  // Line 11: Adjusted Gross Income (AGI)
  agi: number;
  // Line 12: Standard deduction or itemized deductions
  standardDeduction: number;
  itemizedDeductionTotal: number;
  effectiveDeduction: number;
  deductionTypeUsed: "standard" | "itemized";
  // Line 13: Qualified business income deduction (Section 199A)
  qbiDeduction: number;
  // Line 14: Total deductions (Line 12 + Line 13)
  totalDeductions: number;
  // Line 15: Taxable income (Line 11 - Line 14, min 0)
  taxableIncome: number;
  // Line 16: Tax calculation before credits
  baseIncomeTax: number;
  marginalTaxRate: number;
  effectiveTaxRate: number;
  // Self-Employment Tax (Schedule SE / Schedule 2 Line 4)
  selfEmploymentTax: number;
  socialSecuritySEPortion: number;
  medicareSEPortion: number;
  // Non-refundable Credits (Lines 19 & 20)
  childTaxCredit: number;
  otherDependentCredit: number;
  childCareCredit: number;
  educationCredit: number;
  cleanEnergyCredit: number;
  cleanVehicleCredit: number;
  saversCredit: number;
  totalNonRefundableCredits: number;
  // Net Investment Income Tax (NIIT Form 8960) & Additional Medicare Tax (Form 8959)
  netInvestmentIncomeTax: number;
  additionalMedicareTax: number;
  // Line 24: Total federal tax
  totalTax: number;
  // Federal Payments & Withholding
  w2FederalTaxWithheld: number;
  form1099FederalTaxWithheld: number;
  totalTaxWithheld: number;
  estimatedTaxPaymentsTotal: number;
  earnedIncomeCredit: number;
  additionalChildTaxCredit: number;
  totalPayments: number;
  // Final Federal Settlement
  refundAmount: number;
  amountOwed: number;
  // State Calculation Result
  stateResult: StateCalculationResult;
  // Line-by-line expense breakdown for Schedule C
  scheduleCLineBreakdown: { [line: string]: { label: string; amount: number; count: number } };
}

export interface AuditFlag {
  severity: "warning" | "danger" | "info";
  title: string;
  description: string;
  recommendedFix: string;
}

export interface AiAuditAnalysis {
  overallRiskLevel: "Low" | "Medium" | "High" | "Critical";
  summary: string;
  auditFlags: AuditFlag[];
  missingOrInconsistentData: string[];
  deductionAdvice: string[];
  complianceNextSteps: string[];
}
