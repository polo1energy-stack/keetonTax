import React, { useState } from "react";
import {
  Calculator,
  DollarSign,
  TrendingDown,
  Percent,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  Building2,
  FileSpreadsheet,
  Mail,
  Printer,
  Sparkles,
} from "lucide-react";
import { TaxReturnState, TaxCalculationResult } from "../types/tax";
import { formatCurrency } from "../utils/taxCalculator";
import { EmailReturnModal } from "./EmailReturnModal";

interface TaxSummaryViewProps {
  state: TaxReturnState;
  calculation: TaxCalculationResult;
  onToggleItemized: (useItemized: boolean) => void;
  onNextStep: () => void;
}

export const TaxSummaryView: React.FC<TaxSummaryViewProps> = ({
  state,
  calculation,
  onToggleItemized,
  onNextStep,
}) => {
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const isRefund = calculation.refundAmount > 0;
  const isOwed = calculation.amountOwed > 0;

  return (
    <div className="space-y-8 max-w-5xl mx-auto py-4">
      {/* Top Banner: Final Outcome */}
      <div
        className={`rounded-2xl border p-6 text-white shadow-xl ${
          isRefund
            ? "bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 border-emerald-500/40"
            : isOwed
            ? "bg-gradient-to-r from-slate-900 via-amber-950 to-slate-900 border-amber-500/40"
            : "bg-slate-900 border-slate-800"
        }`}
      >
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center md:text-left">
            <div className="flex items-center gap-2 justify-center md:justify-start">
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 font-bold px-2 py-0.5 rounded border border-emerald-500/30 uppercase tracking-wide">
                THE KEETON TAXFLOW
              </span>
              <span className="text-xs uppercase font-bold tracking-widest text-slate-400">
                Tax Year {state.taxYear} Form 1040 Final Result
              </span>
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight mt-1">
              {isRefund
                ? `Federal Tax Refund: ${formatCurrency(calculation.refundAmount)}`
                : isOwed
                ? `Amount You Owe IRS: ${formatCurrency(calculation.amountOwed)}`
                : `Balanced: $0 Owed / $0 Refund`}
            </h2>
            <p className="text-xs text-slate-300">
              Filing Status: <strong className="capitalize">{state.taxpayer.filingStatus.replace("_", " ")}</strong> • Effective Tax Rate:{" "}
              <strong>{calculation.effectiveTaxRate}%</strong> (Marginal Bracket: {(calculation.marginalTaxRate * 100).toFixed(0)}%)
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl px-4 py-3 text-center min-w-[120px]">
              <span className="text-[10px] uppercase font-bold text-slate-400">
                Total Tax (L24)
              </span>
              <div className="text-lg font-black text-slate-100 font-mono">
                {formatCurrency(calculation.totalTax)}
              </div>
            </div>

            <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl px-4 py-3 text-center min-w-[120px]">
              <span className="text-[10px] uppercase font-bold text-slate-400">
                Total Paid (L33)
              </span>
              <div className="text-lg font-black text-emerald-400 font-mono">
                {formatCurrency(calculation.totalPayments)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 1. Step-by-Step 1040 Calculation Pipeline */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-600" />
            <span>1. Official Form 1040 Mathematical Calculation Pipeline</span>
          </h3>
          <span className="text-[11px] font-mono text-slate-500 font-medium">
            IRC Subtitle A Formulas
          </span>
        </div>

        <div className="space-y-3 text-xs">
          {/* Step 1: Gross Income */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div>
              <div className="font-bold text-slate-900 flex items-center gap-2">
                <span>Step 1: Total Gross Income (Form 1040 Line 9)</span>
              </div>
              <div className="text-slate-500 text-[11px] mt-0.5">
                W-2 Wages ({formatCurrency(calculation.w2WagesTotal)}) + Schedule C Net Profit (
                {formatCurrency(calculation.scheduleCNetProfit)}) + Interest/Dividends/Capital Gains (
                {formatCurrency(
                  calculation.taxableInterest +
                    calculation.ordinaryDividends +
                    calculation.capitalGains
                )})
              </div>
            </div>
            <div className="text-sm font-bold font-mono text-slate-800">
              {formatCurrency(calculation.totalIncome)}
            </div>
          </div>

          {/* Step 2: Adjustments */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div>
              <div className="font-bold text-slate-900">
                Step 2: Above-the-Line Adjustments (Form 1040 Line 10)
              </div>
              <div className="text-slate-500 text-[11px] mt-0.5">
                50% SE Tax deduction ({formatCurrency(calculation.seTaxDeduction)}) + HSA + SEP-IRA + Health Insurance
              </div>
            </div>
            <div className="text-sm font-bold font-mono text-indigo-700">
              - {formatCurrency(calculation.totalAdjustments)}
            </div>
          </div>

          {/* Step 3: AGI */}
          <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 flex items-center justify-between">
            <div>
              <div className="font-bold text-emerald-950">
                Step 3: Adjusted Gross Income (AGI) (Form 1040 Line 11)
              </div>
              <div className="text-emerald-700 text-[11px] mt-0.5">
                Line 9 minus Line 10 (Critical benchmark for statutory tax credit eligibility & phaseouts)
              </div>
            </div>
            <div className="text-base font-black font-mono text-emerald-900">
              {formatCurrency(calculation.agi)}
            </div>
          </div>

          {/* Step 4: Deductions (Standard vs Itemized + QBI) */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div>
              <div className="font-bold text-slate-900">
                Step 4: Standard / Itemized Deduction + QBI (Line 12 & 13)
              </div>
              <div className="text-slate-500 text-[11px] mt-0.5">
                {calculation.deductionTypeUsed === "standard" ? "Standard Deduction" : "Itemized Deduction"} (
                {formatCurrency(calculation.effectiveDeduction)}) + Section 199A QBI (
                {formatCurrency(calculation.qbiDeduction)})
              </div>
            </div>
            <div className="text-sm font-bold font-mono text-indigo-700">
              - {formatCurrency(calculation.totalDeductions)}
            </div>
          </div>

          {/* Step 5: Taxable Income */}
          <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-300 flex items-center justify-between">
            <div>
              <div className="font-bold text-slate-900">
                Step 5: Taxable Income (Form 1040 Line 15)
              </div>
              <div className="text-slate-500 text-[11px] mt-0.5">
                Adjusted Gross Income minus Total Deductions (Line 11 - Line 14)
              </div>
            </div>
            <div className="text-base font-black font-mono text-slate-900">
              {formatCurrency(calculation.taxableIncome)}
            </div>
          </div>

          {/* Step 6: Taxes & Credits */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <div className="font-bold text-slate-900">
                Step 6: Federal Income Tax, Self-Employment Tax & Credits (Line 16 + Line 23)
              </div>
              <div className="text-sm font-bold font-mono text-slate-800">
                {formatCurrency(calculation.totalTax)}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-600 pt-1 border-t border-slate-200/60">
              <div>
                • Base Income Tax: <strong>{formatCurrency(calculation.baseIncomeTax)}</strong>
              </div>
              <div>
                • Self-Employment Tax: <strong>{formatCurrency(calculation.selfEmploymentTax)}</strong>
              </div>
              <div>
                • Child/Dependent Credits: <strong>- {formatCurrency(calculation.totalNonRefundableCredits)}</strong>
              </div>
              {(calculation.netInvestmentIncomeTax || 0) > 0 && (
                <div>
                  • NIIT (Form 8960): <strong>{formatCurrency(calculation.netInvestmentIncomeTax)}</strong>
                </div>
              )}
            </div>
          </div>

          {/* Step 7: Payments & Total Withholdings */}
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
            <div>
              <div className="font-bold text-emerald-950">
                Step 7: Total Payments & Federal Tax Withheld (Line 33)
              </div>
              <div className="text-emerald-700 text-[11px] mt-0.5">
                W-2/1099 Withheld ({formatCurrency(calculation.totalTaxWithheld)}) + Estimated Payments (
                {formatCurrency(calculation.estimatedTaxPaymentsTotal)}) + Refundable Credits (
                {formatCurrency(calculation.additionalChildTaxCredit + calculation.earnedIncomeCredit)})
              </div>
            </div>
            <div className="text-base font-black font-mono text-emerald-900">
              {formatCurrency(calculation.totalPayments)}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Standard Deduction vs. Itemized Comparison */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900">
          2. Standard Deduction vs. Itemized Deduction (Schedule A)
        </h3>
        <p className="text-xs text-slate-500">
          THE KEETON TAXFLOW automatically compares standard deduction against itemized expenses to maximize tax relief.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Standard */}
          <div
            onClick={() => onToggleItemized(false)}
            className={`p-4 rounded-xl border transition-all cursor-pointer ${
              calculation.deductionTypeUsed === "standard"
                ? "bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20"
                : "bg-slate-50 border-slate-200 hover:bg-slate-100/70"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-sm text-slate-900">
                {state.taxYear} Standard Deduction
              </span>
              {calculation.deductionTypeUsed === "standard" && (
                <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-600 text-white rounded-full">
                  Applied (Optimal)
                </span>
              )}
            </div>
            <div className="text-2xl font-black font-mono text-slate-900 mb-2">
              {formatCurrency(calculation.standardDeduction)}
            </div>
            <p className="text-xs text-slate-500">
              Fixed statutory deduction for {state.taxpayer.filingStatus.replace("_", " ")}
              {state.taxpayer.isOver65 || state.taxpayer.isBlind ? " (includes Age 65+ / Blind addition)" : ""}.
            </p>
          </div>

          {/* Itemized */}
          <div
            onClick={() => onToggleItemized(true)}
            className={`p-4 rounded-xl border transition-all cursor-pointer ${
              calculation.deductionTypeUsed === "itemized"
                ? "bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20"
                : "bg-slate-50 border-slate-200 hover:bg-slate-100/70"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-sm text-slate-900">
                Schedule A Itemized Total
              </span>
              {calculation.deductionTypeUsed === "itemized" && (
                <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-600 text-white rounded-full">
                  Applied
                </span>
              )}
            </div>
            <div className="text-2xl font-black font-mono text-slate-900 mb-2">
              {formatCurrency(calculation.itemizedDeductionTotal)}
            </div>
            <p className="text-xs text-slate-500">
              Mortgage Interest + SALT ($10,000 cap) + Charitable donations + Medical (&gt;7.5% AGI).
            </p>
          </div>
        </div>
      </div>

      {/* 3. Schedule SE & QBI Deep Dive */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Schedule SE */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-emerald-600" />
            <span>Schedule SE Self-Employment Tax</span>
          </h4>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-600">Net Business Profit</span>
              <span className="font-mono font-bold">{formatCurrency(calculation.scheduleCNetProfit)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-600">Net SE Earnings (92.35%)</span>
              <span className="font-mono font-semibold">
                {formatCurrency(calculation.scheduleCNetProfit * 0.9235)}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-600">Social Security (12.4%)</span>
              <span className="font-mono">{formatCurrency(calculation.socialSecuritySEPortion)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-600">Medicare Tax (2.9%)</span>
              <span className="font-mono">{formatCurrency(calculation.medicareSEPortion)}</span>
            </div>
            <div className="flex justify-between pt-1 font-bold text-slate-900">
              <span>Total SE Tax (Schedule 2 Line 4)</span>
              <span className="font-mono text-emerald-600 font-bold">
                {formatCurrency(calculation.selfEmploymentTax)}
              </span>
            </div>
          </div>
        </div>

        {/* Section 199A QBI */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Percent className="w-4 h-4 text-indigo-600" />
            <span>Section 199A Qualified Business Income (QBI)</span>
          </h4>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-600">QBI Base Deduction Rate</span>
              <span className="font-mono font-bold">20.0%</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-600">Allowable QBI Deduction</span>
              <span className="font-mono font-bold text-emerald-600">
                {formatCurrency(calculation.qbiDeduction)}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-600">Credit Card Business Deductions</span>
              <span className="font-mono font-semibold">
                {formatCurrency(calculation.totalCreditCardDeductions)}
              </span>
            </div>
            <div className="flex justify-between pt-1 text-[11px] text-slate-500">
              <span>Deducted on Form 1040 Line 13 directly reduces taxable income.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Actions */}
      <div className="flex items-center justify-between pt-4">
        <button
          type="button"
          onClick={() => setIsEmailModalOpen(true)}
          className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold border border-indigo-200 rounded-lg text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Mail className="w-3.5 h-3.5" />
          <span>Email Return Summary</span>
        </button>

        <button
          type="button"
          onClick={onNextStep}
          className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-2"
        >
          <span>Review with AI Tax Advisor</span>
          <span>→</span>
        </button>
      </div>

      {/* Email Modal */}
      <EmailReturnModal
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
        state={state}
        calculation={calculation}
      />
    </div>
  );
};
