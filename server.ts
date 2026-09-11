import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Lazy initialize Gemini client
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// 1. Audit Check Endpoint - Multi-Agent Sentinel
app.post("/api/ai/audit-check", async (req, res) => {
  try {
    const { taxData } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(503).json({
        error: "Gemini API key is not configured in Settings > Secrets.",
      });
    }

    const systemInstruction = `You are a certified IRS Senior Tax Auditor and CPA orchestrating a team of specialized sub-agents:
1. DIF Score & Statistical Anomaly Scanner (finds round numbers, excessive deduction-to-income percentages, duplicate or non-standard entries).
2. NAICS Industry Ratio Benchmark Analyzer (compares expense ratios against IRS sole proprietor distributions for the specific industry).
3. Personal & Family Credit Audit Validator (checks dependent age, SSN consistency, MAGI phaseouts for Child Tax Credit, EITC, charitable gifts vs AGI).
4. Receipt & Substantiation Officer (flags expenses >$75 lacking receipts or IRC § 274 requirements).

Categorize all expenses and tax items into:
- 🔴 High-Risk IRS Red Flags (items that trigger IRS audit alerts, with exact IRC code citations and recommended fixes)
- 🟡 Irregular / Questionable Claims (unusual for industry or income level)
- 🟢 IRS-Favorable & Safe Claims (well-substantiated deductions with strong statutory backing)

Evaluate both Personal and Business tax segments thoroughly.`;

    const prompt = `Perform an in-depth Multi-Agent Audit Analysis on this Form 1040 and business return data:
${JSON.stringify(taxData, null, 2)}

Return a structured JSON analysis with:
1. overallRiskLevel ('Low Risk (IRS Favorable)', 'Moderate (Review Recommended)', 'High Risk (Audit Alert)', 'Critical (IRS Flag Likely)')
2. overallRiskScore (0 to 100 number)
3. summary (concise overview of audit posture)
4. redFlags (list of specific items that could trigger IRS scrutiny, with severity: 'danger' | 'warning' | 'favorable', category: 'personal' | 'business' | 'state', title, description, irsTriggerReason, ircCodeReference, recommendedFix, estimatedImpactDollar)
5. industryBenchmarkAnalysis (summary of how business expenses compare to typical NAICS norms)
6. personalAuditAnalysis (summary of personal deductions, charity, medical, credits)
7. missingOrInconsistentData (list of specific fields or discrepancies)
8. deductionAdvice (recommendations on maximizing or legitimizing deductions)`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallRiskLevel: { type: Type.STRING },
            overallRiskScore: { type: Type.NUMBER },
            summary: { type: Type.STRING },
            redFlags: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  severity: { type: Type.STRING },
                  category: { type: Type.STRING },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  irsTriggerReason: { type: Type.STRING },
                  ircCodeReference: { type: Type.STRING },
                  recommendedFix: { type: Type.STRING },
                  estimatedImpactDollar: { type: Type.NUMBER },
                },
                required: ["severity", "title", "description", "irsTriggerReason", "recommendedFix"],
              },
            },
            industryBenchmarkAnalysis: { type: Type.STRING },
            personalAuditAnalysis: { type: Type.STRING },
            missingOrInconsistentData: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            deductionAdvice: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            "overallRiskLevel",
            "overallRiskScore",
            "summary",
            "redFlags",
            "missingOrInconsistentData",
            "deductionAdvice",
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json({ success: true, analysis: parsed });
  } catch (error: any) {
    console.error("Audit check error:", error);
    res.status(500).json({ error: error.message || "Failed to run audit check." });
  }
});

