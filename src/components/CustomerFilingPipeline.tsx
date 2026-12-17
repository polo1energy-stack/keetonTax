import React, { useEffect, useState } from "react";
import {
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Database,
  LogIn,
  Lock,
  Sparkles,
  FileText,
  Briefcase,
  User,
  MapPin,
  Calculator,
  Printer,
  RefreshCw,
  Receipt,
  Check,
  AlertCircle,
  CloudUpload,
} from "lucide-react";
import { TaxCalculationResult, TaxReturnState, TaxWorkflowStep } from "../types/tax";
import { useAuth } from "../context/AuthContext";
import { formatCurrency } from "../utils/taxCalculator";

interface TaxFilingPlan {
  planId: "personal_essential" | "business_pro" | "dual_state_suite";
  name: string;
  tagline: string;
  amountCents: number;
  currency: "USD";
  popular?: boolean;
  includesState: boolean;
  includesBusiness: boolean;
  includesAiDeepScan: boolean;
  features: string[];
}

interface CustomerFilingPipelineProps {
  state: TaxReturnState;
  calculation: TaxCalculationResult;
  onNavigateStep: (step: TaxWorkflowStep) => void;
  onStartFreshReturn: () => void;
}

export const CustomerFilingPipeline: React.FC<CustomerFilingPipelineProps> = ({
  state,
  calculation,
  onNavigateStep,
  onStartFreshReturn,
}) => {
  const {
    user,
    authToken,
    loading,
    isSaving,
    activeReturnId,
    activeOrder,
    orders,
    sectionDbSnapshot,
    openAuthModal,
    saveCurrentReturn,
    recordPaidOrder,
    refreshSectionDatabases,
  } = useAuth();

  const [plans, setPlans] = useState<TaxFilingPlan[]>([]);
  const [paymentMode, setPaymentMode] = useState<"live_stripe" | "sandbox_verified">("sandbox_verified");
  const [selectedPlanId, setSelectedPlanId] = useState<TaxFilingPlan["planId"]>("business_pro");
  const [cardholderName, setCardholderName] = useState(
    `${state.taxpayer.firstName} ${state.taxpayer.lastName}`.trim() || ""
  );
  const [cardLast4, setCardLast4] = useState("4242");
  const [billingZip, setBillingZip] = useState(state.taxpayer.zipCode || "30301");
  const [receiptEmail, setReceiptEmail] = useState(user?.email || state.taxpayer.email || "");
  const [isProcessingCheckout, setIsProcessingCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [backendStatus, setBackendStatus] = useState<{
    ok: boolean;
    storageDriver?: string;
  } | null>(null);

  useEffect(() => {
    if (user?.email && !receiptEmail) {
      setReceiptEmail(user.email);
    }
    if (user?.fullName && !cardholderName) {
      setCardholderName(user.fullName);
    }
  }, [user, receiptEmail, cardholderName]);

  // Fetch authoritative server-side plans and backend health
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/checkout/plans").then((r) => r.json()),
      fetch("/api/health").then((r) => r.json()),
    ])
      .then(([plansRes, healthRes]) => {
        if (!active) return;
        if (plansRes?.success && Array.isArray(plansRes.plans)) {
          setPlans(plansRes.plans);
          setPaymentMode(plansRes.paymentMode || "sandbox_verified");
        }
        if (healthRes?.ok) {
          setBackendStatus({
            ok: true,
            storageDriver: healthRes.storageDriver,
          });
        }
      })
      .catch((err) => console.error("Failed to fetch checkout plans/health:", err));
    return () => {
      active = false;
    };
  }, []);

  const selectedPlan = plans.find((p) => p.planId === selectedPlanId) || plans[1] || plans[0];

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);

    if (!user || !authToken) {
      openAuthModal("register");
      setCheckoutError("Please sign in or create an account to link your payment receipt to your encrypted tax vault.");
      return;
    }

    const emailToUse = (receiptEmail || user.email || "").trim();
    if (!emailToUse || !emailToUse.includes("@")) {
      setCheckoutError("Please enter a valid email address for your tax filing receipt.");
      return;
    }

    const returnId = activeReturnId || `ret_${state.taxYear}_${Date.now()}`;

    try {
      setIsProcessingCheckout(true);
      const res = await fetch("/api/checkout/process", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          planId: selectedPlanId,
          returnId,
          customerEmail: emailToUse,
          customerName: cardholderName || user.fullName || "Taxpayer",
          cardLast4: cardLast4.replace(/\D/g, "").slice(-4) || "4242",
          billingZip: billingZip.trim() || "30301",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success || !data.order) {
        throw new Error(data.error || "Checkout could not be completed.");
      }

      const persisted = await recordPaidOrder(data.order, state, calculation);
      if (!persisted) {
        throw new Error("Order verified on server, but Edge Vault sync failed. Please retry.");
      }
    } catch (err: any) {
      setCheckoutError(err.message || "Checkout failed. Please verify your details and try again.");
    } finally {
      setIsProcessingCheckout(false);
    }
  };

  const handleSyncAllDatabases = async () => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    await saveCurrentReturn(state, calculation, activeOrder ? "in_review" : "draft", "personal");
  };

  const pipelineCards: {
    step: TaxWorkflowStep;
    stageNum: string;
    title: string;
    dbPath: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    done: boolean;
    metric: string;
  }[] = [
    {
      step: "personal",
      stageNum: "Stage 2",
      title: "Personal Tax Return (Form 1040)",
      dbPath: "personal_sections/*",
      description: "Taxpayer profile, dependents, W-2 wages, 1099-INT/DIV/B/R, deductions & family credits.",
      icon: User,
      done: (sectionDbSnapshot?.personalSections?.length || 0) > 0,
      metric: `${state.w2s.length} W-2 • AGI ${formatCurrency(calculation.agi)}`,
    },
    {
      step: "business",
      stageNum: "Stage 3",
      title: "Business & Schedule C Ledger",
      dbPath: "business_sections/*",
      description: "Sole Prop / LLC profile, 1099-NECs, AI credit card ledger, home office & vehicle mileage.",
      icon: Briefcase,
      done: (sectionDbSnapshot?.businessSections?.length || 0) > 0,
      metric: `Net Profit ${formatCurrency(calculation.scheduleCNetProfit)}`,
    },
    {
      step: "state_return",
      stageNum: "Stage 4",
      title: "50-State Income Tax Return",
      dbPath: `state_sections/${state.stateReturn?.stateCode || state.taxpayer.state || "CA"}`,
      description: "Residency apportionment, state additions/subtractions, local tax & credits.",
      icon: MapPin,
      done: (sectionDbSnapshot?.stateSections?.length || 0) > 0,
      metric: `${state.stateReturn?.stateCode || state.taxpayer.state || "CA"} • ${formatCurrency(
        calculation.stateResult?.stateTaxAfterCredits || 0
      )}`,
    },
    {
      step: "summary",
      stageNum: "Stage 5",
      title: "Master Summary & Statutory Math",
      dbPath: "tax_returns/{returnId}",
      description: "Verify Form 1040 lines 1a–37, Schedule SE, QBI 199A, and Standard vs. Itemized comparison.",
      icon: Calculator,
      done: Boolean(activeReturnId),
      metric:
        calculation.refundAmount > 0
          ? `Refund ${formatCurrency(calculation.refundAmount)}`
          : `Owed ${formatCurrency(calculation.amountOwed)}`,
    },
    {
      step: "ai_advisor",
      stageNum: "Stage 6",
      title: "CPA Audit Sentinel & Maximizer",
      dbPath: "audit_logs/*",
      description: "Run Edge Statutory Deep Audit, Tax Maximizer 1-click savings, and IRS Box compliance checks.",
      icon: Sparkles,
      done: (sectionDbSnapshot?.auditLogs?.length || 0) > 0,
      metric: `${sectionDbSnapshot?.auditLogs?.length || 0} saved audit report(s)`,
    },
    {
      step: "form1040",
      stageNum: "Stage 7",
      title: "Form 8879 E-Sign & Official PDF Print",
      dbPath: "filing_artifacts/*",
      description: "Sign Form 8879 with 5-digit PIN, download IRS-formatted PDF binder, print or email client.",
      icon: Printer,
      done: (sectionDbSnapshot?.filingArtifacts?.length || 0) > 0,
      metric: `${sectionDbSnapshot?.filingArtifacts?.length || 0} filing artifact(s)`,
    },
  ];

  return (
    <div className="space-y-8 max-w-6xl mx-auto py-2">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 rounded-2xl p-6 sm:p-8 text-white shadow-xl border border-emerald-500/30">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 rounded text-[10px] font-bold uppercase tracking-wider">
                Customer Filing Pipeline
              </span>
              <span className="px-2.5 py-0.5 bg-white/10 text-slate-200 rounded text-[10px] font-mono">
                Tax Year {state.taxYear}
              </span>
              {backendStatus?.ok && (
                <span className="px-2.5 py-0.5 bg-emerald-500/15 text-emerald-300 rounded text-[10px] font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Edge API &amp; Vault Connected ({backendStatus.storageDriver || "edge"})
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              From Checkout to Signed IRS Form 1040 PDF
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Create your taxpayer account or sign in, select your filing tier, complete your Personal, Business Schedule C, and State sections backed by isolated section databases, run the CPA Audit Sentinel, and print your verified Form 1040 PDF package.
            </p>
          </div>

          {/* Account Quick Box */}
          <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl p-4 min-w-[270px] space-y-3">
            {user ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500 text-slate-950 font-black flex items-center justify-center shrink-0">
                    {(user.fullName || user.email || "U").charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">
                      {user.fullName || "Taxpayer Account"}
                    </div>
                    <div className="text-[11px] text-emerald-300 font-mono truncate">{user.email}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSyncAllDatabases}
                    disabled={isSaving}
                    className="flex-1 py-2 px-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    <span>{isSaving ? "Syncing DBs..." : "Sync All DBs"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onStartFreshReturn}
                    className="py-2 px-3 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer"
                  >
                    New Return
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-2.5">
                <div className="text-xs text-slate-200 font-medium">
                  Sign in or register to unlock your encrypted taxpayer vault and checkout.
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => openAuthModal("login")}
                    disabled={loading}
                    className="py-2 px-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal("register")}
                    disabled={loading}
                    className="py-2 px-3 bg-white/15 hover:bg-white/25 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer border border-white/20"
                  >
                    Create Account
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* STAGE 1: CUSTOMER PLAN SELECTION & CHECKOUT */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs uppercase tracking-wider">
              <CreditCard className="w-4 h-4" />
              <span>Stage 1 — Filing Plan &amp; Verified Checkout</span>
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
              {activeOrder ? "Filing Package Paid & Unlocked" : "Choose Your Tax Filing Package"}
            </h2>
          </div>

          {activeOrder ? (
            <div className="flex items-center gap-2 px-3.5 py-2 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Receipt #{activeOrder.receiptNumber}</span>
              <span className="font-mono text-emerald-700">
                ({formatCurrency(activeOrder.amountCents / 100)})
              </span>
            </div>
          ) : (
            <span className="text-[11px] font-semibold px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg border border-slate-200">
              {paymentMode === "live_stripe"
                ? "Live Stripe Checkout Active"
                : "Verified Sandbox Checkout (Preview Mode)"}
            </span>
          )}
        </div>

        {activeOrder ? (
          <div className="p-6 bg-emerald-50/40 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              <div className="bg-white p-3.5 rounded-xl border border-emerald-200">
                <div className="text-slate-500 text-[11px]">Purchased Tier</div>
                <div className="font-bold text-slate-900 mt-0.5">{activeOrder.planName}</div>
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-emerald-200">
                <div className="text-slate-500 text-[11px]">Receipt Number</div>
                <div className="font-mono font-bold text-emerald-700 mt-0.5">{activeOrder.receiptNumber}</div>
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-emerald-200">
                <div className="text-slate-500 text-[11px]">Payment Method</div>
                <div className="font-semibold text-slate-800 mt-0.5">{activeOrder.paymentMethod}</div>
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-emerald-200">
                <div className="text-slate-500 text-[11px]">Amount Paid</div>
                <div className="font-mono font-black text-slate-900 mt-0.5">
                  {formatCurrency(activeOrder.amountCents / 100)} USD
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="text-xs text-slate-600 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>
                  Order persisted in Edge Vault <code className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">/orders/{activeOrder.orderId}</code>. Full PDF Print &amp; E-Signature unlocked.
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigateStep("personal")}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-sm cursor-pointer transition-colors"
              >
                <span>Continue to Stage 2: Personal Taxes</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-6">
            {/* Plan Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {plans.map((plan) => {
                const isSelected = selectedPlanId === plan.planId;
                return (
                  <button
                    key={plan.planId}
                    type="button"
                    onClick={() => setSelectedPlanId(plan.planId)}
                    className={`text-left p-5 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? "border-emerald-600 bg-emerald-50/40 shadow-md"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-sm text-slate-900">{plan.name}</span>
                        {plan.popular && (
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-emerald-600 text-white rounded">
                            Most Popular
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">{plan.tagline}</p>
                      <div className="mt-3 flex items-baseline gap-1">
                        <span className="text-2xl font-black font-mono text-slate-900">
                          ${(plan.amountCents / 100).toFixed(0)}
                        </span>
                        <span className="text-xs text-slate-500">/ return</span>
                      </div>
                      <ul className="mt-4 space-y-1.5 text-[11px] text-slate-700">
                        {plan.features.map((feat, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div
                      className={`mt-4 pt-3 border-t text-xs font-bold flex items-center justify-between ${
                        isSelected ? "border-emerald-200 text-emerald-800" : "border-slate-100 text-slate-500"
                      }`}
                    >
                      <span>{isSelected ? "Selected Plan" : "Select This Plan"}</span>
                      <div
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          isSelected ? "border-emerald-600 bg-emerald-600" : "border-slate-300"
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 text-white" />}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Checkout Form */}
            <form
              onSubmit={handleCheckoutSubmit}
              className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-emerald-600" />
                  <span>
                    Complete Order: {selectedPlan?.name || "Business & Self-Employed Pro"} —{" "}
                    <span className="font-mono text-emerald-700">
                      ${selectedPlan ? (selectedPlan.amountCents / 100).toFixed(2) : "129.00"} USD
                    </span>
                  </span>
                </div>
                <span className="text-[11px] text-slate-500">
                  Server-verified pricing • Instant Edge Vault receipt
                </span>
              </div>

              {checkoutError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{checkoutError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Cardholder Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={cardholderName}
                    onChange={(e) => setCardholderName(e.target.value)}
                    placeholder="Marcus Vance"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Receipt Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={receiptEmail}
                    onChange={(e) => setReceiptEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Card Last 4 (Sandbox / Test)
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    required
                    value={cardLast4}
                    onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    placeholder="4242"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Billing ZIP Code
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    required
                    value={billingZip}
                    onChange={(e) => setBillingZip(e.target.value)}
                    placeholder="30301"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigateStep("personal")}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
                >
                  Or preview tax engine first &amp; pay before printing PDF →
                </button>

                <button
                  type="submit"
                  disabled={isProcessingCheckout || !selectedPlan}
                  className="w-full sm:w-auto px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>
                    {isProcessingCheckout
                      ? "Processing & Recording Order..."
                      : !user
                      ? `Sign In & Pay $${selectedPlan ? (selectedPlan.amountCents / 100).toFixed(0) : "129"}`
                      : `Pay $${selectedPlan ? (selectedPlan.amountCents / 100).toFixed(0) : "129"} & Unlock Filing`}
                  </span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* STAGES 2 - 7: INTERACTIVE WORKFLOW PIPELINE */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              End-to-End Tax Preparation &amp; PDF Pipeline (Stages 2–7)
            </h2>
            <p className="text-xs text-slate-500">
              Click any stage to enter data. Each section persists into its own isolated Edge DB section.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pipelineCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.step}
                type="button"
                onClick={() => onNavigateStep(card.step)}
                className="text-left bg-white rounded-xl border border-slate-200 hover:border-emerald-400 hover:shadow-md p-5 transition-all cursor-pointer flex flex-col justify-between group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {card.stageNum}
                    </span>
                    {card.done ? (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Synced
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-slate-400">Pending Sync</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-slate-900 text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-bold text-sm text-slate-900">{card.title}</h3>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{card.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <span className="font-mono text-slate-500 truncate pr-2">{card.metric}</span>
                  <span className="font-bold text-emerald-700 flex items-center gap-1 shrink-0">
                    Open <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* LIVE EDGE MULTI-TABLE SECTION DATABASES MONITOR */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Database className="w-5 h-5 text-emerald-600" />
              <span>Section Databases &amp; Cloudflare Edge Storage Status</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Normalized database partitions isolated by authenticated <code className="font-mono text-[11px]">ownerId</code> and Bearer token verification.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {user && activeReturnId && (
              <button
                type="button"
                onClick={() => refreshSectionDatabases(activeReturnId)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSyncAllDatabases}
              disabled={isSaving}
              className="px-3.5 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <CloudUpload className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isSaving ? "Writing to Edge Vault..." : "Sync All Section DBs"}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {/* Users & Orders */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
            <div className="font-mono text-[11px] font-bold text-emerald-700">/users/&#123;uid&#125;</div>
            <div className="font-bold text-slate-900">Taxpayer Accounts DB</div>
            <div className="text-[11px] text-slate-600">
              {user ? `Connected: ${user.email}` : "Sign in to initialize user profile"}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
            <div className="font-mono text-[11px] font-bold text-emerald-700">/orders/&#123;orderId&#125;</div>
            <div className="font-bold text-slate-900">Payments &amp; Receipts DB</div>
            <div className="text-[11px] text-slate-600">
              {orders.length > 0
                ? `${orders.length} verified order(s) • Latest: ${orders[0].receiptNumber}`
                : "No paid orders recorded yet"}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
            <div className="font-mono text-[11px] font-bold text-emerald-700">.../personal_sections/*</div>
            <div className="font-bold text-slate-900">Personal 1040 Sections DB</div>
            <div className="text-[11px] text-slate-600">
              {sectionDbSnapshot?.personalSections?.length
                ? `${sectionDbSnapshot.personalSections.length} docs synced (Profile, Income, Credits)`
                : "Ready to sync 3 personal sub-documents"}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
            <div className="font-mono text-[11px] font-bold text-indigo-700">.../business_sections/*</div>
            <div className="font-bold text-slate-900">Schedule C &amp; Cards DB</div>
            <div className="text-[11px] text-slate-600">
              {sectionDbSnapshot?.businessSections?.length
                ? `${sectionDbSnapshot.businessSections.length} docs synced (Profile, Ledger, Home/Auto)`
                : "Ready to sync 3 business sub-documents"}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
            <div className="font-mono text-[11px] font-bold text-amber-700">.../state_sections/*</div>
            <div className="font-bold text-slate-900">50-State Returns DB</div>
            <div className="text-[11px] text-slate-600">
              {sectionDbSnapshot?.stateSections?.length
                ? `Synced state(s): ${sectionDbSnapshot.stateSections.map((s) => s.sectionId).join(", ")}`
                : `Ready to sync state ${state.stateReturn?.stateCode || state.taxpayer.state || "CA"}`}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
            <div className="font-mono text-[11px] font-bold text-slate-700">.../audit_logs &amp; filing_artifacts</div>
            <div className="font-bold text-slate-900">Immutable Audit &amp; Filing Trail</div>
            <div className="text-[11px] text-slate-600">
              {sectionDbSnapshot
                ? `${sectionDbSnapshot.auditLogs.length} AI audit log(s) • ${sectionDbSnapshot.filingArtifacts.length} PDF/8879 artifact(s)`
                : "Logs every AI audit scan, Form 8879 e-sign & PDF print"}
            </div>
          </div>
        </div>

        {/* Recent Filing Receipts / Artifacts if any */}
        {sectionDbSnapshot && sectionDbSnapshot.filingArtifacts.length > 0 && (
          <div className="pt-3 border-t border-slate-100">
            <div className="text-[11px] font-bold uppercase text-slate-500 mb-2 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-emerald-600" />
              <span>Recent Verified Filing &amp; PDF Export Artifacts</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {sectionDbSnapshot.filingArtifacts.slice(0, 4).map((art) => (
                <div
                  key={art.artifactId}
                  className="p-2.5 bg-emerald-50/50 border border-emerald-200 rounded-lg text-[11px] flex items-center justify-between"
                >
                  <div>
                    <span className="font-bold text-slate-900 uppercase">{art.artifactType.replace("_", " ")}</span>
                    <div className="font-mono text-emerald-700">{art.receiptCode}</div>
                  </div>
                  <span className="text-slate-500">{new Date(art.createdAt).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
