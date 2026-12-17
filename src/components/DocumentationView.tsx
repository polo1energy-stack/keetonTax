import React, { useState } from "react";
import {
  BookOpen,
  Search,
  CheckCircle2,
  Calculator,
  CreditCard,
  Building2,
  FileText,
  Sparkles,
  Printer,
  Mail,
  ShieldCheck,
  Percent,
  HelpCircle,
  Lightbulb,
  ExternalLink,
  ArrowRight,
  ChevronRight,
  Download,
  Copy,
  Check,
  Layers,
  FileSpreadsheet,
} from "lucide-react";
import { TaxWorkflowStep } from "../types/tax";

interface DocumentationViewProps {
  onNavigateStep: (step: TaxWorkflowStep) => void;
}

type DocCategory =
  | "overview"
  | "workflow"
  | "examples"
  | "formulas"
  | "credit_cards"
  | "ai_advisor"
  | "pdf_email"
  | "ideas"
  | "faq";

export const DocumentationView: React.FC<DocumentationViewProps> = ({
  onNavigateStep,
}) => {
  const [activeCategory, setActiveCategory] = useState<DocCategory>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  const handleCopy = (text: string, sectionId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(sectionId);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const navCategories = [
    { id: "overview", label: "Overview & Features", icon: BookOpen },
    { id: "workflow", label: "Step-by-Step Walkthrough", icon: Layers },
    { id: "examples", label: "Real-World Examples", icon: Lightbulb },
    { id: "formulas", label: "Tax Formulas & Math", icon: Calculator },
    { id: "credit_cards", label: "Credit Card & AI Ingestion", icon: CreditCard },
    { id: "ai_advisor", label: "Gemini CPA Advisor", icon: Sparkles },
    { id: "pdf_email", label: "PDF Export & Email", icon: Mail },
    { id: "ideas", label: "Ideas for Enhancements", icon: CheckCircle2 },
    { id: "faq", label: "FAQ & Audit Rules", icon: HelpCircle },
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto py-4">
      {/* Top Header Card */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 font-bold px-2.5 py-0.5 rounded border border-emerald-500/30 uppercase tracking-wider">
                Official User Manual
              </span>
              <span className="text-xs text-slate-400 font-mono">
                THE KEETON TAXFLOW v2024.1.0
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              User Guide & Technical Documentation
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Complete reference manual explaining how THE KEETON TAXFLOW calculates Form 1040, Schedule C, Schedule SE, Section 199A QBI, and credit card deduction ledgers from start to finish.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-semibold rounded-xl text-xs flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-emerald-400" />
              <span>Print Guide</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateStep("credit_cards")}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-emerald-900/30 transition-all cursor-pointer"
            >
              <span>Launch Tax Engine</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Documentation Container: Left Category Nav + Right Content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Category Selector */}
        <div className="lg:col-span-1 space-y-3">
          <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-xs space-y-1 sticky top-20">
            <div className="px-3 py-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Documentation Topics
            </div>
            {navCategories.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id as DocCategory)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all text-left cursor-pointer ${
                    isActive
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-emerald-400" : "text-slate-400"
                    }`}
                  />
                  <span className="truncate">{cat.label}</span>
                </button>
              );
            })}

            <div className="pt-3 border-t border-slate-100 px-3">
              <div className="text-[10px] text-slate-400 font-medium">Quick Jumps:</div>
              <div className="grid grid-cols-2 gap-1.5 mt-2">
                <button
                  onClick={() => onNavigateStep("taxpayer")}
                  className="px-2 py-1 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-center truncate cursor-pointer font-medium"
                >
                  Step 1: Taxpayer
                </button>
                <button
                  onClick={() => onNavigateStep("credit_cards")}
                  className="px-2 py-1 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-center truncate cursor-pointer font-medium"
                >
                  Step 3: Cards
                </button>
                <button
                  onClick={() => onNavigateStep("summary")}
                  className="px-2 py-1 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-center truncate cursor-pointer font-medium"
                >
                  Step 5: Summary
                </button>
                <button
                  onClick={() => onNavigateStep("form1040")}
                  className="px-2 py-1 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-center truncate cursor-pointer font-medium"
                >
                  Step 7: Form 1040
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Content Area */}
        <div className="lg:col-span-3 space-y-6">
          {/* ======================= OVERVIEW ======================= */}
          {activeCategory === "overview" && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-emerald-600" />
                  <span>1. Overview & Architectural Principles</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  How THE KEETON TAXFLOW structures individual and small business tax returns.
                </p>
              </div>

              <div className="space-y-4 text-xs text-slate-600 leading-relaxed">
                <p>
                  <strong>THE KEETON TAXFLOW</strong> is an advanced, client-side tax computation software designed specifically for solo entrepreneurs, 1099 contractors, freelancers, and dual-income households filing <strong>IRS Form 1040 with Schedule C (Profit or Loss From Business)</strong>.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <Calculator className="w-4 h-4 text-emerald-600" />
                      <span>Transparent Math</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Every dollar of gross revenue, above-the-line deduction, and tax bracket rate is rendered openly without hidden "black box" algorithms.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4 text-indigo-600" />
                      <span>Credit Card Engine</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Direct tracking of business credit card charges with exact Schedule C line mapping and statutory 50% meal deduction limits.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      <span>Gemini CPA Intelligence</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      AI-assisted bank statement parsing and audit risk profiling to identify missed tax deductions prior to submission.
                    </p>
                  </div>
                </div>

                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-emerald-950 space-y-2">
                  <div className="font-bold text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Statutory Tax Compliance Built-In:</span>
                  </div>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] list-disc list-inside text-emerald-900">
                    <li>IRS 2024 & 2023 Progressive Tax Brackets (10% to 37%)</li>
                    <li>Schedule SE (92.35% base, $168,600 SS wage cap)</li>
                    <li>50% Self-Employment Tax Deduction (Line 10)</li>
                    <li>Section 199A QBI 20% Pass-Through Deduction (Line 13)</li>
                    <li>Standard Deduction vs. Schedule A Itemized Comparison</li>
                    <li>Child Tax Credit ($2,000) & ACTC Refundable Limits</li>
                    <li>Net Investment Income Tax (NIIT 3.8% Form 8960)</li>
                    <li>Additional Medicare Surcharge (0.9% Form 8959)</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* ======================= STEP-BY-STEP WORKFLOW ======================= */}
          {activeCategory === "workflow" && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-indigo-600" />
                  <span>2. Step-by-Step Workflow Walkthrough</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  How to complete a full tax return from initial taxpayer profile to final filing.
                </p>
              </div>

              <div className="space-y-6 text-xs text-slate-700">
                {/* Step 1 */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-mono">1</span>
                      Step 1: Taxpayer & Dependents Profile
                    </span>
                    <button
                      onClick={() => onNavigateStep("taxpayer")}
                      className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      Open Step 1 <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Set filing status (Single, MFJ, MFS, Head of Household, Qualifying Surviving Spouse). Input legal names, SSN, occupation, address, and dependent qualifications for the Child Tax Credit ($2,000/child under 17) or Other Dependent Credit ($500). Enter direct deposit routing coordinates.
                  </p>
                </div>

                {/* Step 2 */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-mono">2</span>
                      Step 2: Schedule C Business Entity
                    </span>
                    <button
                      onClick={() => onNavigateStep("business")}
                      className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      Open Step 2 <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Configure your business name, EIN (or SSN), NAICS code, and accounting method (Cash vs. Accrual). Input gross business receipts (Line 1), Cost of Goods Sold, and home office square footage (IRS simplified $5/sq ft method up to 300 sq ft).
                  </p>
                </div>

                {/* Step 3 */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-mono">3</span>
                      Step 3: Credit Card Deduction & Expense Ledger
                    </span>
                    <button
                      onClick={() => onNavigateStep("credit_cards")}
                      className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      Open Step 3 <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Track and categorize all credit card expenditures across advertising, travel, supplies, software, legal fees, and meals. Adjust the business use percentage (0–100%) and let the system automatically apply the 50% IRC § 274(n) statutory meal ceiling.
                  </p>
                </div>

                {/* Step 4 */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-mono">4</span>
                      Step 4: W-2, 1099-NEC & Other Income
                    </span>
                    <button
                      onClick={() => onNavigateStep("income")}
                      className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      Open Step 4 <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Add W-2 employee wages and federal tax withheld, 1099-NEC contractor comp, interest/dividends, capital gains, HSA deductions, SEP-IRA contributions, and quarterly estimated tax payments paid to the IRS (Form 1040-ES).
                  </p>
                </div>

                {/* Step 5 */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-mono">5</span>
                      Step 5: Master Tax Calculation & Summary
                    </span>
                    <button
                      onClick={() => onNavigateStep("summary")}
                      className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      Open Step 5 <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Examine the 7-step mathematical tax pipeline: Total Income &rarr; Above-the-line adjustments &rarr; AGI &rarr; Standard/Itemized + QBI &rarr; Taxable Income &rarr; Total Tax &rarr; Total Payments &rarr; Final Refund or Balance Owed.
                  </p>
                </div>

                {/* Step 6 */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-mono">6</span>
                      Step 6: Gemini AI CPA Audit Advisor
                    </span>
                    <button
                      onClick={() => onNavigateStep("ai_advisor")}
                      className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      Open Step 6 <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Execute an audit risk check against IRS DIF (Discriminant Function) scoring patterns, review deduction efficiency, and chat with the AI CPA for customized tax strategies.
                  </p>
                </div>

                {/* Step 7 */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-mono">7</span>
                      Step 7: Form 1040 Official Package, PDF & Email
                    </span>
                    <button
                      onClick={() => onNavigateStep("form1040")}
                      className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      Open Step 7 <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Preview the IRS-styled Form 1040 document, download high-res PDF returns, print physical hard copies, or generate pre-formatted email packages to transmit to clients or CPA firms.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ======================= REAL-WORLD EXAMPLES ======================= */}
          {activeCategory === "examples" && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-amber-600" />
                  <span>3. Real-World Case Studies & Walkthrough Examples</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Concrete practical scenarios demonstrating exact numbers and tax calculations.
                </p>
              </div>

              <div className="space-y-6 text-xs text-slate-700">
                {/* Example 1 */}
                <div className="border border-slate-200 rounded-xl p-5 bg-slate-50/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">
                      Scenario A: Solo Tech Consultant (Single, 1099-NEC)
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      Standard Consulting Model
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                    <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
                      <div className="font-bold text-slate-800">Gross Income & Expenses:</div>
                      <div>• 1099-NEC Gross Revenue: <strong>$145,000</strong></div>
                      <div>• Credit Card Business Write-offs: <strong>$13,650</strong></div>
                      <div>• Schedule C Net Profit: <strong>$131,350</strong></div>
                      <div>• SEP-IRA Contribution: <strong>$6,500</strong></div>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
                      <div className="font-bold text-slate-800">Tax Computations:</div>
                      <div>• Schedule SE Tax: <strong>$18,559</strong> (50% deduction: $9,280)</div>
                      <div>• Adjusted Gross Income (AGI): <strong>$115,570</strong></div>
                      <div>• Section 199A QBI Deduction: <strong>$23,114</strong></div>
                      <div>• Standard Deduction (Single): <strong>$14,600</strong></div>
                      <div>• Taxable Income: <strong>$77,856</strong> &rarr; Tax: <strong>$12,040</strong></div>
                    </div>
                  </div>
                  <div className="p-3 bg-emerald-50 rounded-lg text-emerald-950 font-medium flex items-center justify-between">
                    <span>Total Federal Tax: $30,599 | Estimated Payments Made: $32,000</span>
                    <span className="font-bold text-emerald-700 text-sm">Outcome: $1,401 REFUND</span>
                  </div>
                </div>

                {/* Example 2 */}
                <div className="border border-slate-200 rounded-xl p-5 bg-slate-50/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">
                      Scenario B: Dual-Income Household (MFJ + 2 Kids + Side Business)
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800">
                      Family Side-Hustle Model
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                    <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
                      <div className="font-bold text-slate-800">Income Sources:</div>
                      <div>• Spouse 1 W-2 Salary: <strong>$85,000</strong> (Withheld: $9,200)</div>
                      <div>• Spouse 2 Schedule C Sales: <strong>$48,000</strong></div>
                      <div>• Schedule C Expenses: <strong>$22,500</strong></div>
                      <div>• Schedule C Net Profit: <strong>$25,500</strong></div>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
                      <div className="font-bold text-slate-800">Tax & Child Credits:</div>
                      <div>• Schedule SE Tax: <strong>$3,603</strong> (50% deduction: $1,802)</div>
                      <div>• AGI: <strong>$108,698</strong></div>
                      <div>• Standard Deduction (MFJ): <strong>$29,200</strong></div>
                      <div>• QBI Deduction: <strong>$4,740</strong></div>
                      <div>• Child Tax Credit: <strong>$4,000</strong> (2 children x $2,000)</div>
                    </div>
                  </div>
                  <div className="p-3 bg-emerald-50 rounded-lg text-emerald-950 font-medium flex items-center justify-between">
                    <span>Total Federal Tax: $8,110 | W-2 Withholding: $9,200</span>
                    <span className="font-bold text-emerald-700 text-sm">Outcome: $1,090 REFUND</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================= TAX FORMULAS & MATH ======================= */}
          {activeCategory === "formulas" && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-emerald-600" />
                  <span>4. Statutory Tax Formulas & Mathematical Reference</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  IRC statutory citations and exact algorithmic calculations executed in code.
                </p>
              </div>

              <div className="space-y-4 text-xs">
                {/* Formula 1: Schedule SE */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="font-bold text-slate-900 text-sm flex items-center justify-between">
                    <span>1. Self-Employment Tax (Schedule SE / IRC § 1401)</span>
                    <span className="text-[10px] font-mono bg-slate-200 text-slate-700 px-2 py-0.5 rounded">Form 1040 Line 23</span>
                  </div>
                  <div className="bg-slate-900 text-emerald-400 p-3 rounded-lg font-mono text-[11px] overflow-x-auto">
                    Net SE Earnings = Schedule C Net Profit × 0.9235<br/>
                    SS Tax (12.4%) = min(Net SE Earnings, $168,600 - W2 SS Wages) × 0.124<br/>
                    Medicare Tax (2.9%) = Net SE Earnings × 0.029<br/>
                    Total SE Tax = SS Tax + Medicare Tax<br/>
                    Above-the-Line Deduction (Line 10) = Total SE Tax × 0.50
                  </div>
                  <p className="text-slate-500 text-[11px]">
                    Note: The 0.9235 factor accounts for the employer-equivalent share of payroll tax.
                  </p>
                </div>

                {/* Formula 2: Section 199A QBI */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="font-bold text-slate-900 text-sm flex items-center justify-between">
                    <span>2. Section 199A Qualified Business Income (QBI) Deduction</span>
                    <span className="text-[10px] font-mono bg-slate-200 text-slate-700 px-2 py-0.5 rounded">Form 1040 Line 13</span>
                  </div>
                  <div className="bg-slate-900 text-emerald-400 p-3 rounded-lg font-mono text-[11px] overflow-x-auto">
                    Eligible QBI = max(0, Sch C Net Profit - 50% SE Tax - SE Health Ins - SEP IRA)<br/>
                    Base 20% QBI = Eligible QBI × 0.20<br/>
                    Taxable Income Cap = max(0, AGI - Deductions - Net Cap Gains) × 0.20<br/>
                    Final QBI Deduction = min(Base 20% QBI, Taxable Income Cap)
                  </div>
                </div>

                {/* Formula 3: Progressive Tax Calculation */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="font-bold text-slate-900 text-sm flex items-center justify-between">
                    <span>3. Progressive 2024 Federal Tax Brackets</span>
                    <span className="text-[10px] font-mono bg-slate-200 text-slate-700 px-2 py-0.5 rounded">Form 1040 Line 16</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-white p-2.5 rounded border border-slate-200 font-mono">
                      <strong>Single Brackets (2024):</strong><br/>
                      10%: $0 – $11,600<br/>
                      12%: $11,600 – $47,150<br/>
                      22%: $47,150 – $100,525<br/>
                      24%: $100,525 – $191,950<br/>
                      32%: $191,950 – $243,725<br/>
                      35%: $243,725 – $609,350<br/>
                      37%: Over $609,350
                    </div>
                    <div className="bg-white p-2.5 rounded border border-slate-200 font-mono">
                      <strong>Married Joint Brackets (2024):</strong><br/>
                      10%: $0 – $23,200<br/>
                      12%: $23,200 – $94,300<br/>
                      22%: $94,300 – $201,050<br/>
                      24%: $201,050 – $383,900<br/>
                      32%: $383,900 – $487,450<br/>
                      35%: $487,450 – $731,200<br/>
                      37%: Over $731,200
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================= CREDIT CARD & AI INGESTION ======================= */}
          {activeCategory === "credit_cards" && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-indigo-600" />
                  <span>5. Credit Card Expense Ledger & AI Auto-Categorization</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  How credit card expenses are tracked, categorized, and fed into Schedule C lines.
                </p>
              </div>

              <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
                <p>
                  Every business credit card purchase entered or parsed into THE KEETON TAXFLOW is mapped directly to an official IRS Schedule C line item.
                </p>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="font-bold text-slate-900 text-sm">Schedule C Line Mappings:</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-white p-2.5 rounded border border-slate-200">
                      <strong>Line 8: Advertising</strong> (Search Ads, Meta, flyers, PR)
                    </div>
                    <div className="bg-white p-2.5 rounded border border-slate-200">
                      <strong>Line 9: Car & Truck</strong> (Gas, parking, tolls, repairs)
                    </div>
                    <div className="bg-white p-2.5 rounded border border-slate-200">
                      <strong>Line 17: Legal & Professional</strong> (Lawyer, CPA, bookkeeper)
                    </div>
                    <div className="bg-white p-2.5 rounded border border-slate-200">
                      <strong>Line 18: Office Expense</strong> (Paper, stationery, desk supplies)
                    </div>
                    <div className="bg-white p-2.5 rounded border border-slate-200">
                      <strong>Line 24a: Travel</strong> (Flights, hotels, rental cars, Uber)
                    </div>
                    <div className="bg-white p-2.5 rounded border border-slate-200">
                      <strong>Line 24b: Meals (50%)</strong> (Client dinners, traveling meals)
                    </div>
                    <div className="bg-white p-2.5 rounded border border-slate-200">
                      <strong>Line 27a: Other Expenses</strong> (Software SaaS, domain hosting, dues)
                    </div>
                    <div className="bg-white p-2.5 rounded border border-slate-200">
                      <strong>Line 30: Home Office</strong> (Simplified $5/sq ft up to 300 sq ft)
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-950 space-y-2">
                  <div className="font-bold text-xs flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span>How the AI Statement Parser Works:</span>
                  </div>
                  <p className="text-[11px] text-indigo-900 leading-relaxed">
                    Paste raw transactions copied directly from your online banking portal (Chase, American Express, Capital One, Citibank, etc.) into the AI Parser. The Gemini language model automatically detects merchant names, dates, amounts, and assigns the correct Schedule C category with business percentage presets.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ======================= GEMINI AI CPA ADVISOR ======================= */}
          {activeCategory === "ai_advisor" && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-600" />
                  <span>6. Gemini AI CPA Audit Advisor & Optimization Engine</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Automated audit risk scoring, expense anomaly detection, and interactive tax planning.
                </p>
              </div>

              <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
                <p>
                  The AI Audit Advisor conducts an automated pre-filing compliance check across your return, evaluating audit risk against IRS DIF (Discriminant Function) scoring patterns.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                    <span className="font-bold text-slate-900">Audit Risk Score (0-100)</span>
                    <p className="text-[11px] text-slate-500">
                      Scores lower than 25 indicate a low audit probability; scores above 50 flag high deduction ratios or round-number anomalies.
                    </p>
                  </div>
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                    <span className="font-bold text-slate-900">Expense Ratio Analysis</span>
                    <p className="text-[11px] text-slate-500">
                      Compares meal, travel, and miscellaneous write-offs against industry averages for your NAICS code.
                    </p>
                  </div>
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                    <span className="font-bold text-slate-900">Tax Optimization Tips</span>
                    <p className="text-[11px] text-slate-500">
                      Identifies actionable year-end write-offs like SEP-IRA retirement funding or Section 179 equipment elections.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================= PDF & EMAIL ======================= */}
          {activeCategory === "pdf_email" && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Mail className="w-5 h-5 text-emerald-600" />
                  <span>7. PDF Generation & Client Email Transmittal</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  How to generate downloadable PDF packages and email summaries to clients or accountants.
                </p>
              </div>

              <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <Download className="w-4 h-4 text-emerald-600" />
                      <span>1. Download PDF</span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Generates a multi-page, publication-ready PDF containing the full Form 1040 layout, Schedule C Expense Ledger summary, direct deposit vouchers, and digital signature area.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <Mail className="w-4 h-4 text-indigo-600" />
                      <span>2. Email Package</span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Opens the email transmission modal with pre-composed financial figures (AGI, Schedule C Gross, Deductions, Net Profit, Refund/Owed) ready to launch your default mail client in one click.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================= IDEAS FOR ENHANCEMENTS ======================= */}
          {activeCategory === "ideas" && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>8. Strategic Ideas for Additional Enhancements</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Recommended feature modules and expansions that can be incorporated into the software.
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-900">1. State Tax Return Modules (CA, NY, GA, TX, FL)</div>
                  <p className="text-slate-500 text-[11px]">
                    Link federal AGI and deductions directly into individual state income tax returns (e.g., California 540, New York IT-201, Georgia 500) with state-specific tax brackets and credits.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-900">2. IRS Modernized e-File (MeF) XML Generator</div>
                  <p className="text-slate-500 text-[11px]">
                    Export IRS-compliant XML transmission packages adhering to IRS Publication 4164 for authorized Electronic Return Originators (EROs).
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-900">3. Camera Receipt OCR & Cloud Audit Vault</div>
                  <p className="text-slate-500 text-[11px]">
                    Allow mobile receipt photo capture using OCR to extract totals, dates, and attach receipt images directly to credit card transaction line items for audit defense.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-900">4. S-Corp vs. Sole Prop Tax Savings Simulator</div>
                  <p className="text-slate-500 text-[11px]">
                    Interactive calculator simulating whether electing S-Corporation status (Form 2553) with a reasonable W-2 salary would save self-employment taxes.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-900">5. Quarterly Estimated Tax (1040-ES) Voucher Creator</div>
                  <p className="text-slate-500 text-[11px]">
                    Automate safe-harbor calculations (100% or 110% of prior year liability) and generate printable quarterly 1040-ES payment vouchers with due dates (April 15, June 15, Sept 15, Jan 15).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ======================= FAQ ======================= */}
          {activeCategory === "faq" && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-indigo-600" />
                  <span>9. Frequently Asked Questions (FAQ)</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Answers to common tax filing, business write-off, and IRS compliance questions.
                </p>
              </div>

              <div className="space-y-4 text-xs text-slate-700">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <div className="font-bold text-slate-900">Q: Are business credit card annual fees and interest deductible?</div>
                  <p className="text-slate-600 text-[11px]">
                    A: Yes! Annual fees on dedicated business cards are deductible under Schedule C Line 27a (Other expenses), and business finance charges/interest are deductible under Line 16b (Other interest).
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <div className="font-bold text-slate-900">Q: How does THE KEETON TAXFLOW handle mixed personal and business charges?</div>
                  <p className="text-slate-600 text-[11px]">
                    A: Each transaction in the Credit Card Manager includes a <strong>Business % slider</strong>. For example, if your cell phone bill is $150 and you use it 80% for business, set the slider to 80% to deduct exactly $120.
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <div className="font-bold text-slate-900">Q: Does the Section 199A QBI deduction require special forms?</div>
                  <p className="text-slate-600 text-[11px]">
                    A: THE KEETON TAXFLOW computes the 20% QBI deduction automatically on Form 1040 Line 13, adhering to taxable income caps and phaseouts without requiring manual worksheet calculations.
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <div className="font-bold text-slate-900">Q: Can I print or save a copy of this documentation?</div>
                  <p className="text-slate-600 text-[11px]">
                    A: Yes, click the <strong>"Print Guide"</strong> button at the top right of this screen to print or save a clean PDF copy of this manual for your records.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
