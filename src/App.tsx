import React, { useState, useMemo, useRef } from "react";
import { TaxReturnState, TaxWorkflowStep } from "./types/tax";
import { INITIAL_TAX_RETURN, SAMPLE_TAX_RETURN } from "./utils/mockData";
import { calculateTaxReturn } from "./utils/taxCalculator";

import { SidebarNav } from "./components/SidebarNav";
import { Header } from "./components/Header";
import { PipelineStepperBar } from "./components/PipelineStepperBar";
import { CustomerFilingPipeline } from "./components/CustomerFilingPipeline";
import { PersonalTaxModule } from "./components/PersonalTaxModule";
import { BusinessTaxModule } from "./components/BusinessTaxModule";
import { StateTaxModule } from "./components/StateTaxModule";
import { TaxSummaryView } from "./components/TaxSummaryView";
import { AiAuditAdvisor } from "./components/AiAuditAdvisor";
import { Form1040PrintView } from "./components/Form1040PrintView";
import { DocumentationView } from "./components/DocumentationView";
import { CloudSyncModal } from "./components/CloudSyncModal";
import { AuthModal } from "./components/AuthModal";
import { useAuth } from "./context/AuthContext";
import { Cloud } from "lucide-react";

export default function App() {
  const [taxState, setTaxState] = useState<TaxReturnState>(SAMPLE_TAX_RETURN);
  const [currentStep, setCurrentStep] = useState<TaxWorkflowStep>("pipeline");
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isCloudModalOpen, setIsCloudModalOpen] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const { user, saveCurrentReturn, statusMessage, clearStatusMessage } = useAuth();

  // Real-time calculation engine with advanced statutory formulas
  const calculationResult = useMemo(() => {
    return calculateTaxReturn(taxState);
  }, [taxState]);

  const navigateToStep = (step: TaxWorkflowStep) => {
    if (step === "cloud_sync") {
      setIsCloudModalOpen(true);
      return;
    }
    setCurrentStep(step);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Auto-save current return + normalized section DBs to Firestore when advancing stages
  const handleSaveAndAdvance = async (nextStep: TaxWorkflowStep) => {
    if (user) {
      await saveCurrentReturn(taxState, calculationResult, "draft");
    }
    navigateToStep(nextStep);
  };

  // Handlers for updating state
  const handleLoadSample = () => {
    setTaxState(SAMPLE_TAX_RETURN);
  };

  const handleReset = () => {
    setTaxState(INITIAL_TAX_RETURN);
    navigateToStep("personal");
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
        onStepChange={navigateToStep}
        state={taxState}
        calculation={calculationResult}
        isMobileOpen={isMobileNavOpen}
        onCloseMobile={() => setIsMobileNavOpen(false)}
        onOpenCloudModal={() => setIsCloudModalOpen(true)}
      />

      {/* Main App Container */}
      <div
        ref={scrollContainerRef}
        className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto"
      >
        {/* Top Header Bar */}
        <Header
          state={taxState}
          calculation={calculationResult}
          currentStep={currentStep}
          onStepChange={navigateToStep}
          onLoadSample={handleLoadSample}
          onReset={handleReset}
          onYearChange={handleYearChange}
          onToggleMobileMenu={() => setIsMobileNavOpen(!isMobileNavOpen)}
          onOpenCloudModal={() => setIsCloudModalOpen(true)}
        />

        {/* End-to-End 7-Stage Customer Filing Pipeline Stepper */}
        <PipelineStepperBar
          currentStep={currentStep}
          onStepChange={navigateToStep}
        />

        {/* Global Cloud Status Alert Banner */}
        {statusMessage && (
          <div className="print:hidden bg-emerald-900 text-white px-4 py-2 text-xs flex items-center justify-between shadow-xs animate-in fade-in">
            <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
              <Cloud className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-medium">{statusMessage}</span>
            </div>
            <button
              onClick={clearStatusMessage}
              className="text-white/70 hover:text-white text-xs font-bold px-2 py-0.5 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* Dynamic Step Content Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {/* STAGE 0/1: CUSTOMER FILING PIPELINE (LOGIN -> CHECKOUT -> SECTION DATABASES -> PDF) */}
          {currentStep === "pipeline" && (
            <CustomerFilingPipeline
              state={taxState}
              calculation={calculationResult}
              onNavigateStep={navigateToStep}
              onStartFreshReturn={handleReset}
            />
          )}

          {/* SEGMENT 1: PERSONAL TAXES (W-2s, 1099-INT/DIV, 1099-B, Questionnaire, Itemized, Credits) */}
          {(currentStep === "personal" || currentStep === "taxpayer" || currentStep === "income") && (
            <PersonalTaxModule
              taxState={taxState}
              calculation={calculationResult}
              onUpdateTaxState={setTaxState}
              activeSubTab={currentStep === "income" ? "income" : "profile"}
              onSaveAndContinue={() => void handleSaveAndAdvance("business")}
            />
          )}

          {/* SEGMENT 2: BUSINESS TAXES (Schedule C, 1099-NEC, Credit Card Ledger, Mileage, Home Office, SE) */}
          {(currentStep === "business" || currentStep === "credit_cards") && (
            <BusinessTaxModule
              taxState={taxState}
              calculation={calculationResult}
              onUpdateTaxState={setTaxState}
              activeSubTab={currentStep === "credit_cards" ? "expenses" : "profile"}
              onSaveAndContinue={() => void handleSaveAndAdvance("state_return")}
            />
          )}

          {/* SEGMENT 3: STATE TAX RETURN (50-State Rules, Questionnaires, Apportionment, Additions/Subtractions) */}
          {currentStep === "state_return" && (
            <StateTaxModule
              taxState={taxState}
              calculation={calculationResult}
              onUpdateTaxState={setTaxState}
              onSaveAndContinue={() => void handleSaveAndAdvance("summary")}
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
              onNextStep={() => void handleSaveAndAdvance("ai_advisor")}
            />
          )}

          {/* AI CPA AUDIT ADVISOR (4-AGENT SUITE WITH 1-CLICK DEDUCTION APPLIERS) */}
          {currentStep === "ai_advisor" && (
            <AiAuditAdvisor
              state={taxState}
              calculation={calculationResult}
              onUpdateTaxState={setTaxState}
              onNextStep={() => navigateToStep("form1040")}
            />
          )}

          {/* FORM 1040 OFFICIAL PRINT, FORM 8879 E-SIGNATURE, PDF & EMAIL EXPORT */}
          {currentStep === "form1040" && (
            <Form1040PrintView
              state={taxState}
              calculation={calculationResult}
              onGoToCheckout={() => navigateToStep("pipeline")}
            />
          )}

          {/* USER GUIDE & DOCUMENTATION */}
          {currentStep === "documentation" && (
            <DocumentationView
              onNavigateStep={navigateToStep}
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
                onClick={() => navigateToStep("pipeline")}
                className="text-sky-700 hover:text-sky-800 font-semibold cursor-pointer underline underline-offset-2"
              >
                Filing Pipeline &amp; Checkout
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={() => navigateToStep("documentation")}
                className="text-emerald-700 hover:text-emerald-800 font-semibold cursor-pointer underline underline-offset-2"
              >
                Documentation &amp; IRS Guide
              </button>
              <span>•</span>
              <span>IRC § 1(j), § 162, § 199A, § 1401</span>
            </div>
          </div>
        </footer>

        {/* Cloud Vault Modal */}
        <CloudSyncModal
          isOpen={isCloudModalOpen}
          onClose={() => setIsCloudModalOpen(false)}
          currentState={taxState}
          calculation={calculationResult}
          onApplyLoadedState={(loadedState) => setTaxState(loadedState)}
          onStartNewReturn={handleReset}
        />

        {/* Email & Password Auth Modal */}
        <AuthModal />
      </div>
    </div>
  );
}
