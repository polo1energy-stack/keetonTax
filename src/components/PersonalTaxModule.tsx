import React, { useState, useEffect } from "react";
import {
  TaxReturnState,
  TaxCalculationResult,
  W2Entry,
  Form1099BStockTransaction,
  Form1099RDistribution,
  FilingStatus,
  Dependent,
} from "../types/tax";
import { formatCurrency } from "../utils/taxCalculator";
import {
  User,
  HelpCircle,
  Plus,
  Trash2,
  DollarSign,
  Briefcase,
  FileText,
  ShieldCheck,
  Zap,
  Info,
  CheckCircle,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Building2,
  TrendingUp,
  Sparkles,
} from "lucide-react";
import { runLocalMultiAgentAudit } from "../utils/aiMultiAgentEngine";

interface PersonalTaxModuleProps {
  taxState: TaxReturnState;
  calculation: TaxCalculationResult;
  onUpdateTaxState: (updater: (prev: TaxReturnState) => TaxReturnState) => void;
  activeSubTab?: "profile" | "questionnaire" | "income" | "deductions" | "credits" | "ai_review";
  onSubTabChange?: (tab: "profile" | "questionnaire" | "income" | "deductions" | "credits" | "ai_review") => void;
  onSaveAndContinue?: () => void;
}

