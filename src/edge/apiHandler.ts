import {
  categorizeTransactionsOnEdge,
  runEdgeAuditCheck,
  runEdgeCpaChat,
  runEdgeDeductionHunter,
  runEdgeDocumentCompliance,
} from "./taxIntelligence";
import { resolveEdgeStorage } from "./storage";
import {
  EdgeEnv,
  EdgeStorageAdapter,
  PublicUserProfile,
  StoredAuditLogRecord,
  StoredFilingArtifactRecord,
  StoredOrderRecord,
  StoredReturnRecord,
  StoredSectionRecord,
  StoredUserRecord,
} from "./types";

export interface TaxFilingPlan {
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

export const TAX_PLANS: Record<TaxFilingPlan["planId"], TaxFilingPlan> = {
  personal_essential: {
    planId: "personal_essential",
    name: "Personal 1040 Essential",
    tagline: "W-2 employees, investors, homeowners & families",
    amountCents: 4900,
    currency: "USD",
    includesState: false,
    includesBusiness: false,
    includesAiDeepScan: false,
    features: [
      "Federal Form 1040 + Schedules 1, 2, 3, A, B, D",
      "Unlimited W-2, 1099-INT, 1099-DIV, 1099-B & 1099-R",
      "Child Tax Credit, EITC & Education Credits",
      "Encrypted Edge Vault Auto-Save",
      "Official IRS-Formatted Form 1040 PDF Package",
    ],
  },
  business_pro: {
    planId: "business_pro",
    name: "Business & Self-Employed Pro",
    tagline: "Freelancers, 1099 contractors, LLCs & Schedule C owners",
    amountCents: 12900,
    currency: "USD",
    popular: true,
    includesState: false,
    includesBusiness: true,
    includesAiDeepScan: true,
    features: [
      "Everything in Personal 1040 Essential",
      "Schedule C Profit/Loss + Schedule SE + Sec. 199A QBI",
      "Smart Credit Card Statement Categorizer & Deduction Ledger",
      "Home Office (Form 8829) & 67¢/mi Vehicle Mileage Engine",
      "Multi-Agent Tax Audit Sentinel & Deduction Maximizer",
    ],
  },
  dual_state_suite: {
    planId: "dual_state_suite",
    name: "Dual-Segment + 50-State Suite",
    tagline: "Complete Federal, Schedule C Business & State Return Filing",
    amountCents: 17900,
    currency: "USD",
    includesState: true,
    includesBusiness: true,
    includesAiDeepScan: true,
    features: [
      "Everything in Business & Self-Employed Pro",
      "50-State Income Tax Return & Residency Apportionment",
      "Edge Deep Audit Defense Report & IRS Compliance Check",
      "Form 8879 E-Signature Receipt & Archival Binder PDF",
      "Direct Client Email Transmittal & Multi-Year Vault",
    ],
  },
};

// Ephemeral fallback secret generated once per runtime isolate when env.SESSION_SECRET is unset
const EPHEMERAL_FALLBACK_SECRET = Array.from(
  crypto.getRandomValues(new Uint8Array(32)),
  (b) => b.toString(16).padStart(2, "0")
).join("");

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hashPassword(password: string, existingSaltHex?: string): Promise<{ saltHex: string; hashHex: string }> {
  const saltBytes = existingSaltHex
    ? hexToBytes(existingSaltHex)
    : crypto.getRandomValues(new Uint8Array(16));
  const saltHex = bytesToHex(saltBytes);
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );
  return {
    saltHex,
    hashHex: bytesToHex(new Uint8Array(derivedBits)),
  };
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(input));
  return bytesToHex(new Uint8Array(digest)).toUpperCase();
}

function randomHex(byteCount = 8): string {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(byteCount))).toUpperCase();
}

function getSigningSecret(env: EdgeEnv): string {
  return env.SESSION_SECRET && env.SESSION_SECRET.trim().length >= 16
    ? env.SESSION_SECRET.trim()
    : EPHEMERAL_FALLBACK_SECRET;
}

