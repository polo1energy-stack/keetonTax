import React, { useRef, useState } from "react";
import {
  Printer,
  Download,
  Mail,
  CheckCircle2,
  AlertCircle,
  Building2,
  CreditCard,
  Sparkles,
  FileCheck,
  ShieldCheck,
  Send,
  Lock,
  PenTool,
} from "lucide-react";
import { TaxReturnState, TaxCalculationResult } from "../types/tax";
import { formatCurrency } from "../utils/taxCalculator";
import { EmailReturnModal } from "./EmailReturnModal";
import { useAuth } from "../context/AuthContext";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

interface Form1040PrintViewProps {
  state: TaxReturnState;
  calculation: TaxCalculationResult;
  onGoToCheckout?: () => void;
}

export const Form1040PrintView: React.FC<Form1040PrintViewProps> = ({
  state,
  calculation,
  onGoToCheckout,
}) => {
  const printContainerRef = useRef<HTMLDivElement>(null);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [pdfDownloaded, setPdfDownloaded] = useState(false);

  // Stage 7 Form 8879 E-Signature State
  const { user, activeOrder, activeReturnId, logFilingArtifact, saveCurrentReturn } = useAuth();
  const defaultSigner = `${state.taxpayer.firstName} ${state.taxpayer.lastName}`.trim();
  const [signerName, setSignerName] = useState(defaultSigner);
  const [selfSelectPin, setSelfSelectPin] = useState("");
  const [agreedToPerjury, setAgreedToPerjury] = useState(false);
  const [isSigning, setIsSigning] = useState(false);
  const [signError, setSignError] = useState<string | null>(null);
  const [signedReceipt, setSignedReceipt] = useState<{
    receiptCode: string;
    submissionHash: string;
    signerName: string;
    signedAt: string;
  } | null>(null);

  const handleSignForm8879 = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignError(null);
    try {
      setIsSigning(true);
      const returnId = activeReturnId || `ret_${state.taxYear}_${Date.now()}`;
      const res = await fetch("/api/filing/generate-receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          returnId,
          taxYear: state.taxYear,
          signerName,
          selfSelectPin,
          agreedToPerjury,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.receipt) {
        throw new Error(data.error || "Unable to verify e-signature.");
      }
      setSignedReceipt(data.receipt);
      if (user) {
        await saveCurrentReturn(state, calculation, "filed", "filed_pdf");
        await logFilingArtifact(
          "esign_8879",
          data.receipt.receiptCode,
          data.receipt.signerName,
          { submissionHash: data.receipt.submissionHash, taxYear: state.taxYear },
          state,
          calculation
        );
      }
    } catch (err: any) {
      setSignError(err.message || "E-signature verification failed.");
    } finally {
      setIsSigning(false);
    }
  };

  const handlePrint = () => {
    if (user) {
      logFilingArtifact(
        "print_package",
        `PRT-${state.taxYear}-${Date.now().toString().slice(-6)}`,
        signerName || defaultSigner,
        { taxYear: state.taxYear },
        state,
        calculation
      ).catch(() => {});
    }
    window.print();
  };

  const handleDirectDownloadPdf = async () => {
    try {
      setIsDownloadingPdf(true);
      const element = document.getElementById("official-1040-document");
      if (!element) {
        window.print();
        setIsDownloadingPdf(false);
        return;
      }

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      let heightLeft = pdfHeight;
      let position = 0;
      const pageHeight = pdf.internal.pageSize.getHeight();

      pdf.addImage(imgData, "PNG", 0, position, pdfWidth, pdfHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - pdfHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, pdfWidth, pdfHeight);
        heightLeft -= pageHeight;
      }

      const taxpayerName =
        `${state.taxpayer.firstName}_${state.taxpayer.lastName}`.trim() ||
        "Taxpayer";
      const filename = `The_Keeton_TaxFlow_1040_${taxpayerName}_${state.taxYear}.pdf`;
      pdf.save(filename);
      if (user) {
        logFilingArtifact(
          "pdf_export",
          signedReceipt?.receiptCode || `PDF-${state.taxYear}-${Date.now().toString().slice(-6)}`,
          signerName || defaultSigner,
          { filename, taxYear: state.taxYear, orderId: activeOrder?.orderId || "preview" },
          state,
          calculation
        ).catch(() => {});
      }
      setPdfDownloaded(true);
      setTimeout(() => setPdfDownloaded(false), 3000);
    } catch (err) {
      console.error("PDF download error:", err);
      window.print();
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleExportJSON = () => {
    const dataStr =
      "data:text/json;charset=utf-8," +
      encodeURIComponent(
        JSON.stringify(
          {
            software: "THE KEETON TAXFLOW",
            version: "2024.1.0",
            taxReturnState: state,
            calculationResult: calculation,
            generatedAt: new Date().toISOString(),
          },
          null,
          2
        )
      );
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute(
      "download",
      `The_Keeton_TaxFlow_Return_${state.taxpayer.ssn?.slice(-4) || "2024"}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const isRefund = calculation.refundAmount > 0;
  const isOwed = calculation.amountOwed > 0;

  return (
    <div className="space-y-6 max-w-5xl mx-auto py-4">
      {/* Stage 7 Payment Verification & IRS Form 8879 E-Signature Panel (Hidden in Print) */}
      <div className="print:hidden bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-lg ${activeOrder ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
              {activeOrder ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <div className="text-xs font-extrabold text-slate-900">
                Stage 7 Final Filing Gate — {activeOrder ? `Paid (${activeOrder.planName})` : "Preview Mode (Payment Pending)"}
              </div>
              <div className="text-[11px] text-slate-500">
                {activeOrder
                  ? `Verified Order Receipt #${activeOrder.receiptNumber} • Official PDF & Print Authorized`
                  : "Complete Stage 1 Checkout to link a verified payment receipt to your official IRS filing binder."}
              </div>
            </div>
          </div>

          {!activeOrder && onGoToCheckout && (
            <button
              type="button"
              onClick={onGoToCheckout}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Complete Checkout &amp; Pay</span>
            </button>
          )}
        </div>

        {/* Form 8879 E-Signature Authorization */}
        {signedReceipt ? (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <div className="font-bold text-emerald-950">
                  IRS Form 8879 E-Signed by {signedReceipt.signerName}
                </div>
                <div className="font-mono text-[11px] text-emerald-700">
                  Receipt: {signedReceipt.receiptCode} • SHA-256: {signedReceipt.submissionHash}
                </div>
              </div>
            </div>
            <span className="text-[11px] font-semibold text-emerald-800 bg-white px-2.5 py-1 rounded-md border border-emerald-200">
              Logged to Edge Vault
            </span>
          </div>
        ) : (
          <form onSubmit={handleSignForm8879} className="space-y-3">
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <PenTool className="w-3.5 h-3.5 text-indigo-600" />
              <span>IRS Form 8879 Self-Select PIN E-Signature Authorization</span>
            </div>
            {signError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 font-semibold">
                {signError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={signerName}
                onChange={(e) => setSignerName(e.target.value)}
                placeholder="Taxpayer Full Legal Name"
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
              />
              <input
                type="text"
                maxLength={5}
                required
                value={selfSelectPin}
                onChange={(e) => setSelfSelectPin(e.target.value.replace(/\D/g, "").slice(0, 5))}
                placeholder="5-Digit IRS Self-Select PIN (e.g. 12345)"
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
              />
              <button
                type="submit"
                disabled={isSigning}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                {isSigning ? "Generating 8879 Receipt..." : "Sign Form 8879 & Stamp Return"}
              </button>
            </div>
            <label className="flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={agreedToPerjury}
                onChange={(e) => setAgreedToPerjury(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>
                Under penalties of perjury, I declare that I have examined this {state.taxYear} Form 1040 return and schedules and authorize electronic signature stamping.
              </span>
            </label>
          </form>
        )}
      </div>

      {/* Top Action Bar (Hidden in Print) */}
      <div className="print:hidden bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-slate-900 text-emerald-400 rounded-xl shadow-xs">
            <Printer className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded tracking-wide uppercase">
                THE KEETON TAXFLOW
              </span>
              <span className="text-xs text-slate-400">IRS Compliant Form</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">
              Form 1040 Official Tax Return & Schedule C Package
            </h2>
            <p className="text-xs text-slate-500">
              Complete individual and business tax return with full Schedule C credit card deductions, ready for PDF export, email transmission, or IRS e-filing.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
          <button
            type="button"
            onClick={handleExportJSON}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            title="Export all return data to JSON file"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>JSON</span>
          </button>

          <button
            id="email-return-btn"
            type="button"
            onClick={() => setIsEmailModalOpen(true)}
            className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold border border-indigo-200 rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5 text-indigo-600" />
            <span>Email Package</span>
          </button>

          <button
            id="download-pdf-btn"
            type="button"
            onClick={handleDirectDownloadPdf}
            disabled={isDownloadingPdf}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg text-xs shadow-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {isDownloadingPdf
                ? "Generating PDF..."
                : pdfDownloaded
                ? "Downloaded!"
                : "Download PDF"}
            </span>
          </button>

          <button
            id="print-1040-btn"
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-xs shadow-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print System</span>
          </button>
        </div>
      </div>

      {/* Printable 1040 Container */}
      <div
        ref={printContainerRef}
        id="official-1040-document"
        className="bg-white border-2 border-slate-800 rounded-none md:rounded-lg p-6 md:p-8 font-serif text-slate-900 shadow-lg print:border-none print:shadow-none print:p-0 print:m-0"
      >
        {/* ===================== FORM 1040 HEADER ===================== */}
        <div className="border-b-2 border-slate-900 pb-3 mb-4">
          <div className="flex justify-between items-start">
            <div className="w-36">
              <div className="text-3xl font-black font-sans tracking-tighter">1040</div>
              <div className="text-[10px] font-sans font-semibold text-slate-600">
                Department of the Treasury—Internal Revenue Service
              </div>
            </div>

            <div className="text-center flex-1">
              <div className="text-lg font-black uppercase tracking-wider font-sans">
                U.S. Individual Income Tax Return
              </div>
              <div className="text-xs font-sans italic text-slate-600">
                For the year Jan. 1–Dec. 31, {state.taxYear}, or other tax year beginning...
              </div>
              <div className="text-[10px] font-sans font-bold text-slate-500 mt-0.5">
                THE KEETON TAXFLOW • SECURE VERIFIED RETURN
              </div>
            </div>

            <div className="w-36 text-right">
              <div className="text-2xl font-black font-sans">{state.taxYear}</div>
              <div className="text-[10px] font-sans text-slate-600">OMB No. 1545-0074</div>
            </div>
          </div>
        </div>

        {/* ===================== FILING STATUS ===================== */}
        <div className="border border-slate-900 p-2.5 mb-3 font-sans text-xs bg-slate-50/50">
          <div className="font-bold mb-1.5 uppercase text-[11px] tracking-wider text-slate-700">
            Filing Status: Check only one box.
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
            <label className="flex items-center gap-1.5">
              <input
                type="radio"
                checked={state.taxpayer.filingStatus === "single"}
                readOnly
                className="w-3.5 h-3.5 text-slate-900"
              />
              <span>Single</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="radio"
                checked={state.taxpayer.filingStatus === "married_joint"}
                readOnly
                className="w-3.5 h-3.5 text-slate-900"
              />
              <span>Married filing jointly</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="radio"
                checked={state.taxpayer.filingStatus === "married_separate"}
                readOnly
                className="w-3.5 h-3.5 text-slate-900"
              />
              <span>Married filing separately</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="radio"
                checked={state.taxpayer.filingStatus === "head_of_household"}
                readOnly
                className="w-3.5 h-3.5 text-slate-900"
              />
              <span>Head of household</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="radio"
                checked={state.taxpayer.filingStatus === "qualifying_surviving_spouse"}
                readOnly
                className="w-3.5 h-3.5 text-slate-900"
              />
              <span>Qualifying surviving spouse</span>
            </label>
          </div>
        </div>

        {/* ===================== TAXPAYER INFO ===================== */}
        <div className="border border-slate-900 mb-3 font-sans text-xs">
          <div className="grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x border-b border-slate-900">
            <div className="p-2 md:col-span-2">
              <div className="text-[10px] text-slate-500 font-semibold">
                Your first name and middle initial
              </div>
              <div className="font-bold font-mono text-sm">
                {state.taxpayer.firstName}
              </div>
            </div>
            <div className="p-2">
              <div className="text-[10px] text-slate-500 font-semibold">Last name</div>
              <div className="font-bold font-mono text-sm">{state.taxpayer.lastName}</div>
            </div>
            <div className="p-2">
              <div className="text-[10px] text-slate-500 font-semibold">
                Your Social Security Number
              </div>
              <div className="font-bold font-mono text-sm">{state.taxpayer.ssn}</div>
            </div>
          </div>

          {state.taxpayer.filingStatus === "married_joint" && (
            <div className="grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x border-b border-slate-900">
              <div className="p-2 md:col-span-2">
                <div className="text-[10px] text-slate-500 font-semibold">
                  If joint return, spouse's first name and middle initial
                </div>
                <div className="font-bold font-mono text-sm">
                  {state.taxpayer.spouseFirstName}
                </div>
              </div>
              <div className="p-2">
                <div className="text-[10px] text-slate-500 font-semibold">
                  Spouse's Last name
                </div>
                <div className="font-bold font-mono text-sm">
                  {state.taxpayer.spouseLastName}
                </div>
              </div>
              <div className="p-2">
                <div className="text-[10px] text-slate-500 font-semibold">
                  Spouse's Social Security Number
                </div>
                <div className="font-bold font-mono text-sm">
                  {state.taxpayer.spouseSsn || "N/A"}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x">
            <div className="p-2 md:col-span-2">
              <div className="text-[10px] text-slate-500 font-semibold">
                Home address (number and street)
              </div>
              <div className="font-mono text-xs">
                {state.taxpayer.streetAddress} {state.taxpayer.aptNumber}
              </div>
            </div>
            <div className="p-2">
              <div className="text-[10px] text-slate-500 font-semibold">
                City, town or post office, state, and ZIP code
              </div>
              <div className="font-mono text-xs">
                {state.taxpayer.city}, {state.taxpayer.state} {state.taxpayer.zipCode}
              </div>
            </div>
          </div>
        </div>

        {/* ===================== DEPENDENTS ===================== */}
        <div className="border border-slate-900 p-2.5 mb-4 font-sans text-xs">
          <div className="font-bold uppercase text-[11px] mb-1">
            Dependents (see instructions):
          </div>
          {state.taxpayer.dependents.length === 0 ? (
            <div className="text-[11px] text-slate-500 italic">None claimed.</div>
          ) : (
            <div className="divide-y divide-slate-200">
              {state.taxpayer.dependents.map((dep, idx) => (
                <div key={dep.id} className="py-1 flex items-center justify-between text-[11px]">
                  <span className="font-bold">
                    {idx + 1}. {dep.firstName} {dep.lastName} ({dep.relationship})
                  </span>
                  <span className="font-mono text-slate-600">SSN: {dep.ssn}</span>
                  <span className="text-slate-500">
                    {dep.isChildTaxCredit ? "Child Tax Credit" : "Other Dependent Credit"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ===================== FORM 1040 LINE ITEMS ===================== */}
        <div className="border-t-2 border-b-2 border-slate-900 py-1 mb-4 font-sans text-xs">
          <div className="space-y-1.5 divide-y divide-slate-200">
            {/* Line 1a */}
            <div className="pt-1 flex items-center justify-between">
              <div className="flex-1 pr-4">
                <span className="font-bold">1a</span> Total amount from Form(s) W-2, box 1 (wages, salaries, tips)
              </div>
              <div className="w-32 text-right font-mono font-bold">
                {formatCurrency(calculation.w2WagesTotal)}
              </div>
            </div>

            {/* Line 1z */}
            <div className="pt-1 flex items-center justify-between">
              <div className="flex-1 pr-4">
                <span className="font-bold">1z</span> Add lines 1a through 1h
              </div>
              <div className="w-32 text-right font-mono font-bold">
                {formatCurrency(calculation.w2WagesTotal)}
              </div>
            </div>

            {/* Line 2b */}
            <div className="pt-1 flex items-center justify-between">
              <div className="flex-1 pr-4">
                <span className="font-bold">2b</span> Taxable interest (Attach Sch. B if required)
              </div>
              <div className="w-32 text-right font-mono">
                {formatCurrency(calculation.taxableInterest)}
              </div>
            </div>

            {/* Line 3b */}
            <div className="pt-1 flex items-center justify-between">
              <div className="flex-1 pr-4">
                <span className="font-bold">3b</span> Ordinary dividends (Attach Sch. B if required)
              </div>
              <div className="w-32 text-right font-mono">
                {formatCurrency(calculation.ordinaryDividends)}
              </div>
            </div>

            {/* Line 7 */}
            <div className="pt-1 flex items-center justify-between">
              <div className="flex-1 pr-4">
                <span className="font-bold">7</span> Capital gain or (loss) (Attach Schedule D if required)
              </div>
              <div className="w-32 text-right font-mono">
                {formatCurrency(calculation.capitalGains)}
              </div>
            </div>

            {/* Line 8: Schedule 1 Business Income */}
            <div className="pt-1 flex items-center justify-between bg-slate-50">
              <div className="flex-1 pr-4">
                <span className="font-bold">8</span> Other income from Schedule 1, line 10 (Schedule C Net Profit)
              </div>
              <div className="w-32 text-right font-mono font-bold text-indigo-700">
                {formatCurrency(calculation.scheduleCNetProfit)}
              </div>
            </div>

            {/* Line 9: Total Income */}
            <div className="pt-1 flex items-center justify-between bg-slate-100 font-bold">
              <div className="flex-1 pr-4">
                <span>9</span> Total income. Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7, and 8
              </div>
              <div className="w-32 text-right font-mono text-sm">
                {formatCurrency(calculation.totalIncome)}
              </div>
            </div>

            {/* Line 10: Adjustments */}
            <div className="pt-1 flex items-center justify-between">
              <div className="flex-1 pr-4">
                <span className="font-bold">10</span> Adjustments to income from Schedule 1, line 26 (SE Tax Deduction, HSA, SEP)
              </div>
              <div className="w-32 text-right font-mono text-slate-700">
                {formatCurrency(calculation.totalAdjustments)}
              </div>
            </div>

            {/* Line 11: AGI */}
            <div className="pt-1 flex items-center justify-between bg-blue-50/60 font-black text-blue-950">
              <div className="flex-1 pr-4">
                <span>11</span> Subtract line 10 from line 9. This is your <strong>Adjusted Gross Income (AGI)</strong>
              </div>
              <div className="w-32 text-right font-mono text-sm">
                {formatCurrency(calculation.agi)}
              </div>
            </div>

            {/* Line 12: Standard / Itemized */}
            <div className="pt-1 flex items-center justify-between">
              <div className="flex-1 pr-4">
                <span className="font-bold">12</span> Standard deduction or itemized deductions (from Schedule A)
              </div>
              <div className="w-32 text-right font-mono">
                {formatCurrency(calculation.effectiveDeduction)}
              </div>
            </div>

            {/* Line 13: Qualified Business Income (QBI) */}
            <div className="pt-1 flex items-center justify-between">
              <div className="flex-1 pr-4">
                <span className="font-bold">13</span> Qualified business income deduction (Sec. 199A QBI)
              </div>
              <div className="w-32 text-right font-mono">
                {formatCurrency(calculation.qbiDeduction)}
              </div>
            </div>

            {/* Line 14: Total Deductions */}
            <div className="pt-1 flex items-center justify-between font-bold">
              <div className="flex-1 pr-4">
                <span>14</span> Add lines 12 and 13 (Total Deductions)
              </div>
              <div className="w-32 text-right font-mono">
                {formatCurrency(calculation.totalDeductions)}
              </div>
            </div>

            {/* Line 15: Taxable Income */}
            <div className="pt-1 flex items-center justify-between bg-slate-100 font-bold">
              <div className="flex-1 pr-4">
                <span>15</span> Subtract line 14 from line 11. If zero or less, enter -0-. <strong>Taxable Income</strong>
              </div>
              <div className="w-32 text-right font-mono text-sm font-black">
                {formatCurrency(calculation.taxableIncome)}
              </div>
            </div>

            {/* Line 16: Base Tax */}
            <div className="pt-1 flex items-center justify-between">
              <div className="flex-1 pr-4">
                <span className="font-bold">16</span> Tax (from Tax Table / Brackets)
              </div>
              <div className="w-32 text-right font-mono">
                {formatCurrency(calculation.baseIncomeTax)}
              </div>
            </div>

            {/* Line 19: Child Tax Credit */}
            <div className="pt-1 flex items-center justify-between">
              <div className="flex-1 pr-4">
                <span className="font-bold">19</span> Child tax credit or credit for other dependents
              </div>
              <div className="w-32 text-right font-mono text-emerald-700">
                - {formatCurrency(calculation.totalNonRefundableCredits)}
              </div>
            </div>

            {/* Line 23: Other taxes / Self-Employment Tax */}
            <div className="pt-1 flex items-center justify-between">
              <div className="flex-1 pr-4">
                <span className="font-bold">23</span> Other taxes, including Self-Employment Tax from Schedule SE
                {(calculation.netInvestmentIncomeTax || 0) > 0 && (
                  <span className="text-[10px] text-slate-500 ml-1">
                    (+ NIIT {formatCurrency(calculation.netInvestmentIncomeTax)})
                  </span>
                )}
              </div>
              <div className="w-32 text-right font-mono font-bold text-slate-800">
                {formatCurrency(
                  calculation.selfEmploymentTax +
                    (calculation.netInvestmentIncomeTax || 0) +
                    (calculation.additionalMedicareTax || 0)
                )}
              </div>
            </div>

            {/* Line 24: Total Tax */}
            <div className="pt-1 flex items-center justify-between bg-slate-200/80 font-black">
              <div className="flex-1 pr-4">
                <span>24</span> Add lines 22 and 23. This is your <strong>Total Tax</strong>
              </div>
              <div className="w-32 text-right font-mono text-sm">
                {formatCurrency(calculation.totalTax)}
              </div>
            </div>

            {/* Line 25d: Federal Withheld */}
            <div className="pt-1 flex items-center justify-between">
              <div className="flex-1 pr-4">
                <span className="font-bold">25d</span> Federal income tax withheld from Form(s) W-2 and 1099
              </div>
              <div className="w-32 text-right font-mono font-bold">
                {formatCurrency(calculation.totalTaxWithheld)}
              </div>
            </div>

            {/* Line 26: 2024 Estimated Tax Payments */}
            <div className="pt-1 flex items-center justify-between">
              <div className="flex-1 pr-4">
                <span className="font-bold">26</span> {state.taxYear} estimated tax payments and amount applied from prior year
              </div>
              <div className="w-32 text-right font-mono">
                {formatCurrency(calculation.estimatedTaxPaymentsTotal)}
              </div>
            </div>

            {/* Line 27: EITC */}
            {calculation.earnedIncomeCredit > 0 && (
              <div className="pt-1 flex items-center justify-between">
                <div className="flex-1 pr-4">
                  <span className="font-bold">27</span> Earned income credit (EIC)
                </div>
                <div className="w-32 text-right font-mono text-emerald-700">
                  {formatCurrency(calculation.earnedIncomeCredit)}
                </div>
              </div>
            )}

            {/* Line 28: ACTC */}
            {calculation.additionalChildTaxCredit > 0 && (
              <div className="pt-1 flex items-center justify-between">
                <div className="flex-1 pr-4">
                  <span className="font-bold">28</span> Additional child tax credit (from Schedule 8812)
                </div>
                <div className="w-32 text-right font-mono text-emerald-700">
                  {formatCurrency(calculation.additionalChildTaxCredit)}
                </div>
              </div>
            )}

            {/* Line 33: Total Payments */}
            <div className="pt-1 flex items-center justify-between bg-emerald-50/70 font-bold text-emerald-950">
              <div className="flex-1 pr-4">
                <span>33</span> Add lines 25d, 26, 27, 28, 29, 31, and 32. <strong>Total Payments</strong>
              </div>
              <div className="w-32 text-right font-mono text-sm font-black">
                {formatCurrency(calculation.totalPayments)}
              </div>
            </div>

            {/* Line 34/35a: Refund */}
            <div
              className={`pt-1 flex items-center justify-between p-2 rounded ${
                isRefund ? "bg-emerald-100 font-black text-emerald-950" : ""
              }`}
            >
              <div className="flex-1 pr-4">
                <span className="font-bold">35a</span> If line 33 is more than line 24, subtract line 24 from line 33. This is the <strong>AMOUNT YOU OVERPAID (REFUND)</strong>
              </div>
              <div className="w-32 text-right font-mono text-base font-black text-emerald-700">
                {formatCurrency(calculation.refundAmount)}
              </div>
            </div>

            {/* Line 37: Amount Owed */}
            <div
              className={`pt-1 flex items-center justify-between p-2 rounded ${
                isOwed ? "bg-amber-100 font-black text-amber-950" : ""
              }`}
            >
              <div className="flex-1 pr-4">
                <span className="font-bold">37</span> Subtract line 33 from line 24. This is the <strong>AMOUNT YOU OWE</strong>.
              </div>
              <div className="w-32 text-right font-mono text-base font-black text-red-700">
                {formatCurrency(calculation.amountOwed)}
              </div>
            </div>
          </div>
        </div>

        {/* ===================== DIRECT DEPOSIT / BANKING INFO ===================== */}
        {state.taxpayer.bankRoutingNumber && (
          <div className="border border-slate-900 p-2.5 mb-4 font-sans text-xs bg-slate-50">
            <div className="font-bold uppercase text-[11px] mb-1">
              Direct Deposit Information (Form 1040 Line 35b-d):
            </div>
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div>
                <span className="text-slate-500">Routing Number: </span>
                <span className="font-mono font-bold">
                  {state.taxpayer.bankRoutingNumber}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Account Type: </span>
                <span className="font-bold capitalize">
                  {state.taxpayer.bankAccountType || "Checking"}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Account Number: </span>
                <span className="font-mono font-bold">
                  {state.taxpayer.bankAccountNumber || "N/A"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ===================== SCHEDULE C ATTACHMENT SUMMARY ===================== */}
        <div className="mt-8 pt-6 border-t-2 border-slate-900 font-sans">
          <div className="flex justify-between items-center mb-3">
            <div>
              <span className="font-black text-sm uppercase tracking-wider">
                Schedule C (Form 1040) Expense & Credit Card Ledger Summary
              </span>
              <div className="text-[11px] text-slate-500">
                Business: {state.business.businessName} (EIN: {state.business.businessEin || "SSN"})
              </div>
            </div>
            <div className="text-right text-xs font-mono font-bold">
              Net Profit: {formatCurrency(calculation.scheduleCNetProfit)}
            </div>
          </div>

          <div className="border border-slate-300 rounded overflow-hidden text-xs">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-100 border-b border-slate-300 font-bold">
                <tr>
                  <th className="p-2">Schedule C Line</th>
                  <th className="p-2">Category Description</th>
                  <th className="p-2 text-center">Transactions</th>
                  <th className="p-2 text-right">Deduction Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {Object.entries(calculation.scheduleCLineBreakdown || {}).map(
                  ([line, item]: [string, { label: string; amount: number; count: number }]) => {
                    if (item.amount <= 0) return null;
                    return (
                      <tr key={line}>
                        <td className="p-2 font-mono font-semibold">{line}</td>
                        <td className="p-2">{item.label}</td>
                        <td className="p-2 text-center text-slate-500">{item.count}</td>
                        <td className="p-2 text-right font-mono font-semibold">
                          {formatCurrency(item.amount)}
                        </td>
                      </tr>
                    );
                  }
                )}
                <tr className="bg-slate-100 font-bold border-t border-slate-300">
                  <td className="p-2" colSpan={3}>
                    Total Schedule C Deductions & Expenses (Line 28)
                  </td>
                  <td className="p-2 text-right font-mono">
                    {formatCurrency(calculation.scheduleCTotalExpenses)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* ===================== STATE INCOME TAX RETURN SUMMARY ===================== */}
        {calculation.stateResult && (
          <div className="mt-8 pt-6 border-t-2 border-slate-900 font-sans">
            <div className="flex justify-between items-center mb-3">
              <div>
                <span className="font-black text-sm uppercase tracking-wider">
                  State Income Tax Return Summary ({calculation.stateResult.stateName} {calculation.stateResult.formName})
                </span>
                <div className="text-[11px] text-slate-500">
                  Authority: {calculation.stateResult.stateAgency} • Residency: {calculation.stateResult.residencyStatus.replace("_", " ")} ({calculation.stateResult.residencyPercentage}%)
                </div>
              </div>
              <div
                className={`text-right text-xs font-mono font-bold ${
                  calculation.stateResult.stateRefundOrBalanceDue >= 0 ? "text-emerald-700" : "text-rose-700"
                }`}
              >
                {calculation.stateResult.stateRefundOrBalanceDue >= 0
                  ? `State Refund: ${formatCurrency(calculation.stateResult.stateRefundOrBalanceDue)}`
                  : `State Tax Due: ${formatCurrency(Math.abs(calculation.stateResult.stateRefundOrBalanceDue))}`}
              </div>
            </div>

            <div className="border border-slate-300 rounded overflow-hidden text-xs">
              <table className="w-full text-left border-collapse">
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="p-2 font-medium">State Starting Income (Federal AGI)</td>
                    <td className="p-2 text-right font-mono">{formatCurrency(calculation.stateResult.stateGrossIncome)}</td>
                  </tr>
                  <tr>
                    <td className="p-2 font-medium">State Statutory Net Additions / (Subtractions)</td>
                    <td className="p-2 text-right font-mono">
                      {formatCurrency(calculation.stateResult.stateAdditions - calculation.stateResult.stateSubtractions)}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2 font-medium">State Standard / Itemized Deduction</td>
                    <td className="p-2 text-right font-mono">- {formatCurrency(calculation.stateResult.stateDeduction)}</td>
                  </tr>
                  <tr className="bg-slate-50 font-semibold">
                    <td className="p-2">State Taxable Net Income</td>
                    <td className="p-2 text-right font-mono">{formatCurrency(calculation.stateResult.stateTaxableIncome)}</td>
                  </tr>
                  <tr>
                    <td className="p-2 font-medium">Computed Gross State Income Tax</td>
                    <td className="p-2 text-right font-mono">{formatCurrency(calculation.stateResult.stateTaxBeforeCredits)}</td>
                  </tr>
                  <tr>
                    <td className="p-2 font-medium">State Specific Tax Credits</td>
                    <td className="p-2 text-right font-mono text-emerald-700">- {formatCurrency(calculation.stateResult.stateCredits)}</td>
                  </tr>
                  <tr className="bg-slate-50 font-bold">
                    <td className="p-2">Final Net State Tax Liability</td>
                    <td className="p-2 text-right font-mono">{formatCurrency(calculation.stateResult.stateTaxLiability)}</td>
                  </tr>
                  <tr>
                    <td className="p-2 font-medium">State Tax Withheld &amp; Estimated Payments Paid</td>
                    <td className="p-2 text-right font-mono font-bold text-slate-800">{formatCurrency(calculation.stateResult.stateTotalPayments)}</td>
                  </tr>
                  <tr className="bg-slate-100 font-black border-t border-slate-300">
                    <td className="p-2">
                      {calculation.stateResult.stateRefundOrBalanceDue >= 0 ? "STATE OVERPAYMENT / REFUND" : "STATE AMOUNT OWED"}
                    </td>
                    <td
                      className={`p-2 text-right font-mono text-sm ${
                        calculation.stateResult.stateRefundOrBalanceDue >= 0 ? "text-emerald-700" : "text-rose-700"
                      }`}
                    >
                      {formatCurrency(Math.abs(calculation.stateResult.stateRefundOrBalanceDue))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ===================== W-2 ATTACHMENT SCHEDULE ===================== */}
        {state.w2s && state.w2s.length > 0 && (
          <div className="mt-8 pt-6 border-t-2 border-slate-900 page-break-before font-mono">
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-2 mb-4">
              <div>
                <span className="font-sans font-black text-base uppercase">FORM W-2 ({state.taxYear})</span>
                <span className="text-xs ml-2 text-slate-600">Wage and Tax Statement Attachment</span>
              </div>
              <div className="text-[10px] text-slate-500">Copy B — To Be Filed With Employee's Federal Tax Return</div>
            </div>

            {state.w2s.map((w2, idx) => (
              <div key={w2.id || idx} className="border border-slate-400 p-3 mb-4 rounded text-xs bg-slate-50">
                <div className="grid grid-cols-3 gap-2 border-b border-slate-300 pb-2">
                  <div>
                    <span className="text-[9px] text-slate-500 block">a Employee's SSN</span>
                    <span className="font-bold">{state.taxpayer.ssn || "***-**-****"}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 block">b Employer EIN</span>
                    <span className="font-bold">{w2.employerEin || "00-0000000"}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 block">c Employer's Name</span>
                    <span className="font-bold">{w2.employerName}</span>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 pt-2">
                  <div>
                    <span className="text-[9px] text-slate-500 block">1 Wages, tips, comp</span>
                    <span className="font-bold">{formatCurrency(w2.wages)}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 block">2 Fed income tax withheld</span>
                    <span className="font-bold">{formatCurrency(w2.federalTaxWithheld)}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 block">3 Social security wages</span>
                    <span className="font-bold">{formatCurrency(w2.socialSecurityWages || w2.wages)}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 block">4 Social security withheld</span>
                    <span className="font-bold">{formatCurrency(w2.socialSecurityTaxWithheld || w2.wages * 0.062)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ===================== FORM 1099-NEC ATTACHMENT SCHEDULE ===================== */}
        {state.form1099NECs && state.form1099NECs.length > 0 && (
          <div className="mt-8 pt-6 border-t-2 border-slate-900 font-mono">
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-2 mb-4">
              <div>
                <span className="font-sans font-black text-base uppercase">FORM 1099-NEC ({state.taxYear})</span>
                <span className="text-xs ml-2 text-slate-600">Nonemployee Compensation Statements</span>
              </div>
              <div className="text-[10px] text-slate-500">Copy B — For Recipient</div>
            </div>

            {state.form1099NECs.map((nec, idx) => (
              <div key={nec.id || idx} className="border border-slate-400 p-3 mb-4 rounded text-xs bg-slate-50">
                <div className="grid grid-cols-3 gap-2 border-b border-slate-300 pb-2">
                  <div>
                    <span className="text-[9px] text-slate-500 block">Payer's TIN</span>
                    <span className="font-bold">{nec.payerTin || "00-0000000"}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 block">Payer's Name</span>
                    <span className="font-bold">{nec.payerName}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 block">Recipient's TIN</span>
                    <span className="font-bold">{state.taxpayer.ssn || "***-**-****"}</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2">
                  <div>
                    <span className="text-[9px] text-slate-500 block">1 Nonemployee compensation</span>
                    <span className="font-bold">{formatCurrency(nec.nonemployeeCompensation)}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 block">4 Federal income tax withheld</span>
                    <span className="font-bold">{formatCurrency(nec.federalTaxWithheld || 0)}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 block">5 State tax withheld</span>
                    <span className="font-bold">{formatCurrency(nec.stateTaxWithheld || 0)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ===================== SIGNATURE AREA ===================== */}
        <div className="mt-8 pt-6 border-t border-slate-900 font-sans text-xs">
          <div className="text-[10px] text-slate-600 mb-4 leading-relaxed">
            Under penalties of perjury, I declare that I have examined this return and accompanying schedules and statements, and to the best of my knowledge and belief, they are true, correct, and accurately reflect all business income, credit card expenses, and allowable deductions under IRC guidelines.
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-300">
            <div>
              <div className="border-b border-slate-900 pb-1 font-mono font-bold">
                {signedReceipt ? `/s/ ${signedReceipt.signerName}` : `${state.taxpayer.firstName} ${state.taxpayer.lastName}`}
              </div>
              <div className="text-[10px] text-slate-500 pt-0.5">
                {signedReceipt ? `E-Signed (${signedReceipt.receiptCode})` : "Your signature"}
              </div>
            </div>
            <div>
              <div className="border-b border-slate-900 pb-1 font-mono">
                {new Date().toISOString().split("T")[0]}
              </div>
              <div className="text-[10px] text-slate-500 pt-0.5">Date</div>
            </div>
            <div>
              <div className="border-b border-slate-900 pb-1 font-mono">
                {state.taxpayer.occupation || "Consultant"}
              </div>
              <div className="text-[10px] text-slate-500 pt-0.5">Your occupation</div>
            </div>
            <div>
              <div className="border-b border-slate-900 pb-1 font-mono">
                {state.taxpayer.phone || "555-019-2834"}
              </div>
              <div className="text-[10px] text-slate-500 pt-0.5">Phone no.</div>
            </div>
          </div>
        </div>
      </div>

      {/* Email Return Modal */}
      <EmailReturnModal
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
        state={state}
        calculation={calculation}
      />
    </div>
  );
};
