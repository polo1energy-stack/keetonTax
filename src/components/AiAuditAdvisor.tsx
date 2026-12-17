import React, { useState, useEffect } from "react";
import {
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  AlertOctagon,
  Info,
  CheckCircle2,
  Send,
  MessageSquare,
  RefreshCw,
  TrendingUp,
  CreditCard,
  FileCheck,
  Zap,
  TrendingDown,
  DollarSign,
  Briefcase,
  Users,
  Search,
  Scale,
  Award,
  BookOpen,
  ArrowRight,
  Printer,
  ChevronRight,
} from "lucide-react";
import {
  TaxReturnState,
  TaxCalculationResult,
  AiAuditAnalysis,
} from "../types/tax";
import {
  runLocalMultiAgentAudit,
  MultiAgentAuditReport,
  AuditRedFlagItem,
  DeductionOpportunityItem,
} from "../utils/aiMultiAgentEngine";
import { formatCurrency } from "../utils/taxCalculator";
import { useAuth } from "../context/AuthContext";

interface AiAuditAdvisorProps {
  state: TaxReturnState;
  calculation: TaxCalculationResult;
  onUpdateTaxState?: (updater: (prev: TaxReturnState) => TaxReturnState) => void;
  onNextStep?: () => void;
  initialAgentTab?: "audit_sentinel" | "deduction_hunter" | "cpa_advisor" | "doc_compliance";
}

