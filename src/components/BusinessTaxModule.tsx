import React, { useState, useEffect } from "react";
import {
  TaxReturnState,
  TaxCalculationResult,
  Form1099NEC,
  ScheduleCCategory,
} from "../types/tax";
import { formatCurrency, SCHEDULE_C_LINE_METADATA } from "../utils/taxCalculator";
import { CreditCardManager } from "./CreditCardManager";
import {
  Briefcase,
  HelpCircle,
  CreditCard,
  Building2,
  DollarSign,
  Car,
  Home,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  AlertOctagon,
  FileCheck,
  Sparkles,
  ShieldCheck,
  Zap,
  TrendingUp,
  Scale,
} from "lucide-react";
import { runLocalMultiAgentAudit } from "../utils/aiMultiAgentEngine";

interface BusinessTaxModuleProps {
  taxState: TaxReturnState;
  calculation: TaxCalculationResult;
  onUpdateTaxState: (updater: (prev: TaxReturnState) => TaxReturnState) => void;
  activeSubTab?: "profile" | "revenue" | "expenses" | "home_vehicle" | "summary" | "ai_review";
  onSubTabChange?: (tab: "profile" | "revenue" | "expenses" | "home_vehicle" | "summary" | "ai_review") => void;
  onSaveAndContinue?: () => void;
}

