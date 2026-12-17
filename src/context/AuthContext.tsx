import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import {
  AuthUserProfile,
  CloudTaxReturnSummary,
  PaymentOrderSummary,
  PipelineStage,
  ReturnDatabasesSnapshot,
  ReturnStatus,
  apiAppendAuditLog,
  apiAppendFilingArtifact,
  apiDeleteReturn,
  apiFetchReturnDetail,
  apiListVaultData,
  apiLoginUser,
  apiLogoutUser,
  apiRegisterUser,
  apiSaveTaxReturn,
} from "../services/vaultApi";
import { TaxCalculationResult, TaxReturnState } from "../types/tax";

interface AuthContextType {
  user: AuthUserProfile | null;
  authToken: string | null;
  loading: boolean;
  isSaving: boolean;
  lastSaved: Date | null;
  cloudReturns: CloudTaxReturnSummary[];
  orders: PaymentOrderSummary[];
  activeReturnId: string | null;
  activeReturnMeta: CloudTaxReturnSummary | null;
  activeOrder: PaymentOrderSummary | null;
  sectionDbSnapshot: ReturnDatabasesSnapshot | null;
  statusMessage: string | null;
  authModalOpen: boolean;
  authModalMode: "login" | "register";
  openAuthModal: (mode?: "login" | "register") => void;
  closeAuthModal: () => void;
  loginWithEmail: (email: string, password: string) => Promise<AuthUserProfile>;
  registerWithEmail: (fullName: string, email: string, password: string) => Promise<AuthUserProfile>;
  signOutUser: () => Promise<void>;
  saveCurrentReturn: (
    taxState: TaxReturnState,
    calc: TaxCalculationResult,
    status?: ReturnStatus,
    pipelineStage?: PipelineStage
  ) => Promise<string | null>;
  loadReturnById: (returnId: string) => Promise<TaxReturnState | null>;
  deleteReturnById: (returnId: string) => Promise<void>;
  recordPaidOrder: (
    order: {
      orderId: string;
      returnId: string;
      planId: "personal_essential" | "business_pro" | "dual_state_suite";
      planName: string;
      amountCents: number;
      currency: "USD";
      paymentMethod: string;
      receiptNumber: string;
    },
    taxState: TaxReturnState,
    calc: TaxCalculationResult
  ) => Promise<boolean>;
  logAuditReport: (
    auditType: "audit_sentinel" | "deduction_hunter" | "doc_compliance",
    riskScore: number,
    summary: string,
    reportData: Record<string, unknown>,
    taxState?: TaxReturnState,
    calc?: TaxCalculationResult
  ) => Promise<string | null>;
  logFilingArtifact: (
    artifactType: "esign_8879" | "pdf_export" | "print_package" | "email_transmittal",
    receiptCode: string,
    signerName: string | undefined,
    metadata: Record<string, unknown>,
    taxState?: TaxReturnState,
    calc?: TaxCalculationResult
  ) => Promise<string | null>;
  setActiveReturnId: (id: string | null) => void;
  refreshCloudReturns: () => Promise<void>;
  refreshSectionDatabases: (targetReturnId?: string) => Promise<void>;
  clearStatusMessage: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUserProfile | null>(null);
  // Bearer token is stored strictly in React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [cloudReturns, setCloudReturns] = useState<CloudTaxReturnSummary[]>([]);
  const [orders, setOrders] = useState<PaymentOrderSummary[]>([]);
  const [activeReturnId, setActiveReturnId] = useState<string | null>(null);
  const [sectionDbSnapshot, setSectionDbSnapshot] = useState<ReturnDatabasesSnapshot | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">("login");

  const showStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  const clearStatusMessage = () => setStatusMessage(null);

  const openAuthModal = (mode: "login" | "register" = "login") => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => setAuthModalOpen(false);

  const refreshSectionDatabases = useCallback(
    async (targetReturnId?: string, overrideToken?: string | null) => {
      const token = overrideToken ?? authToken;
      const rid = targetReturnId || activeReturnId;
      if (!token || !rid) {
        setSectionDbSnapshot(null);
        return;
      }
      try {
        const detail = await apiFetchReturnDetail(token, rid);
        setSectionDbSnapshot(detail ? detail.snapshot : null);
      } catch (err) {
        console.error("Failed to fetch section databases snapshot:", err);
      }
    },
    [authToken, activeReturnId]
  );

