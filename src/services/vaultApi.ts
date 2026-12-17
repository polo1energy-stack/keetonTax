import { TaxCalculationResult, TaxReturnState } from "../types/tax";

export type PipelineStage =
  | "checkout"
  | "personal"
  | "business"
  | "state"
  | "summary"
  | "ai_audit"
  | "filed_pdf";

export type ReturnStatus = "draft" | "in_review" | "ready_to_file" | "filed" | "archived";

export interface AuthUserProfile {
  userId: string;
  email: string;
  fullName: string;
  displayName: string;
  role: "taxpayer" | "cpa_admin";
  createdAt: string;
  lastLoginAt: string;
}

export interface CloudTaxReturnSummary {
  returnId: string;
  ownerId: string;
  taxYear: number;
  clientName: string;
  filingStatus: string;
  pipelineStage: PipelineStage;
  paymentStatus: "unpaid" | "paid";
  planId?: string;
  orderId?: string;
  refundAmount: number;
  amountOwed: number;
  status: ReturnStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentOrderSummary {
  orderId: string;
  ownerId: string;
  returnId: string;
  planId: "personal_essential" | "business_pro" | "dual_state_suite";
  planName: string;
  amountCents: number;
  currency: "USD";
  paymentMethod: string;
  status: "pending" | "paid" | "refunded";
  receiptNumber: string;
  createdAt: string;
  updatedAt: string;
}

export interface SectionDatabaseStatus {
  sectionId: string;
  collection: "personal_sections" | "business_sections" | "state_sections";
  sectionType: string;
  completeness: number;
  summaryText: string;
  updatedAt: string;
}

export interface AuditLogSummary {
  auditId: string;
  auditType: "audit_sentinel" | "deduction_hunter" | "doc_compliance";
  riskScore: number;
  summary: string;
  createdAt: string;
}

export interface FilingArtifactSummary {
  artifactId: string;
  artifactType: "esign_8879" | "pdf_export" | "print_package" | "email_transmittal";
  signerName?: string;
  receiptCode: string;
  createdAt: string;
}

export interface ReturnDatabasesSnapshot {
  personalSections: SectionDatabaseStatus[];
  businessSections: SectionDatabaseStatus[];
  stateSections: SectionDatabaseStatus[];
  auditLogs: AuditLogSummary[];
  filingArtifacts: FilingArtifactSummary[];
}

function authHeaders(token: string | null): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

function mapUser(raw: any): AuthUserProfile {
  return {
    userId: String(raw.userId),
    email: String(raw.email),
    fullName: String(raw.fullName || raw.email || "Taxpayer"),
    displayName: String(raw.fullName || raw.email || "Taxpayer"),
    role: raw.role === "cpa_admin" ? "cpa_admin" : "taxpayer",
    createdAt: String(raw.createdAt || new Date().toISOString()),
    lastLoginAt: String(raw.lastLoginAt || new Date().toISOString()),
  };
}

export async function apiRegisterUser(
  fullName: string,
  email: string,
  password: string
): Promise<{ token: string; user: AuthUserProfile }> {
  const res = await fetch("/api/auth/register", {
    method: "POST",
    headers: authHeaders(null),
    body: JSON.stringify({ fullName, email, password }),
  });
  const data = await res.json();
  if (!res.ok || !data.success || !data.token || !data.user) {
    throw new Error(data.error || "Unable to create account.");
  }
  return { token: data.token, user: mapUser(data.user) };
}

export async function apiLoginUser(
  email: string,
  password: string
): Promise<{ token: string; user: AuthUserProfile }> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: authHeaders(null),
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok || !data.success || !data.token || !data.user) {
    throw new Error(data.error || "Invalid email or password.");
  }
  return { token: data.token, user: mapUser(data.user) };
}

export async function apiLogoutUser(token: string | null): Promise<void> {
  await fetch("/api/auth/logout", {
    method: "POST",
    headers: authHeaders(token),
  }).catch(() => {});
}