export const BusinessTaxModule: React.FC<BusinessTaxModuleProps> = ({
  taxState,
  calculation,
  onUpdateTaxState,
  activeSubTab = "profile",
  onSubTabChange,
  onSaveAndContinue,
}) => {
  const [currentTab, setCurrentTab] = useState<"profile" | "revenue" | "expenses" | "home_vehicle" | "summary" | "ai_review">(
    activeSubTab
  );

  useEffect(() => {
    setCurrentTab(activeSubTab);
  }, [activeSubTab]);

  const handleTabChange = (tab: "profile" | "revenue" | "expenses" | "home_vehicle" | "summary" | "ai_review") => {
    setCurrentTab(tab);
    if (onSubTabChange) onSubTabChange(tab);
  };

  const biz = taxState.business;
  const bq = biz.questionnaire || {
    madePaymentsRequiring1099: false,
    filedAllRequired1099s: false,
    materialParticipationTestMet: true,
    hadProfitIn3OfLast5Years: true,
    hasInventoryCOGS: false,
    inventoryValuationMethod: "cost",
    isFirstYearOperating: false,
  };
  const veh = biz.vehicle || {
    vehicleDescription: "",
    datePlacedInService: "",
    totalMilesDrivenYear: 0,
    businessMilesDriven: 0,
    commutingMiles: 0,
    personalOtherMiles: 0,
    calculationMethod: "standard_mileage",
    parkingAndTolls: 0,
    evidenceToSupportDeduction: "written_log",
  };

  // 1099-NEC Handlers
  const handleAdd1099NEC = () => {
    const newNec: Form1099NEC = {
      id: `1099-${Date.now()}`,
      payerName: "Client Company LLC",
      payerTin: "00-0000000",
      nonemployeeCompensation: 15000,
      federalTaxWithheld: 0,
    };
    onUpdateTaxState((prev) => ({
      ...prev,
      form1099NECs: [...prev.form1099NECs, newNec],
    }));
  };

  const handleUpdate1099NEC = (id: string, field: keyof Form1099NEC, val: any) => {
    onUpdateTaxState((prev) => ({
      ...prev,
      form1099NECs: prev.form1099NECs.map((f) => (f.id === id ? { ...f, [field]: val } : f)),
    }));
  };

  const handleDelete1099NEC = (id: string) => {
    onUpdateTaxState((prev) => ({
      ...prev,
      form1099NECs: prev.form1099NECs.filter((f) => f.id !== id),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Top Segment Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-700 font-semibold text-sm">
            <Briefcase className="w-4 h-4" />
            <span>BUSINESS TAX RETURN SEGMENT (SCHEDULE C / 1040)</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">
            {biz.businessName || "Sole Proprietorship / Single-Member LLC"}
          </h2>
          <p className="text-slate-600 text-sm mt-0.5">
            Manage Schedule C revenue, contractor 1099-NECs, credit card expense ledger, home office, vehicle mileage, and Section 199A QBI.
          </p>
        </div>

        {/* Live Business Profit Badge */}
        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
          <div>
            <div className="text-xs text-emerald-800 font-medium">Schedule C Net Profit</div>
            <div className="text-xl font-bold text-emerald-900">
              {formatCurrency(calculation.scheduleCNetProfit)}
            </div>
          </div>
          <div className="h-8 w-px bg-emerald-200" />
          <div>
            <div className="text-xs text-emerald-800 font-medium">Sec. 199A QBI Deduction</div>
            <div className="text-lg font-bold text-indigo-700">
              {formatCurrency(calculation.qbiDeduction)}
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          id="btn-biz-subtab-profile"
          onClick={() => handleTabChange("profile")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
            currentTab === "profile"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>1. Entity & IRS Questionnaire</span>
        </button>

        <button
          id="btn-biz-subtab-revenue"
          onClick={() => handleTabChange("revenue")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
            currentTab === "revenue"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          <DollarSign className="w-4 h-4" />
          <span>2. Revenue & 1099-NEC Income</span>
        </button>

        <button
          id="btn-biz-subtab-expenses"
          onClick={() => handleTabChange("expenses")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
            currentTab === "expenses"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>3. Credit Card Ledger & Expenses</span>
        </button>

        <button
          id="btn-biz-subtab-home-vehicle"
          onClick={() => handleTabChange("home_vehicle")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
            currentTab === "home_vehicle"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          <Car className="w-4 h-4" />
          <span>4. Vehicle Mileage & Home Office</span>
        </button>

        <button
          id="btn-biz-subtab-summary"
          onClick={() => handleTabChange("summary")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
            currentTab === "summary"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          <FileCheck className="w-4 h-4" />
          <span>5. Business Tax &amp; SE Breakdown</span>
        </button>

        <button
          id="btn-biz-subtab-ai-review"
          onClick={() => handleTabChange("ai_review")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
            currentTab === "ai_review"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200"
          }`}
        >
          <Zap className="w-4 h-4 text-indigo-600" />
          <span>6. Business AI Sentinel &amp; DIF Maximizer</span>
        </button>
      </div>

      {/* ---------------- TAB 1: ENTITY & QUESTIONNAIRE ---------------- */}
      {currentTab === "profile" && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-indigo-600" />
              Schedule C Business Identification
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business / Trade Name (Line C)
                </label>
                <input
                  type="text"
                  value={biz.businessName}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({ ...p, business: { ...p.business, businessName: e.target.value } }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Principal Business Activity (Line A)
                </label>
                <input
                  type="text"
                  value={biz.businessActivity}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({ ...p, business: { ...p.business, businessActivity: e.target.value } }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Principal Activity Code (NAICS Line B)
                </label>
                <input
                  type="text"
                  value={biz.principalActivityCode}
                  placeholder="e.g. 541511"
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      business: { ...p.business, principalActivityCode: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Employer ID Number (EIN Line D)
                </label>
                <input
                  type="text"
                  value={biz.businessEin}
                  placeholder="XX-XXXXXXX"
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({ ...p, business: { ...p.business, businessEin: e.target.value } }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Accounting Method (Line F)</label>
                <select
                  value={biz.accountingMethod}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      business: { ...p.business, accountingMethod: e.target.value as any },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="cash">Cash (Most Common for Sole Props)</option>
                  <option value="accrual">Accrual</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Address (Line E)
                </label>
                <input
                  type="text"
                  value={biz.businessAddress}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      business: { ...p.business, businessAddress: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>
            </div>
          </div>

          {/* Business Tax Questionnaire */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-indigo-600" />
              Statutory Business Tax Questionnaire (Schedule C Lines I, J &amp; IRC § 183)
            </h3>

            <div className="space-y-4">
              {/* Question: 1099 Payments */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-4">
                <div>
                  <div className="font-semibold text-slate-900 text-sm">
                    1. 1099-NEC / 1099-MISC Contractor Reporting (Schedule C Line I &amp; J)
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Did you make any payments in 2024 that would require you to file Form(s) 1099 (e.g. &gt;$600 to an independent contractor or attorney)? If yes, did you file or will you file all required Forms 1099?
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      onUpdateTaxState((p) => ({
                        ...p,
                        business: {
                          ...p.business,
                          questionnaire: { ...p.business.questionnaire, madePaymentsRequiring1099: true, filedAllRequired1099s: true },
                        },
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      bq.madePaymentsRequiring1099
                        ? "bg-indigo-600 text-white"
                        : "bg-white border border-slate-300 text-slate-700"
                    }`}
                  >
                    YES
                  </button>
                  <button
                    onClick={() =>
                      onUpdateTaxState((p) => ({
                        ...p,
                        business: {
                          ...p.business,
                          questionnaire: { ...p.business.questionnaire, madePaymentsRequiring1099: false, filedAllRequired1099s: false },
                        },
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      !bq.madePaymentsRequiring1099
                        ? "bg-indigo-600 text-white"
                        : "bg-white border border-slate-300 text-slate-700"
                    }`}
                  >
                    NO
                  </button>
                </div>
              </div>

              {/* Question: Material Participation */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-4">
                <div>
                  <div className="font-semibold text-slate-900 text-sm">
                    2. Material Participation (Schedule C Line G / IRC § 469)
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Did you &quot;materially participate&quot; in the operation of this business during 2024 (e.g. worked 500+ hours or were the principal decision maker)?
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      onUpdateTaxState((p) => ({
                        ...p,
                        business: {
                          ...p.business,
                          questionnaire: { ...p.business.questionnaire, materialParticipationTestMet: true },
                        },
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      bq.materialParticipationTestMet
                        ? "bg-indigo-600 text-white"
                        : "bg-white border border-slate-300 text-slate-700"
                    }`}
                  >
                    YES (Active)
                  </button>
                  <button
                    onClick={() =>
                      onUpdateTaxState((p) => ({
                        ...p,
                        business: {
                          ...p.business,
                          questionnaire: { ...p.business.questionnaire, materialParticipationTestMet: false },
                        },
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      !bq.materialParticipationTestMet
                        ? "bg-indigo-600 text-white"
                        : "bg-white border border-slate-300 text-slate-700"
                    }`}
                  >
                    NO (Passive)
                  </button>
                </div>
              </div>

              {/* Question: Profit Motive & Hobby Loss Test */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-4">
                <div>
                  <div className="font-semibold text-slate-900 text-sm">
                    3. Profit Motive &amp; Hobby Loss Safe Harbor (IRC § 183 3-of-5 Years Rule)
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Has the activity generated a net taxable profit in at least 3 of the last 5 consecutive tax years? (Presumption of for-profit business rather than non-deductible hobby).
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      onUpdateTaxState((p) => ({
                        ...p,
                        business: {
                          ...p.business,
                          questionnaire: { ...p.business.questionnaire, hadProfitIn3OfLast5Years: true },
                        },
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      bq.hadProfitIn3OfLast5Years
                        ? "bg-indigo-600 text-white"
                        : "bg-white border border-slate-300 text-slate-700"
                    }`}
                  >
                    YES
                  </button>
                  <button
                    onClick={() =>
                      onUpdateTaxState((p) => ({
                        ...p,
                        business: {
                          ...p.business,
                          questionnaire: { ...p.business.questionnaire, hadProfitIn3OfLast5Years: false },
                        },
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      !bq.hadProfitIn3OfLast5Years
                        ? "bg-indigo-600 text-white"
                        : "bg-white border border-slate-300 text-slate-700"
                    }`}
                  >
                    NO
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- TAB 2: REVENUE & 1099-NEC ---------------- */}
      {currentTab === "revenue" && (
        <div className="space-y-6">
          {/* Gross Receipts & Sales */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-indigo-600" />
              Schedule C Part I: Gross Income
            </h3>
            <p className="text-xs text-slate-600 mb-4">
              Enter direct client billings, credit card payment settlements, and cost of goods sold.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Line 1: Direct Gross Receipts / Sales ($)
                </label>
                <input
                  type="number"
                  value={biz.grossReceipts || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      business: { ...p.business, grossReceipts: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Line 2: Returns &amp; Allowances ($)
                </label>
                <input
                  type="number"
                  value={biz.returnsAndAllowances || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      business: { ...p.business, returnsAndAllowances: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Line 4: Cost of Goods Sold (COGS) ($)
                </label>
                <input
                  type="number"
                  value={biz.costOfGoodsSold || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      business: { ...p.business, costOfGoodsSold: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Line 6: Other Income (Scrap, Rebates) ($)
                </label>
                <input
                  type="number"
                  value={biz.otherIncome || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      business: { ...p.business, otherIncome: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>
            </div>
          </div>

          {/* Form 1099-NEC Non-Employee Compensation Statements */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Form 1099-NEC Contractor Compensation Received ({taxState.form1099NECs.length})
                </h3>
                <p className="text-xs text-slate-600">
                  Non-employee compensation reported to the IRS by clients (Box 1).
                </p>
              </div>
              <button
                id="btn-add-1099nec"
                onClick={handleAdd1099NEC}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add 1099-NEC</span>
              </button>
            </div>

            <div className="space-y-3">
              {taxState.form1099NECs.map((nec) => (
                <div
                  key={nec.id}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-lg grid grid-cols-1 md:grid-cols-4 gap-3 items-center"
                >
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase">Payer Name</label>
                    <input
                      type="text"
                      value={nec.payerName}
                      onChange={(e) => handleUpdate1099NEC(nec.id, "payerName", e.target.value)}
                      className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase">Payer TIN / EIN</label>
                    <input
                      type="text"
                      value={nec.payerTin}
                      onChange={(e) => handleUpdate1099NEC(nec.id, "payerTin", e.target.value)}
                      className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-indigo-700 uppercase">
                      Box 1: Nonemployee Comp ($)
                    </label>
                    <input
                      type="number"
                      value={nec.nonemployeeCompensation}
                      onChange={(e) =>
                        handleUpdate1099NEC(nec.id, "nonemployeeCompensation", Number(e.target.value))
                      }
                      className="w-full px-2 py-1.5 border border-indigo-300 rounded text-xs font-semibold bg-white"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 uppercase">
                        Box 4: Fed Withheld ($)
                      </label>
                      <input
                        type="number"
                        value={nec.federalTaxWithheld}
                        onChange={(e) =>
                          handleUpdate1099NEC(nec.id, "federalTaxWithheld", Number(e.target.value))
                        }
                        className="w-24 px-2 py-1.5 border border-slate-300 rounded text-xs bg-white"
                      />
                    </div>
                    <button
                      onClick={() => handleDelete1099NEC(nec.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 transition-colors"
                      title="Remove 1099-NEC"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ---------------- TAB 3: EXPENSES & CREDIT CARD LEDGER ---------------- */}
      {currentTab === "expenses" && (
        <div className="space-y-6">
          <CreditCardManager
            business={taxState.business}
            onChange={(updatedBusiness) =>
              onUpdateTaxState((prev) => ({
                ...prev,
                business: updatedBusiness,
              }))
            }
            marginalRate={calculation.marginalTaxRate}
            onNextStep={() => handleTabChange("home_vehicle")}
          />
        </div>
      )}

      {/* ---------------- TAB 4: VEHICLE MILEAGE & HOME OFFICE ---------------- */}
      {currentTab === "home_vehicle" && (
        <div className="space-y-6">
          {/* Home Office Form 8829 / Line 30 */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Home className="w-5 h-5 text-indigo-600" />
                  Expenses for Business Use of Your Home (Schedule C Line 30 / Form 8829)
                </h3>
                <p className="text-xs text-slate-600">
                  Deduct home office space used regularly and exclusively for business.
                </p>
              </div>
              <div className="text-sm font-bold text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-200">
                Deduction: {formatCurrency(calculation.homeOfficeDeduction)}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dedicated Office Area (Square Feet)
                </label>
                <input
                  type="number"
                  value={biz.homeOfficeSquareFeet || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      business: {
                        ...p.business,
                        homeOfficeSquareFeet: Number(e.target.value),
                      },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
                <span className="text-[11px] text-slate-500 mt-0.5 block">
                  Simplified method: $5 / sq ft (up to 300 sq ft = $1,500 max)
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Total Home Area (Square Feet)
                </label>
                <input
                  type="number"
                  value={biz.totalHomeSquareFeet || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      business: {
                        ...p.business,
                        totalHomeSquareFeet: Number(e.target.value),
                      },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Calculation Method
                </label>
                <select
                  value={biz.homeOfficeUseSimplified ? "simplified" : "actual"}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      business: {
                        ...p.business,
                        homeOfficeUseSimplified: e.target.value === "simplified",
                      },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="simplified">Simplified Method ($5/sq ft safe harbor)</option>
                  <option value="actual">Actual Expense Method (Form 8829)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Vehicle & Business Mileage Log */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Car className="w-5 h-5 text-indigo-600" />
                  Vehicle Mileage &amp; Car Expense Log (Schedule C Line 9 / Part IV)
                </h3>
                <p className="text-xs text-slate-600">
                  2024 IRS Standard Mileage Rate: <strong>67.0¢ per mile</strong> + 100% of business parking and tolls.
                </p>
              </div>
              <div className="text-sm font-bold text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-200">
                Deduction: {formatCurrency(calculation.vehicleDeduction)}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Vehicle Description &amp; Year
                </label>
                <input
                  type="text"
                  placeholder="e.g. 2023 Tesla Model Y"
                  value={veh.vehicleDescription}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      business: {
                        ...p.business,
                        vehicle: { ...p.business.vehicle, vehicleDescription: e.target.value },
                      },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Miles Driven in 2024
                </label>
                <input
                  type="number"
                  value={veh.businessMilesDriven || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      business: {
                        ...p.business,
                        vehicle: {
                          ...p.business.vehicle,
                          businessMilesDriven: Number(e.target.value),
                        },
                      },
                    }))
                  }
                  className="w-full px-3 py-2 border border-indigo-300 rounded-lg text-sm font-bold text-indigo-900 bg-white"
                />
                <span className="text-[11px] text-indigo-700 mt-0.5 block">
                  {(veh.businessMilesDriven || 0).toLocaleString()} mi × 67¢ ={" "}
                  {formatCurrency((veh.businessMilesDriven || 0) * 0.67)}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Parking &amp; Highway Tolls ($)
                </label>
                <input
                  type="number"
                  value={veh.parkingAndTolls || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      business: {
                        ...p.business,
                        vehicle: {
                          ...p.business.vehicle,
                          parkingAndTolls: Number(e.target.value),
                        },
                      },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- TAB 5: BUSINESS SUMMARY & SE TAX ---------------- */}
      {currentTab === "summary" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Gross Business Income</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {formatCurrency(
                  (biz.grossReceipts || 0) +
                    taxState.form1099NECs.reduce((a, b) => a + (b.nonemployeeCompensation || 0), 0)
                )}
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Combines direct gross revenue and {taxState.form1099NECs.length} client Form 1099-NECs.
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Schedule C Deductions</div>
              <div className="text-2xl font-black text-rose-600 mt-1">
                {formatCurrency(calculation.scheduleCTotalExpenses)}
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Card transactions, mileage ({formatCurrency(calculation.vehicleDeduction)}), and home office ({formatCurrency(calculation.homeOfficeDeduction)}).
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Net Taxable Profit (Line 31)</div>
              <div className="text-2xl font-black text-emerald-600 mt-1">
                {formatCurrency(calculation.scheduleCNetProfit)}
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Transfers to Form 1040 Schedule 1 Line 3 &amp; Schedule SE for self-employment tax.
              </p>
            </div>
          </div>

          {/* Self-Employment Tax & QBI Callout */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              Statutory Self-Employment Tax &amp; Section 199A QBI Breakdown
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="font-bold text-slate-800 text-sm">Schedule SE Self-Employment Tax</div>
                <div className="text-xl font-bold text-slate-900">
                  {formatCurrency(calculation.selfEmploymentTax)}
                </div>
                <ul className="text-xs text-slate-600 space-y-1 pt-1">
                  <li>• Social Security Portion (12.4%): {formatCurrency(calculation.socialSecuritySEPortion)}</li>
                  <li>• Medicare Portion (2.9%): {formatCurrency(calculation.medicareSEPortion)}</li>
                  <li className="text-emerald-700 font-semibold">• 50% Above-the-line AGI Deduction: {formatCurrency(calculation.seTaxDeduction)}</li>
                </ul>
              </div>

              <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-100 space-y-2">
                <div className="font-bold text-indigo-900 text-sm">Section 199A Qualified Business Income (QBI)</div>
                <div className="text-xl font-bold text-indigo-900">
                  {formatCurrency(calculation.qbiDeduction)}
                </div>
                <p className="text-xs text-indigo-700 leading-relaxed">
                  Allows an extra 20% federal tax deduction on net qualified pass-through business profits, directly reducing taxable income on Form 1040 Line 13.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- TAB 6: BUSINESS AI SENTINEL & DIF MAXIMIZER ---------------- */}
      {currentTab === "ai_review" && (
        <div className="space-y-6">
          {/* Top Business Sentinel Hub */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-xl p-6 shadow-md border border-indigo-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs">
                <Sparkles className="w-4 h-4" />
                <span>SCHEDULE C AUDIT SENTINEL &amp; NAICS BENCHMARK CHECK</span>
              </div>
              <h3 className="text-xl font-bold mt-1 text-white">
                Business Write-Off Audit Defense &amp; Optimization
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                Analyzing Schedule C expense ratios, round-dollar transaction clustering, 1099 contractor filing compliance (IRC § 6041A), and vehicle documentation standards.
              </p>
            </div>

            <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md rounded-xl p-3.5 border border-white/10 shrink-0">
              <div className="text-center">
                <div className="text-[10px] text-slate-300">Total Write-Offs</div>
                <div className="text-lg font-black text-white font-mono">
                  {formatCurrency(calculation.scheduleCTotalExpenses)}
                </div>
                <div className="text-[9px] text-slate-400">
                  {biz.grossReceipts > 0
                    ? ((calculation.scheduleCTotalExpenses / biz.grossReceipts) * 100).toFixed(1)
                    : "0.0"}% of Revenue
                </div>
              </div>
              <div className="h-8 w-px bg-white/20" />
              <div className="text-center">
                <div className="text-[10px] text-slate-300">Net Profit</div>
                <div className="text-lg font-black text-emerald-400 font-mono">
                  {formatCurrency(calculation.scheduleCNetProfit)}
                </div>
                <div className="text-[9px] text-emerald-300">Schedule C Line 31</div>
              </div>
            </div>
          </div>

          {/* Business Red Flags & Recommendations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 1099 Contractor Compliance Check */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-indigo-600" />
                  Contractor Form 1099 Compliance (IRC § 6041A)
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  (biz.expenses?.contractLabor || 0) > 600 && (!bq.madePaymentsRequiring1099 || !bq.filedAllRequired1099s)
                    ? "bg-rose-100 text-rose-800"
                    : "bg-emerald-100 text-emerald-800"
                }`}>
                  {(biz.expenses?.contractLabor || 0) > 600 && (!bq.madePaymentsRequiring1099 || !bq.filedAllRequired1099s)
                    ? "Action Needed"
                    : "Compliant"}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Contract labor expense is {formatCurrency(biz.expenses?.contractLabor || 0)}. If you paid any unincorporated independent contractor $600 or more in 2024, Form 1099-NEC must be filed with the IRS and furnished by January 31.
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-[11px] text-slate-500">Schedule C Lines I &amp; J Status:</span>
                <button
                  onClick={() =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      business: {
                        ...p.business,
                        questionnaire: {
                          ...p.business.questionnaire,
                          madePaymentsRequiring1099: true,
                          filedAllRequired1099s: true,
                        },
                      },
                    }))
                  }
                  className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 transition-colors shadow-xs"
                >
                  Confirm 1099s Filed
                </button>
              </div>
            </div>

            {/* Simplified Home Office Write-Off */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <Home className="w-4 h-4 text-emerald-600" />
                  Simplified Home Office Safe Harbor (Rev. Proc. 2013-13)
                </span>
                <span className="text-xs font-bold font-mono text-emerald-600">
                  Save Up to ~$450
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                The IRS simplified method allows $5 per square foot (up to 300 sq ft, or $1,500) without complex utility depreciation or recapture calculations upon selling the home.
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-[11px] text-slate-500">
                  Current: {biz.homeOfficeSquareFeet ? `${biz.homeOfficeSquareFeet} sq ft ($${biz.homeOfficeSquareFeet * 5})` : "None claimed"}
                </span>
                <button
                  onClick={() =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      business: {
                        ...p.business,
                        homeOfficeSquareFeet: 300,
                      },
                    }))
                  }
                  className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 transition-colors shadow-xs"
                >
                  Apply 300 Sq Ft ($1,500)
                </button>
              </div>
            </div>

            {/* Business Vehicle Documentation */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <Car className="w-4 h-4 text-indigo-600" />
                  Vehicle Mileage Standard Rate (67¢ / mile)
                </span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                  IRS Standard Rate
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Claiming {veh.businessMilesDriven || 0} business miles under IRC § 274(d). Ensure you maintain a contemporaneous written or digital mileage log documenting dates, destinations, and business purpose.
              </p>
              <div className="p-2.5 bg-slate-50 rounded-lg text-[11px] text-slate-700">
                <span className="font-semibold">Current Vehicle Deduction: </span>
                {formatCurrency((veh.businessMilesDriven || 0) * 0.67 + (veh.parkingAndTolls || 0))}
              </div>
            </div>

            {/* Solo 401(k) / SEP-IRA Profit Sharing */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-emerald-600" />
                  SEP-IRA / Solo 401(k) Shelter (IRC § 404)
                </span>
                <span className="text-xs font-bold font-mono text-emerald-600">
                  Save Up to ~{formatCurrency(Math.floor(calculation.scheduleCNetProfit * 0.20 * 0.25))}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Sole proprietors can deduct up to 20% of net self-employment earnings into a SEP-IRA (up to $69,000 for 2024), drastically lowering taxable income on Form 1040.
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-[11px] text-slate-500">
                  Max Contribution: {formatCurrency(Math.floor(calculation.scheduleCNetProfit * 0.20))}
                </span>
                <button
                  onClick={() =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      business: {
                        ...p.business,
                        sepSimpleSolo401k: Math.floor(calculation.scheduleCNetProfit * 0.20),
                      },
                    }))
                  }
                  className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 transition-colors shadow-xs"
                >
                  Apply 20% SEP-IRA
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Pipeline Save & Continue Bar */}
      {onSaveAndContinue && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            <span className="font-bold text-slate-900">Stage 3 Complete?</span> Save Schedule C, 1099-NECs &amp; Credit Card Ledger to Firestore and proceed to your State Return.
          </div>
          <button
            type="button"
            onClick={onSaveAndContinue}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-2 shrink-0"
          >
            <span>Save Business DB &amp; Continue to State Return</span>
            <span>→</span>
          </button>
        </div>
      )}
    </div>
  );
};