  const refreshCloudReturns = useCallback(
    async (overrideToken?: string | null, overrideUser?: AuthUserProfile | null) => {
      const token = overrideToken ?? authToken;
      const activeUser = overrideUser ?? user;
      if (!token || !activeUser) {
        setCloudReturns([]);
        setOrders([]);
        return;
      }
      try {
        const { returns, orders: orderList } = await apiListVaultData(token, activeUser.userId);
        setCloudReturns(returns);
        setOrders(orderList);
      } catch (err) {
        console.error("Failed to refresh user cloud returns/orders:", err);
      }
    },
    [authToken, user]
  );

  useEffect(() => {
    if (user && authToken && activeReturnId) {
      refreshSectionDatabases(activeReturnId);
    }
  }, [user, authToken, activeReturnId, refreshSectionDatabases]);

  const loginWithEmail = async (email: string, password: string): Promise<AuthUserProfile> => {
    setLoading(true);
    try {
      const { token, user: loggedInUser } = await apiLoginUser(email, password);
      setAuthToken(token);
      setUser(loggedInUser);
      await refreshCloudReturns(token, loggedInUser);
      setAuthModalOpen(false);
      showStatus(`Signed in as ${loggedInUser.fullName} (${loggedInUser.email}).`);
      return loggedInUser;
    } finally {
      setLoading(false);
    }
  };

  const registerWithEmail = async (
    fullName: string,
    email: string,
    password: string
  ): Promise<AuthUserProfile> => {
    setLoading(true);
    try {
      const { token, user: createdUser } = await apiRegisterUser(fullName, email, password);
      setAuthToken(token);
      setUser(createdUser);
      await refreshCloudReturns(token, createdUser);
      setAuthModalOpen(false);
      showStatus(`Account created! Welcome to THE KEETON TAXFLOW, ${createdUser.fullName}.`);
      return createdUser;
    } finally {
      setLoading(false);
    }
  };

  const signOutUser = async () => {
    await apiLogoutUser(authToken);
    setAuthToken(null);
    setUser(null);
    setCloudReturns([]);
    setOrders([]);
    setActiveReturnId(null);
    setSectionDbSnapshot(null);
    showStatus("Signed out securely. Local workspace preserved.");
  };

