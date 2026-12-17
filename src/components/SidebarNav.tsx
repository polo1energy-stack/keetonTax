import React from "react";
import {
  User,
  Building,
  CreditCard,
  Receipt,
  Calculator,
  Sparkles,
  FileText,
  BookOpen,
  MapPin,
  X,
  Briefcase,
  HelpCircle,
  ShieldCheck,
  Printer,
  ChevronRight,
  Cloud,
} from "lucide-react";
import { TaxWorkflowStep, TaxCalculationResult, TaxReturnState } from "../types/tax";
import { formatCurrency } from "../utils/taxCalculator";
import { useAuth } from "../context/AuthContext";

interface SidebarNavProps {
  currentStep: TaxWorkflowStep;
  onStepChange: (step: TaxWorkflowStep) => void;
  state: TaxReturnState;
  calculation: TaxCalculationResult;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  onOpenCloudModal?: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  currentStep,
  onStepChange,
  state,
  calculation,
  isMobileOpen = false,
  onCloseMobile,
  onOpenCloudModal,
}) => {
  const { activeOrder } = useAuth();
  const isRefund = calculation.refundAmount > 0;
  const isOwed = calculation.amountOwed > 0;
  const creditCardCount = state.business.creditCardTransactions?.length || 0;
  const w2Count = state.w2s?.length || 0;
  const stateCode = state.stateReturn?.stateCode || state.taxpayer.state || "CA";

  const handleStepClick = (stepId: TaxWorkflowStep) => {
    onStepChange(stepId);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-slate-950/70 z-40 lg:hidden backdrop-blur-xs"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-[#0F172A] border-r border-slate-800/90 text-slate-300 flex flex-col justify-between shrink-0 transition-transform duration-200 ease-in-out select-none print:hidden ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand Header */}
        <div>
          <div className="p-5 pb-4 flex items-center justify-between border-b border-slate-800/80">
            <div className="flex items-center gap-2.5 text-white font-bold text-lg tracking-tight">
              <div className="bg-emerald-500 w-8 h-8 rounded-lg flex items-center justify-center text-slate-950 font-black shadow-md shadow-emerald-500/20 text-base">
                K
              </div>
              <div className="flex flex-col">
                <span className="leading-none text-white font-extrabold text-xs sm:text-sm tracking-wide">
                  THE KEETON TAXFLOW
                </span>
                <span className="text-[10px] text-emerald-400 font-semibold mt-0.5 tracking-wider uppercase">
                  Dual-Segment Tax Engine
                </span>
              </div>
            </div>

            {/* Mobile close button */}
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1 text-slate-400 hover:text-white rounded-md"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-4 overflow-y-auto max-h-[calc(100vh-230px)] scrollbar-thin scrollbar-thumb-slate-800">
            {/* STAGE 0: CUSTOMER PIPELINE & CHECKOUT */}
            <div>
              <div className="text-sky-400 text-[10px] uppercase tracking-wider mb-2 px-2 font-extrabold flex items-center justify-between">
                <span>0. Start &amp; Checkout</span>
                <span
                  className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold ${
                    activeOrder
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-amber-500/20 text-amber-300"
                  }`}
                >
                  {activeOrder ? "PAID" : "PAY"}
                </span>
              </div>
              <div className="space-y-1">
                <button
                  id="nav-filing-pipeline"
                  onClick={() => handleStepClick("pipeline")}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer border ${
                    currentStep === "pipeline"
                      ? "bg-sky-600/20 text-sky-200 border-sky-500/40 font-semibold shadow-xs"
                      : "text-slate-300 hover:bg-slate-800/60 hover:text-white border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <CreditCard className="w-3.5 h-3.5 text-sky-400" />
                    <span>Filing Pipeline &amp; Pay</span>
                  </div>
                  <ChevronRight className="w-3 h-3 opacity-60" />
                </button>
              </div>
            </div>

            {/* SEGMENT 1: PERSONAL TAXES */}
            <div>
              <div className="text-emerald-400 text-[10px] uppercase tracking-wider mb-2 px-2 font-extrabold flex items-center justify-between">
                <span>1. Personal Taxes</span>
                <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded font-mono">
                  {w2Count} W-2
                </span>
              </div>
              <div className="space-y-1">
                <button
                  id="nav-personal-taxes"
                  onClick={() => handleStepClick("personal")}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    currentStep === "personal" || currentStep === "taxpayer" || currentStep === "income"
                      ? "bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 font-semibold shadow-xs"
                      : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <User className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Personal Tax Return</span>
                  </div>
                  <ChevronRight className="w-3 h-3 opacity-60" />
                </button>
              </div>
            </div>

            {/* SEGMENT 2: BUSINESS TAXES */}
            <div>
              <div className="text-indigo-400 text-[10px] uppercase tracking-wider mb-2 px-2 font-extrabold flex items-center justify-between">
                <span>2. Business Taxes</span>
                <span className="text-[9px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.2 rounded font-mono">
                  Sched C
                </span>
              </div>
              <div className="space-y-1">
                <button
                  id="nav-business-taxes"
                  onClick={() => handleStepClick("business")}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    currentStep === "business" || currentStep === "credit_cards"
                      ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/40 font-semibold shadow-xs"
                      : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Briefcase className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Business &amp; Schedule C</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {creditCardCount > 0 && (
                      <span className="text-[10px] text-slate-400 font-mono">
                        {creditCardCount} cards
                      </span>
                    )}
                    <ChevronRight className="w-3 h-3 opacity-60" />
                  </div>
                </button>
              </div>
            </div>

            {/* SEGMENT 3: STATE TAX RETURN */}
            <div>
              <div className="text-amber-400 text-[10px] uppercase tracking-wider mb-2 px-2 font-extrabold flex items-center justify-between">
                <span>3. State Tax Return</span>
                <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1.5 py-0.2 rounded font-bold font-mono">
                  {stateCode}
                </span>
              </div>
              <div className="space-y-1">
                <button
                  id="nav-state-return"
                  onClick={() => handleStepClick("state_return")}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    currentStep === "state_return"
                      ? "bg-amber-600/20 text-amber-300 border border-amber-500/40 font-semibold shadow-xs"
                      : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-400" />
                    <span>State Return ({stateCode})</span>
                  </div>
                  <ChevronRight className="w-3 h-3 opacity-60" />
                </button>
              </div>
            </div>

            {/* Calculations & Advisor */}
            <div>
              <div className="text-slate-500 text-[10px] uppercase tracking-wider mb-2 px-2 font-bold">
                Master Calculations &amp; AI
              </div>
              <div className="space-y-1">
                <button
                  id="nav-tax-math"
                  onClick={() => handleStepClick("summary")}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    currentStep === "summary"
                      ? "bg-slate-800 text-white font-semibold shadow-xs"
                      : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Calculator className="w-3.5 h-3.5 opacity-60" />
                    <span>Master Summary &amp; Math</span>
                  </div>
                  <ChevronRight className="w-3 h-3 opacity-60" />
                </button>

                <button
                  id="nav-ai-advisor"
                  onClick={() => handleStepClick("ai_advisor")}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer border ${
                    currentStep === "ai_advisor"
                      ? "bg-indigo-950/60 text-indigo-300 border-indigo-500/40 font-semibold"
                      : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                    <span>AI CPA Advisor</span>
                  </div>
                  <ChevronRight className="w-3 h-3 opacity-60" />
                </button>

                <button
                  id="nav-form-1040"
                  onClick={() => handleStepClick("form1040")}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    currentStep === "form1040"
                      ? "bg-slate-800 text-white font-semibold shadow-xs"
                      : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Printer className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Official Print &amp; PDF</span>
                  </div>
                  <span className="text-[10px] bg-slate-700 text-slate-300 px-1.5 py-0.2 rounded font-medium">
                    PDF
                  </span>
                </button>
              </div>
            </div>

            {/* Help & Documentation */}
            <div>
              <div className="text-slate-500 text-[10px] uppercase tracking-wider mb-2 px-2 font-bold">
                Help &amp; Reference
              </div>
              <div className="space-y-1">
                <button
                  id="nav-documentation"
                  onClick={() => handleStepClick("documentation")}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer border ${
                    currentStep === "documentation"
                      ? "bg-emerald-950/60 text-emerald-300 border-emerald-500/40 font-semibold"
                      : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                    <span>User Guide &amp; Docs</span>
                  </div>
                  <ChevronRight className="w-3 h-3 opacity-60" />
                </button>
              </div>
            </div>

            {/* Edge Vault Backend */}
            <div>
              <div className="text-emerald-400/90 text-[10px] uppercase tracking-wider mb-2 px-2 font-bold flex items-center justify-between">
                <span>Account &amp; Vault</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              </div>
              <div className="space-y-1">
                <button
                  id="nav-cloud-sync"
                  onClick={() => {
                    if (onOpenCloudModal) onOpenCloudModal();
                    if (onCloseMobile) onCloseMobile();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer bg-slate-800/80 hover:bg-slate-800 text-emerald-300 border border-emerald-500/30 shadow-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Taxpayer Login &amp; Vault</span>
                  </div>
                  <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-mono font-semibold">
                    EDGE
                  </span>
                </button>
              </div>
            </div>
          </nav>
        </div>

        {/* Bottom Refund / Balance Card */}
        <div className="p-4 border-t border-slate-800/80">
          <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-3.5 shadow-inner">
            <div className="text-slate-400 text-xs mb-1 flex items-center justify-between">
              <span>{isRefund ? "Federal Refund" : isOwed ? "Federal Owed" : "Federal Balance"}</span>
              <span className="text-[10px] text-slate-500 font-mono">
                {isRefund ? "L34" : "L37"}
              </span>
            </div>
            <div
              className={`text-xl font-black font-mono tracking-tight ${
                isRefund
                  ? "text-emerald-400"
                  : isOwed
                  ? "text-amber-400"
                  : "text-slate-200"
              }`}
            >
              {formatCurrency(
                isRefund
                  ? calculation.refundAmount
                  : isOwed
                  ? calculation.amountOwed
                  : 0
              )}
            </div>
            <div className="mt-2.5 pt-2 border-t border-slate-700/50 flex items-center justify-between text-[10px] text-slate-400">
              <span>AGI: {formatCurrency(calculation.agi)}</span>
              <span>
                {calculation.stateResult?.stateRefund > 0
                  ? `State +${formatCurrency(calculation.stateResult.stateRefund)}`
                  : calculation.stateResult?.stateAmountOwed > 0
                  ? `State Due ${formatCurrency(calculation.stateResult.stateAmountOwed)}`
                  : `State: $0`}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
