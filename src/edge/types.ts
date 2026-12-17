export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: boolean }>;
  run(): Promise<{ success: boolean }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
  batch(statements: D1PreparedStatementLike[]): Promise<unknown[]>;
  exec?(query: string): Promise<unknown>;
}

export interface KVNamespaceLike {
  get(key: string, type?: "text" | "json"): Promise<any>;
  put(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
  list(options?: { prefix?: string; limit?: number }): Promise<{ keys: { name: string }[] }>;
}

export interface FetcherLike {
  fetch(request: Request): Promise<Response>;
}

export interface EdgeEnv {
  DB?: D1DatabaseLike;
  TAXFLOW_KV?: KVNamespaceLike;
  ASSETS?: FetcherLike;
  SESSION_SECRET?: string;
  STRIPE_SECRET_KEY?: string;
  APP_URL?: string;
}

export interface StoredUserRecord {
  userId: string;
  email: string;
  fullName: string;
  role: "taxpayer" | "cpa_admin";
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  lastLoginAt: string;
}

export interface PublicUserProfile {
  userId: string;
  email: string;
  fullName: string;
  role: "taxpayer" | "cpa_admin";
  createdAt: string;
  lastLoginAt: string;
}

export interface StoredOrderRecord {
  orderId: string;
  ownerId: string;
  returnId: string;
  planId: "personal_essential" | "business_pro" | "dual_state_suite";
  planName: string;
  amountCents: number;
  currency: "USD";
  paymentMethod: string;
  status: "paid" | "refunded" | "canceled";
  receiptNumber: string;
  customerEmail: string;
  customerName: string;
  verifiedAt: string;
}

export interface StoredReturnRecord {
  returnId: string;
  ownerId: string;
  taxYear: number;
  clientName: string;
  filingStatus: string;
  stateCode: string;
  status: "draft" | "in_review" | "ready_to_file" | "filed" | "archived";
  pipelineStage: "checkout" | "personal" | "business" | "state" | "summary" | "ai_audit" | "filed_pdf";
  orderId?: string;
  agi: number;
  totalIncome: number;
  scheduleCNetProfit: number;
  totalTax: number;
  refundAmount: number;
  amountOwed: number;
  stateTaxBalance: number;
  payloadJson: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredSectionRecord {
  id: string;
  returnId: string;
  ownerId: string;
  sectionGroup: "personal" | "business" | "state";
  sectionId: string;
  title: string;
  completenessPercent: number;
  summaryText: string;
  dataJson: string;
  updatedAt: string;
}

export interface StoredAuditLogRecord {
  auditId: string;
  returnId: string;
  ownerId: string;
  auditType: "audit_sentinel" | "deduction_hunter" | "doc_compliance";
  riskScore: number;
  summary: string;
  reportJson: string;
  createdAt: string;
}

export interface StoredFilingArtifactRecord {
  artifactId: string;
  returnId: string;
  ownerId: string;
  artifactType: "esign_8879" | "pdf_export" | "print_package" | "email_transmittal";
  receiptCode: string;
  signerName?: string;
  metadataJson: string;
  createdAt: string;
}

export interface EdgeVaultData {
  users: Record<string, StoredUserRecord>;
  usersByEmail: Record<string, string>;
  orders: Record<string, StoredOrderRecord>;
  returns: Record<string, StoredReturnRecord>;
  sections: Record<string, StoredSectionRecord>;
  auditLogs: Record<string, StoredAuditLogRecord>;
  filingArtifacts: Record<string, StoredFilingArtifactRecord>;
}

export interface EdgeStorageAdapter {
  driverName: "cloudflare-d1" | "cloudflare-kv" | "node-file" | "edge-memory";
  init?(): Promise<void>;
  getUserByEmail(email: string): Promise<StoredUserRecord | null>;
  getUserById(userId: string): Promise<StoredUserRecord | null>;
  upsertUser(user: StoredUserRecord): Promise<void>;
  listOrdersByOwner(ownerId: string): Promise<StoredOrderRecord[]>;
  getOrderById(orderId: string): Promise<StoredOrderRecord | null>;
  saveOrder(order: StoredOrderRecord): Promise<void>;
  listReturnsByOwner(ownerId: string): Promise<StoredReturnRecord[]>;
  getReturnById(returnId: string): Promise<StoredReturnRecord | null>;
  saveReturn(record: StoredReturnRecord): Promise<void>;
  deleteReturn(returnId: string, ownerId: string): Promise<boolean>;
  upsertSection(section: StoredSectionRecord): Promise<void>;
  listSectionsByReturn(returnId: string, ownerId: string): Promise<StoredSectionRecord[]>;
  appendAuditLog(log: StoredAuditLogRecord): Promise<void>;
  listAuditLogsByReturn(returnId: string, ownerId: string): Promise<StoredAuditLogRecord[]>;
  appendFilingArtifact(artifact: StoredFilingArtifactRecord): Promise<void>;
  listFilingArtifactsByReturn(returnId: string, ownerId: string): Promise<StoredFilingArtifactRecord[]>;
}
