import React, { useState } from "react";
import {
  Mail,
  X,
  Download,
  Copy,
  Check,
  Send,
  FileText,
  Building2,
  DollarSign,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import { TaxReturnState, TaxCalculationResult } from "../types/tax";
import { formatCurrency } from "../utils/taxCalculator";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { useAuth } from "../context/AuthContext";

interface EmailReturnModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: TaxReturnState;
  calculation: TaxCalculationResult;
}

export const EmailReturnModal: React.FC<EmailReturnModalProps> = ({
  isOpen,
  onClose,
  state,
  calculation,
}) => {
  const [recipientEmail, setRecipientEmail] = useState(
    state.taxpayer.email || "nts4atl@gmail.com"
  );
  const [clientNote, setClientNote] = useState(
    "Please find attached your completed IRS Form 1040 and Schedule C business tax return package prepared via THE KEETON TAXFLOW."
  );
  const [isCopied, setIsCopied] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfSuccess, setPdfSuccess] = useState(false);
  const { logFilingArtifact } = useAuth();

  if (!isOpen) return null;

  const taxpayerName =
    `${state.taxpayer.firstName} ${state.taxpayer.lastName}`.trim() ||
    "Taxpayer Client";
  const isRefund = calculation.refundAmount > 0;
  const isOwed = calculation.amountOwed > 0;

  const emailSubject = encodeURIComponent(
    `THE KEETON TAXFLOW: ${state.taxYear} Form 1040 Tax Return Package - ${taxpayerName}`
  );

  const emailBodyText = `Dear ${taxpayerName},

${clientNote}

==================================================
THE KEETON TAXFLOW - FORM 1040 TAX RETURN SUMMARY
==================================================
Tax Year: ${state.taxYear}
Filing Status: ${state.taxpayer.filingStatus.replace("_", " ").toUpperCase()}
Taxpayer: ${taxpayerName} (SSN: ***-**-${state.taxpayer.ssn.slice(-4) || "XXXX"})
Business: ${state.business.businessName || "Sole Proprietorship"}

KEY TAX RETURN METRICS:
--------------------------------------------------
• Total Income (Line 9): ${formatCurrency(calculation.totalIncome)}
• Schedule C Business Gross: ${formatCurrency(
    (Number(state.business.grossReceipts) || 0) +
      (state.form1099NECs || []).reduce((a, b) => a + Number(b.nonemployeeCompensation || 0), 0)
  )}
• Schedule C Total Deductions: ${formatCurrency(calculation.scheduleCTotalExpenses)}
  (Includes ${formatCurrency(calculation.totalCreditCardDeductions)} in business credit card write-offs)
• Schedule C Net Business Profit: ${formatCurrency(calculation.scheduleCNetProfit)}
• Adjusted Gross Income (AGI, Line 11): ${formatCurrency(calculation.agi)}
• Total Deductions (Line 14): ${formatCurrency(calculation.totalDeductions)} (${calculation.deductionTypeUsed.toUpperCase()})
• Section 199A QBI Deduction: ${formatCurrency(calculation.qbiDeduction)}
• Taxable Income (Line 15): ${formatCurrency(calculation.taxableIncome)}
• Federal Income Tax (Line 16): ${formatCurrency(calculation.baseIncomeTax)}
• Self-Employment Tax (Schedule SE): ${formatCurrency(calculation.selfEmploymentTax)}
• Total Federal Tax (Line 24): ${formatCurrency(calculation.totalTax)}
• Total Tax Payments / Withholding (Line 33): ${formatCurrency(calculation.totalPayments)}

FINAL RESULT:
--------------------------------------------------
${
  isRefund
    ? `>>> OVERPAID / REFUND DUE (Line 34): ${formatCurrency(calculation.refundAmount)} <<<`
    : isOwed
    ? `>>> BALANCE OWED TO IRS (Line 37): ${formatCurrency(calculation.amountOwed)} <<<`
    : `>>> ZERO BALANCE DUE (Line 34/37): $0 <<<`
}

Generated with THE KEETON TAXFLOW Advanced Tax Engine.
IRS Form 1040, Schedule C, and Credit Card Expense Ledger attached.`;

  const mailtoUrl = `mailto:${recipientEmail}?subject=${emailSubject}&body=${encodeURIComponent(
    emailBodyText
  )}`;

  const handleCopyEmailText = () => {
    navigator.clipboard.writeText(emailBodyText);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  };

  const generateProgrammaticSummaryPdf = () => {
    const pdf = new jsPDF("p", "mm", "a4");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(16);
    pdf.text(`THE KEETON TAXFLOW - FORM 1040 PACKAGE (${state.taxYear})`, 14, 18);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    const lines = pdf.splitTextToSize(emailBodyText, 182);
    let y = 28;
    for (const line of lines) {
      if (y > 280) {
        pdf.addPage();
        y = 18;
      }
      pdf.text(line, 14, y);
      y += 5.2;
    }
    const filename = `The_Keeton_TaxFlow_Form_1040_${taxpayerName.replace(/\s+/g, "_")}_${state.taxYear}.pdf`;
    pdf.save(filename);
    return filename;
  };

  const handleDownloadPdf = async () => {
    try {
      setIsGeneratingPdf(true);
      const element = document.getElementById("official-1040-document");
      let filename = `The_Keeton_TaxFlow_Form_1040_${taxpayerName.replace(/\s+/g, "_")}_${state.taxYear}.pdf`;

      if (!element) {
        filename = generateProgrammaticSummaryPdf();
      } else {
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

        pdf.save(filename);
      }

      logFilingArtifact(
        "pdf_export",
        `PDF-${state.taxYear}-${Date.now().toString().slice(-6)}`,
        taxpayerName,
        { filename, source: element ? "official_1040_dom" : "summary_pdf" },
        state,
        calculation
      ).catch(() => {});

      setPdfSuccess(true);
      setTimeout(() => setPdfSuccess(false), 3000);
    } catch (err) {
      console.error("PDF generation error:", err);
      generateProgrammaticSummaryPdf();
      setPdfSuccess(true);
      setTimeout(() => setPdfSuccess(false), 3000);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-white tracking-tight">
                Email Tax Return Package
              </h3>
              <p className="text-xs text-slate-400">
                THE KEETON TAXFLOW • Email Client & PDF Attachment Center
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Quick Summary Pill */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="text-xs text-slate-500 font-medium">
                Client / Taxpayer
              </div>
              <div className="font-bold text-slate-900 text-sm">{taxpayerName}</div>
              <div className="text-[11px] text-slate-500">
                Tax Year {state.taxYear} • {state.taxpayer.filingStatus.replace("_", " ")}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500 font-medium">
                {isRefund ? "Refund Due" : isOwed ? "Balance Owed" : "Zero Balance"}
              </div>
              <div
                className={`text-lg font-black font-mono ${
                  isRefund
                    ? "text-emerald-600"
                    : isOwed
                    ? "text-amber-600"
                    : "text-slate-900"
                }`}
              >
                {formatCurrency(
                  isRefund
                    ? calculation.refundAmount
                    : isOwed
                    ? calculation.amountOwed
                    : 0
                )}
              </div>
            </div>
          </div>

          {/* Form fields */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Recipient Email Address
              </label>
              <input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="client@example.com or accountant@firm.com"
                className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Custom Message / Transmittal Letter
              </label>
              <textarea
                rows={3}
                value={clientNote}
                onChange={(e) => setClientNote(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 resize-none"
              />
            </div>
          </div>

          {/* Action Step Guidance */}
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-emerald-950 font-bold text-xs">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Two-Step Secure Email Transmission</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="bg-white p-3 rounded-lg border border-emerald-100 shadow-xs flex flex-col justify-between">
                <span className="text-[11px] text-slate-600 mb-2">
                  <strong>Step 1:</strong> Download the official PDF document ready to attach.
                </span>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={isGeneratingPdf}
                  className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {isGeneratingPdf
                      ? "Generating PDF..."
                      : pdfSuccess
                      ? "PDF Downloaded!"
                      : "Download Return PDF"}
                  </span>
                </button>
              </div>

              <div className="bg-white p-3 rounded-lg border border-emerald-100 shadow-xs flex flex-col justify-between">
                <span className="text-[11px] text-slate-600 mb-2">
                  <strong>Step 2:</strong> Open your email app with pre-filled subject and body.
                </span>
                <a
                  href={mailtoUrl}
                  onClick={() => {
                    logFilingArtifact(
                      "email_transmittal",
                      `EML-${state.taxYear}-${Date.now().toString().slice(-6)}`,
                      taxpayerName,
                      { recipientEmail },
                      state,
                      calculation
                    ).catch(() => {});
                  }}
                  className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-center"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Open Email Client</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 border-t border-slate-200 p-4 px-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopyEmailText}
            className="px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-white text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {isCopied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Copied to Clipboard!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span>Copy Email Summary Text</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
