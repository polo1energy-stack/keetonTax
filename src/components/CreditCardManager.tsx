import React, { useState } from "react";
import {
  CreditCard,
  Plus,
  Trash2,
  Edit2,
  Sparkles,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  FileText,
  DollarSign,
  TrendingDown,
  Upload,
  Percent,
  Receipt,
  Layers,
  ArrowUpDown,
} from "lucide-react";
import {
  BusinessInfo,
  CreditCardAccount,
  CreditCardTransaction,
  ScheduleCCategory,
} from "../types/tax";
import {
  formatCurrency,
  SCHEDULE_C_LINE_METADATA,
} from "../utils/taxCalculator";

interface CreditCardManagerProps {
  business: BusinessInfo;
  onChange: (updated: BusinessInfo) => void;
  marginalRate: number;
  onNextStep: () => void;
}

export const CreditCardManager: React.FC<CreditCardManagerProps> = ({
  business,
  onChange,
  marginalRate,
  onNextStep,
}) => {
  const [activeTab, setActiveTab] = useState<"transactions" | "cards" | "ai_parser">("transactions");
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [cardFilter, setCardFilter] = useState<string>("all");
  
  // New Transaction Form State
  const [isAddingTx, setIsAddingTx] = useState(false);
  const [newTx, setNewTx] = useState<Partial<CreditCardTransaction>>({
    date: new Date().toISOString().split("T")[0],
    description: "",
    amount: 0,
    cardLast4: business.creditCards[0]?.cardLast4 || "4092",
    category: "software_subscriptions",
    scheduleCLine: "Line 27a",
    businessPercent: 100,
    taxNotes: "",
    receiptAttached: true,
    isDeductible: true,
  });

  // New Card Form State
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [newCard, setNewCard] = useState<Partial<CreditCardAccount>>({
    cardName: "",
    cardLast4: "",
    cardType: "business",
    issuer: "Chase",
    currentBalance: 0,
  });

  // AI Statement Parser State
  const [rawStatementText, setRawStatementText] = useState("");
  const [isAiParsing, setIsAiParsing] = useState(false);
  const [aiParseError, setAiParseError] = useState<string | null>(null);
  const [aiSuccessMessage, setAiSuccessMessage] = useState<string | null>(null);

  // Total Calculations
  const transactions = business.creditCardTransactions || [];
  const cards = business.creditCards || [];

  const totalGrossSpend = transactions.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  const totalDeductible = transactions.reduce((acc, t) => {
    if (!t.isDeductible || t.category === "non_deductible") return acc;
    const meta = SCHEDULE_C_LINE_METADATA[t.category];
    const ratio = meta ? meta.deductibleRatio : 1.0;
    return acc + Number(t.amount || 0) * ((Number(t.businessPercent) || 0) / 100) * ratio;
  }, 0);

  // Estimated tax savings (SE Tax ~15.3% + Marginal income tax rate e.g. 22-24%)
  const estimatedTaxSavingsRate = (marginalRate || 0.22) + 0.153;
  const estimatedTaxSavingsDollars = Math.round(totalDeductible * estimatedTaxSavingsRate);

  // Add Card
  const handleSaveCard = () => {
    if (!newCard.cardName || !newCard.cardLast4) return;
    const card: CreditCardAccount = {
      id: `cc-${Date.now()}`,
      cardName: newCard.cardName,
      cardLast4: newCard.cardLast4.slice(-4),
      cardType: newCard.cardType || "business",
      issuer: newCard.issuer || "Other",
      currentBalance: Number(newCard.currentBalance) || 0,
    };
    onChange({
      ...business,
      creditCards: [...cards, card],
    });
    setNewCard({
      cardName: "",
      cardLast4: "",
      cardType: "business",
      issuer: "Chase",
      currentBalance: 0,
    });
    setIsAddingCard(false);
  };

  const handleDeleteCard = (id: string) => {
    onChange({
      ...business,
      creditCards: cards.filter((c) => c.id !== id),
    });
  };

  // Add Transaction
  const handleSaveTransaction = () => {
    if (!newTx.description || !newTx.amount) return;
    const cat = (newTx.category as ScheduleCCategory) || "other_expenses";
    const meta = SCHEDULE_C_LINE_METADATA[cat] || {
      line: "Line 27a",
      label: "Other expenses",
      deductibleRatio: 1.0,
    };

    const bPercent = Number(newTx.businessPercent ?? 100);
    const isDed = cat !== "non_deductible" && bPercent > 0;
    const dedAmt = Number(newTx.amount || 0) * (bPercent / 100) * meta.deductibleRatio;

    const tx: CreditCardTransaction = {
      id: `tx-${Date.now()}`,
      date: newTx.date || new Date().toISOString().split("T")[0],
      description: newTx.description,
      amount: Number(newTx.amount),
      cardLast4: newTx.cardLast4 || "0000",
      category: cat,
      scheduleCLine: meta.line,
      businessPercent: bPercent,
      deductibleAmount: dedAmt,
      taxNotes: newTx.taxNotes || "",
      receiptAttached: Boolean(newTx.receiptAttached),
      isDeductible: isDed,
    };

    onChange({
      ...business,
      creditCardTransactions: [tx, ...transactions],
    });

    setNewTx({
      date: new Date().toISOString().split("T")[0],
      description: "",
      amount: 0,
      cardLast4: cards[0]?.cardLast4 || "4092",
      category: "software_subscriptions",
      scheduleCLine: "Line 27a",
      businessPercent: 100,
      taxNotes: "",
      receiptAttached: true,
      isDeductible: true,
    });
    setIsAddingTx(false);
  };

  const handleDeleteTransaction = (id: string) => {
    onChange({
      ...business,
      creditCardTransactions: transactions.filter((t) => t.id !== id),
    });
  };

  const handleUpdateTransaction = (
    id: string,
    field: keyof CreditCardTransaction,
    value: any
  ) => {
    const updated = transactions.map((t) => {
      if (t.id === id) {
        const temp = { ...t, [field]: value };
        const meta = SCHEDULE_C_LINE_METADATA[temp.category] || {
          line: "Line 27a",
          deductibleRatio: 1.0,
        };
        temp.scheduleCLine = meta.line;
        const bPercent = Number(temp.businessPercent || 0);
        temp.isDeductible = temp.category !== "non_deductible" && bPercent > 0;
        temp.deductibleAmount =
          Number(temp.amount || 0) * (bPercent / 100) * meta.deductibleRatio;
        return temp;
      }
      return t;
    });
    onChange({ ...business, creditCardTransactions: updated });
  };

  // AI Statement Categorization API Call
  const handleRunAiStatementParser = async () => {
    if (!rawStatementText.trim()) return;
    setIsAiParsing(true);
    setAiParseError(null);
    setAiSuccessMessage(null);

    try {
      const response = await fetch("/api/ai/categorize-transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: rawStatementText }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to parse statement.");
      }

      const parsedItems = data.result?.categorizedTransactions || [];
      if (parsedItems.length === 0) {
        setAiParseError("No valid transactions found in statement text.");
        return;
      }

      const newTxs: CreditCardTransaction[] = parsedItems.map(
        (item: any, idx: number) => {
          const cat = (item.scheduleCCategory as ScheduleCCategory) || "other_expenses";
          const meta = SCHEDULE_C_LINE_METADATA[cat] || {
            line: item.scheduleCLine || "Line 27a",
            deductibleRatio: 1.0,
          };
          const bPercent = Number(item.businessPercent ?? 100);
          const amt = Number(item.amount || 0);
          const dedAmt = amt * (bPercent / 100) * meta.deductibleRatio;

          return {
            id: `ai-tx-${Date.now()}-${idx}`,
            date: item.date || new Date().toISOString().split("T")[0],
            description: item.description || "Credit Card Expense",
            amount: amt,
            cardLast4: item.cardLast4 || cards[0]?.cardLast4 || "4092",
            category: cat,
            scheduleCLine: meta.line,
            businessPercent: bPercent,
            deductibleAmount: dedAmt,
            taxNotes: item.taxNotes || "AI auto-categorized for Schedule C",
            receiptAttached: true,
            isDeductible: Boolean(item.isDeductible),
          };
        }
      );

      onChange({
        ...business,
        creditCardTransactions: [...newTxs, ...transactions],
      });

      setAiSuccessMessage(
        `Successfully parsed and categorized ${newTxs.length} credit card transactions into Schedule C lines!`
      );
      setRawStatementText("");
      setActiveTab("transactions");
    } catch (err: any) {
      console.error(err);
      setAiParseError(err.message || "Failed to process statement.");
    } finally {
      setIsAiParsing(false);
    }
  };

  // Filter Transactions
  const filteredTransactions = transactions.filter((t) => {
    const matchesSearch =
      t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.taxNotes.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.cardLast4.includes(searchTerm);

    const matchesCategory =
      categoryFilter === "all" ||
      (categoryFilter === "deductible" ? t.isDeductible : false) ||
      (categoryFilter === "personal" ? !t.isDeductible || t.category === "non_deductible" : false) ||
      t.category === categoryFilter;

    const matchesCard = cardFilter === "all" || t.cardLast4 === cardFilter;

    return matchesSearch && matchesCategory && matchesCard;
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto py-4">
      {/* Top Banner: Metrics & Tax Impact */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 text-white shadow-xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-emerald-500/20">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-extrabold tracking-tight">
                  Credit Card Expense & Deductions Engine
                </h2>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  IRS Schedule C Line Aggregator
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Categorize card purchases, track business percentage, apply 50% meal rules, and compute real-time Schedule C write-offs.
              </p>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl px-4 py-2.5 min-w-[130px]">
              <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Total Card Spend
              </div>
              <div className="text-base font-bold text-slate-200 font-mono">
                {formatCurrency(totalGrossSpend)}
              </div>
            </div>

            <div className="bg-emerald-950/60 border border-emerald-500/40 rounded-xl px-4 py-2.5 min-w-[140px]">
              <div className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Net Deductible
              </div>
              <div className="text-base font-black text-emerald-300 font-mono">
                {formatCurrency(totalDeductible)}
              </div>
            </div>

            <div className="bg-blue-950/60 border border-blue-500/40 rounded-xl px-4 py-2.5 min-w-[140px]">
              <div className="text-[10px] uppercase font-bold text-blue-400 tracking-wider flex items-center gap-1">
                <TrendingDown className="w-3 h-3" /> Est. Tax Saved
              </div>
              <div className="text-base font-black text-blue-300 font-mono">
                ~{formatCurrency(estimatedTaxSavingsDollars)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs & Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between border border-slate-200 bg-white p-2 rounded-xl shadow-xs gap-3">
        <div className="flex flex-wrap space-x-1 sm:space-x-2">
          <button
            id="cc-tab-transactions"
            onClick={() => setActiveTab("transactions")}
            className={`px-3 sm:px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "transactions"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Transactions ({transactions.length})</span>
          </button>

          <button
            id="cc-tab-ai-parser"
            onClick={() => setActiveTab("ai_parser")}
            className={`px-3 sm:px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "ai_parser"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Auto-Categorizer</span>
          </button>

          <button
            id="cc-tab-cards"
            onClick={() => setActiveTab("cards")}
            className={`px-3 sm:px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === "cards"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Registered Cards ({cards.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2 justify-end">
          {activeTab === "transactions" && (
            <button
              id="add-tx-btn"
              onClick={() => setIsAddingTx(true)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Transaction
            </button>
          )}

          {activeTab === "cards" && (
            <button
              id="add-card-btn"
              onClick={() => setIsAddingCard(true)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Register Card
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: TRANSACTIONS LIST */}
      {activeTab === "transactions" && (
        <div className="space-y-4">
          {/* Filter & Search Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search merchant, description, notes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 text-slate-700"
              >
                <option value="all">All Categories</option>
                <option value="deductible">100% / Partial Deductible</option>
                <option value="personal">Personal (0% Non-Deductible)</option>
                <option value="software_subscriptions">Software & Subscriptions (L27a)</option>
                <option value="office_expense">Office Expense (L18)</option>
                <option value="travel">Travel (L24a)</option>
                <option value="deductible_meals">Deductible Meals 50% (L24b)</option>
                <option value="advertising">Advertising (L8)</option>
                <option value="car_truck">Car & Truck (L9)</option>
                <option value="legal_professional">Legal & Professional (L17)</option>
                <option value="utilities">Utilities (L25)</option>
              </select>

              <select
                value={cardFilter}
                onChange={(e) => setCardFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 text-slate-700 font-mono"
              >
                <option value="all">All Cards</option>
                {cards.map((c) => (
                  <option key={c.id} value={c.cardLast4}>
                    *{c.cardLast4} ({c.cardName})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Add Transaction Modal / Form */}
          {isAddingTx && (
            <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-5 shadow-md space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-blue-950 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  <span>Log New Credit Card Transaction</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setIsAddingTx(false)}
                  className="text-xs text-slate-500 hover:text-slate-700"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date *</label>
                  <input
                    type="date"
                    value={newTx.date}
                    onChange={(e) => setNewTx({ ...newTx, date: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Merchant / Description *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. AWS Cloud Services, United Airlines, Apple Store"
                    value={newTx.description}
                    onChange={(e) => setNewTx({ ...newTx, description: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={newTx.amount || ""}
                    onChange={(e) => setNewTx({ ...newTx, amount: Number(e.target.value) })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Card Account</label>
                  <select
                    value={newTx.cardLast4}
                    onChange={(e) => setNewTx({ ...newTx, cardLast4: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono"
                  >
                    {cards.map((c) => (
                      <option key={c.id} value={c.cardLast4}>
                        *{c.cardLast4} - {c.cardName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Schedule C Tax Line
                  </label>
                  <select
                    value={newTx.category}
                    onChange={(e) => {
                      const cat = e.target.value as ScheduleCCategory;
                      const meta = SCHEDULE_C_LINE_METADATA[cat];
                      setNewTx({
                        ...newTx,
                        category: cat,
                        scheduleCLine: meta?.line || "Line 27a",
                        businessPercent: cat === "non_deductible" ? 0 : newTx.businessPercent,
                      });
                    }}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-medium"
                  >
                    {Object.entries(SCHEDULE_C_LINE_METADATA).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.line} - {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Business Use (%): {newTx.businessPercent}%
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={newTx.businessPercent ?? 100}
                    onChange={(e) =>
                      setNewTx({ ...newTx, businessPercent: Number(e.target.value) })
                    }
                    className="w-full"
                  />
                </div>

                <div className="flex items-end pb-1.5">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-700 font-medium">
                    <input
                      type="checkbox"
                      checked={newTx.receiptAttached}
                      onChange={(e) =>
                        setNewTx({ ...newTx, receiptAttached: e.target.checked })
                      }
                      className="w-4 h-4 rounded text-blue-600"
                    />
                    <span>Receipt Verified / Saved</span>
                  </label>
                </div>

                <div className="md:col-span-4">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Tax Purpose / Business Substantiation Notes
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Hosting dev cluster for client portal. Necessary and ordinary business expense."
                    value={newTx.taxNotes}
                    onChange={(e) => setNewTx({ ...newTx, taxNotes: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-blue-200/60">
                <button
                  type="button"
                  onClick={() => setIsAddingTx(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveTransaction}
                  className="px-4 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm"
                >
                  Save Transaction
                </button>
              </div>
            </div>
          )}

          {/* Transactions Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            {filteredTransactions.length === 0 ? (
              <div className="text-center py-12 px-4">
                <Receipt className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <h4 className="text-sm font-bold text-slate-700">No Transactions Found</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
                  {searchTerm || categoryFilter !== "all"
                    ? "Try adjusting your search or category filters."
                    : "Enter your business credit card purchases or use our AI Statement Auto-Categorizer to import an entire statement."}
                </p>
                <div className="flex justify-center gap-2">
                  <button
                    onClick={() => setIsAddingTx(true)}
                    className="px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    + Add Transaction
                  </button>
                  <button
                    onClick={() => setActiveTab("ai_parser")}
                    className="px-3 py-1.5 text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg hover:bg-indigo-100"
                  >
                    Paste Statement for AI Scan
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Merchant / Description</th>
                      <th className="py-3 px-4">Card</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4 text-right">Spend</th>
                      <th className="py-3 px-4 text-center">Biz %</th>
                      <th className="py-3 px-4 text-right">Deductible</th>
                      <th className="py-3 px-4 text-center">Receipt</th>
                      <th className="py-3 px-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredTransactions.map((tx) => {
                      const isMeal = tx.category === "deductible_meals";
                      const isTravel = tx.category === "travel";
                      const isSoftware = tx.category === "software_subscriptions";
                      const isSupplies = tx.category === "supplies" || tx.category === "office_expense";
                      const isNonDed = tx.category === "non_deductible" || !tx.isDeductible;

                      const badgeStyle = isNonDed
                        ? "bg-slate-100 text-slate-600"
                        : isMeal
                        ? "bg-amber-100 text-amber-700"
                        : isTravel
                        ? "bg-purple-50 text-purple-600"
                        : isSoftware
                        ? "bg-blue-50 text-blue-600"
                        : isSupplies
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-indigo-50 text-indigo-600";

                      return (
                        <tr
                          key={tx.id}
                          className={`hover:bg-slate-50 transition-colors ${
                            isNonDed ? "opacity-60 bg-slate-50/40" : ""
                          }`}
                        >
                          <td className="py-3 px-4 whitespace-nowrap font-mono text-slate-500">
                            {tx.date}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-900">
                            <div>{tx.description}</div>
                            {tx.taxNotes && (
                              <div className="text-[11px] text-slate-400 font-normal truncate max-w-xs">
                                {tx.taxNotes}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap font-mono text-slate-500">
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px]">
                              *{tx.cardLast4}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${badgeStyle}`}
                            >
                              {SCHEDULE_C_LINE_METADATA[tx.category]?.label || tx.category}
                              {isMeal && " (50%)"}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-medium text-slate-900">
                            {formatCurrency(tx.amount)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={tx.businessPercent}
                              onChange={(e) =>
                                handleUpdateTransaction(
                                  tx.id,
                                  "businessPercent",
                                  Number(e.target.value)
                                )
                              }
                              className="w-14 px-1.5 py-0.5 text-center border border-slate-300 rounded font-mono text-xs"
                            />
                            %
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold">
                            <span
                              className={
                                isNonDed
                                  ? "text-slate-400 line-through"
                                  : "text-emerald-600"
                              }
                            >
                              {formatCurrency(tx.deductibleAmount)}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateTransaction(
                                  tx.id,
                                  "receiptAttached",
                                  !tx.receiptAttached
                                )
                              }
                              className={`p-1 rounded cursor-pointer ${
                                tx.receiptAttached
                                  ? "text-emerald-600 bg-emerald-50"
                                  : "text-slate-400 hover:text-slate-600"
                              }`}
                              title={
                                tx.receiptAttached
                                  ? "Receipt on file"
                                  : "No receipt attached"
                              }
                            >
                              <FileText className="w-3.5 h-3.5" />
                            </button>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleDeleteTransaction(tx.id)}
                              className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                              title="Delete transaction"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: AI STATEMENT AUTO-CATEGORIZER */}
      {activeTab === "ai_parser" && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-100">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                AI Credit Card Statement Auto-Categorizer
              </h3>
              <p className="text-xs text-slate-500">
                Paste raw transaction rows from your Chase, Amex, Capital One, or bank statement (e.g. CSV or copied table text). Gemini AI will parse the dates, merchants, dollar amounts, and assign the correct Schedule C write-off categories & 50% meal rules.
              </p>
            </div>
          </div>

          {aiSuccessMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{aiSuccessMessage}</span>
            </div>
          )}

          {aiParseError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <span>{aiParseError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Paste Credit Card Statement Text / CSV Lines:
            </label>
            <textarea
              id="raw-statement-textarea"
              rows={8}
              value={rawStatementText}
              onChange={(e) => setRawStatementText(e.target.value)}
              placeholder={`Example:
01/14/2024 GOOGLE *CLOUD INFRASTRUCTURE $450.00
01/18/2024 DELTA AIR 00624 SFO-JFK $680.50
01/19/2024 NOBU NEW YORK - CLIENT BUSINESS DINNER $280.00
01/25/2024 STAPLES STORE #401 OFFICE SUPPLIES $112.40
02/01/2024 GITHUB ENTERPRISE SUITE $42.00
02/10/2024 UBER TRIP DOWNTOWN CLIENT SITE $34.50
02/15/2024 SAFEWAY GROCERY PERSONAL $88.20`}
              className="w-full p-3 text-xs border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-slate-50/50"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <button
              type="button"
              onClick={() =>
                setRawStatementText(`01/12/2024 AMAZON AWS HOSTING & CLOUD $320.00
01/15/2024 UNITED AIRLINES - SFO TO AUSTIN TECH CONF $540.20
01/16/2024 FRANKLIN BARBECUE - BUSINESS DINNER $165.00
01/22/2024 MICROSOFT 365 ENTERPRISE SEATS $85.00
02/05/2024 ZOOM VIDEO COMMUNICATIONS $19.99
02/12/2024 FEDEX EXPRESS CLIENT PROPOSAL DOCS $48.50
02/28/2024 TARGET HOME GROCERIES PERSONAL $130.00`)
              }
              className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold underline cursor-pointer"
            >
              Insert Example Statement
            </button>

            <button
              id="run-ai-parser-btn"
              type="button"
              disabled={isAiParsing || !rawStatementText.trim()}
              onClick={handleRunAiStatementParser}
              className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-500/20 transition-all disabled:opacity-50 cursor-pointer flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isAiParsing ? "Analyzing & Categorizing..." : "Parse & Deduct with AI"}</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: REGISTERED CREDIT CARDS */}
      {activeTab === "cards" && (
        <div className="space-y-4">
          {/* Add Card Form */}
          {isAddingCard && (
            <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-blue-950">Register Credit Card Account</h4>
                <button
                  onClick={() => setIsAddingCard(false)}
                  className="text-xs text-slate-500"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Card Nickname *</label>
                  <input
                    type="text"
                    placeholder="e.g. Chase Ink Business Cash"
                    value={newCard.cardName}
                    onChange={(e) => setNewCard({ ...newCard, cardName: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Last 4 Digits *</label>
                  <input
                    type="text"
                    maxLength={4}
                    placeholder="4092"
                    value={newCard.cardLast4}
                    onChange={(e) => setNewCard({ ...newCard, cardLast4: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Card Type</label>
                  <select
                    value={newCard.cardType}
                    onChange={(e) =>
                      setNewCard({
                        ...newCard,
                        cardType: e.target.value as "business" | "personal",
                      })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                  >
                    <option value="business">Dedicated Business Card</option>
                    <option value="personal">Personal Card (Mixed Expenses)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Issuer</label>
                  <select
                    value={newCard.issuer}
                    onChange={(e) => setNewCard({ ...newCard, issuer: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                  >
                    <option value="Chase">Chase</option>
                    <option value="Amex">American Express</option>
                    <option value="Capital One">Capital One</option>
                    <option value="Citi">Citi</option>
                    <option value="Bank of America">Bank of America</option>
                    <option value="Discover">Discover</option>
                    <option value="Other">Other Bank</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-blue-200">
                <button
                  type="button"
                  onClick={handleSaveCard}
                  className="px-4 py-1.5 text-xs font-bold bg-blue-600 text-white rounded-lg"
                >
                  Save Card
                </button>
              </div>
            </div>
          )}

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {cards.map((card) => {
              const cardTxs = transactions.filter((t) => t.cardLast4 === card.cardLast4);
              const cardTotal = cardTxs.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
              const cardDed = cardTxs.reduce(
                (acc, t) => (t.isDeductible ? acc + (Number(t.deductibleAmount) || 0) : acc),
                0
              );

              return (
                <div
                  key={card.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {card.issuer} • {card.cardType}
                      </span>
                      <button
                        onClick={() => handleDeleteCard(card.id)}
                        className="text-slate-400 hover:text-red-600 p-1"
                        title="Remove card"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <h4 className="font-bold text-sm text-slate-900">{card.cardName}</h4>
                    <div className="text-xs font-mono text-slate-500 mb-4">
                      •••• •••• •••• {card.cardLast4}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-500">
                      <span>Logged Spend:</span>
                      <span className="font-mono font-semibold text-slate-800">
                        {formatCurrency(cardTotal)}
                      </span>
                    </div>
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Schedule C Deductions:</span>
                      <span className="font-mono font-bold">
                        {formatCurrency(cardDed)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 text-right">
                      {cardTxs.length} transactions
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom Continue Button */}
      <div className="flex items-center justify-between pt-4">
        <div className="text-xs text-slate-500">
          All credit card deductions automatically flow into Form 1040 Schedule C Part II.
        </div>
        <button
          type="button"
          onClick={onNextStep}
          className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-2"
        >
          <span>Continue to Home Office &amp; Vehicle</span>
          <span>→</span>
        </button>
      </div>
    </div>
  );
};