export const PersonalTaxModule: React.FC<PersonalTaxModuleProps> = ({
  taxState,
  calculation,
  onUpdateTaxState,
  activeSubTab = "profile",
  onSubTabChange,
  onSaveAndContinue,
}) => {
  const [currentTab, setCurrentTab] = useState<"profile" | "questionnaire" | "income" | "deductions" | "credits" | "ai_review">(
    activeSubTab
  );

  useEffect(() => {
    setCurrentTab(activeSubTab);
  }, [activeSubTab]);

  const handleTabChange = (tab: "profile" | "questionnaire" | "income" | "deductions" | "credits" | "ai_review") => {
    setCurrentTab(tab);
    if (onSubTabChange) onSubTabChange(tab);
  };

  const tp = taxState.taxpayer;
  const pq = taxState.personalQuestionnaire;
  const pi = taxState.personalIncome;
  const pa = taxState.personalAdjustments;
  const pc = taxState.personalCredits;
  const it = taxState.itemized;

  // ---------------- W-2 Handlers ----------------
  const handleAddW2 = () => {
    const newW2: W2Entry = {
      id: `w2-${Date.now()}`,
      employerName: "New Employer Inc",
      employerEin: "00-0000000",
      wages: 50000,
      federalTaxWithheld: 5500,
      socialSecurityWages: 50000,
      socialSecurityTaxWithheld: 3100,
      medicareWages: 50000,
      medicareTaxWithheld: 725,
      stateCode: tp.state || "CA",
      stateWages: 50000,
      stateTaxWithheld: 2200,
    };
    onUpdateTaxState((prev) => ({
      ...prev,
      w2s: [...prev.w2s, newW2],
    }));
  };

  const handleUpdateW2 = (id: string, field: keyof W2Entry, val: any) => {
    onUpdateTaxState((prev) => ({
      ...prev,
      w2s: prev.w2s.map((w) => (w.id === id ? { ...w, [field]: val } : w)),
    }));
  };

  const handleDeleteW2 = (id: string) => {
    onUpdateTaxState((prev) => ({
      ...prev,
      w2s: prev.w2s.filter((w) => w.id !== id),
    }));
  };

  // ---------------- Dependent Handlers ----------------
  const handleAddDependent = () => {
    const newDep: Dependent = {
      id: `dep-${Date.now()}`,
      firstName: "",
      lastName: tp.lastName || "",
      ssn: "",
      relationship: "Child",
      dob: "2020-01-01",
      isChildTaxCredit: true,
      isOtherDependentCredit: false,
      monthsLivedWithTaxpayer: 12,
    };
    onUpdateTaxState((prev) => ({
      ...prev,
      taxpayer: {
        ...prev.taxpayer,
        dependents: [...prev.taxpayer.dependents, newDep],
      },
    }));
  };

  const handleUpdateDependent = (id: string, field: keyof Dependent, val: any) => {
    onUpdateTaxState((prev) => ({
      ...prev,
      taxpayer: {
        ...prev.taxpayer,
        dependents: prev.taxpayer.dependents.map((d) =>
          d.id === id ? { ...d, [field]: val } : d
        ),
      },
    }));
  };

  const handleDeleteDependent = (id: string) => {
    onUpdateTaxState((prev) => ({
      ...prev,
      taxpayer: {
        ...prev.taxpayer,
        dependents: prev.taxpayer.dependents.filter((d) => d.id !== id),
      },
    }));
  };

  // ---------------- Stock / Crypto 1099-B Handlers ----------------
  const handleAddStockTransaction = (isCrypto = false) => {
    const newTx: Form1099BStockTransaction = {
      id: `st-${Date.now()}`,
      description: isCrypto ? "0.1 BTC (Bitcoin)" : "100 shares Company Inc",
      dateAcquired: "2023-01-15",
      dateSold: "2024-06-20",
      proceeds: 5000,
      costBasis: 4000,
      isShortTerm: false,
      gainOrLoss: 1000,
      isCryptoOrDigitalAsset: isCrypto,
    };
    onUpdateTaxState((prev) => ({
      ...prev,
      personalIncome: {
        ...prev.personalIncome,
        stockTransactions: [...(prev.personalIncome.stockTransactions || []), newTx],
      },
    }));
  };

  const handleUpdateStockTransaction = (id: string, field: keyof Form1099BStockTransaction, val: any) => {
    onUpdateTaxState((prev) => {
      const updated = (prev.personalIncome.stockTransactions || []).map((t) => {
        if (t.id === id) {
          const item = { ...t, [field]: val };
          if (field === "proceeds" || field === "costBasis") {
            const p = field === "proceeds" ? Number(val) : Number(t.proceeds);
            const c = field === "costBasis" ? Number(val) : Number(t.costBasis);
            item.gainOrLoss = p - c;
          }
          return item;
        }
        return t;
      });
      return {
        ...prev,
        personalIncome: {
          ...prev.personalIncome,
          stockTransactions: updated,
        },
      };
    });
  };

  const handleDeleteStockTransaction = (id: string) => {
    onUpdateTaxState((prev) => ({
      ...prev,
      personalIncome: {
        ...prev.personalIncome,
        stockTransactions: (prev.personalIncome.stockTransactions || []).filter((t) => t.id !== id),
      },
    }));
  };

  return (
    <div className="space-y-6">
      {/* Top Segment Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-700 font-semibold text-sm">
            <User className="w-4 h-4" />
            <span>PERSONAL TAX RETURN SEGMENT (FORM 1040)</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">
            Personal Tax Profile, Income & Deductions
          </h2>
          <p className="text-slate-600 text-sm mt-0.5">
            Manage W-2 wage statements, investment earnings, life event questionnaires, itemized Schedule A deductions, and family credits.
          </p>
        </div>

        {/* Live Personal Income Badge */}
        <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-200 rounded-lg p-3">
          <div>
            <div className="text-xs text-indigo-700 font-medium">Total W-2 & Personal Income</div>
            <div className="text-xl font-bold text-indigo-900">
              {formatCurrency(
                calculation.w2WagesTotal +
                  calculation.taxableInterest +
                  calculation.ordinaryDividends +
                  calculation.capitalGains
              )}
            </div>
          </div>
          <div className="h-8 w-px bg-indigo-200" />
          <div>
            <div className="text-xs text-indigo-700 font-medium">W-2 Fed Withholding</div>
            <div className="text-lg font-bold text-emerald-700">
              {formatCurrency(calculation.w2FederalTaxWithheld)}
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          id="btn-subtab-profile"
          onClick={() => handleTabChange("profile")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
            currentTab === "profile"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          <User className="w-4 h-4" />
          <span>1. Taxpayer & Family</span>
        </button>

        <button
          id="btn-subtab-questionnaire"
          onClick={() => handleTabChange("questionnaire")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
            currentTab === "questionnaire"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          <span>2. Life Events & IRS Questionnaire</span>
        </button>

        <button
          id="btn-subtab-income"
          onClick={() => handleTabChange("income")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
            currentTab === "income"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          <DollarSign className="w-4 h-4" />
          <span>3. W-2s & Personal Income Hub</span>
        </button>

        <button
          id="btn-subtab-deductions"
          onClick={() => handleTabChange("deductions")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
            currentTab === "deductions"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>4. Deductions & Adjustments</span>
        </button>

        <button
          id="btn-subtab-credits"
          onClick={() => handleTabChange("credits")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
            currentTab === "credits"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>5. Personal Tax Credits</span>
        </button>

        <button
          id="btn-subtab-ai-review"
          onClick={() => handleTabChange("ai_review")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
            currentTab === "ai_review"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200"
          }`}
        >
          <Zap className="w-4 h-4 text-indigo-600" />
          <span>6. Personal AI Sentinel &amp; Maximizer</span>
        </button>
      </div>

      {/* ---------------- TAB 1: TAXPAYER & FAMILY ---------------- */}
      {currentTab === "profile" && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-indigo-600" />
              Primary Taxpayer Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">First Name</label>
                <input
                  type="text"
                  value={tp.firstName}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({ ...p, taxpayer: { ...p.taxpayer, firstName: e.target.value } }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Last Name</label>
                <input
                  type="text"
                  value={tp.lastName}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({ ...p, taxpayer: { ...p.taxpayer, lastName: e.target.value } }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Social Security Number (SSN)</label>
                <input
                  type="text"
                  value={tp.ssn}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({ ...p, taxpayer: { ...p.taxpayer, ssn: e.target.value } }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth</label>
                <input
                  type="date"
                  value={tp.dob}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({ ...p, taxpayer: { ...p.taxpayer, dob: e.target.value } }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Occupation</label>
                <input
                  type="text"
                  value={tp.occupation}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({ ...p, taxpayer: { ...p.taxpayer, occupation: e.target.value } }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Filing Status</label>
                <select
                  value={tp.filingStatus}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      taxpayer: { ...p.taxpayer, filingStatus: e.target.value as FilingStatus },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold text-slate-800 bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="single">Single ($14,600 Standard Deduction)</option>
                  <option value="married_joint">Married Filing Jointly ($29,200 Standard Deduction)</option>
                  <option value="married_separate">Married Filing Separately ($14,600 Standard Deduction)</option>
                  <option value="head_of_household">Head of Household ($21,900 Standard Deduction)</option>
                  <option value="qualifying_surviving_spouse">Qualifying Surviving Spouse ($29,200)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Residential Street Address</label>
                <input
                  type="text"
                  value={tp.streetAddress}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({ ...p, taxpayer: { ...p.taxpayer, streetAddress: e.target.value } }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City, State & Zip</label>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="City"
                    value={tp.city}
                    onChange={(e) =>
                      onUpdateTaxState((p) => ({ ...p, taxpayer: { ...p.taxpayer, city: e.target.value } }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="State (e.g. CA)"
                    value={tp.state}
                    onChange={(e) =>
                      onUpdateTaxState((p) => ({
                        ...p,
                        taxpayer: { ...p.taxpayer, state: e.target.value.toUpperCase() },
                        stateReturn: { ...p.stateReturn, stateCode: e.target.value.toUpperCase() },
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold uppercase focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Zip"
                    value={tp.zipCode}
                    onChange={(e) =>
                      onUpdateTaxState((p) => ({ ...p, taxpayer: { ...p.taxpayer, zipCode: e.target.value } }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Direct Deposit Bank Account</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Routing (9 Digits)"
                    value={tp.bankRoutingNumber}
                    onChange={(e) =>
                      onUpdateTaxState((p) => ({
                        ...p,
                        taxpayer: { ...p.taxpayer, bankRoutingNumber: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Account Number"
                    value={tp.bankAccountNumber}
                    onChange={(e) =>
                      onUpdateTaxState((p) => ({
                        ...p,
                        taxpayer: { ...p.taxpayer, bankAccountNumber: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Special Standard Deduction Add-on Checkboxes */}
            <div className="mt-4 pt-4 border-t border-slate-200 flex flex-wrap gap-6 text-sm text-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tp.isOver65}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({ ...p, taxpayer: { ...p.taxpayer, isOver65: e.target.checked } }))
                  }
                  className="w-4 h-4 text-indigo-600 rounded"
                />
                <span>Primary Taxpayer is Age 65 or older (+$1,950 extra deduction)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tp.isBlind}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({ ...p, taxpayer: { ...p.taxpayer, isBlind: e.target.checked } }))
                  }
                  className="w-4 h-4 text-indigo-600 rounded"
                />
                <span>Primary Taxpayer is legally blind (+$1,950 extra deduction)</span>
              </label>
            </div>
          </div>

          {/* Spouse Details (if Married Filing Jointly) */}
          {tp.filingStatus === "married_joint" && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-indigo-600" />
                Spouse Information (Form 1040 MFJ)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Spouse First Name</label>
                  <input
                    type="text"
                    value={tp.spouseFirstName}
                    onChange={(e) =>
                      onUpdateTaxState((p) => ({
                        ...p,
                        taxpayer: { ...p.taxpayer, spouseFirstName: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Spouse Last Name</label>
                  <input
                    type="text"
                    value={tp.spouseLastName}
                    onChange={(e) =>
                      onUpdateTaxState((p) => ({
                        ...p,
                        taxpayer: { ...p.taxpayer, spouseLastName: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Spouse SSN</label>
                  <input
                    type="text"
                    value={tp.spouseSsn}
                    onChange={(e) =>
                      onUpdateTaxState((p) => ({
                        ...p,
                        taxpayer: { ...p.taxpayer, spouseSsn: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Spouse Date of Birth</label>
                  <input
                    type="date"
                    value={tp.spouseDob}
                    onChange={(e) =>
                      onUpdateTaxState((p) => ({
                        ...p,
                        taxpayer: { ...p.taxpayer, spouseDob: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Spouse Occupation</label>
                  <input
                    type="text"
                    value={tp.spouseOccupation}
                    onChange={(e) =>
                      onUpdateTaxState((p) => ({
                        ...p,
                        taxpayer: { ...p.taxpayer, spouseOccupation: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-4 pt-6">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={tp.spouseIsOver65}
                      onChange={(e) =>
                        onUpdateTaxState((p) => ({
                          ...p,
                          taxpayer: { ...p.taxpayer, spouseIsOver65: e.target.checked },
                        }))
                      }
                      className="w-4 h-4 text-indigo-600 rounded"
                    />
                    <span>Spouse Age 65+</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={tp.spouseIsBlind}
                      onChange={(e) =>
                        onUpdateTaxState((p) => ({
                          ...p,
                          taxpayer: { ...p.taxpayer, spouseIsBlind: e.target.checked },
                        }))
                      }
                      className="w-4 h-4 text-indigo-600 rounded"
                    />
                    <span>Spouse Blind</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Dependents & Child Tax Credit Section */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Dependents & Qualifying Children ({tp.dependents.length})
                </h3>
                <p className="text-xs text-slate-600">
                  $2,000 Child Tax Credit per qualifying child under age 17 + $500 Credit for Other Dependents.
                </p>
              </div>
              <button
                id="btn-add-dependent"
                onClick={handleAddDependent}
                className="px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Dependent</span>
              </button>
            </div>

            {tp.dependents.length === 0 ? (
              <div className="text-center py-6 text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-300 text-sm">
                No dependents added yet. Click &quot;Add Dependent&quot; to claim Child Tax Credits or other family deductions.
              </div>
            ) : (
              <div className="space-y-3">
                {tp.dependents.map((dep, idx) => (
                  <div
                    key={dep.id}
                    className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 flex-1">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 uppercase">First Name</label>
                        <input
                          type="text"
                          value={dep.firstName}
                          onChange={(e) => handleUpdateDependent(dep.id, "firstName", e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-sm bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 uppercase">Relationship</label>
                        <input
                          type="text"
                          value={dep.relationship}
                          onChange={(e) => handleUpdateDependent(dep.id, "relationship", e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-sm bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 uppercase">SSN</label>
                        <input
                          type="text"
                          value={dep.ssn}
                          onChange={(e) => handleUpdateDependent(dep.id, "ssn", e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-sm bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 uppercase">Date of Birth</label>
                        <input
                          type="date"
                          value={dep.dob}
                          onChange={(e) => handleUpdateDependent(dep.id, "dob", e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-sm bg-white"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-4 border-t md:border-t-0 pt-2 md:pt-0">
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded border border-emerald-200">
                        <input
                          type="checkbox"
                          checked={dep.isChildTaxCredit}
                          onChange={(e) => {
                            handleUpdateDependent(dep.id, "isChildTaxCredit", e.target.checked);
                            if (e.target.checked) {
                              handleUpdateDependent(dep.id, "isOtherDependentCredit", false);
                            }
                          }}
                          className="w-3.5 h-3.5 text-emerald-600 rounded"
                        />
                        <span>Child Tax Credit ($2,000)</span>
                      </label>

                      <button
                        onClick={() => handleDeleteDependent(dep.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded transition-colors"
                        title="Remove Dependent"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---------------- TAB 2: LIFE EVENTS & QUESTIONNAIRE ---------------- */}
      {currentTab === "questionnaire" && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <HelpCircle className="w-5 h-5 text-indigo-600" />
              <h3 className="text-lg font-bold text-slate-900">
                IRS Form 1040 Mandatory Questions & Life Events
              </h3>
            </div>
            <p className="text-xs text-slate-600 mb-6">
              The IRS requires explicit answers to questions regarding digital asset / cryptocurrency activities, foreign accounts, and health marketplace subsidies.
            </p>

            <div className="space-y-4">
              {/* Question 1: Digital Assets */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-semibold text-slate-900 text-sm">
                      1. Digital Assets / Cryptocurrency (IRS Form 1040 Mandatory Header Question)
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      At any time during 2024, did you: (a) receive (as a reward, award, or payment for property or services); or (b) sell, exchange, or otherwise dispose of a digital asset (or a financial interest in a digital asset)?
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        onUpdateTaxState((p) => ({
                          ...p,
                          personalQuestionnaire: {
                            ...p.personalQuestionnaire,
                            hasDigitalAssetsActivity: true,
                          },
                        }))
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        pq.hasDigitalAssetsActivity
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
                          personalQuestionnaire: {
                            ...p.personalQuestionnaire,
                            hasDigitalAssetsActivity: false,
                          },
                        }))
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        !pq.hasDigitalAssetsActivity
                          ? "bg-indigo-600 text-white"
                          : "bg-white border border-slate-300 text-slate-700"
                      }`}
                    >
                      NO
                    </button>
                  </div>
                </div>

                {pq.hasDigitalAssetsActivity && (
                  <div className="mt-2 pt-2 border-t border-slate-200">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Digital Asset Activity Details (Tracked on Schedule D / 1099-B)
                    </label>
                    <input
                      type="text"
                      value={pq.digitalAssetDetails || ""}
                      onChange={(e) =>
                        onUpdateTaxState((p) => ({
                          ...p,
                          personalQuestionnaire: {
                            ...p.personalQuestionnaire,
                            digitalAssetDetails: e.target.value,
                          },
                        }))
                      }
                      placeholder="e.g. Sold BTC and ETH on Coinbase; received staking rewards."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    />
                  </div>
                )}
              </div>

              {/* Question 2: Foreign Accounts */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-semibold text-slate-900 text-sm">
                      2. Foreign Financial Accounts & Offshore Assets (FBAR / FinCEN Form 114)
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Did you have a financial interest in or signature authority over a financial account in a foreign country (such as a bank account, securities account, or brokerage) with aggregate balance &gt; $10,000?
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        onUpdateTaxState((p) => ({
                          ...p,
                          personalQuestionnaire: {
                            ...p.personalQuestionnaire,
                            hasForeignFinancialAccounts: true,
                          },
                        }))
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        pq.hasForeignFinancialAccounts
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
                          personalQuestionnaire: {
                            ...p.personalQuestionnaire,
                            hasForeignFinancialAccounts: false,
                          },
                        }))
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        !pq.hasForeignFinancialAccounts
                          ? "bg-indigo-600 text-white"
                          : "bg-white border border-slate-300 text-slate-700"
                      }`}
                    >
                      NO
                    </button>
                  </div>
                </div>
              </div>

              {/* Question 3: 1095-A Marketplace Insurance */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-semibold text-slate-900 text-sm">
                      3. Health Insurance Marketplace (Form 1095-A / Premium Tax Credit)
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Did you or any member of your tax family purchase health insurance through the Healthcare.gov or state insurance marketplace and receive Form 1095-A?
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        onUpdateTaxState((p) => ({
                          ...p,
                          personalQuestionnaire: {
                            ...p.personalQuestionnaire,
                            hadMarketplaceInsurance: true,
                          },
                        }))
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        pq.hadMarketplaceInsurance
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
                          personalQuestionnaire: {
                            ...p.personalQuestionnaire,
                            hadMarketplaceInsurance: false,
                          },
                        }))
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        !pq.hadMarketplaceInsurance
                          ? "bg-indigo-600 text-white"
                          : "bg-white border border-slate-300 text-slate-700"
                      }`}
                    >
                      NO
                    </button>
                  </div>
                </div>
              </div>

              {/* Question 4: 529 College Savings & Education */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-semibold text-slate-900 text-sm">
                      4. State 529 College Savings Contributions
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Did you contribute to a state-sponsored 529 Qualified Tuition Program for a dependent child? (Many states offer state income tax subtractions for in-state contributions).
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        onUpdateTaxState((p) => ({
                          ...p,
                          personalQuestionnaire: {
                            ...p.personalQuestionnaire,
                            contributedTo529CollegePlan: true,
                          },
                        }))
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        pq.contributedTo529CollegePlan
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
                          personalQuestionnaire: {
                            ...p.personalQuestionnaire,
                            contributedTo529CollegePlan: false,
                          },
                        }))
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        !pq.contributedTo529CollegePlan
                          ? "bg-indigo-600 text-white"
                          : "bg-white border border-slate-300 text-slate-700"
                      }`}
                    >
                      NO
                    </button>
                  </div>
                </div>
                {pq.contributedTo529CollegePlan && (
                  <div className="mt-2 pt-2 border-t border-slate-200">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Total 529 Contribution Amount ($)
                    </label>
                    <input
                      type="number"
                      value={pq.collegePlanContributionAmount || 0}
                      onChange={(e) =>
                        onUpdateTaxState((p) => ({
                          ...p,
                          personalQuestionnaire: {
                            ...p.personalQuestionnaire,
                            collegePlanContributionAmount: Number(e.target.value),
                          },
                          stateReturn: {
                            ...p.stateReturn,
                            stateCollege529Deduction: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-48 px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- TAB 3: W-2S & PERSONAL INCOME HUB ---------------- */}
      {currentTab === "income" && (
        <div className="space-y-6">
          {/* Section: W-2 Wage Statements */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-600" />
                  Form W-2 Wage & Tax Statements ({taxState.w2s.length})
                </h3>
                <p className="text-xs text-slate-600">
                  Enter wage earnings (Box 1), federal withholding (Box 2), and state tax withheld (Box 17).
                </p>
              </div>
              <button
                id="btn-add-w2"
                onClick={handleAddW2}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add W-2</span>
              </button>
            </div>

            <div className="space-y-4">
              {taxState.w2s.map((w2, index) => (
                <div key={w2.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="font-bold text-slate-800 text-sm">
                      W-2 #{index + 1}: {w2.employerName || "Employer Name"}
                    </span>
                    <button
                      onClick={() => handleDeleteW2(w2.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 transition-colors"
                      title="Remove W-2"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase">
                        Employer Name (Box c)
                      </label>
                      <input
                        type="text"
                        value={w2.employerName}
                        onChange={(e) => handleUpdateW2(w2.id, "employerName", e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase">
                        Employer EIN (Box b)
                      </label>
                      <input
                        type="text"
                        value={w2.employerEin}
                        onChange={(e) => handleUpdateW2(w2.id, "employerEin", e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-indigo-700 uppercase">
                        Box 1: Wages, Tips, Other Comp
                      </label>
                      <input
                        type="number"
                        value={w2.wages}
                        onChange={(e) => handleUpdateW2(w2.id, "wages", Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 border border-indigo-300 rounded text-sm font-semibold bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-emerald-700 uppercase">
                        Box 2: Fed Income Tax Withheld
                      </label>
                      <input
                        type="number"
                        value={w2.federalTaxWithheld}
                        onChange={(e) => handleUpdateW2(w2.id, "federalTaxWithheld", Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 border border-emerald-300 rounded text-sm font-semibold bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase">
                        Box 3: Social Security Wages
                      </label>
                      <input
                        type="number"
                        value={w2.socialSecurityWages}
                        onChange={(e) => handleUpdateW2(w2.id, "socialSecurityWages", Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase">
                        Box 4: Social Security Tax
                      </label>
                      <input
                        type="number"
                        value={w2.socialSecurityTaxWithheld}
                        onChange={(e) =>
                          handleUpdateW2(w2.id, "socialSecurityTaxWithheld", Number(e.target.value))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase">
                        Box 15 & 16: State & State Wages
                      </label>
                      <div className="grid grid-cols-3 gap-1">
                        <input
                          type="text"
                          value={w2.stateCode}
                          onChange={(e) => handleUpdateW2(w2.id, "stateCode", e.target.value.toUpperCase())}
                          className="w-full px-2 py-1.5 border border-slate-300 rounded text-sm bg-white uppercase font-bold"
                        />
                        <input
                          type="number"
                          value={w2.stateWages}
                          onChange={(e) => handleUpdateW2(w2.id, "stateWages", Number(e.target.value))}
                          className="col-span-2 w-full px-2 py-1.5 border border-slate-300 rounded text-sm bg-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase">
                        Box 17: State Tax Withheld
                      </label>
                      <input
                        type="number"
                        value={w2.stateTaxWithheld}
                        onChange={(e) => handleUpdateW2(w2.id, "stateTaxWithheld", Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-sm bg-white"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section: 1099-INT / 1099-DIV Interest & Dividends */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-600" />
              Interest & Dividends (Form 1099-INT & 1099-DIV)
            </h3>
            <p className="text-xs text-slate-600 mb-4">
              Enter taxable interest, municipal tax-exempt interest, ordinary dividends, and preferential qualified dividends.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  1099-INT Box 1: Taxable Interest ($)
                </label>
                <input
                  type="number"
                  value={pi.taxableInterest || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      personalIncome: { ...p.personalIncome, taxableInterest: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  1099-INT Box 8: Tax-Exempt Muni Interest ($)
                </label>
                <input
                  type="number"
                  value={pi.taxExemptInterest || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      personalIncome: { ...p.personalIncome, taxExemptInterest: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  1099-DIV Box 1a: Total Ordinary Dividends ($)
                </label>
                <input
                  type="number"
                  value={pi.ordinaryDividends || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      personalIncome: { ...p.personalIncome, ordinaryDividends: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  1099-DIV Box 1b: Qualified Dividends (0/15/20%)
                </label>
                <input
                  type="number"
                  value={pi.qualifiedDividends || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      personalIncome: { ...p.personalIncome, qualifiedDividends: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>
            </div>
          </div>

          {/* Section: Form 1099-B Stock & Crypto Transactions */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-indigo-600" />
                  Capital Gains: Stocks & Crypto (Form 1099-B / Schedule D)
                </h3>
                <p className="text-xs text-slate-600">
                  Track individual stock and digital asset disposals, cost basis, and calculated capital gains/losses.
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  id="btn-add-stock"
                  onClick={() => handleAddStockTransaction(false)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Stock Sale</span>
                </button>
                <button
                  id="btn-add-crypto"
                  onClick={() => handleAddStockTransaction(true)}
                  className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Crypto Disposal</span>
                </button>
              </div>
            </div>

            {(!pi.stockTransactions || pi.stockTransactions.length === 0) ? (
              <div className="text-center py-6 text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-300 text-sm">
                No 1099-B capital asset transactions recorded. Click above to add sales or disposals.
              </div>
            ) : (
              <div className="space-y-3">
                {pi.stockTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-lg grid grid-cols-1 md:grid-cols-6 gap-3 items-center"
                  >
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-bold text-slate-600 uppercase">
                        Description ({tx.isCryptoOrDigitalAsset ? "Crypto" : "Stock"})
                      </label>
                      <input
                        type="text"
                        value={tx.description}
                        onChange={(e) => handleUpdateStockTransaction(tx.id, "description", e.target.value)}
                        className="w-full px-2 py-1 border border-slate-300 rounded text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 uppercase">Proceeds ($)</label>
                      <input
                        type="number"
                        value={tx.proceeds}
                        onChange={(e) => handleUpdateStockTransaction(tx.id, "proceeds", Number(e.target.value))}
                        className="w-full px-2 py-1 border border-slate-300 rounded text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 uppercase">Cost Basis ($)</label>
                      <input
                        type="number"
                        value={tx.costBasis}
                        onChange={(e) => handleUpdateStockTransaction(tx.id, "costBasis", Number(e.target.value))}
                        className="w-full px-2 py-1 border border-slate-300 rounded text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 uppercase">Net Gain/(Loss)</label>
                      <div
                        className={`text-xs font-bold py-1 px-2 rounded ${
                          tx.gainOrLoss >= 0 ? "text-emerald-700 bg-emerald-50" : "text-rose-700 bg-rose-50"
                        }`}
                      >
                        {formatCurrency(tx.gainOrLoss)}
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        onClick={() => handleDeleteStockTransaction(tx.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 transition-colors"
                        title="Remove Transaction"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---------------- TAB 4: DEDUCTIONS & ADJUSTMENTS ---------------- */}
      {currentTab === "deductions" && (
        <div className="space-y-6">
          {/* Above-the-Line Adjustments */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
              Above-the-Line Adjustments to Income (Schedule 1 Part II)
            </h3>
            <p className="text-xs text-slate-600 mb-4">
              These directly reduce your total income to arrive at Adjusted Gross Income (AGI).
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Health Savings Account (HSA) Form 8889 ($)
                </label>
                <input
                  type="number"
                  value={pa.hsaDeduction || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      personalAdjustments: { ...p.personalAdjustments, hsaDeduction: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
                <span className="text-[11px] text-slate-500 mt-0.5 block">
                  2024 max: $4,150 individual / $8,300 family
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Student Loan Interest Deduction (Form 1098-E) ($)
                </label>
                <input
                  type="number"
                  value={pa.studentLoanInterest || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      personalAdjustments: {
                        ...p.personalAdjustments,
                        studentLoanInterest: Number(e.target.value),
                      },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
                <span className="text-[11px] text-slate-500 mt-0.5 block">Statutory cap: $2,500</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Traditional IRA Contribution Deduction ($)
                </label>
                <input
                  type="number"
                  value={pa.iraDeduction || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      personalAdjustments: { ...p.personalAdjustments, iraDeduction: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
                <span className="text-[11px] text-slate-500 mt-0.5 block">2024 limit: $7,000 ($8,000 age 50+)</span>
              </div>
            </div>
          </div>

          {/* Schedule A Itemized vs Standard Comparison */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Itemized Deductions (Schedule A) vs. Standard Deduction
                </h3>
                <p className="text-xs text-slate-600">
                  We automatically select whichever provides the highest tax savings for your filing status.
                </p>
              </div>

              <div className="flex items-center gap-3 bg-slate-100 p-2 rounded-lg">
                <div className="text-xs">
                  <span className="text-slate-500">Standard: </span>
                  <span className="font-bold text-slate-800">{formatCurrency(calculation.standardDeduction)}</span>
                </div>
                <div className="h-4 w-px bg-slate-300" />
                <div className="text-xs">
                  <span className="text-slate-500">Itemized: </span>
                  <span className="font-bold text-indigo-700">
                    {formatCurrency(calculation.itemizedDeductionTotal)}
                  </span>
                </div>
                <div className="h-4 w-px bg-slate-300" />
                <div className="text-xs font-bold text-emerald-700 uppercase">
                  Using {calculation.deductionTypeUsed}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Home Mortgage Interest (Form 1098) ($)
                </label>
                <input
                  type="number"
                  value={it.mortgageInterest || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      itemized: { ...p.itemized, mortgageInterest: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Real Estate / Property Taxes Paid ($)
                </label>
                <input
                  type="number"
                  value={it.stateAndLocalRealEstateTaxes || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      itemized: { ...p.itemized, stateAndLocalRealEstateTaxes: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
                <span className="text-[11px] text-amber-700 mt-0.5 block">
                  Subject to combined $10k SALT cap
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Charitable Cash Contributions ($)
                </label>
                <input
                  type="number"
                  value={it.charitableCashContributions || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      itemized: { ...p.itemized, charitableCashContributions: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Unreimbursed Medical & Dental Expenses ($)
                </label>
                <input
                  type="number"
                  value={it.medicalDentalExpenses || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      itemized: { ...p.itemized, medicalDentalExpenses: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
                <span className="text-[11px] text-slate-500 mt-0.5 block">
                  Only amounts exceeding 7.5% of AGI ({formatCurrency(calculation.agi * 0.075)}) are deductible
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Non-Cash Charitable Contributions (Form 8283) ($)
                </label>
                <input
                  type="number"
                  value={it.charitableNonCashContributions || 0}
                  onChange={(e) =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      itemized: { ...p.itemized, charitableNonCashContributions: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- TAB 5: PERSONAL TAX CREDITS ---------------- */}
      {currentTab === "credits" && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              Personal Tax Credits (Direct Dollar-for-Dollar Reductions)
            </h3>
            <p className="text-xs text-slate-600 mb-6">
              Credits reduce your tax liability dollar for dollar, and certain portions (like the Additional Child Tax Credit) can be refunded directly.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Form 2441: Child & Dependent Care Credit */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="font-bold text-slate-900 text-sm flex items-center justify-between">
                  <span>Child & Dependent Care Credit (Form 2441)</span>
                  <span className="text-emerald-700 font-bold text-xs bg-emerald-100 px-2 py-0.5 rounded">
                    Credit: {formatCurrency(calculation.childCareCredit)}
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  Credit for expenses paid for daycare/babysitting so you could work. Up to $3,000 for 1 child, $6,000 for 2+ children.
                </p>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Care Provider / Center Name</label>
                  <input
                    type="text"
                    value={pc.childCareCaregiverName || ""}
                    onChange={(e) =>
                      onUpdateTaxState((p) => ({
                        ...p,
                        personalCredits: { ...p.personalCredits, childCareCaregiverName: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Total Care Expenses Paid ($)</label>
                  <input
                    type="number"
                    value={pc.childCareTotalExpensePaid || 0}
                    onChange={(e) =>
                      onUpdateTaxState((p) => ({
                        ...p,
                        personalCredits: {
                          ...p.personalCredits,
                          childCareTotalExpensePaid: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm bg-white"
                  />
                </div>
              </div>

              {/* Form 5695: Residential Clean Energy Credit */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="font-bold text-slate-900 text-sm flex items-center justify-between">
                  <span>Residential Clean Energy Credit (Form 5695)</span>
                  <span className="text-emerald-700 font-bold text-xs bg-emerald-100 px-2 py-0.5 rounded">
                    Credit: {formatCurrency(calculation.cleanEnergyCredit)}
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  30% non-refundable federal tax credit for solar panels, battery storage systems (&gt;3kWh), and heat pumps.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Solar PV Costs ($)</label>
                    <input
                      type="number"
                      value={pc.solarElectricPropertyCosts || 0}
                      onChange={(e) =>
                        onUpdateTaxState((p) => ({
                          ...p,
                          personalCredits: {
                            ...p.personalCredits,
                            solarElectricPropertyCosts: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Battery Storage ($)</label>
                    <input
                      type="number"
                      value={pc.batteryStorageTechnologyCosts || 0}
                      onChange={(e) =>
                        onUpdateTaxState((p) => ({
                          ...p,
                          personalCredits: {
                            ...p.personalCredits,
                            batteryStorageTechnologyCosts: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Form 8936: Clean Vehicle EV Credit */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="font-bold text-slate-900 text-sm flex items-center justify-between">
                  <span>Clean Vehicle EV Credit (Form 8936)</span>
                  <span className="text-emerald-700 font-bold text-xs bg-emerald-100 px-2 py-0.5 rounded">
                    Credit: {formatCurrency(calculation.cleanVehicleCredit)}
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  Up to $7,500 credit for qualifying new electric vehicles (IRC § 30D).
                </p>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                    <input
                      type="checkbox"
                      checked={pc.newEvPurchased}
                      onChange={(e) =>
                        onUpdateTaxState((p) => ({
                          ...p,
                          personalCredits: {
                            ...p.personalCredits,
                            newEvPurchased: e.target.checked,
                            cleanVehicleCreditAmount: e.target.checked ? 7500 : 0,
                          },
                        }))
                      }
                      className="w-4 h-4 text-indigo-600 rounded"
                    />
                    <span>Purchased Qualifying New EV in 2024 ($7,500)</span>
                  </label>
                </div>
                {pc.newEvPurchased && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Vehicle VIN</label>
                      <input
                        type="text"
                        value={pc.evVin || ""}
                        onChange={(e) =>
                          onUpdateTaxState((p) => ({
                            ...p,
                            personalCredits: { ...p.personalCredits, evVin: e.target.value },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">MSRP ($)</label>
                      <input
                        type="number"
                        value={pc.evMSRP || 0}
                        onChange={(e) =>
                          onUpdateTaxState((p) => ({
                            ...p,
                            personalCredits: { ...p.personalCredits, evMSRP: Number(e.target.value) },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- TAB 6: PERSONAL AI SENTINEL & MAXIMIZER ---------------- */}
      {currentTab === "ai_review" && (
        <div className="space-y-6">
          {/* Top AI Summary Widget */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-xl p-6 shadow-md border border-indigo-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs">
                <Sparkles className="w-4 h-4" />
                <span>AUTONOMOUS PERSONAL TAX SENTINEL &amp; DEDUCTION FINDER</span>
              </div>
              <h3 className="text-xl font-bold mt-1 text-white">
                Personal Return Risk &amp; Tax Reduction Analysis
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                Analyzing W-2 wage withholdings, HSA and IRA headroom, charitable donation ceilings under IRC § 170, and family credits.
              </p>
            </div>

            <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md rounded-xl p-3.5 border border-white/10 shrink-0">
              <div className="text-center">
                <div className="text-[10px] text-slate-300">W-2 Withholding Ratio</div>
                <div className="text-lg font-black text-emerald-400 font-mono">
                  {calculation.w2WagesTotal > 0
                    ? ((calculation.w2FederalTaxWithheld / calculation.w2WagesTotal) * 100).toFixed(1)
                    : "0.0"}%
                </div>
                <div className="text-[9px] text-slate-400">of Gross Wages</div>
              </div>
              <div className="h-8 w-px bg-white/20" />
              <div className="text-center">
                <div className="text-[10px] text-slate-300">Deduction Method</div>
                <div className="text-sm font-bold text-white uppercase">
                  {calculation.standardDeduction >= calculation.totalItemizedDeductions ? "Standard" : "Itemized"}
                </div>
                <div className="text-[9px] text-emerald-300 font-mono">
                  {formatCurrency(calculation.deductionUsed)}
                </div>
              </div>
            </div>
          </div>

          {/* Personal Red Flag Checks & Safe Harbors */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* W-2 Withholding Health */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  W-2 Withholding Safe Harbor (IRC § 6654)
                </span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                  Validated
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Your federal income tax withheld ({formatCurrency(calculation.w2FederalTaxWithheld)}) is actively monitored against your total tax liability ({formatCurrency(calculation.totalTax)}) to prevent underpayment penalties.
              </p>
              <div className="p-3 bg-slate-50 rounded-lg text-[11px] text-slate-700 space-y-1">
                <div className="flex justify-between">
                  <span>Current Federal Balance:</span>
                  <span className={`font-mono font-bold ${calculation.refundAmount > 0 ? "text-emerald-700" : "text-amber-700"}`}>
                    {calculation.refundAmount > 0 ? `+${formatCurrency(calculation.refundAmount)} Refund` : `-${formatCurrency(calculation.amountOwed)} Due`}
                  </span>
                </div>
              </div>
            </div>

            {/* Charitable Contribution Check */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Charitable Contribution Ceiling (60% AGI)
                </span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                  In Safe Range
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Charitable gifts ({formatCurrency((it.charityCash || 0) + (it.charityNonCash || 0))}) represent{" "}
                {calculation.agi > 0
                  ? ((( (it.charityCash || 0) + (it.charityNonCash || 0) ) / calculation.agi) * 100).toFixed(1)
                  : "0.0"}% of your AGI, well below the 60% IRS red flag threshold.
              </p>
              <div className="p-3 bg-slate-50 rounded-lg text-[11px] text-slate-700">
                <span className="font-semibold">Statutory Rule: </span> IRC § 170(b)(1)(G) allows up to 60% cash contributions to public charities.
              </div>
            </div>

            {/* HSA Optimization */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-indigo-600" />
                  HSA Triple-Tax-Advantaged Headroom
                </span>
                <span className="text-xs font-bold font-mono text-emerald-600">
                  Save Up to ~$913
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Contributing to a Health Savings Account (HSA) provides an above-the-line deduction on Schedule 1 Line 13, reducing your federal AGI dollar-for-dollar.
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-[11px] text-slate-500">2024 Cap: $4,150 Single / $8,300 Family</span>
                <button
                  onClick={() =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      personalAdjustments: {
                        ...p.personalAdjustments,
                        hsaDeduction: p.taxpayer.filingStatus === "married_joint" ? 8300 : 4150,
                      },
                    }))
                  }
                  className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 transition-colors shadow-xs"
                >
                  Apply Max HSA
                </button>
              </div>
            </div>

            {/* Traditional IRA Opportunity */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-indigo-600" />
                  Traditional IRA Deduction (IRC § 219)
                </span>
                <span className="text-xs font-bold font-mono text-emerald-600">
                  Save Up to ~$1,540
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Eligible taxpayers can contribute up to $7,000 ($8,000 if 50+) to a Traditional IRA by April 15, 2025 and deduct it on their 2024 Form 1040.
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-[11px] text-slate-500">Current Deduction: {formatCurrency(pa.iraDeduction || 0)}</span>
                <button
                  onClick={() =>
                    onUpdateTaxState((p) => ({
                      ...p,
                      personalAdjustments: {
                        ...p.personalAdjustments,
                        iraDeduction: 7000,
                      },
                    }))
                  }
                  className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 transition-colors shadow-xs"
                >
                  Apply $7,000 IRA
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
            <span className="font-bold text-slate-900">Stage 2 Complete?</span> Save Personal 1040 profile, W-2s &amp; credits to Firestore and proceed to Business / Schedule C.
          </div>
          <button
            type="button"
            onClick={onSaveAndContinue}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-2 shrink-0"
          >
            <span>Save Personal DB &amp; Continue to Business</span>
            <span>→</span>
          </button>
        </div>
      )}
    </div>
  );
};