  const saveCurrentReturn = async (
    taxState: TaxReturnState,
    calc: TaxCalculationResult,
    status: ReturnStatus = "draft",
    pipelineStage: PipelineStage = "personal"
  ): Promise<string | null> => {
    if (!user || !authToken) {
      openAuthModal("login");
      showStatus("Sign in or create an account to save your tax return and section databases.");
      return null;
    }

    try {
      setIsSaving(true);
      const returnId = activeReturnId || `ret_${taxState.taxYear}_${Date.now()}`;
      await apiSaveTaxReturn(authToken, returnId, taxState, calc, {
        status,
        pipelineStage,
      });
      setActiveReturnId(returnId);
      setLastSaved(new Date());
      await Promise.all([refreshCloudReturns(), refreshSectionDatabases(returnId)]);
      showStatus(`Synced TY ${taxState.taxYear} return & all 7 section databases to Vault.`);
      return returnId;
    } catch (err) {
      console.error("Vault save failed:", err);
      showStatus("Vault save encountered an issue. Please verify your sign-in and retry.");
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const recordPaidOrder = async (
    order: {
      orderId: string;
      returnId: string;
      planId: "personal_essential" | "business_pro" | "dual_state_suite";
      planName: string;
      amountCents: number;
      currency: "USD";
      paymentMethod: string;
      receiptNumber: string;
    },
    taxState: TaxReturnState,
    calc: TaxCalculationResult
  ): Promise<boolean> => {
    if (!user || !authToken) {
      openAuthModal("login");
      showStatus("Sign in or create an account before completing checkout.");
      return false;
    }
    try {
      setIsSaving(true);
      await apiSaveTaxReturn(authToken, order.returnId, taxState, calc, {
        status: "draft",
        pipelineStage: "checkout",
        orderId: order.orderId,
      });
      setActiveReturnId(order.returnId);
      setLastSaved(new Date());
      await Promise.all([refreshCloudReturns(), refreshSectionDatabases(order.returnId)]);
      showStatus(`Payment confirmed (${order.receiptNumber})! Full filing pipeline unlocked.`);
      return true;
    } catch (err) {
      console.error("Failed to link paid order to return:", err);
      showStatus("Failed to link payment receipt to your tax return.");
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const logAuditReport = async (
    auditType: "audit_sentinel" | "deduction_hunter" | "doc_compliance",
    riskScore: number,
    summary: string,
    reportData: Record<string, unknown>,
    taxState?: TaxReturnState,
    calc?: TaxCalculationResult
  ): Promise<string | null> => {
    if (!user || !authToken) return null;
    try {
      let rid = activeReturnId;
      if (!rid && taxState && calc) {
        rid = `ret_${taxState.taxYear}_${Date.now()}`;
        await apiSaveTaxReturn(authToken, rid, taxState, calc, {
          status: "in_review",
          pipelineStage: "ai_audit",
        });
        setActiveReturnId(rid);
      }
      if (!rid) return null;
      const auditId = await apiAppendAuditLog(authToken, rid, auditType, riskScore, summary, reportData);
      await refreshSectionDatabases(rid);
      return auditId;
    } catch (err) {
      console.error("Failed to save audit log:", err);
      return null;
    }
  };

  const logFilingArtifact = async (
    artifactType: "esign_8879" | "pdf_export" | "print_package" | "email_transmittal",
    receiptCode: string,
    signerName: string | undefined,
    metadata: Record<string, unknown>,
    taxState?: TaxReturnState,
    calc?: TaxCalculationResult
  ): Promise<string | null> => {
    if (!user || !authToken) return null;
    try {
      let rid = activeReturnId;
      if (!rid && taxState && calc) {
        rid = `ret_${taxState.taxYear}_${Date.now()}`;
        await apiSaveTaxReturn(authToken, rid, taxState, calc, {
          status: "ready_to_file",
          pipelineStage: "filed_pdf",
        });
        setActiveReturnId(rid);
      }
      if (!rid) return null;
      const artifactId = await apiAppendFilingArtifact(
        authToken,
        rid,
        artifactType,
        receiptCode,
        signerName,
        metadata
      );
      await refreshSectionDatabases(rid);
      return artifactId;
    } catch (err) {
      console.error("Failed to save filing artifact:", err);
      return null;
    }
  };

  const loadReturnById = async (returnId: string): Promise<TaxReturnState | null> => {
    if (!authToken) {
      openAuthModal("login");
      return null;
    }
    try {
      setLoading(true);
      const res = await apiFetchReturnDetail(authToken, returnId);
      if (res) {
        setActiveReturnId(returnId);
        setSectionDbSnapshot(res.snapshot);
        showStatus(`Loaded cloud return for ${res.clientName} (TY ${res.taxYear}).`);
        return res.state;
      } else {
        showStatus("Could not find the requested return document.");
        return null;
      }
    } catch (err) {
      console.error("Failed to load return:", err);
      showStatus("Error loading return from Edge Vault.");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const deleteReturnById = async (returnId: string) => {
    if (!authToken) return;
    try {
      await apiDeleteReturn(authToken, returnId);
      if (activeReturnId === returnId) {
        setActiveReturnId(null);
        setSectionDbSnapshot(null);
      }
      await refreshCloudReturns();
      showStatus("Return removed from Edge Vault.");
    } catch (err) {
      console.error("Delete failed:", err);
      showStatus("Failed to delete vault document.");
    }
  };

  const activeReturnMeta = cloudReturns.find((r) => r.returnId === activeReturnId) || null;
  const activeOrder =
    orders.find((o) => o.returnId === activeReturnId && o.status === "paid") ||
    orders.find((o) => o.status === "paid") ||
    null;

  return (
    <AuthContext.Provider
      value={{
        user,
        authToken,
        loading,
        isSaving,
        lastSaved,
        cloudReturns,
        orders,
        activeReturnId,
        activeReturnMeta,
        activeOrder,
        sectionDbSnapshot,
        statusMessage,
        authModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        loginWithEmail,
        registerWithEmail,
        signOutUser,
        saveCurrentReturn,
        loadReturnById,
        deleteReturnById,
        recordPaidOrder,
        logAuditReport,
        logFilingArtifact,
        setActiveReturnId,
        refreshCloudReturns,
        refreshSectionDatabases,
        clearStatusMessage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
