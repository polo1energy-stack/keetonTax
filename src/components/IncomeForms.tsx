import React, { useState } from "react";
import {
  Receipt,
  Plus,
  Trash2,
  DollarSign,
  Briefcase,
  TrendingUp,
  HeartPulse,
  PiggyBank,
  CheckCircle,
  HelpCircle,
} from "lucide-react";
import {
  W2Entry,
  Form1099NEC,
  OtherIncomeAdjustments,
  TaxPaymentsEstimated,
} from "../types/tax";
import { formatCurrency } from "../utils/taxCalculator";

interface IncomeFormsProps {
  w2s: W2Entry[];
  form1099NECs: Form1099NEC[];
  otherIncome: OtherIncomeAdjustments;
  payments: TaxPaymentsEstimated;
  onChangeW2s: (w2s: W2Entry[]) => void;
  onChange1099s: (f1099s: Form1099NEC[]) => void;
  onChangeOtherIncome: (other: OtherIncomeAdjustments) => void;
  onChangePayments: (payments: TaxPaymentsEstimated) => void;
  onNextStep: () => void;
}

export const IncomeForms: React.FC<IncomeFormsProps> = ({
  w2s,
  form1099NECs,
  otherIncome,
  payments,
  onChangeW2s,
  onChange1099s,
  onChangeOtherIncome,
  onChangePayments,
  onNextStep,
}) => {
  // W-2 Handlers
  const handleAddW2 = () => {
    const newW2: W2Entry = {
      id: `w2-${Date.now()}`,
      employerName: "",
      employerEin: "",
      wages: 0,
      federalTaxWithheld: 0,
      socialSecurityWages: 0,
      socialSecurityTaxWithheld: 0,
      medicareWages: 0,
      medicareTaxWithheld: 0,
      stateCode: "CA",
      stateWages: 0,
      stateTaxWithheld: 0,
    };
    onChangeW2s([...w2s, newW2]);
  };

  const handleUpdateW2 = (id: string, field: keyof W2Entry, value: any) => {
    const updated = w2s.map((w) => {
      if (w.id === id) {
        return { ...w, [field]: value };
      }
      return w;
    });
    onChangeW2s(updated);
  };

  const handleDeleteW2 = (id: string) => {
    onChangeW2s(w2s.filter((w) => w.id !== id));
  };

  // 1099 Handlers
  const handleAdd1099 = () => {
    const new1099: Form1099NEC = {
      id: `1099-${Date.now()}`,
      payerName: "",
      payerTin: "",
      nonemployeeCompensation: 0,
      federalTaxWithheld: 0,
    };
    onChange1099s([...form1099NECs, new1099]);
  };

  const handleUpdate1099 = (id: string, field: keyof Form1099NEC, value: any) => {
    const updated = form1099NECs.map((f) => {
      if (f.id === id) {
        return { ...f, [field]: value };
      }
      return f;
    });
    onChange1099s(updated);
  };

  const handleDelete1099 = (id: string) => {
    onChange1099s(form1099NECs.filter((f) => f.id !== id));
  };

  const updateOtherIncome = <K extends keyof OtherIncomeAdjustments>(
    field: K,
    val: number
  ) => {
    onChangeOtherIncome({
      ...otherIncome,
      [field]: val,
    });
  };

  const updatePayments = <K extends keyof TaxPaymentsEstimated>(
    field: K,
    val: number
  ) => {
    onChangePayments({
      ...payments,
      [field]: val,
    });
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto py-4">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-slate-900 text-emerald-400 rounded-xl shadow-xs">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Income, W-2s, 1099-NEC & Above-The-Line Adjustments
            </h2>
            <p className="text-sm text-slate-500">
              Report employee wages (W-2), 1099 non-employee compensation, investment returns, HSA, and retirement contributions.
            </p>
          </div>
        </div>
      </div>

      {/* 1. W-2 Wage Statements */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-blue-600" />
              <span>1. Form W-2 Wage and Tax Statements (Form 1040 Line 1a)</span>
            </h3>
            <p className="text-xs text-slate-500">
              Add W-2s for primary taxpayer and spouse.
            </p>
          </div>

          <button
            type="button"
            id="add-w2-btn"
            onClick={handleAddW2}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add W-2
          </button>
        </div>

        {w2s.length === 0 ? (
          <div className="text-center py-6 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
            <p className="text-xs text-slate-500 mb-2">No W-2 wage statements added.</p>
            <button
              type="button"
              onClick={handleAddW2}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              + Add W-2 Form
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {w2s.map((w, idx) => (
              <div
                key={w.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                  <span className="font-bold text-xs text-slate-800">
                    W-2 #{idx + 1}: {w.employerName || "Untitled Employer"}
                  </span>
                  <button
                    onClick={() => handleDeleteW2(w.id)}
                    className="text-red-500 hover:text-red-700 text-xs flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="md:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Employer's Name (Box c)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Apex Cloud Innovations Inc"
                      value={w.employerName}
                      onChange={(e) => handleUpdateW2(w.id, "employerName", e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Employer EIN (Box b)
                    </label>
                    <input
                      type="text"
                      placeholder="XX-XXXXXXX"
                      value={w.employerEin}
                      onChange={(e) => handleUpdateW2(w.id, "employerEin", e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Box 1: Wages, Tips, Compensation *
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={w.wages || ""}
                      onChange={(e) =>
                        handleUpdateW2(w.id, "wages", Number(e.target.value))
                      }
                      placeholder="0.00"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Box 2: Federal Income Tax Withheld *
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={w.federalTaxWithheld || ""}
                      onChange={(e) =>
                        handleUpdateW2(w.id, "federalTaxWithheld", Number(e.target.value))
                      }
                      placeholder="0.00"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono font-bold text-emerald-700"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Box 3: Social Security Wages
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={w.socialSecurityWages || ""}
                      onChange={(e) =>
                        handleUpdateW2(w.id, "socialSecurityWages", Number(e.target.value))
                      }
                      placeholder="0.00"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Box 5: Medicare Wages
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={w.medicareWages || ""}
                      onChange={(e) =>
                        handleUpdateW2(w.id, "medicareWages", Number(e.target.value))
                      }
                      placeholder="0.00"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Box 17: State Tax Withheld
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={w.stateTaxWithheld || ""}
                      onChange={(e) =>
                        handleUpdateW2(w.id, "stateTaxWithheld", Number(e.target.value))
                      }
                      placeholder="0.00"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. 1099-NEC Nonemployee Compensation */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Receipt className="w-5 h-5 text-indigo-600" />
              <span>2. Form 1099-NEC (Nonemployee Compensation)</span>
            </h3>
            <p className="text-xs text-slate-500">
              Direct payments from independent clients or platforms (flows to Schedule C gross revenue).
            </p>
          </div>

          <button
            type="button"
            id="add-1099-btn"
            onClick={handleAdd1099}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add 1099-NEC
          </button>
        </div>

        {form1099NECs.length === 0 ? (
          <div className="text-center py-4 border border-dashed border-slate-200 rounded-xl bg-slate-50 text-xs text-slate-500">
            No 1099-NEC forms reported.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {form1099NECs.map((f, idx) => (
              <div
                key={f.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">1099-NEC #{idx + 1}</span>
                  <button
                    onClick={() => handleDelete1099(f.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-0.5">
                    Payer Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Stratos Global Media LLC"
                    value={f.payerName}
                    onChange={(e) => handleUpdate1099(f.id, "payerName", e.target.value)}
                    className="w-full px-2 py-1 border border-slate-300 rounded bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-medium text-slate-700 mb-0.5">
                      Box 1: Nonemployee Comp ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={f.nonemployeeCompensation || ""}
                      onChange={(e) =>
                        handleUpdate1099(
                          f.id,
                          "nonemployeeCompensation",
                          Number(e.target.value)
                        )
                      }
                      placeholder="0.00"
                      className="w-full px-2 py-1 border border-slate-300 rounded bg-white font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-slate-700 mb-0.5">
                      Box 4: Fed Tax Withheld ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={f.federalTaxWithheld || ""}
                      onChange={(e) =>
                        handleUpdate1099(
                          f.id,
                          "federalTaxWithheld",
                          Number(e.target.value)
                        )
                      }
                      placeholder="0.00"
                      className="w-full px-2 py-1 border border-slate-300 rounded bg-white font-mono"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Interest, Dividends & Capital Gains */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-emerald-600" />
          <span>3. Investments & Capital Gains (Form 1040 Lines 2b, 3b, 7)</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Taxable Interest (Line 2b / 1099-INT)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">$</span>
              <input
                type="number"
                min="0"
                value={otherIncome.taxableInterest || ""}
                onChange={(e) => updateOtherIncome("taxableInterest", Number(e.target.value))}
                placeholder="0"
                className="w-full pl-6 pr-2 py-1.5 border border-slate-300 rounded font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Ordinary Dividends (Line 3b / 1099-DIV)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">$</span>
              <input
                type="number"
                min="0"
                value={otherIncome.ordinaryDividends || ""}
                onChange={(e) => updateOtherIncome("ordinaryDividends", Number(e.target.value))}
                placeholder="0"
                className="w-full pl-6 pr-2 py-1.5 border border-slate-300 rounded font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Net Capital Gain or (Loss) (Line 7 / 1099-B)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">$</span>
              <input
                type="number"
                value={otherIncome.capitalGainsLoss || ""}
                onChange={(e) => updateOtherIncome("capitalGainsLoss", Number(e.target.value))}
                placeholder="0"
                className="w-full pl-6 pr-2 py-1.5 border border-slate-300 rounded font-mono"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 4. Above-the-Line Adjustments to Income (Schedule 1 Part II) */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <PiggyBank className="w-5 h-5 text-purple-600" />
          <span>4. Above-the-Line Tax Adjustments (Schedule 1 Part II)</span>
        </h3>
        <p className="text-xs text-slate-500">
          These dollar-for-dollar deductions reduce your Adjusted Gross Income (AGI) before standard or itemized deductions.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Self-Employed Health Insurance (Line 17)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">$</span>
              <input
                type="number"
                min="0"
                value={otherIncome.selfEmployedHealthInsurance || ""}
                onChange={(e) =>
                  updateOtherIncome("selfEmployedHealthInsurance", Number(e.target.value))
                }
                placeholder="0"
                className="w-full pl-6 pr-2 py-1.5 border border-slate-300 rounded font-mono"
              />
            </div>
            <span className="text-[10px] text-slate-400">
              Medical & dental premiums paid for yourself & family.
            </span>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              SEP-IRA, SIMPLE, or Solo 401(k) (Line 16)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">$</span>
              <input
                type="number"
                min="0"
                value={otherIncome.sepSimpleRetirement || ""}
                onChange={(e) =>
                  updateOtherIncome("sepSimpleRetirement", Number(e.target.value))
                }
                placeholder="0"
                className="w-full pl-6 pr-2 py-1.5 border border-slate-300 rounded font-mono"
              />
            </div>
            <span className="text-[10px] text-slate-400">
              Self-employed retirement plan contributions.
            </span>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Health Savings Account (HSA) (Line 13)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">$</span>
              <input
                type="number"
                min="0"
                value={otherIncome.hsaDeduction || ""}
                onChange={(e) => updateOtherIncome("hsaDeduction", Number(e.target.value))}
                placeholder="0"
                className="w-full pl-6 pr-2 py-1.5 border border-slate-300 rounded font-mono"
              />
            </div>
            <span className="text-[10px] text-slate-400">
              Form 8889 HSA pre-tax contributions.
            </span>
          </div>
        </div>
      </div>

      {/* 5. Estimated Tax Payments Paid (Form 1040-ES) */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900">
          5. Estimated Tax Payments & Prior Year Overpayment (Line 26)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              2024 Estimated Federal Tax Payments Paid (1040-ES)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">$</span>
              <input
                id="estimated-taxes-paid"
                type="number"
                min="0"
                value={payments.estimatedFederalTaxesPaid || ""}
                onChange={(e) =>
                  updatePayments("estimatedFederalTaxesPaid", Number(e.target.value))
                }
                placeholder="0"
                className="w-full pl-6 pr-2 py-1.5 border border-slate-300 rounded font-mono font-bold text-blue-700"
              />
            </div>
            <span className="text-[11px] text-slate-400">
              Quarterly estimated taxes paid via EFTPS or IRS DirectPay.
            </span>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              2023 Overpayment Applied to 2024
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">$</span>
              <input
                type="number"
                min="0"
                value={payments.priorYearOverpaymentApplied || ""}
                onChange={(e) =>
                  updatePayments("priorYearOverpaymentApplied", Number(e.target.value))
                }
                placeholder="0"
                className="w-full pl-6 pr-2 py-1.5 border border-slate-300 rounded font-mono"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex justify-end pt-4">
        <button
          type="button"
          onClick={onNextStep}
          className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-2"
        >
          <span>Continue to Calculations & Summary</span>
          <span>→</span>
        </button>
      </div>
    </div>
  );
};
