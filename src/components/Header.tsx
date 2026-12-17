import React, { useState } from "react";
import {
  Printer,
  RotateCcw,
  Sparkles,
  Building2,
  Menu,
  CheckCircle2,
  Mail,
  Calendar,
  DollarSign,
  BookOpen,
  User,
  Briefcase,
  MapPin,
  FileCheck,
  ShieldCheck,
  AlertOctagon,
  Zap,
  Cloud,
  CloudUpload,
  CloudCheck,
  CreditCard,
} from "lucide-react";
import { TaxCalculationResult, TaxReturnState, TaxWorkflowStep } from "../types/tax";
import { formatCurrency } from "../utils/taxCalculator";
import { runLocalMultiAgentAudit } from "../utils/aiMultiAgentEngine";
import { EmailReturnModal } from "./EmailReturnModal";
import { useAuth } from "../context/AuthContext";

interface HeaderProps {
  state: TaxReturnState;
  calculation: TaxCalculationResult;
  currentStep: TaxWorkflowStep;
  onStepChange: (step: TaxWorkflowStep) => void;
  onLoadSample: () => void;
  onReset: () => void;
  onYearChange?: (year: number) => void;
  onToggleMobileMenu?: () => void;
  onOpenCloudModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  state,
  calculation,
  currentStep,
  onStepChange,
  onLoadSample,
  onReset,
  onYearChange,
  onToggleMobileMenu,
  onOpenCloudModal,
}) => {
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const { user, isSaving, activeOrder } = useAuth();

  const taxpayerName =
    `${state.taxpayer.firstName} ${state.taxpayer.lastName}`.trim() ||
    "Marcus Vance";

  const isRefund = calculation.refundAmount > 0;
  const isOwed = calculation.amountOwed > 0;

  // Real-time AI Background Watcher Sentinel
  const aiReport = runLocalMultiAgentAudit(state, calculation);

  return (
    <>
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 lg:px-8 shrink-0 sticky top-0 z-30 shadow-xs">
        {/* Left: Mobile menu toggle + Client Info */}
        <div className="flex items-center gap-3 sm:gap-4 overflow-hidden">
          {/* Mobile menu trigger */}
          <button
            onClick={onToggleMobileMenu}
            className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="Open Navigation"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm whitespace-nowrap overflow-hidden text-ellipsis">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-normal">Client:</span>
              <span className="font-bold text-slate-900 truncate max-w-[130px]">
                {taxpayerName}
              </span>
            </div>

            {onYearChange && (
              <div className="hidden sm:flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-md px-1.5 py-0.5">
                <Calendar className="w-3 h-3 text-slate-500" />
                <select
                  aria-label="Tax Year"
                  value={state.taxYear}
                  onChange={(e) => onYearChange(Number(e.target.value))}
                  className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
                >
                  <option value={2024}>TY 2024</option>
                  <option value={2025}>TY 2025</option>
                  <option value={2026}>TY 2026</option>
                </select>
              </div>
            )}

            <span className="text-slate-300 hidden sm:inline">|</span>

            {/* Segment Quick-Switchers */}
            <div className="hidden xl:flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-xs font-semibold">
              <button
                onClick={() => onStepChange("personal")}
                className={`px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 ${
                  currentStep === "personal" || currentStep === "taxpayer" || currentStep === "income"
                    ? "bg-white text-emerald-800 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Personal</span>
              </button>

              <button
                onClick={() => onStepChange("business")}
                className={`px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 ${
                  currentStep === "business" || currentStep === "credit_cards"
                    ? "bg-white text-indigo-800 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>Business</span>
              </button>

              <button
                onClick={() => onStepChange("state_return")}
                className={`px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 ${
                  currentStep === "state_return"
                    ? "bg-white text-amber-800 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>State ({state.stateReturn?.stateCode || state.taxpayer.state || "CA"})</span>
              </button>

              <button
                onClick={() => onStepChange("summary")}
                className={`px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 ${
                  currentStep === "summary"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Master Summary</span>
              </button>
            </div>

            <span className="text-slate-300 hidden md:inline">|</span>

            {/* Autonomous AI Background Watcher Indicator */}
            <button
              onClick={() => onStepChange("ai_advisor")}
              className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                aiReport.redFlagsCount > 0
                  ? "bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-100"
                  : "bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100"
              }`}
              title="Autonomous AI Tax Watcher actively monitoring numbers for audit red flags & savings"
            >
              {aiReport.redFlagsCount > 0 ? (
                <>
                  <AlertOctagon className="w-3.5 h-3.5 text-rose-600 animate-pulse" />
                  <span>AI Alert: {aiReport.redFlagsCount} Audit Flag{aiReport.redFlagsCount > 1 ? "s" : ""}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>AI Sentinel: Favorable Posture</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Live Balance & Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Live Federal Outcome Badge */}
          <div
            onClick={() => onStepChange("summary")}
            className="cursor-pointer hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border bg-slate-50 border-slate-200 hover:bg-slate-100 transition-colors"
            title="Click to view full 1040 tax calculation math"
          >
            <span className="text-xs text-slate-500 font-medium">
              {isRefund ? "Fed Refund:" : isOwed ? "Fed Tax Due:" : "Fed Balance:"}
            </span>
            <span
              className={`text-sm font-black font-mono ${
                isRefund
                  ? "text-emerald-700"
                  : isOwed
                  ? "text-amber-700"
                  : "text-slate-900"
              }`}
            >
              {formatCurrency(
                isRefund
                  ? calculation.refundAmount
                  : isOwed
                  ? calculation.amountOwed
                  : 0
              )}
            </span>
          </div>

          {/* Load Sample Demo */}
          <button
            id="btn-header-sample"
            onClick={onLoadSample}
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            title="Load comprehensive sample return with W-2s, Schedule C, 1099s, and State Return"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>Sample Return</span>
          </button>

          {/* Reset Return */}
          <button
            id="btn-header-reset"
            onClick={onReset}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            title="Clear and Start Fresh"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Pipeline / Checkout Button */}
          <button
            id="btn-header-checkout"
            onClick={() => onStepChange("pipeline")}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer border ${
              activeOrder
                ? "bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100"
                : currentStep === "pipeline"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100"
            }`}
            title={
              activeOrder
                ? `Active Paid Plan: ${activeOrder.planName} (${activeOrder.receiptNumber})`
                : "Start Filing Pipeline & Select Filing Plan"
            }
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {activeOrder ? "Paid ✓" : "Checkout"}
            </span>
          </button>

          {/* AI Advisor Button */}
          <button
            onClick={() => onStepChange("ai_advisor")}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-xs cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">AI CPA Advisor</span>
            <span className="sm:hidden">AI</span>
          </button>

          {/* Print 1040 */}
          <button
            id="btn-header-print"
            onClick={() => onStepChange("form1040")}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            title="Official Form 1040 Print and Archival View"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Official 1040</span>
          </button>

          {/* Cloud Database & Auth Status */}
          <button
            id="btn-header-cloud"
            onClick={onOpenCloudModal}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer border ${
              user
                ? "bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100"
                : "bg-slate-900 text-white border-slate-800 hover:bg-slate-800"
            }`}
            title={
              user
                ? `Connected to Edge Tax Vault as ${user.email}. Click to view saved returns.`
                : "Sign in or register to persist and sync returns in Edge Tax Vault"
            }
          >
            {isSaving ? (
              <>
                <CloudUpload className="w-3.5 h-3.5 text-emerald-600 animate-bounce" />
                <span className="hidden sm:inline">Saving...</span>
              </>
            ) : user ? (
              <>
                <CloudCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span className="hidden sm:inline">Vault Synced</span>
                <span className="sm:hidden">Vault</span>
              </>
            ) : (
              <>
                <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Sign In / Vault</span>
                <span className="sm:hidden">Login</span>
              </>
            )}
          </button>

          {/* Email Return */}
          <button
            id="btn-header-email"
            onClick={() => setIsEmailModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
            title="Email Form 1040 and Schedules to Taxpayer"
          >
            <Mail className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Email Client</span>
          </button>
        </div>
      </header>

      {/* Email Modal Dialog */}
      <EmailReturnModal
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
        state={state}
        calculation={calculation}
      />
    </>
  );
};
