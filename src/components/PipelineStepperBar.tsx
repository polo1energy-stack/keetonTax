import React from "react";
import {
  CreditCard,
  User,
  Briefcase,
  MapPin,
  Calculator,
  Sparkles,
  Printer,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { TaxWorkflowStep } from "../types/tax";
import { useAuth } from "../context/AuthContext";

interface PipelineStepperBarProps {
  currentStep: TaxWorkflowStep;
  onStepChange: (step: TaxWorkflowStep) => void;
}

export const PipelineStepperBar: React.FC<PipelineStepperBarProps> = ({
  currentStep,
  onStepChange,
}) => {
  const { user, activeOrder, sectionDbSnapshot } = useAuth();

  const hasPersonalSynced = (sectionDbSnapshot?.personalSections?.length || 0) > 0;
  const hasBusinessSynced = (sectionDbSnapshot?.businessSections?.length || 0) > 0;
  const hasStateSynced = (sectionDbSnapshot?.stateSections?.length || 0) > 0;
  const hasAuditLogged = (sectionDbSnapshot?.auditLogs?.length || 0) > 0;
  const hasPdfArtifact = (sectionDbSnapshot?.filingArtifacts?.length || 0) > 0;

  const steps: {
    id: TaxWorkflowStep;
    matchSteps: TaxWorkflowStep[];
    num: number;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    completed: boolean;
  }[] = [
    {
      id: "pipeline",
      matchSteps: ["pipeline"],
      num: 1,
      label: "Pay & Start",
      shortLabel: "1. Pay",
      icon: CreditCard,
      completed: Boolean(user && activeOrder),
    },
    {
      id: "personal",
      matchSteps: ["personal", "taxpayer", "income"],
      num: 2,
      label: "Personal 1040",
      shortLabel: "2. Personal",
      icon: User,
      completed: hasPersonalSynced,
    },
    {
      id: "business",
      matchSteps: ["business", "credit_cards"],
      num: 3,
      label: "Business Sch C",
      shortLabel: "3. Business",
      icon: Briefcase,
      completed: hasBusinessSynced,
    },
    {
      id: "state_return",
      matchSteps: ["state_return"],
      num: 4,
      label: "State Return",
      shortLabel: "4. State",
      icon: MapPin,
      completed: hasStateSynced,
    },
    {
      id: "summary",
      matchSteps: ["summary"],
      num: 5,
      label: "Review Math",
      shortLabel: "5. Math",
      icon: Calculator,
      completed: hasPersonalSynced && hasStateSynced,
    },
    {
      id: "ai_advisor",
      matchSteps: ["ai_advisor"],
      num: 6,
      label: "AI CPA Audit",
      shortLabel: "6. AI Audit",
      icon: Sparkles,
      completed: hasAuditLogged,
    },
    {
      id: "form1040",
      matchSteps: ["form1040"],
      num: 7,
      label: "Sign & Print PDF",
      shortLabel: "7. PDF",
      icon: Printer,
      completed: hasPdfArtifact,
    },
  ];

  return (
    <div className="print:hidden bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-2 shrink-0 overflow-x-auto">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-1.5 min-w-[700px]">
        {steps.map((s, idx) => {
          const Icon = s.icon;
          const isActive = s.matchSteps.includes(currentStep);
          return (
            <React.Fragment key={s.id}>
              <button
                type="button"
                onClick={() => onStepChange(s.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer shrink-0 border ${
                  isActive
                    ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                    : s.completed
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {s.completed && !isActive ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : s.id === "form1040" && !activeOrder ? (
                  <Lock className="w-3 h-3 text-amber-500 shrink-0" />
                ) : (
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? "text-emerald-400" : "text-slate-400"
                    }`}
                  />
                )}
                <span className="hidden xl:inline">
                  {s.num}. {s.label}
                </span>
                <span className="xl:hidden">{s.shortLabel}</span>
              </button>
              {idx < steps.length - 1 && (
                <div
                  className={`h-0.5 flex-1 min-w-2 rounded-full ${
                    s.completed ? "bg-emerald-400" : "bg-slate-200"
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