export async function apiSaveTaxReturn(
  token: string,
  returnId: string,
  taxState: TaxReturnState,
  calc: TaxCalculationResult,
  options?: {
    status?: ReturnStatus;
    pipelineStage?: PipelineStage;
    orderId?: string;
  }
): Promise<void> {
  const tp = taxState.taxpayer;
  const clientName = `${tp.firstName || ""} ${tp.lastName || ""}`.trim() || "Taxpayer";
  const stateCode = taxState.stateReturn?.stateCode || tp.state || "CA";
  const w2Count = taxState.w2s?.length || 0;
  const necCount = taxState.form1099NECs?.length || 0;
  const cardTxCount = taxState.business.creditCardTransactions?.length || 0;
  const profileCompleteness = tp.firstName && tp.lastName && tp.ssn ? 100 : 40;

  const sections = [
    {
      sectionGroup: "personal",
      sectionId: "taxpayer_profile",
      title: "Taxpayer Identity & Dependents",
      completenessPercent: profileCompleteness,
      summaryText: `${clientName} (${tp.filingStatus}) • ${tp.dependents?.length || 0} dependent(s)`,
      data: { taxpayer: tp, questionnaire: taxState.personalQuestionnaire },
    },
    {
      sectionGroup: "personal",
      sectionId: "income_statements",
      title: "W-2 Wages & Investment 1099s",
      completenessPercent: w2Count > 0 || calc.totalIncome > 0 ? 100 : 25,
      summaryText: `${w2Count} W-2(s) • Wages $${Math.round(calc.w2WagesTotal).toLocaleString()} • AGI $${Math.round(calc.agi).toLocaleString()}`,
      data: { w2s: taxState.w2s || [], personalIncome: taxState.personalIncome || {} },
    },
    {
      sectionGroup: "personal",
      sectionId: "deductions_credits",
      title: "Deductions, Adjustments & Family Credits",
      completenessPercent: 100,
      summaryText: `${calc.deductionTypeUsed.toUpperCase()} Deduction $${Math.round(calc.effectiveDeduction).toLocaleString()} • Credits $${Math.round(calc.totalNonRefundableCredits).toLocaleString()}`,
      data: {
        useItemizedDeduction: Boolean(taxState.useItemizedDeduction),
        itemized: taxState.itemized || {},
        personalAdjustments: taxState.personalAdjustments || {},
        personalCredits: taxState.personalCredits || {},
        payments: taxState.payments || {},
      },
    },
    {
      sectionGroup: "business",
      sectionId: "schedule_c_profile",
      title: "Business Profile, NAICS & 1099-NEC Revenue",
      completenessPercent: taxState.business.businessName ? 100 : 30,
      summaryText: `${taxState.business.businessName || "Sole Proprietorship"} • ${necCount} 1099-NEC(s) • Net Profit $${Math.round(calc.scheduleCNetProfit).toLocaleString()}`,
      data: {
        businessName: taxState.business.businessName || "",
        businessEin: taxState.business.businessEin || "",
        principalActivityCode: taxState.business.principalActivityCode || "",
        grossReceipts: taxState.business.grossReceipts || 0,
        costOfGoodsSold: taxState.business.costOfGoodsSold || 0,
        form1099NECs: taxState.form1099NECs || [],
        questionnaire: taxState.business.questionnaire || {},
      },
    },
    {
      sectionGroup: "business",
      sectionId: "credit_card_ledger",
      title: "Credit Card Accounts & Schedule C Deductions",
      completenessPercent: cardTxCount > 0 ? 100 : 40,
      summaryText: `${taxState.business.creditCards?.length || 0} card(s) • ${cardTxCount} tx(s) • Deductible $${Math.round(calc.totalCreditCardDeductions).toLocaleString()}`,
      data: {
        creditCards: taxState.business.creditCards || [],
        creditCardTransactions: (taxState.business.creditCardTransactions || []).slice(0, 200),
        manualAdditionalExpenses: taxState.business.manualAdditionalExpenses || {},
      },
    },
    {
      sectionGroup: "business",
      sectionId: "home_office_vehicle",
      title: "Home Office (Form 8829) & Vehicle Mileage",
      completenessPercent:
        (taxState.business.homeOfficeSquareFeet || 0) > 0 ||
        (taxState.business.vehicle?.businessMilesDriven || 0) > 0
          ? 100
          : 50,
      summaryText: `Home Office ${taxState.business.homeOfficeSquareFeet || 0} sq ft • Vehicle ${taxState.business.vehicle?.businessMilesDriven || 0} business mi`,
      data: {
        homeOfficeSquareFeet: taxState.business.homeOfficeSquareFeet || 0,
        totalHomeSquareFeet: taxState.business.totalHomeSquareFeet || 0,
        vehicle: taxState.business.vehicle || {},
        sepSimpleSolo401k: taxState.business.sepSimpleSolo401k || 0,
        selfEmployedHealthInsurance: taxState.business.selfEmployedHealthInsurance || 0,
      },
    },
    {
      sectionGroup: "state",
      sectionId: stateCode,
      title: `State Return (${stateCode})`,
      completenessPercent: 100,
      summaryText: `${calc.stateResult?.stateName || stateCode} (${calc.stateResult?.formName || "State Form"}) • Tax $${Math.round(calc.stateResult?.stateTaxAfterCredits || 0).toLocaleString()}`,
      data: {
        stateReturn: taxState.stateReturn || {},
        stateCalculation: calc.stateResult || {},
      },
    },
  ];

  const res = await fetch("/api/vault/returns", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({
      returnId,
      taxYear: taxState.taxYear,
      clientName,
      filingStatus: tp.filingStatus,
      stateCode,
      status: options?.status || "draft",
      pipelineStage: options?.pipelineStage || "personal",
      orderId: options?.orderId,
      agi: calc.agi,
      totalIncome: calc.totalIncome,
      scheduleCNetProfit: calc.scheduleCNetProfit,
      totalTax: calc.totalTax,
      refundAmount: calc.refundAmount,
      amountOwed: calc.amountOwed,
      stateTaxBalance:
        calc.stateResult?.stateRefund > 0
          ? calc.stateResult.stateRefund
          : -(calc.stateResult?.stateAmountOwed || 0),
      taxState,
      sections,
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Failed to save tax return to Edge Vault.");
  }
}

export async function apiListVaultData(
  token: string,
  ownerId: string
): Promise<{ returns: CloudTaxReturnSummary[]; orders: PaymentOrderSummary[] }> {
  const res = await fetch("/api/vault/returns", {
    headers: authHeaders(token),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Failed to load vault returns.");
  }

  const orders: PaymentOrderSummary[] = (data.orders || []).map((o: any) => ({
    orderId: String(o.orderId),
    ownerId: String(o.ownerId || ownerId),
    returnId: String(o.returnId),
    planId: o.planId,
    planName: String(o.planName),
    amountCents: Number(o.amountCents || 0),
    currency: "USD",
    paymentMethod: String(o.paymentMethod || ""),
    status: o.status || "paid",
    receiptNumber: String(o.receiptNumber || ""),
    createdAt: String(o.verifiedAt || new Date().toISOString()),
    updatedAt: String(o.verifiedAt || new Date().toISOString()),
  }));

  const returns: CloudTaxReturnSummary[] = (data.returns || []).map((r: any) => {
    const linkedOrder = orders.find((o) => o.returnId === r.returnId && o.status === "paid");
    return {
      returnId: String(r.returnId),
      ownerId,
      taxYear: Number(r.taxYear || 2024),
      clientName: String(r.clientName || "Taxpayer"),
      filingStatus: String(r.filingStatus || "single"),
      pipelineStage: r.pipelineStage || "personal",
      paymentStatus: linkedOrder || r.orderId ? "paid" : "unpaid",
      planId: linkedOrder?.planId,
      orderId: linkedOrder?.orderId || r.orderId,
      refundAmount: Number(r.refundAmount || 0),
      amountOwed: Number(r.amountOwed || 0),
      status: r.status || "draft",
      createdAt: String(r.createdAt || new Date().toISOString()),
      updatedAt: String(r.updatedAt || new Date().toISOString()),
    };
  });

  return { returns, orders };
}

export async function apiFetchReturnDetail(
  token: string,
  returnId: string
): Promise<{
  state: TaxReturnState;
  snapshot: ReturnDatabasesSnapshot;
  clientName: string;
  taxYear: number;
} | null> {
  const res = await fetch(`/api/vault/returns/${encodeURIComponent(returnId)}`, {
    headers: authHeaders(token),
  });
  if (res.status === 404) return null;
  const data = await res.json();
  if (!res.ok || !data.success || !data.returnRecord) {
    throw new Error(data.error || "Failed to load tax return.");
  }

  const rawSnap = data.snapshot || {};
  const mapSec = (
    list: any[],
    collection: SectionDatabaseStatus["collection"]
  ): SectionDatabaseStatus[] =>
    (list || []).map((s) => ({
      sectionId: String(s.sectionId),
      collection,
      sectionType: String(s.title || s.sectionId),
      completeness: Number(s.completenessPercent || 0),
      summaryText: String(s.summaryText || ""),
      updatedAt: String(s.updatedAt || new Date().toISOString()),
    }));

  return {
    state: data.returnRecord.taxState as TaxReturnState,
    clientName: String(data.returnRecord.clientName || "Taxpayer"),
    taxYear: Number(data.returnRecord.taxYear || 2024),
    snapshot: {
      personalSections: mapSec(rawSnap.personalSections, "personal_sections"),
      businessSections: mapSec(rawSnap.businessSections, "business_sections"),
      stateSections: mapSec(rawSnap.stateSections, "state_sections"),
      auditLogs: (rawSnap.auditLogs || []).map((a: any) => ({
        auditId: String(a.auditId),
        auditType: a.auditType,
        riskScore: Number(a.riskScore || 0),
        summary: String(a.summary || ""),
        createdAt: String(a.createdAt || new Date().toISOString()),
      })),
      filingArtifacts: (rawSnap.filingArtifacts || []).map((f: any) => ({
        artifactId: String(f.artifactId),
        artifactType: f.artifactType,
        signerName: f.signerName ? String(f.signerName) : undefined,
        receiptCode: String(f.receiptCode || ""),
        createdAt: String(f.createdAt || new Date().toISOString()),
      })),
    },
  };
}

export async function apiDeleteReturn(token: string, returnId: string): Promise<void> {
  const res = await fetch(`/api/vault/returns/${encodeURIComponent(returnId)}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Failed to delete tax return.");
  }
}

export async function apiAppendAuditLog(
  token: string,
  returnId: string,
  auditType: "audit_sentinel" | "deduction_hunter" | "doc_compliance",
  riskScore: number,
  summary: string,
  reportData: Record<string, unknown>
): Promise<string | null> {
  const res = await fetch("/api/vault/audit-logs", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({ returnId, auditType, riskScore, summary, reportData }),
  });
  const data = await res.json();
  return data?.success ? data.auditId : null;
}

export async function apiAppendFilingArtifact(
  token: string,
  returnId: string,
  artifactType: "esign_8879" | "pdf_export" | "print_package" | "email_transmittal",
  receiptCode: string,
  signerName: string | undefined,
  metadata: Record<string, unknown>
): Promise<string | null> {
  const res = await fetch("/api/vault/filing-artifacts", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({ returnId, artifactType, receiptCode, signerName, metadata }),
  });
  const data = await res.json();
  return data?.success ? data.artifactId : null;
}