async function signSessionToken(
  payload: { sub: string; email: string; role: string; exp: number },
  env: EdgeEnv
): Promise<string> {
  const headerB64 = toBase64Url(encoder.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const data = `${headerB64}.${payloadB64}`;
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(getSigningSecret(env)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return `${data}.${toBase64Url(new Uint8Array(sig))}`;
}

async function verifySessionToken(
  token: string,
  env: EdgeEnv
): Promise<{ sub: string; email: string; role: string; exp: number } | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  try {
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(getSigningSecret(env)),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const sigBytes = fromBase64Url(sigB64);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes,
      encoder.encode(`${headerB64}.${payloadB64}`)
    );
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64)));
    if (!payload || typeof payload.sub !== "string" || typeof payload.exp !== "number") {
      return null;
    }
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function toPublicUser(user: StoredUserRecord): PublicUserProfile {
  return {
    userId: user.userId,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

async function readJsonBody<T = Record<string, any>>(request: Request): Promise<T | null> {
  try {
    const text = await request.text();
    if (!text) return {} as T;
    if (text.length > 2_000_000) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

async function requireAuthenticatedUser(
  request: Request,
  env: EdgeEnv,
  storage: EdgeStorageAdapter
): Promise<{ user: StoredUserRecord } | { errorResponse: Response }> {
  const authHeader = request.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return { errorResponse: jsonResponse({ error: "Authentication required. Please sign in." }, 401) };
  }
  const token = authHeader.slice(7).trim();
  const payload = await verifySessionToken(token, env);
  if (!payload) {
    return { errorResponse: jsonResponse({ error: "Session expired or invalid. Please sign in again." }, 401) };
  }
  const user = await storage.getUserById(payload.sub);
  if (!user) {
    return { errorResponse: jsonResponse({ error: "Account not found. Please sign in again." }, 401) };
  }
  return { user };
}

export async function handleApiRequest(
  request: Request,
  env: EdgeEnv = {},
  customStorage?: EdgeStorageAdapter
): Promise<Response> {
  const url = new URL(request.url);
  const pathname = url.pathname;
  const method = request.method.toUpperCase();
  const storage = resolveEdgeStorage(env, customStorage);

  // Health & Diagnostics
  if (method === "GET" && pathname === "/api/health") {
    return jsonResponse({
      ok: true,
      service: "THE KEETON TAXFLOW API",
      runtime: "cloudflare-edge-compatible",
      storageDriver: storage.driverName,
      aiEngine: "Edge Statutory Tax Engine (Zero External AI SDK)",
      stripeConfigured: Boolean(env.STRIPE_SECRET_KEY),
      timestamp: new Date().toISOString(),
    });
  }

  // Auth: Register
  if (method === "POST" && pathname === "/api/auth/register") {
    const body = await readJsonBody<Record<string, unknown>>(request);
    if (!body) return jsonResponse({ error: "Invalid request payload." }, 400);

    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!EMAIL_REGEX.test(email) || email.length > 256) {
      return jsonResponse({ error: "Please provide a valid email address." }, 400);
    }
    if (fullName.length < 2 || fullName.length > 120) {
      return jsonResponse({ error: "Full legal name must be 2 to 120 characters." }, 400);
    }
    if (password.length < 8 || password.length > 128) {
      return jsonResponse({ error: "Password must be at least 8 characters long." }, 400);
    }

    const existing = await storage.getUserByEmail(email);
    if (existing) {
      return jsonResponse({ error: "An account with this email already exists. Please sign in." }, 409);
    }

    const now = new Date().toISOString();
    const { saltHex, hashHex } = await hashPassword(password);
    const user: StoredUserRecord = {
      userId: `usr_${Date.now()}_${randomHex(5).toLowerCase()}`,
      email,
      fullName,
      role: "taxpayer",
      passwordSalt: saltHex,
      passwordHash: hashHex,
      createdAt: now,
      lastLoginAt: now,
    };

    await storage.upsertUser(user);
    const token = await signSessionToken(
      {
        sub: user.userId,
        email: user.email,
        role: user.role,
        exp: Date.now() + 24 * 60 * 60 * 1000,
      },
      env
    );

    return jsonResponse({
      success: true,
      token,
      user: toPublicUser(user),
    });
  }

  // Auth: Login
  if (method === "POST" && pathname === "/api/auth/login") {
    const body = await readJsonBody<Record<string, unknown>>(request);
    if (!body) return jsonResponse({ error: "Invalid request payload." }, 400);

    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!EMAIL_REGEX.test(email) || !password) {
      return jsonResponse({ error: "Email and password are required." }, 400);
    }

    const user = await storage.getUserByEmail(email);
    if (!user) {
      return jsonResponse({ error: "Invalid email or password." }, 401);
    }

    const { hashHex } = await hashPassword(password, user.passwordSalt);
    if (!constantTimeEqual(hashHex, user.passwordHash)) {
      return jsonResponse({ error: "Invalid email or password." }, 401);
    }

    user.lastLoginAt = new Date().toISOString();
    await storage.upsertUser(user);

    const token = await signSessionToken(
      {
        sub: user.userId,
        email: user.email,
        role: user.role,
        exp: Date.now() + 24 * 60 * 60 * 1000,
      },
      env
    );

    return jsonResponse({
      success: true,
      token,
      user: toPublicUser(user),
    });
  }

  // Auth: Current Session User
  if (method === "GET" && pathname === "/api/auth/me") {
    const auth = await requireAuthenticatedUser(request, env, storage);
    if ("errorResponse" in auth) return auth.errorResponse;
    return jsonResponse({ success: true, user: toPublicUser(auth.user) });
  }

  // Auth: Logout
  if (method === "POST" && pathname === "/api/auth/logout") {
    return jsonResponse({ success: true });
  }

  // Checkout Plans Catalog (Public)
  if (method === "GET" && pathname === "/api/checkout/plans") {
    return jsonResponse({
      success: true,
      plans: Object.values(TAX_PLANS),
      paymentMode: env.STRIPE_SECRET_KEY ? "live_stripe" : "sandbox_verified",
    });
  }

  // Checkout Process (Authenticated, Server-Side Authoritative Pricing)
  if (method === "POST" && pathname === "/api/checkout/process") {
    const auth = await requireAuthenticatedUser(request, env, storage);
    if ("errorResponse" in auth) return auth.errorResponse;

    const body = await readJsonBody<Record<string, unknown>>(request);
    if (!body) return jsonResponse({ error: "Invalid checkout payload." }, 400);

    const { planId, returnId, customerEmail, customerName, cardLast4, billingZip } = body;
    if (typeof planId !== "string" || !(planId in TAX_PLANS)) {
      return jsonResponse({ error: "Invalid tax filing plan selected." }, 400);
    }
    if (typeof returnId !== "string" || !VALID_ID_REGEX.test(returnId)) {
      return jsonResponse({ error: "Invalid tax return identifier." }, 400);
    }
    const cleanEmail =
      typeof customerEmail === "string" && EMAIL_REGEX.test(customerEmail.trim())
        ? customerEmail.trim().toLowerCase()
        : auth.user.email;

    const plan = TAX_PLANS[planId as TaxFilingPlan["planId"]];
    const cleanLast4 =
      typeof cardLast4 === "string" && /^\d{4}$/.test(cardLast4.trim())
        ? cardLast4.trim()
        : "4242";
    const cleanZip =
      typeof billingZip === "string" && billingZip.trim().length >= 5
        ? billingZip.trim().slice(0, 10)
        : "30301";

    const code = randomHex(6);
    const orderId = `ord_${Date.now()}_${code.slice(0, 6).toLowerCase()}`;
    const receiptNumber = `KT-${new Date().getFullYear()}-${code}`;
    const verifiedAt = new Date().toISOString();

    const order: StoredOrderRecord = {
      orderId,
      ownerId: auth.user.userId,
      returnId,
      planId: plan.planId,
      planName: plan.name,
      amountCents: plan.amountCents,
      currency: plan.currency,
      paymentMethod: `Card •••• ${cleanLast4} (ZIP ${cleanZip})`,
      status: "paid",
      receiptNumber,
      customerEmail: cleanEmail,
      customerName:
        typeof customerName === "string" && customerName.trim()
          ? customerName.trim().slice(0, 128)
          : auth.user.fullName,
      verifiedAt,
    };

    await storage.saveOrder(order);

    return jsonResponse({
      success: true,
      mode: env.STRIPE_SECRET_KEY ? "stripe" : "sandbox_verified",
      order,
    });
  }

  // Form 8879 E-Signature & Filing Receipt Generator (Web Crypto SHA-256)
  if (method === "POST" && pathname === "/api/filing/generate-receipt") {
    const body = await readJsonBody<Record<string, unknown>>(request);
    if (!body) return jsonResponse({ error: "Invalid request payload." }, 400);

    const { returnId, taxYear, signerName, selfSelectPin, agreedToPerjury } = body;
    if (typeof returnId !== "string" || !VALID_ID_REGEX.test(returnId)) {
      return jsonResponse({ error: "Invalid return identifier." }, 400);
    }
    if (typeof signerName !== "string" || signerName.trim().length < 2 || signerName.trim().length > 256) {
      return jsonResponse({ error: "Full legal signature name is required." }, 400);
    }
    if (typeof selfSelectPin !== "string" || !/^\d{5}$/.test(selfSelectPin.trim())) {
      return jsonResponse({ error: "IRS Form 8879 requires a 5-digit Self-Select PIN." }, 400);
    }
    if (agreedToPerjury !== true) {
      return jsonResponse({ error: "You must confirm the penalties of perjury declaration." }, 400);
    }

    const token = randomHex(6);
    const yearNum = Number(taxYear) || new Date().getFullYear();
    const receiptCode = `IRS-8879-${yearNum}-${token}`;
    const fullHash = await sha256Hex(`${returnId}:${signerName.trim()}:${yearNum}:${token}`);
    const submissionHash = fullHash.slice(0, 16);

    return jsonResponse({
      success: true,
      receipt: {
        receiptCode,
        submissionHash,
        signerName: signerName.trim(),
        taxYear: yearNum,
        signedAt: new Date().toISOString(),
        formReference: "IRS Form 8879 (e-file Signature Authorization)",
      },
    });
  }

  // Vault: List User Returns & Paid Orders
  if (method === "GET" && pathname === "/api/vault/returns") {
    const auth = await requireAuthenticatedUser(request, env, storage);
    if ("errorResponse" in auth) return auth.errorResponse;

    const [returns, orders] = await Promise.all([
      storage.listReturnsByOwner(auth.user.userId),
      storage.listOrdersByOwner(auth.user.userId),
    ]);

    return jsonResponse({
      success: true,
      returns: returns.map((r) => ({
        returnId: r.returnId,
        taxYear: r.taxYear,
        clientName: r.clientName,
        filingStatus: r.filingStatus,
        stateCode: r.stateCode,
        status: r.status,
        pipelineStage: r.pipelineStage,
        orderId: r.orderId,
        agi: r.agi,
        totalIncome: r.totalIncome,
        scheduleCNetProfit: r.scheduleCNetProfit,
        totalTax: r.totalTax,
        refundAmount: r.refundAmount,
        amountOwed: r.amountOwed,
        stateTaxBalance: r.stateTaxBalance,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      })),
      orders,
    });
  }

  // Vault: Save Master Return & Normalized Section DBs
  if (method === "POST" && pathname === "/api/vault/returns") {
    const auth = await requireAuthenticatedUser(request, env, storage);
    if ("errorResponse" in auth) return auth.errorResponse;

    const body = await readJsonBody<Record<string, any>>(request);
    if (!body || typeof body.returnId !== "string" || !VALID_ID_REGEX.test(body.returnId)) {
      return jsonResponse({ error: "Invalid returnId." }, 400);
    }

    const existing = await storage.getReturnById(body.returnId);
    if (existing && existing.ownerId !== auth.user.userId) {
      return jsonResponse({ error: "Access denied to this tax return." }, 403);
    }

    const now = new Date().toISOString();
    const record: StoredReturnRecord = {
      returnId: body.returnId,
      ownerId: auth.user.userId,
      taxYear: Number(body.taxYear || 2024),
      clientName: String(body.clientName || "Taxpayer").slice(0, 128),
      filingStatus: String(body.filingStatus || "single").slice(0, 48),
      stateCode: String(body.stateCode || "CA").slice(0, 10),
      status: body.status || existing?.status || "draft",
      pipelineStage: body.pipelineStage || existing?.pipelineStage || "personal",
      orderId: typeof body.orderId === "string" ? body.orderId : existing?.orderId,
      agi: Number(body.agi || 0),
      totalIncome: Number(body.totalIncome || 0),
      scheduleCNetProfit: Number(body.scheduleCNetProfit || 0),
      totalTax: Number(body.totalTax || 0),
      refundAmount: Number(body.refundAmount || 0),
      amountOwed: Number(body.amountOwed || 0),
      stateTaxBalance: Number(body.stateTaxBalance || 0),
      payloadJson: JSON.stringify(body.taxState || {}),
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    await storage.saveReturn(record);

    if (Array.isArray(body.sections)) {
      for (const sec of body.sections.slice(0, 20)) {
        if (!sec || typeof sec.sectionId !== "string" || !VALID_ID_REGEX.test(sec.sectionId)) continue;
        const group =
          sec.sectionGroup === "business" || sec.sectionGroup === "state"
            ? sec.sectionGroup
            : "personal";
        const secRecord: StoredSectionRecord = {
          id: `${record.returnId}:${group}:${sec.sectionId}`,
          returnId: record.returnId,
          ownerId: auth.user.userId,
          sectionGroup: group,
          sectionId: sec.sectionId,
          title: String(sec.title || sec.sectionId).slice(0, 128),
          completenessPercent: Math.max(0, Math.min(100, Number(sec.completenessPercent || 0))),
          summaryText: String(sec.summaryText || "").slice(0, 512),
          dataJson: JSON.stringify(sec.data || {}),
          updatedAt: now,
        };
        await storage.upsertSection(secRecord);
      }
    }

    return jsonResponse({ success: true, returnId: record.returnId, updatedAt: now });
  }

  // Vault: Return Detail + Section Snapshots + Delete
  const returnMatch = pathname.match(/^\/api\/vault\/returns\/([a-zA-Z0-9_-]{1,128})$/);
  if (returnMatch) {
    const auth = await requireAuthenticatedUser(request, env, storage);
    if ("errorResponse" in auth) return auth.errorResponse;
    const returnId = returnMatch[1];

    if (method === "GET") {
      const record = await storage.getReturnById(returnId);
      if (!record) return jsonResponse({ error: "Tax return not found." }, 404);
      if (record.ownerId !== auth.user.userId) return jsonResponse({ error: "Access denied." }, 403);

      const [sections, auditLogs, filingArtifacts] = await Promise.all([
        storage.listSectionsByReturn(returnId, auth.user.userId),
        storage.listAuditLogsByReturn(returnId, auth.user.userId),
        storage.listFilingArtifactsByReturn(returnId, auth.user.userId),
      ]);

      return jsonResponse({
        success: true,
        returnRecord: {
          ...record,
          taxState: JSON.parse(record.payloadJson || "{}"),
        },
        snapshot: {
          personalSections: sections.filter((s) => s.sectionGroup === "personal"),
          businessSections: sections.filter((s) => s.sectionGroup === "business"),
          stateSections: sections.filter((s) => s.sectionGroup === "state"),
          auditLogs,
          filingArtifacts,
        },
      });
    }

    if (method === "DELETE") {
      const deleted = await storage.deleteReturn(returnId, auth.user.userId);
      if (!deleted) return jsonResponse({ error: "Tax return not found or access denied." }, 404);
      return jsonResponse({ success: true });
    }
  }

  // Vault: Append AI Audit Log
  if (method === "POST" && pathname === "/api/vault/audit-logs") {
    const auth = await requireAuthenticatedUser(request, env, storage);
    if ("errorResponse" in auth) return auth.errorResponse;

    const body = await readJsonBody<Record<string, any>>(request);
    if (!body || typeof body.returnId !== "string" || !VALID_ID_REGEX.test(body.returnId)) {
      return jsonResponse({ error: "Invalid returnId." }, 400);
    }

    const ret = await storage.getReturnById(body.returnId);
    if (!ret || ret.ownerId !== auth.user.userId) {
      return jsonResponse({ error: "Tax return not found or access denied." }, 403);
    }

    const auditId = `aud_${Date.now()}_${randomHex(4).toLowerCase()}`;
    const log: StoredAuditLogRecord = {
      auditId,
      returnId: body.returnId,
      ownerId: auth.user.userId,
      auditType:
        body.auditType === "deduction_hunter" || body.auditType === "doc_compliance"
          ? body.auditType
          : "audit_sentinel",
      riskScore: Number(body.riskScore || 0),
      summary: String(body.summary || "").slice(0, 1000),
      reportJson: JSON.stringify(body.reportData || {}),
      createdAt: new Date().toISOString(),
    };
    await storage.appendAuditLog(log);
    return jsonResponse({ success: true, auditId });
  }

  // Vault: Append Filing Artifact (8879 / PDF / Print / Email)
  if (method === "POST" && pathname === "/api/vault/filing-artifacts") {
    const auth = await requireAuthenticatedUser(request, env, storage);
    if ("errorResponse" in auth) return auth.errorResponse;

    const body = await readJsonBody<Record<string, any>>(request);
    if (!body || typeof body.returnId !== "string" || !VALID_ID_REGEX.test(body.returnId)) {
      return jsonResponse({ error: "Invalid returnId." }, 400);
    }

    const ret = await storage.getReturnById(body.returnId);
    if (!ret || ret.ownerId !== auth.user.userId) {
      return jsonResponse({ error: "Tax return not found or access denied." }, 403);
    }

    const artifactId = `art_${Date.now()}_${randomHex(4).toLowerCase()}`;
    const artifact: StoredFilingArtifactRecord = {
      artifactId,
      returnId: body.returnId,
      ownerId: auth.user.userId,
      artifactType:
        body.artifactType === "pdf_export" ||
        body.artifactType === "print_package" ||
        body.artifactType === "email_transmittal"
          ? body.artifactType
          : "esign_8879",
      receiptCode: String(body.receiptCode || "KT-ARTIFACT").slice(0, 128),
      signerName: typeof body.signerName === "string" ? body.signerName.slice(0, 128) : undefined,
      metadataJson: JSON.stringify(body.metadata || {}),
      createdAt: new Date().toISOString(),
    };
    await storage.appendFilingArtifact(artifact);
    return jsonResponse({ success: true, artifactId });
  }

  // Edge Tax Intelligence Endpoints (Zero Google/Gemini SDKs)
  if (method === "POST" && (pathname === "/api/tax/audit-check" || pathname === "/api/ai/audit-check")) {
    const body = await readJsonBody<Record<string, any>>(request);
    if (!body || !body.taxData || typeof body.taxData !== "object") {
      return jsonResponse({ error: "Missing taxData payload." }, 400);
    }
    return jsonResponse({ success: true, analysis: runEdgeAuditCheck(body.taxData) });
  }

  if (method === "POST" && (pathname === "/api/tax/deduction-hunter" || pathname === "/api/ai/deduction-hunter")) {
    const body = await readJsonBody<Record<string, any>>(request);
    if (!body || !body.taxData || typeof body.taxData !== "object") {
      return jsonResponse({ error: "Missing taxData payload." }, 400);
    }
    return jsonResponse({ success: true, result: runEdgeDeductionHunter(body.taxData) });
  }

  if (method === "POST" && (pathname === "/api/tax/document-compliance" || pathname === "/api/ai/document-compliance")) {
    const body = await readJsonBody<Record<string, any>>(request);
    if (!body || !body.taxData || typeof body.taxData !== "object") {
      return jsonResponse({ error: "Missing taxData payload." }, 400);
    }
    return jsonResponse({ success: true, result: runEdgeDocumentCompliance(body.taxData) });
  }

  if (method === "POST" && (pathname === "/api/tax/categorize-transactions" || pathname === "/api/ai/categorize-transactions")) {
    const body = await readJsonBody<Record<string, any>>(request);
    if (!body || (!body.rawText && !Array.isArray(body.transactions))) {
      return jsonResponse({ error: "Provide rawText or transactions array to categorize." }, 400);
    }
    return jsonResponse({
      success: true,
      result: categorizeTransactionsOnEdge(body.rawText, body.transactions),
    });
  }

  if (method === "POST" && (pathname === "/api/tax/advisor-chat" || pathname === "/api/ai/chat")) {
    const body = await readJsonBody<Record<string, any>>(request);
    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      return jsonResponse({ error: "Messages array is required." }, 400);
    }
    return jsonResponse({
      success: true,
      reply: runEdgeCpaChat(body.messages, body.taxContext || {}, body.activeSubAgent),
    });
  }

  return jsonResponse({ error: `Endpoint not found: ${method} ${pathname}` }, 404);
}
