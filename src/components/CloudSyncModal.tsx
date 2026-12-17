import React, { useState } from "react";
import {
  Cloud,
  CloudUpload,
  CloudCheck,
  Trash2,
  FolderOpen,
  PlusCircle,
  LogIn,
  LogOut,
  X,
  RefreshCw,
  Calendar,
  DollarSign,
  ShieldCheck,
  AlertCircle,
  Clock,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { TaxCalculationResult, TaxReturnState } from "../types/tax";
import { formatCurrency } from "../utils/taxCalculator";

interface CloudSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentState: TaxReturnState;
  calculation: TaxCalculationResult;
  onApplyLoadedState: (state: TaxReturnState) => void;
  onStartNewReturn: () => void;
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({
  isOpen,
  onClose,
  currentState,
  calculation,
  onApplyLoadedState,
  onStartNewReturn,
}) => {
  const {
    user,
    loading,
    isSaving,
    lastSaved,
    cloudReturns,
    orders,
    activeReturnId,
    sectionDbSnapshot,
    openAuthModal,
    signOutUser,
    saveCurrentReturn,
    loadReturnById,
    deleteReturnById,
    refreshCloudReturns,
  } = useAuth();

  const [saveStatus, setSaveStatus] = useState<"draft" | "in_review" | "ready_to_file" | "filed" | "archived">("draft");
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSave = async () => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    const id = await saveCurrentReturn(currentState, calculation, saveStatus);
    if (id) {
      setActionNotice("Saved return & synced all Personal, Business, and State section databases to Edge Vault!");
      setTimeout(() => setActionNotice(null), 4000);
    }
  };

  const handleLoad = async (returnId: string) => {
    const loaded = await loadReturnById(returnId);
    if (loaded) {
      onApplyLoadedState(loaded);
      setActionNotice("Loaded cloud return into workspace.");
      setTimeout(() => setActionNotice(null), 3000);
    }
  };

  const handleConfirmDelete = async (returnId: string) => {
    await deleteReturnById(returnId);
    setPendingDeleteId(null);
    setActionNotice("Removed return from Cloud.");
    setTimeout(() => setActionNotice(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 bg-linear-to-r from-emerald-800 to-teal-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 rounded-xl backdrop-blur-xs">
              <Cloud className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold flex items-center gap-2">
                Taxpayer Vault &amp; Account Sync
                <span className="text-[10px] uppercase font-mono tracking-widest bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 px-2 py-0.5 rounded-full">
                  Edge Vault Ready
                </span>
              </h2>
              <p className="text-xs text-emerald-200">
                Secure persistence for IRS Form 1040 returns &amp; Schedule C ledgers
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {actionNotice && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{actionNotice}</span>
            </div>
          )}

          {/* Authentication Banner */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
            {user ? (
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="w-10 h-10 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center text-sm shrink-0">
                  {(user.fullName || user.email || "U").charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    {user.fullName || "Taxpayer"}
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded-md">
                      Authenticated
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 font-mono">{user.email}</div>
                </div>
              </div>
            ) : (
              <div>
                <div className="text-sm font-bold text-slate-900">Taxpayer Sign In</div>
                <div className="text-xs text-slate-500">
                  Sign in or create an account to save and load your tax returns securely.
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              {user ? (
                <button
                  type="button"
                  onClick={signOutUser}
                  className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 text-slate-500" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openAuthModal("register")}
                    disabled={loading}
                    className="px-3 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
                  >
                    Create Account
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal("login")}
                    disabled={loading}
                    className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-2 shadow-xs cursor-pointer"
                  >
                    <LogIn className="w-4 h-4 text-emerald-400" />
                    <span>Sign In</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Current Workspace Save Box */}
          <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>Save Active Workspace to Cloud</span>
              </div>
              {lastSaved && (
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  <span>Last synced: {lastSaved.toLocaleTimeString()}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-700">
              <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
                <span className="text-slate-400 block text-[11px]">Taxpayer:</span>
                <span className="font-bold text-slate-900">
                  {currentState.taxpayer.firstName} {currentState.taxpayer.lastName || "(Draft)"}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
                <span className="text-slate-400 block text-[11px]">Tax Year:</span>
                <span className="font-bold text-slate-900">{currentState.taxYear}</span>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
                <span className="text-slate-400 block text-[11px]">Calculated Balance:</span>
                <span
                  className={`font-bold font-mono ${
                    calculation.refundAmount > 0
                      ? "text-emerald-700"
                      : calculation.amountOwed > 0
                      ? "text-amber-700"
                      : "text-slate-700"
                  }`}
                >
                  {calculation.refundAmount > 0
                    ? `Refund: ${formatCurrency(calculation.refundAmount)}`
                    : calculation.amountOwed > 0
                    ? `Due: ${formatCurrency(calculation.amountOwed)}`
                    : "$0.00"}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <label className="text-xs font-semibold text-slate-700">Status:</label>
                <select
                  value={saveStatus}
                  onChange={(e) => setSaveStatus(e.target.value as any)}
                  className="text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-medium text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option value="draft">Draft in Progress</option>
                  <option value="in_review">CPA / Client In Review</option>
                  <option value="ready_to_file">Ready for IRS E-Filing</option>
                  <option value="filed">Filed &amp; Signed</option>
                  <option value="archived">Archived Record</option>
                </select>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={onStartNewReturn}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Initialize a blank fresh return"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Start Fresh</span>
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60"
                >
                  <CloudUpload className="w-4 h-4" />
                  <span>{isSaving ? "Saving to Cloud..." : "Sync & Save Return"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Cloud Documents Directory */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <FolderOpen className="w-4 h-4 text-emerald-700" />
                <span>My Cloud Returns ({cloudReturns.length})</span>
              </div>
              <button
                type="button"
                onClick={refreshCloudReturns}
                className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer font-medium"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Refresh List</span>
              </button>
            </div>

            {!user ? (
              <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-xl space-y-2">
                <Cloud className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-xs text-slate-600 font-semibold">
                  Sign in above to view and synchronize your saved returns from Edge Vault.
                </p>
              </div>
            ) : cloudReturns.length === 0 ? (
              <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-xl space-y-2">
                <CloudCheck className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-xs text-slate-600 font-semibold">
                  No returns saved in your cloud account yet.
                </p>
                <p className="text-[11px] text-slate-400">
                  Click "Sync &amp; Save Return" above to persist your current work.
                </p>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-60 overflow-y-auto">
                {cloudReturns.map((ret) => {
                  const isActive = activeReturnId === ret.returnId;
                  const isRefund = ret.refundAmount > 0;
                  return (
                    <div
                      key={ret.returnId}
                      className={`p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors ${
                        isActive ? "bg-emerald-50/70" : ""
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm truncate">
                            {ret.clientName}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-semibold">
                            TY {ret.taxYear}
                          </span>
                          <span
                            className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-md ${
                              ret.status === "ready_to_file"
                                ? "bg-emerald-100 text-emerald-800"
                                : ret.status === "in_review"
                                ? "bg-indigo-100 text-indigo-800"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {ret.status.replace("_", " ")}
                          </span>
                          {isActive && (
                            <span className="text-[10px] bg-emerald-600 text-white font-bold px-1.5 py-0.2 rounded text-[10px]">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-3">
                          <span>
                            {isRefund
                              ? `Refund: ${formatCurrency(ret.refundAmount)}`
                              : ret.amountOwed > 0
                              ? `Due: ${formatCurrency(ret.amountOwed)}`
                              : "Balanced: $0"}
                          </span>
                          <span>•</span>
                          <span>Saved: {new Date(ret.updatedAt).toLocaleDateString()}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleLoad(ret.returnId)}
                          className="px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 bg-white hover:bg-emerald-50 border border-emerald-300 rounded-lg transition-colors cursor-pointer"
                        >
                          Load Return
                        </button>
                        {pendingDeleteId === ret.returnId ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleConfirmDelete(ret.returnId)}
                              className="px-2 py-1 text-[11px] font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-md cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(null)}
                              className="px-2 py-1 text-[11px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(ret.returnId)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete return from Firestore"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>
              Edge Vault Online • {orders.length} order(s) •{" "}
              {(sectionDbSnapshot?.personalSections.length || 0) +
                (sectionDbSnapshot?.businessSections.length || 0) +
                (sectionDbSnapshot?.stateSections.length || 0)}{" "}
              section DBs synced
            </span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
