# THE KEETON TAXFLOW — Comprehensive User Guide & Documentation

**Software:** THE KEETON TAXFLOW  
**Version:** 2024.2.0  
**Supported Tax Years:** 2024 & 2023  
**Target Returns:** IRS Form 1040 (Personal), Schedule C (Business), Schedule SE, Schedule 1, Schedule A, Section 199A (QBI), Form 8812, Form 2441, Form 5695, Form 8936, Form 8959, Form 8960, and 50-State Individual Income Tax Returns  

---

## Table of Contents
1. [Introduction & Architectural Overview](#1-introduction--architectural-overview)
2. [Dual-Segment Tax Model (Personal vs. Business)](#2-dual-segment-tax-model-personal-vs-business)
3. [Personal Taxes Segment (Form 1040 & Schedules)](#3-personal-taxes-segment-form-1040--schedules)
   - [A. Taxpayer, Spouse & Dependent Claims](#a-taxpayer-spouse--dependent-claims)
   - [B. IRS Form 1040 Mandatory Life Events Questionnaire](#b-irs-form-1040-mandatory-life-events-questionnaire)
   - [C. W-2s & Personal Income Hub (1099-INT, 1099-DIV, 1099-B Stocks/Crypto)](#c-w-2s--personal-income-hub-1099-int-1099-div-1099-b-stockscrypto)
   - [D. Above-the-Line Adjustments & Itemized Schedule A Deductions](#d-above-the-line-adjustments--itemized-schedule-a-deductions)
   - [E. Personal Tax Credits (Child Care Form 2441, Solar Form 5695, EV Form 8936)](#e-personal-tax-credits-child-care-form-2441-solar-form-5695-ev-form-8936)
4. [Business Taxes Segment (Schedule C & Small Business)](#4-business-taxes-segment-schedule-c--small-business)
   - [A. Business Profile & Entity Information](#a-business-profile--entity-information)
   - [B. Statutory Business Tax Questionnaire (1099 Compliance, § 469, § 183)](#b-statutory-business-tax-questionnaire-1099-compliance--469--183)
   - [C. Schedule C Revenue & 1099-NEC Contractor Payments](#c-schedule-c-revenue--1099-nec-contractor-payments)
   - [D. Credit Card Deduction Ledger & Receipt Management](#d-credit-card-deduction-ledger--receipt-management)
   - [E. Vehicle Mileage Log (67¢/mile) & Home Office (§ 280A)](#e-vehicle-mileage-log-67mile--home-office--280a)
   - [F. Schedule SE Self-Employment Tax & Section 199A QBI 20% Deduction](#f-schedule-se-self-employment-tax--section-199a-qbi-20-deduction)
5. [50-State Individual Income Tax Engine](#5-50-state-individual-income-tax-engine)
   - [A. State Tax Classification Models (No Tax, Flat, Progressive)](#a-state-tax-classification-models-no-tax-flat-progressive)
   - [B. State Residency Questionnaire & Income Apportionment](#b-state-residency-questionnaire--income-apportionment)
   - [C. State Additions, Subtractions & In-State 529 Rules](#c-state-additions-subtractions--in-state-529-rules)
   - [D. State Tax Credits, State Withholding & Live Balance](#d-state-tax-credits-state-withholding--live-balance)
6. [Master Calculation Math & Statutory Formula Pipelines](#6-master-calculation-math--statutory-formula-pipelines)
7. [Official Form 1040 Print, PDF Generation & Client Email Workflow](#7-official-form-1040-print-pdf-generation--client-email-workflow)
8. [Gemini AI CPA Audit Advisor & Optimization Engine](#8-gemini-ai-cpa-audit-advisor--optimization-engine)
9. [Real-World Walkthrough Examples](#9-real-world-walkthrough-examples)
10. [Frequently Asked Questions (FAQ)](#10-frequently-asked-questions-faq)

---

## 1. Introduction & Architectural Overview

**THE KEETON TAXFLOW** is a professional-grade federal and 50-state tax preparation software engine. Built with rigorous adherence to Internal Revenue Code (IRC) provisions and state-specific tax statutes, the system features:

- **Dual-Segment Separation**: Dedicated workflows for **Personal Taxes** (W-2s, family credits, healthcare, capital gains) and **Business Taxes** (Schedule C, commercial credit card ledger, vehicle mileage, Section 199A QBI), feeding into a single, unified Form 1040 calculation pipeline.
- **50-State Income Tax Engine**: Dynamic state calculation rules for all 50 states, handling zero-tax states (TX, FL, WA, NV, TN, WY, SD, AK, NH), flat-tax states (NC, CO, PA, IL, UT, IN, AZ, GA, IA, ID, KY, MS), and multi-bracket progressive systems (CA, NY, NJ, HI, OR, MN).
- **Sub-Second Reactive Recalculations**: Mathematical models recompute federal adjusted gross income, deductions, statutory phaseouts, self-employment tax, alternative taxes, and state liabilities instantly upon input.
- **Official Print & PDF Transmittal**: One-click generation of authentic IRS Form 1040, Schedule C attachments, state tax summaries, and direct client email dispatch.

---

## 2. Dual-Segment Tax Model (Personal vs. Business)

To maintain clarity and prevent data pollution between personal household finances and business trade operations, THE KEETON TAXFLOW structures returns into two distinct segments:

| Feature | Personal Tax Segment | Business Tax Segment |
| :--- | :--- | :--- |
| **Primary Forms** | IRS Form 1040, Form 2441, Form 5695, Form 8936, Schedule A | Schedule C (Form 1040), Schedule SE, Form 8829 |
| **Income Types** | W-2 Wages, 1099-INT Interest, 1099-DIV Dividends, 1099-B Capital Assets / Crypto | Client billings, Form 1099-NEC nonemployee comp, merchant processor settlements |
| **Deduction Basis** | Standard deduction or Schedule A itemized deductions (SALT $10k cap, mortgage interest, charity) | Direct ordinary and necessary business expenses (IRC § 162), 67¢/mile auto, home office |
| **Tax Impact** | Taxed at progressive ordinary and preferential capital gains rates (0%/15%/20%) | Subject to 15.3% Self-Employment Tax + ordinary income tax, offset by 20% Section 199A QBI deduction |

---

## 3. Personal Taxes Segment (Form 1040 & Schedules)

### A. Taxpayer, Spouse & Dependent Claims
- **Filing Statuses**: Single ($14,600 standard deduction in 2024), Married Filing Jointly ($29,200), Married Filing Separately ($14,600), Head of Household ($21,900), Qualifying Surviving Spouse ($29,200).
- **Senior & Blind Add-ons**: Extra $1,550 deduction per eligible condition for married taxpayers, and $1,950 for single filers.
- **Dependents**: Automatic computation of the **Child Tax Credit ($2,000 per child under 17)** with statutory MAGI phaseout thresholds ($400,000 for MFJ / $200,000 all others) and refundable Additional Child Tax Credit (ACTC Schedule 8812) up to $1,700 per child.

### B. IRS Form 1040 Mandatory Life Events Questionnaire
1. **Digital Assets / Cryptocurrency**: Mandatory Form 1040 header question inquiring about acquiring, trading, staking, or selling crypto tokens and NFTs.
2. **Foreign Financial Accounts (FBAR)**: Identifies foreign accounts exceeding $10,000 in aggregate balance triggering FinCEN Form 114 filing obligations.
3. **Health Insurance Marketplace (Form 1095-A)**: Captures enrollment in ACA health plans to reconcile advance premium tax credits (Form 8962).
4. **State 529 College Savings Plans**: Identifies contributions to state-sponsored 529 plans for automatic subtraction on qualifying state tax returns.

### C. W-2s & Personal Income Hub
- **Form W-2 Wage Statements**: Full support for Box 1 wages, Box 2 federal tax withheld, Box 3 & 4 Social Security taxes, and Box 15–17 state wages and withholding.
- **Form 1099-INT & 1099-DIV**: Differentiates between taxable interest and municipal tax-exempt interest, as well as ordinary dividends vs. preferential qualified dividends.
- **Form 1099-B Capital Assets & Crypto Disposals**: Tracks proceeds, acquisition dates, cost basis, and classifies assets into short-term (ordinary rate) vs. long-term (0%/15%/20% preferential rate) with the statutory $3,000 net capital loss deduction against ordinary income.

### D. Above-the-Line Adjustments & Itemized Schedule A Deductions
- **Adjustments (Schedule 1 Part II)**: HSA deductions (Form 8889 up to $4,150 self-only / $8,300 family), Traditional IRA contributions ($7,000 limit), and student loan interest ($2,500 cap).
- **Schedule A Itemized Deductions**: Automatically compares the taxpayer's itemized deductions against the standard deduction and uses the higher figure:
  - Unreimbursed medical and dental expenses exceeding 7.5% of AGI.
  - State and Local Taxes (SALT) capped at $10,000 ($5,000 if MFS).
  - Qualified residence mortgage interest.
  - Charitable cash and non-cash contributions.

### E. Personal Tax Credits
- **Form 2441 Child & Dependent Care Credit**: Up to $3,000 in expenses for 1 child or $6,000 for 2+ children.
- **Form 5695 Residential Clean Energy Credit**: 30% non-refundable credit for solar PV installations, geothermal pumps, and home battery storage systems.
- **Form 8936 Clean Vehicle Credit**: Up to $7,500 federal credit for qualifying new electric vehicles meeting battery and North American assembly requirements.

---

## 4. Business Taxes Segment (Schedule C & Small Business)

### A. Business Profile & Entity Information
Captures business legal name, EIN, 6-digit NAICS code (e.g., 541511 for Software Architecture), business physical address, and accounting method (Cash vs. Accrual).

### B. Statutory Business Tax Questionnaire
- **Contractor 1099-NEC Payments (Line I & J)**: Verifies whether payments of $600 or more were made to contractors and confirms compliance with annual 1099 filing deadlines.
- **Material Participation Test (Line G / IRC § 469)**: Ensures taxpayer actively participated for 500+ hours to avoid passive loss limitations.
- **Profit Motive & Hobby Loss Safe Harbor (IRC § 183)**: Checks whether the business has generated a taxable net profit in at least 3 of the last 5 consecutive tax years.

### C. Schedule C Revenue & 1099-NEC Contractor Payments
Combines direct gross sales receipts (Line 1), returns and allowances (Line 2), cost of goods sold (COGS Line 4), other business income (Line 6), and all client Forms 1099-NEC.

### D. Credit Card Deduction Ledger & Receipt Management
- **100% Granular Attribution**: Every business card swipe is classified to specific Schedule C lines (Lines 8 through 27a).
- **Statutory 50% Business Meal Limitation**: Client dining and business meals are automatically subjected to the 50% deduction haircut required under IRC § 274(n).
- **Business Percentage Splits**: Dual-use expenses (e.g., cell phone 80% business) calculate deductible basis automatically.
- **AI Statement Auto-Categorizer**: Upload or paste credit card statement feeds to auto-populate transaction ledgers.

### E. Vehicle Mileage Log & Home Office
- **2024 IRS Standard Mileage Rate**: **67.0 cents per mile** plus 100% of business parking fees and highway tolls.
- **Simplified Home Office Deduction (§ 280A)**: Safe harbor deduction of **$5.00 per square foot** of dedicated workspace up to 300 sq ft ($1,500 maximum).

### F. Schedule SE Self-Employment Tax & Section 199A QBI
- **Schedule SE Calculation**: Computes 15.3% self-employment tax (12.4% Social Security up to $168,600 wage base + 2.9% Medicare with no cap) on 92.35% of net business profit.
- **Above-the-Line AGI Deduction**: 50% of the self-employment tax liability is deducted on Form 1040 Schedule 1 Line 15.
- **Section 199A QBI Deduction**: Deducts 20% of net qualified business income directly from adjusted gross income on Form 1040 Line 13.

---

## 5. 50-State Individual Income Tax Engine

### A. State Tax Classification Models
1. **No Individual State Income Tax (0.0%)**: Alaska (AK), Florida (FL), Nevada (NV), New Hampshire (NH - interest/dividends only), South Dakota (SD), Tennessee (TN), Texas (TX), Washington (WA - capital gains only), Wyoming (WY).
2. **Flat Rate Tax Systems**: Arizona (AZ 2.5%), Colorado (CO 4.4%), Georgia (GA 5.49%), Idaho (ID 5.695%), Illinois (IL 4.95%), Indiana (IN 3.05%), Iowa (IA 3.8%), Kentucky (KY 4.0%), Michigan (MI 4.05%), Mississippi (MS 4.7%), North Carolina (NC 4.5%), Pennsylvania (PA 3.07%), Utah (UT 4.65%).
3. **Progressive Multi-Tier Tax Systems**: California (CA 1% to 13.3%), New York (NY 4% to 10.9%), New Jersey (NJ 1.4% to 10.75%), Massachusetts (MA 5% + 4% millionaire surtax), Hawaii (HI 1.4% to 11%), Minnesota (MN 5.35% to 9.85%), Oregon (OR 4.75% to 9.9%), and all remaining states.

### B. State Residency Questionnaire & Income Apportionment
- **Full-Year Resident**: 100% of worldwide income is taxable by the domiciled state.
- **Part-Year Resident / Nonresident**: Taxable income is apportioned based on in-state working days or state-source revenue percentage.

### C. State Additions, Subtractions & In-State 529 Rules
- **State Additions**: Municipal bond interest earned from out-of-state government obligations is added back to state taxable income.
- **State Subtractions**: Direct federal obligations (U.S. Treasury Bills, Notes, and Savings Bonds) are exempt from state income tax under 31 U.S.C. § 3124.
- **In-State 529 Deductions**: State tax deductions for contributions to home-state qualified college tuition plans.

---

## 6. Master Calculation Math & Statutory Formula Pipelines

```
1. Total Personal Gross Income = W-2 Wages + Taxable Interest + Ordinary Dividends + Net Capital Gains + Other Income
2. Schedule C Gross Income = Line 1 Gross Receipts + 1099-NEC Comp - COGS + Other Income
3. Schedule C Net Profit = Gross Income - (Card Expenses + Mileage Deduction + Home Office Deduction + Manual Expenses)
4. Gross Total Income = Personal Gross Income + Schedule C Net Profit
5. Schedule SE Tax = 92.35% × Net Profit × [12.4% (capped at $168,600) + 2.9% (Medicare)]
6. Above-the-Line Deductions = 50% SE Tax Deduction + HSA + Traditional IRA + Student Loan Interest + Health Insurance
7. Adjusted Gross Income (AGI) = Gross Total Income - Above-the-Line Deductions
8. Deductions Used = MAX(Standard Deduction, Itemized Deductions) + Section 199A QBI Deduction
9. Taxable Income = MAX(0, AGI - Deductions Used)
10. Base Income Tax = Computed via IRS Marginal Brackets (accounting for preferential rates on Qualified Dividends & LTCG)
11. Total Tax Liability = Base Tax - Non-Refundable Credits (CTC, Child Care, Solar, EV) + SE Tax + NIIT + Medicare Surcharge
12. Total Payments = W-2 Federal Withheld + 1099 Withheld + Estimated Payments Paid + Refundable Credits (ACTC, EITC)
13. Net Federal Outcome = Total Payments - Total Tax Liability  -->  (> 0: Refund | < 0: Balance Due)
```

---

## 7. Official Form 1040 Print, PDF Generation & Client Email Workflow

1. Navigate to **"Official Print & PDF"** in the sidebar or click **"Print"** in the top navigation bar.
2. Review the rendered authentic Form 1040 document, Schedule C expense breakdown, state income tax summary, and digital declaration.
3. Click **"Download Official PDF"** to generate an archival-quality multi-page PDF formatted to standard letter size.
4. Click **"Email PDF"** to open the pre-populated email client modal with the client's summary metrics and instructions.

---

## 8. Gemini AI CPA Audit Advisor & Optimization Engine

The integrated Gemini AI CPA Advisor evaluates your tax profile in real time to provide:
- **Audit Risk Assessment**: Scans for disproportionate meal expenses, home office red flags, or round-number transaction entries.
- **Deduction Discovery**: Recommends eligible adjustments such as SEP-IRA, Solo 401(k), Section 179 depreciation, or state-specific credits.
- **Interactive CPA Chat**: Ask specialized tax questions grounded in current IRS revenue rulings and state tax bulletins.

---

## 9. Real-World Walkthrough Examples

### Example A: Tech Consultant (Marcus Vance)
- **Profile**: Married Filing Jointly with 2 children in San Francisco, CA.
- **Income**: $85,000 W-2 wages from Apex Cloud Innovations + $135,000 gross consulting revenue.
- **Schedule C Expenses**: $13,500 across credit cards, $2,814 vehicle mileage (4,200 mi @ 67¢), $1,250 home office deduction (250 sq ft @ $5).
- **Outcome**: AGI of $186,450; Federal Refund of $2,385; California Form 540 State Refund of $420.

---

## 10. Frequently Asked Questions (FAQ)

**Q: Does THE KEETON TAXFLOW calculate both Federal and State taxes?**  
A: Yes. The system contains full statutory calculation rules for federal Form 1040 as well as individual income tax rules for all 50 U.S. states.

**Q: How does the software handle cryptocurrency transactions?**  
A: Digital asset disposals are recorded in the Personal Income Hub as Form 1099-B transactions, computing short-term vs. long-term capital gain/loss while setting the mandatory Form 1040 crypto header indicator.

**Q: Can I send the completed return to my client via email?**  
A: Yes. The "Email PDF" feature provides pre-written client summary emails and generates a direct multi-page PDF attachment.