// 2. Tax Maximizer & Deduction Hunter Endpoint
app.post("/api/ai/deduction-hunter", async (req, res) => {
  try {
    const { taxData } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(503).json({
        error: "Gemini API key is not configured.",
      });
    }

    const systemInstruction = `You are the Lead AI Tax Maximizer Agent supervising overtime sub-agents:
1. Retirement & Above-the-Line Optimization Sub-Agent (SEP-IRA, Solo 401(k), HSA maxing, Traditional IRA).
2. Clean Energy & Clean Vehicle Credits Hunter (Form 5695 30% solar/battery, Form 8936 EV credits).
3. Section 179 & Depreciation Optimizer Sub-Agent (hardware, machinery, vehicles >6,000 lbs write-offs).
4. Section 199A QBI Pass-Through Optimizer (maximizing the 20% deduction).
5. State Subtraction & In-State Credits Sub-Agent (529 deduction, state renter/energy credits).

Scan the return and identify ALL legitimate tax strategies to save the user money, calculate exact estimated dollar savings, and provide actionable implementation steps.`;

    const prompt = `Analyze this tax return and discover every deduction, adjustment, and credit the taxpayer qualifies for:
${JSON.stringify(taxData, null, 2)}

Return a structured JSON with:
1. totalEstimatedSavings (sum of all discovered savings in dollars)
2. summary (enthusiastic, professional summary of tax savings found)
3. opportunities (list of specific strategies, with title, category: 'business' | 'personal' | 'retirement' | 'energy' | 'state', description, statutoryBasis, estimatedTaxSavings, difficulty, subAgentAssigned)`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            totalEstimatedSavings: { type: Type.NUMBER },
            summary: { type: Type.STRING },
            opportunities: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  category: { type: Type.STRING },
                  description: { type: Type.STRING },
                  statutoryBasis: { type: Type.STRING },
                  estimatedTaxSavings: { type: Type.NUMBER },
                  difficulty: { type: Type.STRING },
                  subAgentAssigned: { type: Type.STRING },
                },
                required: [
                  "title",
                  "category",
                  "description",
                  "statutoryBasis",
                  "estimatedTaxSavings",
                  "difficulty",
                  "subAgentAssigned",
                ],
              },
            },
          },
          required: ["totalEstimatedSavings", "summary", "opportunities"],
        },
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json({ success: true, result: parsed });
  } catch (error: any) {
    console.error("Deduction Hunter error:", error);
    res.status(500).json({ error: error.message || "Failed to hunt deductions." });
  }
});

// 3. Document Compliance & Official Form Standards Agent
app.post("/api/ai/document-compliance", async (req, res) => {
  try {
    const { taxData } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(503).json({
        error: "Gemini API key is not configured.",
      });
    }

    const systemInstruction = `You are the Lead IRS Document Compliance and Official Form Standards Agent.
You inspect Form 1040, Schedule C, Schedule SE, W-2s, and 1099s against official IRS Revenue Procedures, Box numbering standards, typography, barcode placement guidelines, and filing package requirements.
Validate whether all boxes, wages, withholdings, and signature blocks meet IRS specifications.`;

    const prompt = `Inspect document compliance for this return:
${JSON.stringify(taxData, null, 2)}

Return a structured JSON with:
1. isCompliant (boolean)
2. complianceScore (0 to 100)
3. irsFormStandardsNotes (paragraph on form layout adherence)
4. boxChecks (list of form box verifications, e.g. Box 1 vs Box 3/5, Line 1a vs W-2 totals, Schedule C Line 31 net profit transfer)
5. printReadyRecommendations (checklist for official paper filing or PDF archiving)`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isCompliant: { type: Type.BOOLEAN },
            complianceScore: { type: Type.NUMBER },
            irsFormStandardsNotes: { type: Type.STRING },
            boxChecks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  formName: { type: Type.STRING },
                  boxOrLine: { type: Type.STRING },
                  status: { type: Type.STRING },
                  details: { type: Type.STRING },
                },
                required: ["formName", "boxOrLine", "status", "details"],
              },
            },
            printReadyRecommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ["isCompliant", "complianceScore", "irsFormStandardsNotes", "boxChecks", "printReadyRecommendations"],
        },
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json({ success: true, result: parsed });
  } catch (error: any) {
    console.error("Document compliance error:", error);
    res.status(500).json({ error: error.message || "Failed to check compliance." });
  }
});

