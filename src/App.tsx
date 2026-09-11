import React, { useState, useMemo } from "react";
import { TaxReturnState, TaxWorkflowStep } from "./types/tax";
import { INITIAL_TAX_RETURN, SAMPLE_TAX_RETURN } from "./utils/mockData";
import { calculateTaxReturn } from "./utils/taxCalculator";

import { SidebarNav } from "./components/SidebarNav";
import { Header } from "./components/Header";
import { PersonalTaxModule } from "./components/PersonalTaxModule";
import { BusinessTaxModule } from "./components/BusinessTaxModule";
import { StateTaxModule } from "./components/StateTaxModule";
import { TaxSummaryView } from "./components/TaxSummaryView";
import { AiAuditAdvisor } from "./components/AiAuditAdvisor";
import { Form1040PrintView } from "./components/Form1040PrintView";
import { DocumentationView } from "./components/DocumentationView";

export default function App() {
  const [taxState, setTaxState] = useState<TaxReturnState>(SAMPLE_TAX_RETURN);
  const [currentStep, setCurrentStep] = useState<TaxWorkflowStep>("personal");
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  // Real-time calculation engine with advanced statutory formulas
  const calculationResult = useMemo(() => {
    return calculateTaxReturn(taxState);
  }, [taxState]);

  // Handlers for updating state
  const handleLoadSample = () => {
    setTaxState(SAMPLE_TAX_RETURN);
  };

  const handleReset = () => {
    setTaxState(INITIAL_TAX_RETURN);
    setCurrentStep("personal");
  };

  const handleYearChange = (year: number) => {
    setTaxState((prev) => ({
      ...prev,
      taxYear: year,
    }));
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-emerald-500 selection:text-white">
      {/* Left Sidebar Navigation */}
      <SidebarNav
        currentStep={currentStep}
        onStepChange={setCurrentStep}
        state={taxState}
        calculation={calculationResult}
        isMobileOpen={isMobileNavOpen}
        onCloseMobile={() => setIsMobileNavOpen(false)}
      />

      {/* Main App Container */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
        {/* Top Header Bar */}
        <Header
          state={taxState}
          calculation={calculationResult}
          currentStep={currentStep}
          onStepChange={setCurrentStep}
          onLoadSample={handleLoadSample}
          onReset={handleReset}
          onYearChange={handleYearChange}
          onToggleMobileMenu={() => setIsMobileNavOpen(!isMobileNavOpen)}
        />

        {/* Dynamic Step Content Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {/* SEGMENT 1: PERSONAL TAXES (W-2s, 1099-INT/DIV, 1099-B, Questionnaire, Itemized, Credits) */}
          {(currentStep === "personal" || currentStep === "taxpayer" || currentStep === "income") && (
            <PersonalTaxModule
              taxState={taxState}
              calculation={calculationResult}
              onUpdateTaxState={setTaxState}
            />
          )}

          {/* SEGMENT 2: BUSINESS TAXES (Schedule C, 1099-NEC, Credit Card Ledger, Mileage, Home Office, SE) */}
          {(currentStep === "business" || currentStep === "credit_cards") && (
            <BusinessTaxModule
              taxState={taxState}
              calculation={calculationResult}
              onUpdateTaxState={setTaxState}
            />
          )}

          {/* SEGMENT 3: STATE TAX RETURN (50-State Rules, Questionnaires, Apportionment, Additions/Subtractions) */}
          {currentStep === "state_return" && (
            <StateTaxModule
              taxState={taxState}
              calculation={calculationResult}
              onUpdateTaxState={setTaxState}
            />
          )}

          {/* MASTER SUMMARY & STATUTORY TAX MATH (1040 Breakdown, Rate Schedules, Brackets) */}
          {currentStep === "summary" && (
            <TaxSummaryView
              state={taxState}
              calculation={calculationResult}
              onToggleItemized={(useItemized) =>
                setTaxState((prev) => ({
                  ...prev,
                  useItemizedDeduction: useItemized,
                }))
              }
              onNextStep={() => setCurrentStep("ai_advisor")}
            />
          )}

          {/* AI CPA AUDIT ADVISOR */}
          {currentStep === "ai_advisor" && (
            <AiAuditAdvisor
              state={taxState}
              calculation={calculationResult}
              onNextStep={() => setCurrentStep("form1040")}
            />
          )}

          {/* FORM 1040 OFFICIAL PRINT, PDF & EMAIL EXPORT */}
          {currentStep === "form1040" && (
            <Form1040PrintView
              state={taxState}
              calculation={calculationResult}
            />
          )}

          {/* USER GUIDE & DOCUMENTATION */}
          {currentStep === "documentation" && (
            <DocumentationView
              onNavigateStep={(step) => setCurrentStep(step)}
            />
          )}
        </main>

        {/* Footer */}
        <footer className="print:hidden border-t border-slate-200 bg-white py-4 px-6 lg:px-8 mt-auto shrink-0">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <div>
              <span className="font-extrabold text-slate-900 tracking-tight">THE KEETON TAXFLOW</span> • Advanced Dual-Segment Federal &amp; 50-State Tax Engine (Tax Year {taxState.taxYear})
            </div>
            <div className="flex items-center gap-3 text-slate-400 text-[11px]">
              <button
                type="button"
                onClick={() => setCurrentStep("documentation")}
                className="text-emerald-700 hover:text-emerald-800 font-semibold cursor-pointer underline underline-offset-2"
              >
                Documentation &amp; IRS Guide
              </button>
              <span>•</span>
              <span>IRC § 1(j), § 162, § 199A, § 1401</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
