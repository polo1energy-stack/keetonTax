import React from "react";
import {
  User,
  Building,
  CreditCard,
  Receipt,
  Calculator,
  Sparkles,
  FileText,
} from "lucide-react";
import { TaxWorkflowStep } from "../types/tax";

interface TaxNavigationProps {
  currentStep: TaxWorkflowStep;
  onStepChange: (step: TaxWorkflowStep) => void;
  creditCardCount: number;
  w2Count: number;
}

export const TaxNavigation: React.FC<TaxNavigationProps> = ({
  currentStep,
  onStepChange,
  creditCardCount,
  w2Count,
}) => {
  const steps: {
    id: TaxWorkflowStep;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge: string | null;
    badgeColor?: string;
    subtitle: string;
  }[] = [
    {
      id: "taxpayer",
      label: "1. Client & Filing",
      icon: User,
      badge: null,
      subtitle: "Status, SSN, Dependents",
    },
    {
      id: "business",
      label: "2. Schedule C Business",
      icon: Building,
      badge: null,
      subtitle: "Gross Revenue, EIN",
    },
    {
      id: "credit_cards",
      label: "3. Credit Card Ledger",
      icon: CreditCard,
      badge: creditCardCount > 0 ? `${creditCardCount} tx` : null,
      badgeColor: "bg-emerald-500/20 text-emerald-700 border-emerald-300",
      subtitle: "Deductions & AI Scan",
    },
    {
      id: "income",
      label: "4. W-2s & Other Income",
      icon: Receipt,
      badge: w2Count > 0 ? `${w2Count} W-2` : null,
      badgeColor: "bg-blue-500/20 text-blue-700 border-blue-300",
      subtitle: "Withholdings & Adjustments",
    },
    {
      id: "summary",
      label: "5. Tax Math & Brackets",
      icon: Calculator,
      badge: null,
      subtitle: "AGI, SE Tax, QBI, Credits",
    },
    {
      id: "ai_advisor",
      label: "6. AI Tax Advisor",
      icon: Sparkles,
      badge: "Live CPA",
      badgeColor: "bg-indigo-500/20 text-indigo-700 border-indigo-300",
      subtitle: "Audit Check & Advice",
    },
    {
      id: "form1040",
      label: "7. Form 1040 Official",
      icon: FileText,
      badge: "Print PDF",
      badgeColor: "bg-purple-500/20 text-purple-700 border-purple-300",
      subtitle: "IRS View & Schedules",
    },
  ];

  return (
    <div className="bg-white border-b border-slate-200 sticky top-[69px] z-30 shadow-xs print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav
          className="flex space-x-1 overflow-x-auto py-2.5 scrollbar-thin scrollbar-thumb-slate-300"
          aria-label="Tax filing workflow steps"
        >
          {steps.map((step) => {
            const Icon = step.icon;
            const isActive = currentStep === step.id;

            return (
              <button
                key={step.id}
                id={`tax-step-${step.id}`}
                onClick={() => onStepChange(step.id)}
                className={`group flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition-all cursor-pointer border ${
                  isActive
                    ? "bg-blue-50 text-blue-700 border-blue-200 shadow-xs font-semibold"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-transparent"
                }`}
              >
                <div
                  className={`p-1.5 rounded-md ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-500 group-hover:bg-slate-200 group-hover:text-slate-700"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="text-left">
                  <div className="flex items-center gap-1.5">
                    <span>{step.label}</span>
                    {step.badge && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${
                          step.badgeColor || "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        {step.badge}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