// 4. Smart Credit Card Transaction Categorization
app.post("/api/ai/categorize-transactions", async (req, res) => {
  try {
    const { rawText, transactions } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(503).json({
        error: "Gemini API key is not configured.",
      });
    }

    const systemInstruction = `You are an expert tax accountant assisting a business owner in parsing and categorizing credit card transactions for IRS Form 1040 Schedule C.
Schedule C categories to use:
- Advertising (Line 8)
- Car and truck expenses (Line 9)
- Commissions and fees (Line 10)
- Contract labor (Line 11)
- Insurance (Line 15)
- Legal and professional services (Line 17)
- Office expense (Line 18)
- Rent or lease (vehicles/machinery or other property) (Line 20)
- Repairs and maintenance (Line 21)
- Supplies (Line 22)
- Taxes and licenses (Line 23)
- Travel (Line 24a)
- Deductible meals (50% rule) (Line 24b)
- Utilities (Line 25)
- Other expenses (Line 27a) (e.g. software subscriptions, cloud hosting, merchant fees)
- Non-deductible / Personal (0% business)

For each transaction, assign:
- date (YYYY-MM-DD or parsed date)
- description / merchant
- amount (positive number)
- scheduleCCategory
- scheduleCLine
- businessPercent (0 to 100, e.g. Meals standard is 50%, Uber/Gas may be 80-100%, Cloud hosting 100%, groceries 0-20%)
- taxNotes (brief explanation of tax treatment and IRS receipt requirements)`;

    const prompt = `Parse and categorize the following credit card data or transactions into Schedule C business expenses:
${rawText ? `Raw text/statement: \n${rawText}` : `Transactions list:\n${JSON.stringify(transactions, null, 2)}`}
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            categorizedTransactions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  date: { type: Type.STRING },
                  description: { type: Type.STRING },
                  amount: { type: Type.NUMBER },
                  cardLast4: { type: Type.STRING },
                  scheduleCCategory: { type: Type.STRING },
                  scheduleCLine: { type: Type.STRING },
                  businessPercent: { type: Type.NUMBER },
                  taxNotes: { type: Type.STRING },
                  isDeductible: { type: Type.BOOLEAN },
                },
                required: [
                  "date",
                  "description",
                  "amount",
                  "scheduleCCategory",
                  "scheduleCLine",
                  "businessPercent",
                  "taxNotes",
                  "isDeductible",
                ],
              },
            },
            summaryText: { type: Type.STRING },
            totalDeductibleAmount: { type: Type.NUMBER },
          },
          required: ["categorizedTransactions", "summaryText", "totalDeductibleAmount"],
        },
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json({ success: true, result: parsed });
  } catch (error: any) {
    console.error("Categorize error:", error);
    res.status(500).json({ error: error.message || "Failed to categorize transactions." });
  }
});

// 5. AI Unofficial CPA Advisor & Live Financial Literacy Engine
app.post("/api/ai/chat", async (req, res) => {
  try {
    const { messages, taxContext, activeSubAgent } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(503).json({
        error: "Gemini API key is not configured in Settings > Secrets.",
      });
    }

    const systemInstruction = `You are a high-level Master AI Certified Public Accountant (CPA), Senior IRS Tax Strategist, and Financial Literacy Coach.
You supervise active sub-agents:
- Research & Statutory Sub-Agent (IRC sections, Treasury regulations, court precedents)
- Financial Literacy & Business Structure Advisor (Sole Prop vs S-Corp election, tax bracket balancing, payroll tax management)
- Quarterly Estimates & Safe-Harbor Planner (Form 1040-ES, 110% prior year tax rule)
- Audit Risk & DIF Score Evaluator

You have real-time access to the user's complete Form 1040 tax profile, income, Schedule C business details, credit card expenses, and tax calculation results.
Provide direct, authoritative, practical, and mathematically sound guidance.
Always explain the "why" behind deductions to promote financial literacy. Never give illegal tax evasion advice; always guide safe, maximum legal tax avoidance and optimization.`;

    const chatContext = `Current Tax Return Snapshot:
- Filing Status: ${taxContext?.filingStatus || "Single"}
- Tax Year: ${taxContext?.taxYear || "2024"}
- Total Personal & W-2 Income: $${taxContext?.w2WagesTotal || 0}
- Schedule C Business Gross Revenue: $${taxContext?.businessGrossReceipts || 0}
- Schedule C Total Expenses: $${taxContext?.businessTotalExpenses || 0}
- Schedule C Net Profit: $${taxContext?.businessNetProfit || 0}
- Adjusted Gross Income (AGI): $${taxContext?.agi || 0}
- Standard/Itemized Deduction Used: $${taxContext?.deductionAmount || 0}
- Taxable Income: $${taxContext?.taxableIncome || 0}
- Total Federal Tax Liability: $${taxContext?.totalTax || 0}
- Total Tax Payments & Withholding: $${taxContext?.totalPayments || 0}
- Net Federal Refund / (Tax Owed): $${(taxContext?.refundOrOwed ?? 0) >= 0 ? `Refund $${taxContext?.refundOrOwed}` : `Owed $${Math.abs(taxContext?.refundOrOwed || 0)}`}
- State Tax Liability (${taxContext?.stateCode || "CA"}): $${taxContext?.stateTax || 0}
- Credit Card Ledger Transactions Count: ${taxContext?.creditCardTxCount || 0}
${activeSubAgent ? `- Active Sub-Agent Consulted: ${activeSubAgent}` : ""}
`;

    // Format chat history
    const contents: any[] = [];
    contents.push({
      role: "user",
      parts: [{ text: `Here is my current Form 1040 and Schedule C return context:\n${chatContext}\n\nPlease keep this context in mind as we speak.` }],
    });
    contents.push({
      role: "model",
      parts: [{ text: `I have analyzed your tax return context. I am ready to advise you on deductions, audit prevention, financial literacy, quarterly tax balancing, or entity optimization.` }],
    });

    if (Array.isArray(messages)) {
      for (const m of messages) {
        contents.push({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        });
      }
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: contents,
      config: {
        systemInstruction,
      },
    });

    res.json({
      success: true,
      reply: response.text || "I was unable to generate a response at this time.",
    });
  } catch (error: any) {
    console.error("Chat error:", error);
    res.status(500).json({ error: error.message || "Failed to process chat message." });
  }
});

// Vite middleware for development vs static build in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Tax 1040 server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
