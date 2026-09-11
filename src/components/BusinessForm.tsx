import React from "react";
import {
  Building2,
  DollarSign,
  Home,
  CheckCircle,
  AlertCircle,
  HelpCircle,
  CreditCard,
} from "lucide-react";
import { BusinessInfo, ScheduleCCategory } from "../types/tax";
import { formatCurrency, SCHEDULE_C_LINE_METADATA } from "../utils/taxCalculator";

interface BusinessFormProps {
  business: BusinessInfo;
  onChange: (updated: BusinessInfo) => void;
  onNavigateToCreditCards: () => void;
  onNextStep: () => void;
  totalCreditCardExpenses: number;
}

export const BusinessForm: React.FC<BusinessFormProps> = ({
  business,
  onChange,
  onNavigateToCreditCards,
  onNextStep,
  totalCreditCardExpenses,
}) => {
  const updateField = <K extends keyof BusinessInfo>(field: K, value: BusinessInfo[K]) => {
    onChange({ ...business, [field]: value });
  };

  const updateManualExpense = (category: ScheduleCCategory, value: number) => {
    onChange({
      ...business,
      manualAdditionalExpenses: {
        ...business.manualAdditionalExpenses,
        [category]: value,
      },
    });
  };

  // Home office simplified calculation ($5 per sq ft up to 300 sq ft)
  const homeOfficeDeduction = business.homeOfficeSquareFeet
    ? Math.min(300, business.homeOfficeSquareFeet) * 5
    : 0;

  const grossIncome =
    (Number(business.grossReceipts) || 0) -
    (Number(business.returnsAndAllowances) || 0) -
    (Number(business.costOfGoodsSold) || 0) +
    (Number(business.otherIncome) || 0);

  return (
    <div className="space-y-8 max-w-5xl mx-auto py-4">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-slate-900 text-emerald-400 rounded-xl shadow-xs">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                IRS Schedule C (Form 1040) - Business & Sole Proprietorship
              </h2>
              <p className="text-sm text-slate-500">
                Report profit or loss from your business, freelance consulting, gig work, or independent contractor services.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 1. Business Profile */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900">
          1. Business Entity & Identification
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Business or Trade Name (Line C)
            </label>
            <input
              id="business-name"
              type="text"
              value={business.businessName}
              onChange={(e) => updateField("businessName", e.target.value)}
              placeholder="e.g. Vance Digital Architectures LLC"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Employer ID Number (EIN) (Line D)
            </label>
            <input
              id="business-ein"
              type="text"
              value={business.businessEin}
              onChange={(e) => updateField("businessEin", e.target.value)}
              placeholder="XX-XXXXXXX"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Principal Business or Professional Activity (Line A)
            </label>
            <input
              id="business-activity"
              type="text"
              value={business.businessActivity}
              onChange={(e) => updateField("businessActivity", e.target.value)}
              placeholder="e.g. Software Consulting & Digital Architectures"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              IRS 6-Digit Activity Code (Line B)
            </label>
            <input
              id="business-activity-code"
              type="text"
              maxLength={6}
              value={business.principalActivityCode}
              onChange={(e) => updateField("principalActivityCode", e.target.value)}
              placeholder="541511"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
            />
            <span className="text-[10px] text-slate-400">
              e.g., 541511 (Computer Systems Design), 541800 (Advertising), 541600 (Management Consulting)
            </span>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Business Physical Address (Line E)
            </label>
            <input
              id="business-address"
              type="text"
              value={business.businessAddress}
              onChange={(e) => updateField("businessAddress", e.target.value)}
              placeholder="742 Montgomery St Ste 400, San Francisco CA 94111"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Accounting Method (Line F)
            </label>
            <select
              id="business-accounting-method"
              value={business.accountingMethod}
              onChange={(e) =>
                updateField("accountingMethod", e.target.value as "cash" | "accrual" | "other")
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="cash">1. Cash (Most Common)</option>
              <option value="accrual">2. Accrual</option>
              <option value="other">3. Other</option>
            </select>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-6 text-xs text-slate-700">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={business.questionnaire?.materialParticipationTestMet ?? business.materialParticipation ?? true}
              onChange={(e) => {
                onChange({
                  ...business,
                  materialParticipation: e.target.checked,
                  questionnaire: {
                    ...business.questionnaire,
                    materialParticipationTestMet: e.target.checked,
                  },
                });
              }}
              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
            />
            <span>Materially participated in the operation of this business (Line G)</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={business.questionnaire?.isFirstYearOperating ?? business.startedThisYear ?? false}
              onChange={(e) => {
                onChange({
                  ...business,
                  startedThisYear: e.target.checked,
                  questionnaire: {
                    ...business.questionnaire,
                    isFirstYearOperating: e.target.checked,
                  },
                });
              }}
              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
            />
            <span>Started or acquired this business during 2024 (Line H)</span>
          </label>
        </div>
      </div>

      {/* 2. Schedule C Part I: Gross Income */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-600" />
            <span>2. Schedule C Part I: Gross Income & Revenue</span>
          </h3>
          <div className="text-right">
            <span className="text-xs text-slate-500">Gross Business Income (Line 7): </span>
            <span className="text-sm font-bold text-emerald-600 font-mono">
              {formatCurrency(grossIncome)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Gross Receipts or Sales (Line 1)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500 text-sm">
                $
              </span>
              <input
                id="gross-receipts"
                type="number"
                min="0"
                value={business.grossReceipts || ""}
                onChange={(e) => updateField("grossReceipts", Number(e.target.value))}
                placeholder="0"
                className="w-full pl-7 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
            <span className="text-[11px] text-slate-400">
              Total invoiced sales, cash payments, or client retainers received.
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Returns and Allowances (Line 2)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500 text-sm">
                $
              </span>
              <input
                id="returns-allowances"
                type="number"
                min="0"
                value={business.returnsAndAllowances || ""}
                onChange={(e) => updateField("returnsAndAllowances", Number(e.target.value))}
                placeholder="0"
                className="w-full pl-7 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
            <span className="text-[11px] text-slate-400">
              Customer refunds or discounts provided.
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Cost of Goods Sold (COGS) (Line 4)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500 text-sm">
                $
              </span>
              <input
                id="cogs"
                type="number"
                min="0"
                value={business.costOfGoodsSold || ""}
                onChange={(e) => updateField("costOfGoodsSold", Number(e.target.value))}
                placeholder="0"
                className="w-full pl-7 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
            <span className="text-[11px] text-slate-400">
              Inventory raw materials or wholesale product acquisition costs.
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Other Business Income (Line 6)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500 text-sm">
                $
              </span>
              <input
                id="other-business-income"
                type="number"
                min="0"
                value={business.otherIncome || ""}
                onChange={(e) => updateField("otherIncome", Number(e.target.value))}
                placeholder="0"
                className="w-full pl-7 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
            <span className="text-[11px] text-slate-400">
              Interest on business accounts, awards, or secondary merchant credits.
            </span>
          </div>
        </div>
      </div>

      {/* 3. Credit Card Expense Engine Promo Card */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 rounded-xl border border-indigo-800 p-6 text-white shadow-md flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="p-2 bg-indigo-500/30 rounded-lg text-indigo-300 border border-indigo-400/30">
              <CreditCard className="w-5 h-5" />
            </span>
            <h4 className="font-bold text-base text-slate-100">
              Credit Card Transaction Deduction Ledger
            </h4>
          </div>
          <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
            Manage your Chase, Amex, Capital One, or personal credit card transactions. Use AI to auto-categorize software, travel, 50% business meals, supplies, and office expenses into Schedule C lines.
          </p>
          <div className="flex items-center gap-4 text-xs pt-1">
            <span className="text-emerald-400 font-semibold">
              Currently Deducted: {formatCurrency(totalCreditCardExpenses)}
            </span>
            <span className="text-slate-400">
              ({business.creditCardTransactions.length} transactions logged)
            </span>
          </div>
        </div>

        <button
          type="button"
          id="manage-credit-cards-btn"
          onClick={onNavigateToCreditCards}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-indigo-600/30 whitespace-nowrap transition-all cursor-pointer flex items-center gap-2"
        >
          <CreditCard className="w-4 h-4" />
          <span>Open Credit Card Ledger →</span>
        </button>
      </div>

      {/* 4. Home Office Deduction (Line 30) */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Home className="w-5 h-5 text-purple-600" />
            <span>4. Simplified Home Office Deduction (Line 30)</span>
          </h3>
          <span className="text-xs font-bold text-purple-700 font-mono bg-purple-50 px-2 py-1 rounded border border-purple-200">
            Deduction: {formatCurrency(homeOfficeDeduction)}
          </span>
        </div>

        <p className="text-xs text-slate-500">
          The IRS Simplified Method allows $5 per square foot of dedicated home office space (up to a maximum of 300 sq ft = $1,500 deduction).
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Dedicated Office Area (Sq. Ft.)
            </label>
            <input
              id="home-office-sqft"
              type="number"
              min="0"
              max="5000"
              value={business.homeOfficeSquareFeet || ""}
              onChange={(e) => updateField("homeOfficeSquareFeet", Number(e.target.value))}
              placeholder="e.g. 250"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
            />
            <span className="text-[11px] text-slate-400">
              Capped at 300 sq ft ($1,500) under simplified rules.
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Total Home Area (Sq. Ft.)
            </label>
            <input
              id="total-home-sqft"
              type="number"
              min="0"
              value={business.totalHomeSquareFeet || ""}
              onChange={(e) => updateField("totalHomeSquareFeet", Number(e.target.value))}
              placeholder="e.g. 1800"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
            />
          </div>
        </div>
      </div>

      {/* 5. Additional Manual Schedule C Expenses */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900">
          5. Additional Non-Credit Card Business Expenses
        </h3>
        <p className="text-xs text-slate-500">
          Enter direct cash, check, or ACH business expenses not tracked in your credit card accounts.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Insurance (other than health) (Line 15)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">$</span>
              <input
                type="number"
                min="0"
                value={business.manualAdditionalExpenses?.insurance || ""}
                onChange={(e) => updateManualExpense("insurance", Number(e.target.value))}
                placeholder="0"
                className="w-full pl-6 pr-2 py-1.5 border border-slate-300 rounded font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Contract Labor (1099 paid) (Line 11)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">$</span>
              <input
                type="number"
                min="0"
                value={business.manualAdditionalExpenses?.contract_labor || ""}
                onChange={(e) => updateManualExpense("contract_labor", Number(e.target.value))}
                placeholder="0"
                className="w-full pl-6 pr-2 py-1.5 border border-slate-300 rounded font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Rent / Lease of Machinery (Line 20a)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">$</span>
              <input
                type="number"
                min="0"
                value={business.manualAdditionalExpenses?.rent_vehicles_equipment || ""}
                onChange={(e) => updateManualExpense("rent_vehicles_equipment", Number(e.target.value))}
                placeholder="0"
                className="w-full pl-6 pr-2 py-1.5 border border-slate-300 rounded font-mono"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between pt-4">
        <button
          type="button"
          onClick={onNavigateToCreditCards}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-xs transition-colors cursor-pointer flex items-center gap-2"
        >
          <CreditCard className="w-3.5 h-3.5 text-slate-600" />
          <span>Credit Card Ledger</span>
        </button>

        <button
          type="button"
          onClick={onNextStep}
          className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-2"
        >
          <span>Continue to Credit Cards</span>
          <span>→</span>
        </button>
      </div>
    </div>
  );
};