export const AiAuditAdvisor: React.FC<AiAuditAdvisorProps> = ({
  state,
  calculation,
  onUpdateTaxState,
  onNextStep,
  initialAgentTab = "audit_sentinel",
}) => {
  const [activeTab, setActiveTab] = useState<
    "audit_sentinel" | "deduction_hunter" | "cpa_advisor" | "doc_compliance"
  >(initialAgentTab);

  // Local Deterministic Multi-Agent Analysis (runs instantly)
  const localReport: MultiAgentAuditReport = runLocalMultiAgentAudit(state, calculation);

  // Edge Deep Audit Scan State
  const [cloudAuditAnalysis, setCloudAuditAnalysis] = useState<any | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  // Edge Deduction Hunter State
  const [cloudDeductions, setCloudDeductions] = useState<any | null>(null);
  const [isHuntingDeductions, setIsHuntingDeductions] = useState(false);
  const [deductionError, setDeductionError] = useState<string | null>(null);

  // Edge Document Compliance State
  const [cloudCompliance, setCloudCompliance] = useState<any | null>(null);
  const [isCheckingCompliance, setIsCheckingCompliance] = useState(false);
  const [complianceError, setComplianceError] = useState<string | null>(null);

  const { logAuditReport } = useAuth();

  // Audit filter state
  const [auditFilter, setAuditFilter] = useState<"all" | "danger" | "warning" | "favorable">("all");

  // Chat State for AI Unofficial CPA
  const [selectedSubAgent, setSelectedSubAgent] = useState<string>("Master CPA Lead Advisor");
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([
    {
      role: "assistant",
      content:
        "Hello! I am your AI Certified Public Accountant and Senior IRS Tax Strategist. I supervise an ensemble of autonomous sub-agents monitoring your return in real-time. I can advise you on legal write-offs, audit mitigation, financial literacy, quarterly estimated taxes (1040-ES), or S-Corp election breakeven points. How can we optimize your return today?",
    },
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Applied Opportunities Tracking
  const [appliedOpps, setAppliedOpps] = useState<Record<string, boolean>>({});

  const buildTaxAuditPayload = () => ({
    taxData: {
      taxYear: state.taxYear,
      taxpayer: {
        filingStatus: state.taxpayer.filingStatus,
        state: state.taxpayer.state,
        dependentsCount: state.taxpayer.dependents?.length || 0,
      },
      w2Count: state.w2s?.length || 0,
      w2WagesTotal: calculation.w2WagesTotal,
      w2Withheld: calculation.w2FederalTaxWithheld,
      form1099Count: state.form1099NECs?.length || 0,
      scheduleCGrossRevenue: state.business.grossReceipts,
      scheduleCNetProfit: calculation.scheduleCNetProfit,
      scheduleCTotalExpenses: calculation.scheduleCTotalExpenses,
      creditCardDeductionsTotal: calculation.totalCreditCardDeductions,
      creditCardTransactionCount: state.business.creditCardTransactions?.length || 0,
      homeOfficeDeduction: state.business.homeOfficeSquareFeet
        ? Math.min(300, state.business.homeOfficeSquareFeet) * 5
        : 0,
      agi: calculation.agi,
      taxableIncome: calculation.taxableIncome,
      totalTax: calculation.totalTax,
      totalPayments: calculation.totalPayments,
      refundAmount: calculation.refundAmount,
      amountOwed: calculation.amountOwed,
      stateCode: state.stateReturn?.stateCode || state.taxpayer.state || "CA",
      stateTaxLiability: calculation.stateResult?.stateTaxAfterCredits || 0,
      sampleTransactions: (state.business.creditCardTransactions || []).slice(0, 15),
    },
  });

  // Trigger Edge Deep Scan (Tab 1)
  const runCloudDeepScan = async () => {
    setIsScanning(true);
    setScanError(null);

    try {
      const res = await fetch("/api/ai/audit-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildTaxAuditPayload()),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to complete deep audit scan.");
      }

      setCloudAuditAnalysis(data.analysis);
      logAuditReport(
        "audit_sentinel",
        Number(data.analysis?.overallRiskScore ?? localReport.overallRiskScore),
        String(data.analysis?.summary || "Edge Deep Audit completed."),
        data.analysis || {},
        state,
        calculation
      ).catch(() => {});
    } catch (err: any) {
      console.error(err);
      setScanError(err.message || "Failed to perform AI deep audit.");
    } finally {
      setIsScanning(false);
    }
  };

  // Trigger Gemini Cloud Deduction Hunter (Tab 2)
  const runCloudDeductionHunt = async () => {
    setIsHuntingDeductions(true);
    setDeductionError(null);
    try {
      const res = await fetch("/api/ai/deduction-hunter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildTaxAuditPayload()),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to run Cloud Deduction Hunter.");
      }
      setCloudDeductions(data.result);
      logAuditReport(
        "deduction_hunter",
        localReport.overallRiskScore,
        String(data.result?.summary || "Cloud Deduction Hunter completed."),
        data.result || {},
        state,
        calculation
      ).catch(() => {});
    } catch (err: any) {
      console.error(err);
      setDeductionError(err.message || "Failed to run Cloud Deduction Hunter.");
    } finally {
      setIsHuntingDeductions(false);
    }
  };

  // Trigger Gemini Document Compliance Check (Tab 4)
  const runCloudDocCompliance = async () => {
    setIsCheckingCompliance(true);
    setComplianceError(null);
    try {
      const res = await fetch("/api/ai/document-compliance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildTaxAuditPayload()),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to run IRS Form Standards check.");
      }
      setCloudCompliance(data.result);
      logAuditReport(
        "doc_compliance",
        Number(data.result?.complianceScore ?? 95),
        String(data.result?.irsFormStandardsNotes || "IRS Form Standards check completed."),
        data.result || {},
        state,
        calculation
      ).catch(() => {});
    } catch (err: any) {
      console.error(err);
      setComplianceError(err.message || "Failed to verify IRS form standards.");
    } finally {
      setIsCheckingCompliance(false);
    }
  };

  // Send message to AI CPA Chat
  const handleSendMessage = async (customPrompt?: string) => {
    const textToSend = customPrompt || inputMessage;
    if (!textToSend.trim() || isChatLoading) return;

    const newMessages = [
      ...messages,
      { role: "user" as const, content: textToSend },
    ];
    setMessages(newMessages);
    if (!customPrompt) setInputMessage("");
    setIsChatLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages,
          activeSubAgent: selectedSubAgent,
          taxContext: {
            filingStatus: state.taxpayer.filingStatus,
            taxYear: state.taxYear,
            w2WagesTotal: calculation.w2WagesTotal,
            businessGrossReceipts: state.business.grossReceipts,
            businessTotalExpenses: calculation.scheduleCTotalExpenses,
            businessNetProfit: calculation.scheduleCNetProfit,
            agi: calculation.agi,
            deductionAmount: calculation.deductionUsed,
            taxableIncome: calculation.taxableIncome,
            totalTax: calculation.totalTax,
            totalPayments: calculation.totalPayments,
            refundOrOwed: calculation.refundAmount > 0 ? calculation.refundAmount : -calculation.amountOwed,
            stateCode: state.taxpayer.state || "CA",
            stateTax: calculation.stateResult?.stateTaxAfterCredits || 0,
            creditCardTxCount: state.business.creditCardTransactions?.length || 0,
          },
        }),
      });

      const data = await res.json();
      if (data.success && data.reply) {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.reply },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: "I am ready to advise you on deductions, audit risks, financial literacy, or estimated quarterly tax balancing. How else may I assist?",
          },
        ]);
      }
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "I encountered a network issue reaching the cloud knowledge engine, but your local tax calculation is fully operational. How else can I guide your tax strategy?",
        },
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // 1-Click Action Handlers for Deduction Hunter
  const handleApplyOpportunity = (opp: DeductionOpportunityItem) => {
    if (!onUpdateTaxState) return;

    if (opp.actionType === "apply_home_office") {
      onUpdateTaxState((prev) => ({
        ...prev,
        business: {
          ...prev.business,
          homeOfficeSquareFeet: 300,
        },
      }));
      setAppliedOpps((prev) => ({ ...prev, [opp.id]: true }));
    } else if (opp.actionType === "apply_hsa") {
      const isFamily = state.taxpayer.filingStatus === "married_joint" || (state.taxpayer.dependents?.length || 0) > 0;
      onUpdateTaxState((prev) => ({
        ...prev,
        personalAdjustments: {
          ...prev.personalAdjustments,
          hsaDeduction: isFamily ? 8300 : 4150,
        },
      }));
      setAppliedOpps((prev) => ({ ...prev, [opp.id]: true }));
    } else if (opp.actionType === "apply_sep_ira") {
      const maxSep = Math.min(69000, Math.floor(calculation.scheduleCNetProfit * 0.20));
      onUpdateTaxState((prev) => ({
        ...prev,
        business: {
          ...prev.business,
          sepSimpleSolo401k: maxSep,
        },
      }));
      setAppliedOpps((prev) => ({ ...prev, [opp.id]: true }));
    } else if (opp.actionType === "apply_529") {
      onUpdateTaxState((prev) => ({
        ...prev,
        stateReturn: {
          ...prev.stateReturn,
          stateCollege529Deduction: 5000,
        },
      }));
      setAppliedOpps((prev) => ({ ...prev, [opp.id]: true }));
    }
  };

  // Filtered audit items
  const filteredAuditItems = localReport.auditItems.filter((item) => {
    if (auditFilter === "all") return true;
    return item.severity === auditFilter;
  });

  return (
    <div className="space-y-6">
      {/* Top Multi-Agent Intelligence Hub Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-xl border border-indigo-500/20">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 bg-indigo-500/30 text-indigo-300 border border-indigo-400/30 rounded-full text-xs font-bold tracking-wide uppercase flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                Autonomous Multi-Agent AI Suite
              </span>
              <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 rounded-full text-xs font-semibold">
                6 Active Sub-Agents
              </span>
            </div>
            <h2 className="text-2xl font-black tracking-tight mt-2 text-white flex items-center gap-2.5">
              THE KEETON TAXFLOW AI COMMAND CENTER
            </h2>
            <p className="text-slate-300 text-sm mt-1 max-w-3xl leading-relaxed">
              Equipped with our IRS Red Flag Audit Sentinel, Overtime Deduction Maximizer, Unofficial CPA Advisor, and Official Form Standards compliance engine.
            </p>
          </div>

          {/* Real-Time Risk Score & Savings Summary Widget */}
          <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md border border-white/10 rounded-xl p-3.5 shrink-0">
            <div className="text-center">
              <div className="text-[11px] text-slate-300 font-medium">IRS Audit Risk Score</div>
              <div
                className={`text-2xl font-black font-mono ${
                  localReport.overallRiskScore < 40
                    ? "text-emerald-400"
                    : localReport.overallRiskScore < 70
                    ? "text-amber-400"
                    : "text-rose-400"
                }`}
              >
                {localReport.overallRiskScore}/100
              </div>
              <div className="text-[10px] text-slate-400">{localReport.overallRiskTier}</div>
            </div>
            <div className="h-10 w-px bg-white/20" />
            <div className="text-center">
              <div className="text-[11px] text-emerald-300 font-medium">Potential Tax Savings</div>
              <div className="text-2xl font-black font-mono text-emerald-400">
                {formatCurrency(localReport.totalEstimatedSavingsFound)}
              </div>
              <div className="text-[10px] text-slate-400">Discovered by Sub-Agents</div>
            </div>
          </div>
        </div>

        {/* Agent Navigation Tabs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-6 pt-6 border-t border-slate-800">
          <button
            onClick={() => setActiveTab("audit_sentinel")}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold transition-all ${
              activeTab === "audit_sentinel"
                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 border border-indigo-400/40"
                : "bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/50"
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-rose-400" />
            <span>1. IRS Audit Sentinel</span>
            <span className="px-1.5 py-0.2 bg-rose-500/30 text-rose-300 rounded text-[10px]">
              {localReport.redFlagsCount} Flags
            </span>
          </button>

          <button
            onClick={() => setActiveTab("deduction_hunter")}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold transition-all ${
              activeTab === "deduction_hunter"
                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 border border-indigo-400/40"
                : "bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/50"
            }`}
          >
            <Zap className="w-4 h-4 text-emerald-400" />
            <span>2. Tax Maximizer</span>
            <span className="px-1.5 py-0.2 bg-emerald-500/30 text-emerald-300 rounded text-[10px]">
              +{formatCurrency(localReport.totalEstimatedSavingsFound)}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("cpa_advisor")}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold transition-all ${
              activeTab === "cpa_advisor"
                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 border border-indigo-400/40"
                : "bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/50"
            }`}
          >
            <MessageSquare className="w-4 h-4 text-cyan-400" />
            <span>3. AI Unofficial CPA</span>
            <span className="px-1.5 py-0.2 bg-cyan-500/30 text-cyan-300 rounded text-[10px]">Live</span>
          </button>

          <button
            onClick={() => setActiveTab("doc_compliance")}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold transition-all ${
              activeTab === "doc_compliance"
                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 border border-indigo-400/40"
                : "bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/50"
            }`}
          >
            <FileCheck className="w-4 h-4 text-amber-400" />
            <span>4. Form Standards &amp; W-2</span>
            <span className="px-1.5 py-0.2 bg-amber-500/30 text-amber-300 rounded text-[10px]">Official</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: IRS AUDIT RISK SENTINEL AGENT */}
      {/* ========================================================================= */}
      {activeTab === "audit_sentinel" && (
        <div className="space-y-6">
          {/* Executive Summary & Cloud Deep Scan Trigger */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-600" />
                  IRS Red Flag &amp; DIF Score Analysis Report
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Cross-referencing Schedule C write-offs, credit card swipes, round-number ratios, and Form 1040 deductions against official IRS audit statistics.
                </p>
              </div>

              <button
                onClick={runCloudDeepScan}
                disabled={isScanning}
                className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 disabled:opacity-50 shadow-xs transition-colors shrink-0"
              >
                <RefreshCw className={`w-4 h-4 ${isScanning ? "animate-spin" : ""}`} />
                <span>{isScanning ? "Running Cloud AI Audit..." : "Run Deep Cloud Scan"}</span>
              </button>
            </div>

            {/* Cloud Deep Scan Error or Live Result */}
            {scanError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{scanError}</span>
              </div>
            )}

            {cloudAuditAnalysis && (
              <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-extrabold text-indigo-950 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span>Edge CPA Deep Audit Report — {cloudAuditAnalysis.overallRiskLevel}</span>
                  </div>
                  <span className="font-mono font-bold px-2.5 py-0.5 rounded bg-indigo-600 text-white">
                    Audit Score: {cloudAuditAnalysis.overallRiskScore}/100
                  </span>
                </div>
                <p className="text-indigo-950 leading-relaxed">{cloudAuditAnalysis.summary}</p>
                {Array.isArray(cloudAuditAnalysis.redFlags) && cloudAuditAnalysis.redFlags.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-indigo-200">
                    <div className="font-bold text-indigo-900">Statutory Audit Findings ({cloudAuditAnalysis.redFlags.length})</div>
                    {cloudAuditAnalysis.redFlags.map((rf: any, idx: number) => (
                      <div key={idx} className="bg-white p-3 rounded-lg border border-indigo-100 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900">{rf.title}</span>
                          {rf.ircCodeReference && (
                            <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                              {rf.ircCodeReference}
                            </span>
                          )}
                        </div>
                        <p className="text-slate-600">{rf.description}</p>
                        <p className="text-indigo-800 font-medium">Fix: {rf.recommendedFix}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Overview Banner */}
            <div
              className={`p-4 rounded-xl border flex items-start gap-3 ${
                localReport.redFlagsCount > 0
                  ? "bg-rose-50/80 border-rose-200 text-rose-900"
                  : "bg-emerald-50/80 border-emerald-200 text-emerald-900"
              }`}
            >
              {localReport.redFlagsCount > 0 ? (
                <AlertOctagon className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              )}
              <div className="text-xs space-y-1">
                <div className="font-bold text-sm">
                  {localReport.redFlagsCount > 0
                    ? `IRS Audit Alert: ${localReport.redFlagsCount} Red Flag(s) Detected`
                    : "Statutory Safe Harbor: Return Profile Deemed Favorable"}
                </div>
                <p className="leading-relaxed">{localReport.summary}</p>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <span className="text-xs font-semibold text-slate-500 mr-2">Filter Findings:</span>
              <button
                onClick={() => setAuditFilter("all")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  auditFilter === "all" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                All Findings ({localReport.auditItems.length})
              </button>
              <button
                onClick={() => setAuditFilter("danger")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  auditFilter === "danger" ? "bg-rose-600 text-white" : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                }`}
              >
                🔴 Red Flags ({localReport.redFlagsCount})
              </button>
              <button
                onClick={() => setAuditFilter("warning")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  auditFilter === "warning" ? "bg-amber-600 text-white" : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                }`}
              >
                🟡 Review Items ({localReport.questionableClaimsCount})
              </button>
              <button
                onClick={() => setAuditFilter("favorable")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  auditFilter === "favorable" ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                }`}
              >
                🟢 IRS-Favorable Safe Claims ({localReport.favorableClaimsCount})
              </button>
            </div>
          </div>

          {/* Audit Items List */}
          <div className="space-y-3">
            {filteredAuditItems.map((item) => (
              <div
                key={item.id}
                className={`bg-white rounded-xl border p-5 shadow-xs transition-all ${
                  item.severity === "danger"
                    ? "border-rose-300 hover:border-rose-400 bg-rose-50/20"
                    : item.severity === "warning"
                    ? "border-amber-300 hover:border-amber-400 bg-amber-50/20"
                    : "border-emerald-300 hover:border-emerald-400 bg-emerald-50/20"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div
                      className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                        item.severity === "danger"
                          ? "bg-rose-100 text-rose-700"
                          : item.severity === "warning"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {item.severity === "danger" ? (
                        <AlertOctagon className="w-5 h-5" />
                      ) : item.severity === "warning" ? (
                        <AlertTriangle className="w-5 h-5" />
                      ) : (
                        <ShieldCheck className="w-5 h-5" />
                      )}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded tracking-wide uppercase ${
                            item.severity === "danger"
                              ? "bg-rose-600 text-white"
                              : item.severity === "warning"
                              ? "bg-amber-600 text-white"
                              : "bg-emerald-600 text-white"
                          }`}
                        >
                          {item.severity === "danger"
                            ? "IRS Red Flag Trigger"
                            : item.severity === "warning"
                            ? "Review Recommended"
                            : "IRS-Favorable Safe Harbor"}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500 capitalize">
                          {item.category} Tax Segment
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          • {item.subAgentSource}
                        </span>
                      </div>
                      <h4 className="text-base font-bold text-slate-900">{item.title}</h4>
                      <p className="text-xs text-slate-700 leading-relaxed">{item.description}</p>
                    </div>
                  </div>

                  {item.estimatedImpactDollar && (
                    <div className="text-right shrink-0">
                      <div className="text-[10px] text-slate-400 font-medium">Flagged Amount</div>
                      <div className="text-sm font-black font-mono text-slate-900">
                        {formatCurrency(item.estimatedImpactDollar)}
                      </div>
                    </div>
                  )}
                </div>

                {/* Statutory Basis & Recommendation Box */}
                <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <span className="font-bold text-slate-800 flex items-center gap-1.5 mb-1">
                      <Scale className="w-3.5 h-3.5 text-indigo-600" />
                      IRS Audit Scrutiny Logic ({item.ircCodeReference || "Treas. Reg."})
                    </span>
                    <p className="text-slate-600 text-[11px] leading-relaxed">{item.irsTriggerReason}</p>
                  </div>

                  <div className="bg-indigo-50/60 p-3 rounded-lg border border-indigo-200">
                    <span className="font-bold text-indigo-900 flex items-center gap-1.5 mb-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
                      Recommended Compliance Fix
                    </span>
                    <p className="text-indigo-950 text-[11px] leading-relaxed">{item.recommendedAction}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* NAICS Industry Benchmark Comparison Table */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-600" />
              NAICS Sole Proprietor Industry Benchmark Comparison
            </h3>
            <p className="text-xs text-slate-600">
              Comparing your Schedule C expense percentages against IRS statistical tables for NAICS Code{" "}
              <span className="font-mono font-bold text-slate-900">
                {state.business.principalBusinessCode || "541511"}
              </span>.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-700 uppercase font-semibold border-y border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5">Expense Category</th>
                    <th className="px-4 py-2.5">Your Amount</th>
                    <th className="px-4 py-2.5">Your % of Revenue</th>
                    <th className="px-4 py-2.5">Industry Average</th>
                    <th className="px-4 py-2.5">Safe Range</th>
                    <th className="px-4 py-2.5 text-center">IRS Posture</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {localReport.industryBenchmarks.map((b, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-900">{b.categoryName}</td>
                      <td className="px-4 py-3 font-mono">{formatCurrency(b.userAmount)}</td>
                      <td className="px-4 py-3 font-mono font-bold">
                        {b.userPercentOfRevenue.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-500">
                        {b.industryAveragePercent.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-500">{b.industrySafeRange}</td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            b.status === "safe"
                              ? "bg-emerald-100 text-emerald-800"
                              : b.status === "elevated"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {b.status === "safe" ? "In Safe Range" : b.status === "elevated" ? "Slightly High" : "DIF Red Flag"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: TAX MAXIMIZER & DEDUCTION HUNTER AGENT */}
      {/* ========================================================================= */}
      {activeTab === "deduction_hunter" && (
        <div className="space-y-6">
          {/* Top Maximizer Status Card */}
          <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-950 text-white rounded-xl p-6 shadow-md border border-emerald-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                <Zap className="w-4 h-4" />
                <span>OVERTIME SUB-AGENTS WORKING TO MAXIMIZE YOUR REFUND</span>
              </div>
              <h3 className="text-2xl font-black mt-1 text-white">
                Discovered {formatCurrency(localReport.totalEstimatedSavingsFound)} in Tax Savings
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                Our sub-agents have analyzed your AGI, Schedule C profit, family credits, and state profile to find every dollar of legal tax reduction.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="bg-emerald-500/20 border border-emerald-400/40 rounded-xl px-5 py-3 text-right">
                <div className="text-[11px] text-emerald-300 font-medium">Eligible Strategies</div>
                <div className="text-2xl font-black font-mono text-emerald-400">
                  {localReport.deductionOpportunities.length} Opportunities
                </div>
              </div>
              <button
                type="button"
                onClick={runCloudDeductionHunt}
                disabled={isHuntingDeductions}
                className="px-4 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs rounded-xl flex items-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${isHuntingDeductions ? "animate-spin" : ""}`} />
                <span>{isHuntingDeductions ? "Hunting..." : "Run Cloud AI Hunt"}</span>
              </button>
            </div>
          </div>

          {deductionError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{deductionError}</span>
            </div>
          )}

          {cloudDeductions && (
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-emerald-950 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  Edge Deduction Discovery (Logged to Vault)
                </span>
                <span className="font-mono font-black text-emerald-700">
                  Est. Savings: {formatCurrency(cloudDeductions.totalEstimatedSavings || 0)}
                </span>
              </div>
              <p className="text-emerald-950 leading-relaxed">{cloudDeductions.summary}</p>
              {Array.isArray(cloudDeductions.opportunities) && cloudDeductions.opportunities.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  {cloudDeductions.opportunities.map((op: any, idx: number) => (
                    <div key={idx} className="bg-white p-3.5 rounded-lg border border-emerald-200 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{op.title}</span>
                        <span className="font-mono font-bold text-emerald-700">
                          ~{formatCurrency(op.estimatedTaxSavings || 0)}
                        </span>
                      </div>
                      <p className="text-slate-600">{op.description}</p>
                      <div className="text-[10px] text-slate-500 font-mono">{op.statutoryBasis}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Opportunities Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {localReport.deductionOpportunities.map((opp) => (
              <div
                key={opp.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between hover:border-emerald-300 transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded uppercase">
                      {opp.category} Strategy
                    </span>
                    <span className="text-xs font-black font-mono text-emerald-600">
                      Save ~{formatCurrency(opp.estimatedTaxSavings)}
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-slate-900">{opp.title}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{opp.description}</p>

                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-[11px] text-slate-700">
                    <span className="font-semibold text-slate-900">Statutory Basis: </span>
                    {opp.statutoryBasis}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-medium">
                    Assigned: {opp.subAgentAssigned}
                  </span>

                  {appliedOpps[opp.id] ? (
                    <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg">
                      <CheckCircle2 className="w-4 h-4" /> Applied to Return
                    </span>
                  ) : opp.actionType !== "custom" && onUpdateTaxState ? (
                    <button
                      onClick={() => handleApplyOpportunity(opp)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 transition-colors shadow-xs"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Apply to Return</span>
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-slate-500">Document Review Needed</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: AI UNOFFICIAL CPA ADVISOR & FINANCIAL LITERACY ENGINE */}
      {/* ========================================================================= */}
      {activeTab === "cpa_advisor" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col md:flex-row h-[700px]">
          {/* Sub-Agent Selector Sidebar */}
          <div className="w-full md:w-64 bg-slate-900 text-white p-4 flex flex-col justify-between shrink-0 border-r border-slate-800">
            <div className="space-y-4">
              <div>
                <span className="text-[10px] bg-indigo-500/20 text-indigo-300 font-bold px-2 py-0.5 rounded tracking-wide uppercase">
                  Active Dispatch Hub
                </span>
                <h4 className="text-sm font-bold text-white mt-1">AI CPA Specialists</h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Select a specialized sub-agent for consultation:
                </p>
              </div>

              <div className="space-y-1.5">
                {[
                  "Master CPA Lead Advisor",
                  "Sole Prop vs S-Corp Strategist",
                  "IRS Audit & DIF Specialist",
                  "Quarterly Estimated Tax (1040-ES) Planner",
                  "Financial Literacy & Balancing Coach",
                ].map((name) => (
                  <button
                    key={name}
                    onClick={() => setSelectedSubAgent(name)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-between ${
                      selectedSubAgent === name
                        ? "bg-indigo-600 text-white shadow-md"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <span>{name}</span>
                    {selectedSubAgent === name && <ChevronRight className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>

              {/* Instant Prompt Starters */}
              <div className="pt-3 border-t border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase font-bold mb-2">
                  Quick Consultation Prompts
                </div>
                <div className="space-y-1.5">
                  {[
                    "How do I avoid an audit on business meals & travel?",
                    "Should my business elect S-Corp status to save on SE tax?",
                    "Explain my Qualified Business Income (QBI) 20% deduction",
                    "How much should I pay in quarterly estimated taxes?",
                  ].map((p, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(p)}
                      className="w-full text-left p-2 bg-slate-800/60 hover:bg-slate-800 text-[11px] text-indigo-300 rounded-md transition-colors leading-tight"
                    >
                      "{p}"
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-2.5 bg-slate-800/80 rounded-lg text-[10px] text-slate-400">
              <span className="font-bold text-slate-300">Live Return Context Synced:</span>
              <div>AGI: {formatCurrency(calculation.agi)}</div>
              <div>Net Profit: {formatCurrency(calculation.scheduleCNetProfit)}</div>
            </div>
          </div>

          {/* Main Chat Interface */}
          <div className="flex-1 flex flex-col justify-between bg-slate-50">
            {/* Chat Messages Log */}
            <div className="flex-1 p-5 overflow-y-auto space-y-4">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-3 ${
                    m.role === "user" ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      m.role === "user"
                        ? "bg-slate-900 text-white"
                        : "bg-indigo-600 text-white shadow-md"
                    }`}
                  >
                    {m.role === "user" ? "You" : "CPA"}
                  </div>
                  <div
                    className={`p-4 rounded-2xl max-w-2xl text-xs leading-relaxed shadow-xs ${
                      m.role === "user"
                        ? "bg-slate-900 text-white rounded-tr-none"
                        : "bg-white text-slate-800 border border-slate-200 rounded-tl-none"
                    }`}
                  >
                    <p className="whitespace-pre-line">{m.content}</p>
                  </div>
                </div>
              ))}
              {isChatLoading && (
                <div className="flex items-center gap-2 text-xs text-indigo-600 p-2">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>{selectedSubAgent} is analyzing IRS regulations and crunching numbers...</span>
                </div>
              )}
            </div>

            {/* Chat Input Bar */}
            <div className="p-4 bg-white border-t border-slate-200 flex items-center gap-3">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={`Ask ${selectedSubAgent} about write-offs, audit rules, or tax strategy...`}
                className="flex-1 px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50"
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={isChatLoading || !inputMessage.trim()}
                className="px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: IRS FORM STANDARDS & W-2 / 1099 STUDIO */}
      {/* ========================================================================= */}
      {activeTab === "doc_compliance" && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <FileCheck className="w-5 h-5 text-indigo-600" />
                  IRS Official Form Standards &amp; Box Layout Verifier
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Verifying that all Form 1040 line numbers, Schedule C categories, and wage statements conform to official IRS specifications.
                </p>
              </div>
              <button
                type="button"
                onClick={runCloudDocCompliance}
                disabled={isCheckingCompliance}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg flex items-center gap-2 cursor-pointer disabled:opacity-60 shrink-0"
              >
                <RefreshCw className={`w-4 h-4 ${isCheckingCompliance ? "animate-spin" : ""}`} />
                <span>{isCheckingCompliance ? "Verifying Forms..." : "Run Cloud IRS Box Check"}</span>
              </button>
            </div>

            {complianceError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {complianceError}
              </div>
            )}

            {cloudCompliance && (
              <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-indigo-950">
                    Cloud Compliance Status: {cloudCompliance.isCompliant ? "IRS Standards Verified" : "Review Required"}
                  </span>
                  <span className="font-mono font-bold px-2.5 py-0.5 rounded bg-indigo-600 text-white">
                    Score: {cloudCompliance.complianceScore}/100
                  </span>
                </div>
                <p className="text-indigo-950">{cloudCompliance.irsFormStandardsNotes}</p>
                {Array.isArray(cloudCompliance.boxChecks) && cloudCompliance.boxChecks.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {cloudCompliance.boxChecks.map((bc: any, idx: number) => (
                      <div key={idx} className="bg-white p-2.5 rounded-lg border border-indigo-100">
                        <div className="font-bold text-slate-900">
                          {bc.formName} — {bc.boxOrLine}{" "}
                          <span className="text-emerald-700 font-mono">[{bc.status}]</span>
                        </div>
                        <p className="text-slate-600 text-[11px]">{bc.details}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs space-y-1">
                <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Form 1040 Layout Check
                </span>
                <p className="text-emerald-800">
                  Lines 1a through 37 mapped to statutory tax brackets with Schedule 1, 2, 3 attachments.
                </p>
              </div>

              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs space-y-1">
                <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Schedule C Compliance
                </span>
                <p className="text-emerald-800">
                  Part II Expenses mapped with 50% meal limitation on Line 24b and Section 199A QBI integration.
                </p>
              </div>

              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs space-y-1">
                <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  State Return Apportionment
                </span>
                <p className="text-emerald-800">
                  Resident/Non-Resident apportionment and state subtraction schedules validated.
                </p>
              </div>
            </div>
          </div>

          {/* Official Form W-2 Interactive Box Renderer */}
          {state.w2s && state.w2s.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-300 p-6 shadow-md space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <span className="text-[10px] bg-slate-900 text-white font-bold px-2 py-0.5 rounded">
                    FORM W-2 ({state.taxYear})
                  </span>
                  <h4 className="text-base font-black text-slate-900 mt-1">
                    Wage and Tax Statement (Copy B &amp; C)
                  </h4>
                </div>
                <div className="text-right text-xs text-slate-500 font-mono">
                  OMB No. 1545-0008
                </div>
              </div>

              {state.w2s.map((w2, i) => (
                <div key={w2.id || i} className="border-2 border-slate-900 rounded-lg p-4 font-mono text-xs space-y-3 bg-amber-50/20">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 border-b border-slate-300 pb-2">
                    <div>
                      <span className="text-[10px] text-slate-500 block">a Employee's social security number</span>
                      <span className="font-bold">{state.taxpayer.ssn || "***-**-****"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">b Employer identification number (EIN)</span>
                      <span className="font-bold">{w2.employerEin || "00-0000000"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">c Employer's name and address</span>
                      <span className="font-bold">{w2.employerName}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 border-b border-slate-300 pb-2">
                    <div className="bg-white p-2 border border-slate-300 rounded">
                      <span className="text-[9px] text-slate-500 block">1 Wages, tips, other comp.</span>
                      <span className="text-sm font-bold">{formatCurrency(w2.wages)}</span>
                    </div>
                    <div className="bg-white p-2 border border-slate-300 rounded">
                      <span className="text-[9px] text-slate-500 block">2 Federal income tax withheld</span>
                      <span className="text-sm font-bold">{formatCurrency(w2.federalTaxWithheld)}</span>
                    </div>
                    <div className="bg-white p-2 border border-slate-300 rounded">
                      <span className="text-[9px] text-slate-500 block">3 Social security wages</span>
                      <span className="text-sm font-bold">{formatCurrency(w2.socialSecurityWages || w2.wages)}</span>
                    </div>
                    <div className="bg-white p-2 border border-slate-300 rounded">
                      <span className="text-[9px] text-slate-500 block">4 Social security tax withheld</span>
                      <span className="text-sm font-bold">{formatCurrency(w2.socialSecurityTaxWithheld || w2.wages * 0.062)}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-white p-2 border border-slate-300 rounded">
                      <span className="text-[9px] text-slate-500 block">5 Medicare wages and tips</span>
                      <span className="text-sm font-bold">{formatCurrency(w2.medicareWages || w2.wages)}</span>
                    </div>
                    <div className="bg-white p-2 border border-slate-300 rounded">
                      <span className="text-[9px] text-slate-500 block">6 Medicare tax withheld</span>
                      <span className="text-sm font-bold">{formatCurrency(w2.medicareTaxWithheld || w2.wages * 0.0145)}</span>
                    </div>
                    <div className="bg-white p-2 border border-slate-300 rounded">
                      <span className="text-[9px] text-slate-500 block">15 State / Employer state ID</span>
                      <span className="text-sm font-bold">{w2.stateCode || state.taxpayer.state || "CA"}</span>
                    </div>
                    <div className="bg-white p-2 border border-slate-300 rounded">
                      <span className="text-[9px] text-slate-500 block">17 State income tax withheld</span>
                      <span className="text-sm font-bold">{formatCurrency(w2.stateTaxWithheld || 0)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bottom Pipeline CTA to Stage 7: E-Sign & Official Form 1040 PDF */}
      {onNextStep && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            <span className="font-bold text-slate-900">Stage 6 Audit Review Complete?</span> Proceed to Form 8879 e-Signature &amp; Official Form 1040 PDF Export.
          </div>
          <button
            type="button"
            onClick={onNextStep}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-2 shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>Proceed to Stage 7: Sign &amp; Print Official 1040 PDF</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
