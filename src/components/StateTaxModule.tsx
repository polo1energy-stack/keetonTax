import React from "react";
import {
  TaxReturnState,
  TaxCalculationResult,
  StateCode,
  StateResidencyStatus,
} from "../types/tax";
import { ALL_US_STATES, getStateTaxRule } from "../utils/stateTaxEngine";
import { formatCurrency } from "../utils/taxCalculator";
import {
  MapPin,
  HelpCircle,
  Calculator,
  ShieldCheck,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  AlertCircle,
  Building2,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

interface StateTaxModuleProps {
  taxState: TaxReturnState;
  calculation: TaxCalculationResult;
  onUpdateTaxState: (updater: (prev: TaxReturnState) => TaxReturnState) => void;
  onSaveAndContinue?: () => void;
}

export const StateTaxModule: React.FC<StateTaxModuleProps> = ({
  taxState,
  calculation,
  onUpdateTaxState,
  onSaveAndContinue,
}) => {
  const currentCode = taxState.stateReturn?.stateCode || taxState.taxpayer.state || "CA";
  const stateRule = getStateTaxRule(currentCode);

  const sr = taxState.stateReturn || {
    stateCode: currentCode,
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
    stateTaxWithheldW2s: 0,
    stateTaxWithheld1099s: 0,
    stateEstimatedPaymentsPaid: 0,
  };

  const stateResult = calculation.stateResult;

  // Add custom state credit
  const handleAddStateCredit = () => {
    const newCredit = {
      creditName: "State Tax Credit",
      amount: 250,
    };
    onUpdateTaxState((prev) => ({
      ...prev,
      stateReturn: {
        ...prev.stateReturn,
        stateSpecificCredits: [...(prev.stateReturn.stateSpecificCredits || []), newCredit],
      },
    }));
  };

  const handleUpdateStateCredit = (index: number, field: "creditName" | "amount", val: any) => {
    onUpdateTaxState((prev) => {
      const updated = [...(prev.stateReturn.stateSpecificCredits || [])];
      updated[index] = { ...updated[index], [field]: val };
      return {
        ...prev,
        stateReturn: {
          ...prev.stateReturn,
          stateSpecificCredits: updated,
        },
      };
    });
  };

  const handleDeleteStateCredit = (index: number) => {
    onUpdateTaxState((prev) => ({
      ...prev,
      stateReturn: {
        ...prev.stateReturn,
        stateSpecificCredits: (prev.stateReturn.stateSpecificCredits || []).filter((_, i) => i !== index),
      },
    }));
  };

  return (
    <div className="space-y-6">
      {/* Top Segment Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-700 font-semibold text-sm">
            <MapPin className="w-4 h-4" />
            <span>STATE TAX RETURN SEGMENT ({stateRule.stateFormName || "STATE FORM"})</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">
            {stateRule.stateName} State Income Tax Return ({currentCode})
          </h2>
          <p className="text-slate-600 text-sm mt-0.5">
            Full statutory rules for all 50 US states, residency apportionment, state additions/subtractions, and local tax schedules.
          </p>
        </div>

        {/* Live State Tax Outcome Badge */}
        <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-200 rounded-lg p-3">
          <div>
            <div className="text-xs text-indigo-700 font-medium">State Tax Liability</div>
            <div className="text-xl font-bold text-indigo-900">
              {formatCurrency(stateResult ? stateResult.stateTaxAfterCredits : 0)}
            </div>
          </div>
          <div className="h-8 w-px bg-indigo-200" />
          <div>
            <div className="text-xs text-indigo-700 font-medium">
              {stateResult && stateResult.stateRefund > 0 ? "State Refund Due" : "State Tax Due"}
            </div>
            <div
              className={`text-lg font-bold ${
                stateResult && stateResult.stateRefund > 0 ? "text-emerald-700" : "text-rose-700"
              }`}
            >
              {formatCurrency(
                stateResult
                  ? stateResult.stateRefund > 0
                    ? stateResult.stateRefund
                    : stateResult.stateAmountOwed
                  : 0
              )}
            </div>
          </div>
        </div>
      </div>

      {/* State Selector & Rules Overview */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <MapPin className="w-5 h-5 text-indigo-600" />
          Select Filing State &amp; Statutory Profile
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select US State</label>
            <select
              value={currentCode}
              onChange={(e) => {
                const newCode = e.target.value as StateCode;
                onUpdateTaxState((p) => ({
                  ...p,
                  taxpayer: { ...p.taxpayer, state: newCode },
                  stateReturn: { ...p.stateReturn, stateCode: newCode },
                }));
              }}
              className="w-full px-3 py-2 border border-indigo-300 rounded-lg text-sm font-bold text-indigo-900 bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              {ALL_US_STATES.map((s) => (
                <option key={s.stateCode} value={s.stateCode}>
                  {s.stateCode} - {s.stateName} ({s.taxModel === "no_tax" ? "No State Income Tax" : s.taxModel.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">State Tax Form Name</label>
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
              <span className="font-bold text-slate-900">{stateRule.stateName} Department of Revenue</span>
              <div className="text-slate-600 font-mono mt-0.5">{stateRule.stateFormName}</div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">State Tax Structure</label>
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
              <span className="font-bold text-slate-900 capitalize">
                {stateRule.taxModel.replace("_", " ")} System
              </span>
              <div className="text-slate-600 mt-0.5">
                {stateRule.taxModel === "no_tax"
                  ? "0.0% (No Individual State Income Tax)"
                  : stateRule.taxModel === "flat"
                  ? `Flat ${(stateRule.flatRatePercent || 0).toFixed(2)}% Rate`
                  : `Progressive Brackets (${stateRule.progressiveBracketsSingle?.length || 0} Tiers)`}
              </div>
            </div>
          </div>
        </div>

        {/* State Notes & Law Reference */}
        <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Statutory Note for {stateRule.stateName}:</span> {stateRule.notes}
          </div>
        </div>
      </div>

      {/* State Residency Questionnaire */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-indigo-600" />
          State Residency &amp; Income Apportionment Questionnaire
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Residency Status in {currentCode}</label>
            <select
              value={sr.residencyStatus}
              onChange={(e) =>
                onUpdateTaxState((p) => ({
                  ...p,
                  stateReturn: { ...p.stateReturn, residencyStatus: e.target.value as StateResidencyStatus },
                }))
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="full_year_resident">Full-Year Resident (100% Taxable)</option>
              <option value="part_year_resident">Part-Year Resident (Apportioned by days/income)</option>
              <option value="non_resident">Non-Resident (Only In-State Sourced Income)</option>
            </select>
          </div>

          {sr.residencyStatus !== "full_year_resident" && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                State Income Apportionment Percentage (%)
              </label>
              <input
                type="number"
                min="1"
                max="100"
                value={sr.residencyPercentage}
                onChange={(e) =>
                  onUpdateTaxState((p) => ({
                    ...p,
                    stateReturn: { ...p.stateReturn, residencyPercentage: Number(e.target.value) },
                  }))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
            </div>
          )}
        </div>
      </div>

      {/* State Additions & Subtractions */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Calculator className="w-5 h-5 text-indigo-600" />
          State Statutory Modifications (Additions &amp; Subtractions to Federal AGI)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Additions */}
          <div className="space-y-3 bg-rose-50/40 p-4 rounded-xl border border-rose-200">
            <h4 className="text-sm font-bold text-rose-900 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-rose-600" />
              State Additions to Income
            </h4>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Out-of-State Municipal Bond Interest ($)
              </label>
              <input
                type="number"
                value={sr.outOfStateMuniBondInterest || 0}
                onChange={(e) =>
                  onUpdateTaxState((p) => ({
                    ...p,
                    stateReturn: { ...p.stateReturn, outOfStateMuniBondInterest: Number(e.target.value) },
                  }))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                placeholder="0"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Other State Statutory Additions ($)
              </label>
              <input
                type="number"
                value={sr.otherStateAdditions || 0}
                onChange={(e) =>
                  onUpdateTaxState((p) => ({
                    ...p,
                    stateReturn: { ...p.stateReturn, otherStateAdditions: Number(e.target.value) },
                  }))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                placeholder="0"
              />
            </div>
          </div>

          {/* Subtractions */}
          <div className="space-y-3 bg-emerald-50/40 p-4 rounded-xl border border-emerald-200">
            <h4 className="text-sm font-bold text-emerald-900 flex items-center gap-1.5">
              <TrendingDown className="w-4 h-4 text-emerald-600" />
              State Subtractions &amp; Exclusions
            </h4>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                U.S. Treasury Bond &amp; T-Bill Interest (Exempt from State Tax) ($)
              </label>
              <input
                type="number"
                value={sr.usTreasuryBondInterest || 0}
                onChange={(e) =>
                  onUpdateTaxState((p) => ({
                    ...p,
                    stateReturn: { ...p.stateReturn, usTreasuryBondInterest: Number(e.target.value) },
                  }))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                placeholder="0"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                State College 529 Plan Contribution Deduction ($)
              </label>
              <input
                type="number"
                value={sr.stateCollege529Deduction || 0}
                onChange={(e) =>
                  onUpdateTaxState((p) => ({
                    ...p,
                    stateReturn: { ...p.stateReturn, stateCollege529Deduction: Number(e.target.value) },
                  }))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                placeholder="0"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                State Pension / Retirement Exclusion ($)
              </label>
              <input
                type="number"
                value={sr.statePensionRetirementExclusion || 0}
                onChange={(e) =>
                  onUpdateTaxState((p) => ({
                    ...p,
                    stateReturn: { ...p.stateReturn, statePensionRetirementExclusion: Number(e.target.value) },
                  }))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                placeholder="0"
              />
            </div>
          </div>
        </div>
      </div>

      {/* State Withholding & Estimated Tax Payments */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-indigo-600" />
          State Tax Withholding &amp; Estimated Payments
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              State Tax Withheld from W-2s (Box 17) ($)
            </label>
            <input
              type="number"
              value={sr.stateTaxWithheldW2s || 0}
              onChange={(e) =>
                onUpdateTaxState((p) => ({
                  ...p,
                  stateReturn: { ...p.stateReturn, stateTaxWithheldW2s: Number(e.target.value) },
                }))
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              State Tax Withheld from 1099s ($)
            </label>
            <input
              type="number"
              value={sr.stateTaxWithheld1099s || 0}
              onChange={(e) =>
                onUpdateTaxState((p) => ({
                  ...p,
                  stateReturn: { ...p.stateReturn, stateTaxWithheld1099s: Number(e.target.value) },
                }))
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              State Estimated Tax Payments Paid ($)
            </label>
            <input
              type="number"
              value={sr.stateEstimatedPaymentsPaid || 0}
              onChange={(e) =>
                onUpdateTaxState((p) => ({
                  ...p,
                  stateReturn: { ...p.stateReturn, stateEstimatedPaymentsPaid: Number(e.target.value) },
                }))
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-mono"
            />
          </div>
        </div>
      </div>

      {/* State-Specific Credits */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            State-Specific Tax Credits
          </h3>
          <button
            onClick={handleAddStateCredit}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add State Credit</span>
          </button>
        </div>

        {(!sr.stateSpecificCredits || sr.stateSpecificCredits.length === 0) ? (
          <div className="text-center py-6 text-slate-400 text-xs border border-dashed border-slate-200 rounded-xl">
            No state specific credits entered. Click "Add State Credit" to claim qualifying in-state property, child or renter tax credits.
          </div>
        ) : (
          <div className="space-y-2">
            {sr.stateSpecificCredits.map((credit, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <input
                  type="text"
                  value={credit.creditName}
                  onChange={(e) => handleUpdateStateCredit(idx, "creditName", e.target.value)}
                  className="flex-1 px-3 py-1.5 border border-slate-300 rounded-md text-xs bg-white"
                  placeholder="Credit Description (e.g. California Renter's Credit)"
                />
                <div className="w-32">
                  <input
                    type="number"
                    value={credit.amount}
                    onChange={(e) => handleUpdateStateCredit(idx, "amount", Number(e.target.value))}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-md text-xs bg-white font-mono"
                    placeholder="Amount ($)"
                  />
                </div>
                <button
                  onClick={() => handleDeleteStateCredit(idx)}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-md"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* State Return Detailed Computation Breakdown */}
      {stateResult && (
        <div className="bg-slate-900 text-white rounded-xl p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <span className="text-[10px] bg-indigo-500/20 text-indigo-300 font-bold px-2 py-0.5 rounded tracking-wide uppercase">
                {stateResult.formName}
              </span>
              <h3 className="text-lg font-black mt-1 text-white">
                {stateResult.stateName} Income Tax Math Pipeline
              </h3>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400">Net State Outcome</span>
              <div
                className={`text-xl font-black font-mono ${
                  stateResult.stateRefund > 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {stateResult.stateRefund > 0
                  ? `Refund: ${formatCurrency(stateResult.stateRefund)}`
                  : `Owed: ${formatCurrency(stateResult.stateAmountOwed)}`}
              </div>
            </div>
          </div>

          <div className="space-y-1.5 text-xs text-slate-300 font-mono">
            {stateResult.calculationExplanation?.map((exp, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-indigo-400">•</span>
                <span>{exp}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Pipeline Save & Continue Bar */}
      {onSaveAndContinue && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            <span className="font-bold text-slate-900">Stage 4 Complete?</span> Save {stateRule.stateName} state return to Firestore and review your Master 1040 Summary.
          </div>
          <button
            type="button"
            onClick={onSaveAndContinue}
            className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-2 shrink-0"
          >
            <span>Save State DB &amp; Continue to Master Summary</span>
            <span>→</span>
          </button>
        </div>
      )}
    </div>
  );
};
