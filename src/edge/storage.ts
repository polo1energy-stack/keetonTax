import {
  D1DatabaseLike,
  EdgeEnv,
  EdgeStorageAdapter,
  EdgeVaultData,
  KVNamespaceLike,
  StoredAuditLogRecord,
  StoredFilingArtifactRecord,
  StoredOrderRecord,
  StoredReturnRecord,
  StoredSectionRecord,
  StoredUserRecord,
} from "./types";

const EMPTY_VAULT = (): EdgeVaultData => ({
  users: {},
  usersByEmail: {},
  orders: {},
  returns: {},
  sections: {},
  auditLogs: {},
  filingArtifacts: {},
});

const globalMemoryVault: EdgeVaultData = EMPTY_VAULT();

export function createInMemoryStorage(
  initialData: EdgeVaultData = globalMemoryVault,
  onMutate?: (snapshot: EdgeVaultData) => Promise<void> | void,
  driverName: EdgeStorageAdapter["driverName"] = "edge-memory"
): EdgeStorageAdapter {
  const persist = async () => {
    if (onMutate) {
      await onMutate(initialData);
    }
  };

  return {
    driverName,
    async getUserByEmail(email) {
      const uid = initialData.usersByEmail[email.trim().toLowerCase()];
      return uid ? initialData.users[uid] || null : null;
    },
    async getUserById(userId) {
      return initialData.users[userId] || null;
    },
    async upsertUser(user) {
      initialData.users[user.userId] = user;
      initialData.usersByEmail[user.email.trim().toLowerCase()] = user.userId;
      await persist();
    },
    async listOrdersByOwner(ownerId) {
      return Object.values(initialData.orders)
        .filter((o) => o.ownerId === ownerId)
        .sort((a, b) => b.verifiedAt.localeCompare(a.verifiedAt));
    },
    async getOrderById(orderId) {
      return initialData.orders[orderId] || null;
    },
    async saveOrder(order) {
      initialData.orders[order.orderId] = order;
      await persist();
    },
    async listReturnsByOwner(ownerId) {
      return Object.values(initialData.returns)
        .filter((r) => r.ownerId === ownerId)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async getReturnById(returnId) {
      return initialData.returns[returnId] || null;
    },
    async saveReturn(record) {
      initialData.returns[record.returnId] = record;
      await persist();
    },
    async deleteReturn(returnId, ownerId) {
      const existing = initialData.returns[returnId];
      if (!existing || existing.ownerId !== ownerId) return false;
      delete initialData.returns[returnId];
      for (const [k, s] of Object.entries(initialData.sections)) {
        if (s.returnId === returnId && s.ownerId === ownerId) {
          delete initialData.sections[k];
        }
      }
      await persist();
      return true;
    },
    async upsertSection(section) {
      const key = `${section.returnId}:${section.sectionGroup}:${section.sectionId}`;
      initialData.sections[key] = section;
      await persist();
    },
    async listSectionsByReturn(returnId, ownerId) {
      return Object.values(initialData.sections).filter(
        (s) => s.returnId === returnId && s.ownerId === ownerId
      );
    },
    async appendAuditLog(log) {
      initialData.auditLogs[log.auditId] = log;
      await persist();
    },
    async listAuditLogsByReturn(returnId, ownerId) {
      return Object.values(initialData.auditLogs)
        .filter((a) => a.returnId === returnId && a.ownerId === ownerId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async appendFilingArtifact(artifact) {
      initialData.filingArtifacts[artifact.artifactId] = artifact;
      await persist();
    },
    async listFilingArtifactsByReturn(returnId, ownerId) {
      return Object.values(initialData.filingArtifacts)
        .filter((a) => a.returnId === returnId && a.ownerId === ownerId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
  };
}

function createD1Storage(db: D1DatabaseLike): EdgeStorageAdapter {
  let schemaReady = false;

  const ensureSchema = async () => {
    if (schemaReady) return;
    await db.batch([
      db.prepare(
        `CREATE TABLE IF NOT EXISTS users (
          user_id TEXT PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          full_name TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'taxpayer',
          password_salt TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          created_at TEXT NOT NULL,
          last_login_at TEXT NOT NULL
        )`
      ),
      db.prepare(
        `CREATE TABLE IF NOT EXISTS orders (
          order_id TEXT PRIMARY KEY,
          owner_id TEXT NOT NULL,
          return_id TEXT NOT NULL,
          plan_id TEXT NOT NULL,
          plan_name TEXT NOT NULL,
          amount_cents INTEGER NOT NULL,
          currency TEXT NOT NULL,
          payment_method TEXT NOT NULL,
          status TEXT NOT NULL,
          receipt_number TEXT NOT NULL,
          customer_email TEXT NOT NULL,
          customer_name TEXT NOT NULL,
          verified_at TEXT NOT NULL
        )`
      ),
      db.prepare(
        `CREATE TABLE IF NOT EXISTS tax_returns (
          return_id TEXT PRIMARY KEY,
          owner_id TEXT NOT NULL,
          tax_year INTEGER NOT NULL,
          client_name TEXT NOT NULL,
          filing_status TEXT NOT NULL,
          state_code TEXT NOT NULL,
          status TEXT NOT NULL,
          pipeline_stage TEXT NOT NULL,
          order_id TEXT,
          agi REAL NOT NULL,
          total_income REAL NOT NULL,
          schedule_c_net_profit REAL NOT NULL,
          total_tax REAL NOT NULL,
          refund_amount REAL NOT NULL,
          amount_owed REAL NOT NULL,
          state_tax_balance REAL NOT NULL,
          payload_json TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`
      ),
      db.prepare(
        `CREATE TABLE IF NOT EXISTS section_records (
          id TEXT PRIMARY KEY,
          return_id TEXT NOT NULL,
          owner_id TEXT NOT NULL,
          section_group TEXT NOT NULL,
          section_id TEXT NOT NULL,
          title TEXT NOT NULL,
          completeness_percent INTEGER NOT NULL,
          summary_text TEXT NOT NULL,
          data_json TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`
      ),
      db.prepare(
        `CREATE TABLE IF NOT EXISTS audit_logs (
          audit_id TEXT PRIMARY KEY,
          return_id TEXT NOT NULL,
          owner_id TEXT NOT NULL,
          audit_type TEXT NOT NULL,
          risk_score REAL NOT NULL,
          summary TEXT NOT NULL,
          report_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        )`
      ),
      db.prepare(
        `CREATE TABLE IF NOT EXISTS filing_artifacts (
          artifact_id TEXT PRIMARY KEY,
          return_id TEXT NOT NULL,
          owner_id TEXT NOT NULL,
          artifact_type TEXT NOT NULL,
          receipt_code TEXT NOT NULL,
          signer_name TEXT,
          metadata_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        )`
      ),
    ]);
    schemaReady = true;
  };

  const mapUser = (row: Record<string, unknown> | null): StoredUserRecord | null => {
    if (!row) return null;
    return {
      userId: String(row.user_id),
      email: String(row.email),
      fullName: String(row.full_name),
      role: (row.role === "cpa_admin" ? "cpa_admin" : "taxpayer"),
      passwordSalt: String(row.password_salt),
      passwordHash: String(row.password_hash),
      createdAt: String(row.created_at),
      lastLoginAt: String(row.last_login_at),
    };
  };

  const mapOrder = (row: Record<string, unknown>): StoredOrderRecord => ({
    orderId: String(row.order_id),
    ownerId: String(row.owner_id),
    returnId: String(row.return_id),
    planId: row.plan_id as StoredOrderRecord["planId"],
    planName: String(row.plan_name),
    amountCents: Number(row.amount_cents),
    currency: "USD",
    paymentMethod: String(row.payment_method),
    status: row.status as StoredOrderRecord["status"],
    receiptNumber: String(row.receipt_number),
    customerEmail: String(row.customer_email),
    customerName: String(row.customer_name),
    verifiedAt: String(row.verified_at),
  });

  const mapReturn = (row: Record<string, unknown>): StoredReturnRecord => ({
    returnId: String(row.return_id),
    ownerId: String(row.owner_id),
    taxYear: Number(row.tax_year),
    clientName: String(row.client_name),
    filingStatus: String(row.filing_status),
    stateCode: String(row.state_code),
    status: row.status as StoredReturnRecord["status"],
    pipelineStage: row.pipeline_stage as StoredReturnRecord["pipelineStage"],
    orderId: row.order_id ? String(row.order_id) : undefined,
    agi: Number(row.agi),
    totalIncome: Number(row.total_income),
    scheduleCNetProfit: Number(row.schedule_c_net_profit),
    totalTax: Number(row.total_tax),
    refundAmount: Number(row.refund_amount),
    amountOwed: Number(row.amount_owed),
    stateTaxBalance: Number(row.state_tax_balance),
    payloadJson: String(row.payload_json),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  });

  return {
    driverName: "cloudflare-d1",
    async init() {
      await ensureSchema();
    },
    async getUserByEmail(email) {
      await ensureSchema();
      const row = await db
        .prepare("SELECT * FROM users WHERE email = ? LIMIT 1")
        .bind(email.trim().toLowerCase())
        .first();
      return mapUser(row);
    },
    async getUserById(userId) {
      await ensureSchema();
      const row = await db
        .prepare("SELECT * FROM users WHERE user_id = ? LIMIT 1")
        .bind(userId)
        .first();
      return mapUser(row);
    },
    async upsertUser(user) {
      await ensureSchema();
      await db
        .prepare(
          `INSERT INTO users (user_id, email, full_name, role, password_salt, password_hash, created_at, last_login_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id) DO UPDATE SET
             full_name = excluded.full_name,
             last_login_at = excluded.last_login_at`
        )
        .bind(
          user.userId,
          user.email.trim().toLowerCase(),
          user.fullName,
          user.role,
          user.passwordSalt,
          user.passwordHash,
          user.createdAt,
          user.lastLoginAt
        )
        .run();
    },
    async listOrdersByOwner(ownerId) {
      await ensureSchema();
      const res = await db
        .prepare("SELECT * FROM orders WHERE owner_id = ? ORDER BY verified_at DESC LIMIT 100")
        .bind(ownerId)
        .all();
      return (res.results || []).map(mapOrder);
    },
    async getOrderById(orderId) {
      await ensureSchema();
      const row = await db
        .prepare("SELECT * FROM orders WHERE order_id = ? LIMIT 1")
        .bind(orderId)
        .first();
      return row ? mapOrder(row) : null;
    },
    async saveOrder(order) {
      await ensureSchema();
      await db
        .prepare(
          `INSERT INTO orders (order_id, owner_id, return_id, plan_id, plan_name, amount_cents, currency, payment_method, status, receipt_number, customer_email, customer_name, verified_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(order_id) DO UPDATE SET status = excluded.status`
        )
        .bind(
          order.orderId,
          order.ownerId,
          order.returnId,
          order.planId,
          order.planName,
          order.amountCents,
          order.currency,
          order.paymentMethod,
          order.status,
          order.receiptNumber,
          order.customerEmail,
          order.customerName,
          order.verifiedAt
        )
        .run();
    },
    async listReturnsByOwner(ownerId) {
      await ensureSchema();
      const res = await db
        .prepare("SELECT * FROM tax_returns WHERE owner_id = ? ORDER BY updated_at DESC LIMIT 100")
        .bind(ownerId)
        .all();
      return (res.results || []).map(mapReturn);
    },
    async getReturnById(returnId) {
      await ensureSchema();
      const row = await db
        .prepare("SELECT * FROM tax_returns WHERE return_id = ? LIMIT 1")
        .bind(returnId)
        .first();
      return row ? mapReturn(row) : null;
    },
    async saveReturn(record) {
      await ensureSchema();
      await db
        .prepare(
          `INSERT INTO tax_returns (
             return_id, owner_id, tax_year, client_name, filing_status, state_code,
             status, pipeline_stage, order_id, agi, total_income, schedule_c_net_profit,
             total_tax, refund_amount, amount_owed, state_tax_balance, payload_json, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(return_id) DO UPDATE SET
             tax_year = excluded.tax_year,
             client_name = excluded.client_name,
             filing_status = excluded.filing_status,
             state_code = excluded.state_code,
             status = excluded.status,
             pipeline_stage = excluded.pipeline_stage,
             order_id = COALESCE(excluded.order_id, tax_returns.order_id),
             agi = excluded.agi,
             total_income = excluded.total_income,
             schedule_c_net_profit = excluded.schedule_c_net_profit,
             total_tax = excluded.total_tax,
             refund_amount = excluded.refund_amount,
             amount_owed = excluded.amount_owed,
             state_tax_balance = excluded.state_tax_balance,
             payload_json = excluded.payload_json,
             updated_at = excluded.updated_at`
        )
        .bind(
          record.returnId,
          record.ownerId,
          record.taxYear,
          record.clientName,
          record.filingStatus,
          record.stateCode,
          record.status,
          record.pipelineStage,
          record.orderId || null,
          record.agi,
          record.totalIncome,
          record.scheduleCNetProfit,
          record.totalTax,
          record.refundAmount,
          record.amountOwed,
          record.stateTaxBalance,
          record.payloadJson,
          record.createdAt,
          record.updatedAt
        )
        .run();
    },
    async deleteReturn(returnId, ownerId) {
      await ensureSchema();
      const existing = await db
        .prepare("SELECT owner_id FROM tax_returns WHERE return_id = ? LIMIT 1")
        .bind(returnId)
        .first();
      if (!existing || String(existing.owner_id) !== ownerId) return false;
      await db.batch([
        db.prepare("DELETE FROM section_records WHERE return_id = ? AND owner_id = ?").bind(returnId, ownerId),
        db.prepare("DELETE FROM tax_returns WHERE return_id = ? AND owner_id = ?").bind(returnId, ownerId),
      ]);
      return true;
    },
    async upsertSection(section) {
      await ensureSchema();
      await db
        .prepare(
          `INSERT INTO section_records (id, return_id, owner_id, section_group, section_id, title, completeness_percent, summary_text, data_json, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             title = excluded.title,
             completeness_percent = excluded.completeness_percent,
             summary_text = excluded.summary_text,
             data_json = excluded.data_json,
             updated_at = excluded.updated_at`
        )
        .bind(
          section.id,
          section.returnId,
          section.ownerId,
          section.sectionGroup,
          section.sectionId,
          section.title,
          section.completenessPercent,
          section.summaryText,
          section.dataJson,
          section.updatedAt
        )
        .run();
    },
    async listSectionsByReturn(returnId, ownerId) {
      await ensureSchema();
      const res = await db
        .prepare("SELECT * FROM section_records WHERE return_id = ? AND owner_id = ?")
        .bind(returnId, ownerId)
        .all();
      return (res.results || []).map((row) => ({
        id: String(row.id),
        returnId: String(row.return_id),
        ownerId: String(row.owner_id),
        sectionGroup: row.section_group as StoredSectionRecord["sectionGroup"],
        sectionId: String(row.section_id),
        title: String(row.title),
        completenessPercent: Number(row.completeness_percent),
        summaryText: String(row.summary_text),
        dataJson: String(row.data_json),
        updatedAt: String(row.updated_at),
      }));
    },
    async appendAuditLog(log) {
      await ensureSchema();
      await db
        .prepare(
          `INSERT INTO audit_logs (audit_id, return_id, owner_id, audit_type, risk_score, summary, report_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          log.auditId,
          log.returnId,
          log.ownerId,
          log.auditType,
          log.riskScore,
          log.summary,
          log.reportJson,
          log.createdAt
        )
        .run();
    },
    async listAuditLogsByReturn(returnId, ownerId) {
      await ensureSchema();
      const res = await db
        .prepare("SELECT * FROM audit_logs WHERE return_id = ? AND owner_id = ? ORDER BY created_at DESC LIMIT 50")
        .bind(returnId, ownerId)
        .all();
      return (res.results || []).map((row) => ({
        auditId: String(row.audit_id),
        returnId: String(row.return_id),
        ownerId: String(row.owner_id),
        auditType: row.audit_type as StoredAuditLogRecord["auditType"],
        riskScore: Number(row.risk_score),
        summary: String(row.summary),
        reportJson: String(row.report_json),
        createdAt: String(row.created_at),
      }));
    },
    async appendFilingArtifact(artifact) {
      await ensureSchema();
      await db
        .prepare(
          `INSERT INTO filing_artifacts (artifact_id, return_id, owner_id, artifact_type, receipt_code, signer_name, metadata_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          artifact.artifactId,
          artifact.returnId,
          artifact.ownerId,
          artifact.artifactType,
          artifact.receiptCode,
          artifact.signerName || null,
          artifact.metadataJson,
          artifact.createdAt
        )
        .run();
    },
    async listFilingArtifactsByReturn(returnId, ownerId) {
      await ensureSchema();
      const res = await db
        .prepare("SELECT * FROM filing_artifacts WHERE return_id = ? AND owner_id = ? ORDER BY created_at DESC LIMIT 50")
        .bind(returnId, ownerId)
        .all();
      return (res.results || []).map((row) => ({
        artifactId: String(row.artifact_id),
        returnId: String(row.return_id),
        ownerId: String(row.owner_id),
        artifactType: row.artifact_type as StoredFilingArtifactRecord["artifactType"],
        receiptCode: String(row.receipt_code),
        signerName: row.signer_name ? String(row.signer_name) : undefined,
        metadataJson: String(row.metadata_json),
        createdAt: String(row.created_at),
      }));
    },
  };
}

function createKVStorage(kv: KVNamespaceLike): EdgeStorageAdapter {
  const getJson = async <T>(key: string, fallback: T): Promise<T> => {
    const raw = await kv.get(key, "json");
    return (raw as T) ?? fallback;
  };

  return {
    driverName: "cloudflare-kv",
    async getUserByEmail(email) {
      const uid = await kv.get(`email:${email.trim().toLowerCase()}`, "text");
      if (!uid) return null;
      return getJson<StoredUserRecord | null>(`user:${uid}`, null);
    },
    async getUserById(userId) {
      return getJson<StoredUserRecord | null>(`user:${userId}`, null);
    },
    async upsertUser(user) {
      await kv.put(`user:${user.userId}`, JSON.stringify(user));
      await kv.put(`email:${user.email.trim().toLowerCase()}`, user.userId);
    },
    async listOrdersByOwner(ownerId) {
      const list = await getJson<StoredOrderRecord[]>(`owner_orders:${ownerId}`, []);
      return list.sort((a, b) => b.verifiedAt.localeCompare(a.verifiedAt));
    },
    async getOrderById(orderId) {
      return getJson<StoredOrderRecord | null>(`order:${orderId}`, null);
    },
    async saveOrder(order) {
      await kv.put(`order:${order.orderId}`, JSON.stringify(order));
      const existing = await getJson<StoredOrderRecord[]>(`owner_orders:${order.ownerId}`, []);
      const filtered = existing.filter((o) => o.orderId !== order.orderId);
      filtered.unshift(order);
      await kv.put(`owner_orders:${order.ownerId}`, JSON.stringify(filtered.slice(0, 100)));
    },
    async listReturnsByOwner(ownerId) {
      const list = await getJson<StoredReturnRecord[]>(`owner_returns:${ownerId}`, []);
      return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async getReturnById(returnId) {
      return getJson<StoredReturnRecord | null>(`return:${returnId}`, null);
    },
    async saveReturn(record) {
      await kv.put(`return:${record.returnId}`, JSON.stringify(record));
      const existing = await getJson<StoredReturnRecord[]>(`owner_returns:${record.ownerId}`, []);
      const filtered = existing.filter((r) => r.returnId !== record.returnId);
      filtered.unshift(record);
      await kv.put(`owner_returns:${record.ownerId}`, JSON.stringify(filtered.slice(0, 100)));
    },
    async deleteReturn(returnId, ownerId) {
      const existing = await getJson<StoredReturnRecord | null>(`return:${returnId}`, null);
      if (!existing || existing.ownerId !== ownerId) return false;
      await kv.delete(`return:${returnId}`);
      await kv.delete(`sections:${returnId}`);
      const list = await getJson<StoredReturnRecord[]>(`owner_returns:${ownerId}`, []);
      await kv.put(
        `owner_returns:${ownerId}`,
        JSON.stringify(list.filter((r) => r.returnId !== returnId))
      );
      return true;
    },
    async upsertSection(section) {
      const current = await getJson<StoredSectionRecord[]>(`sections:${section.returnId}`, []);
      const filtered = current.filter(
        (s) => !(s.sectionGroup === section.sectionGroup && s.sectionId === section.sectionId)
      );
      filtered.push(section);
      await kv.put(`sections:${section.returnId}`, JSON.stringify(filtered));
    },
    async listSectionsByReturn(returnId, ownerId) {
      const current = await getJson<StoredSectionRecord[]>(`sections:${returnId}`, []);
      return current.filter((s) => s.ownerId === ownerId);
    },
    async appendAuditLog(log) {
      const current = await getJson<StoredAuditLogRecord[]>(`audits:${log.returnId}`, []);
      current.unshift(log);
      await kv.put(`audits:${log.returnId}`, JSON.stringify(current.slice(0, 50)));
    },
    async listAuditLogsByReturn(returnId, ownerId) {
      const current = await getJson<StoredAuditLogRecord[]>(`audits:${returnId}`, []);
      return current.filter((a) => a.ownerId === ownerId);
    },
    async appendFilingArtifact(artifact) {
      const current = await getJson<StoredFilingArtifactRecord[]>(`artifacts:${artifact.returnId}`, []);
      current.unshift(artifact);
      await kv.put(`artifacts:${artifact.returnId}`, JSON.stringify(current.slice(0, 50)));
    },
    async listFilingArtifactsByReturn(returnId, ownerId) {
      const current = await getJson<StoredFilingArtifactRecord[]>(`artifacts:${returnId}`, []);
      return current.filter((a) => a.ownerId === ownerId);
    },
  };
}

export function resolveEdgeStorage(
  env: EdgeEnv,
  customStorage?: EdgeStorageAdapter
): EdgeStorageAdapter {
  if (env.DB) return createD1Storage(env.DB);
  if (env.TAXFLOW_KV) return createKVStorage(env.TAXFLOW_KV);
  if (customStorage) return customStorage;
  return createInMemoryStorage();
}
