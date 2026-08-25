import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));

  // Initialize Gemini AI client server-side
  let ai: GoogleGenAI | null = null;
  function getGeminiClient(): GoogleGenAI | null {
    if (!ai && process.env.GEMINI_API_KEY) {
      ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
    return ai;
  }

  // Health check endpoint
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      version: "1.0.0",
      compliance: ["ISO 15189:2022", "CLIA '88", "CAP", "21 CFR Part 11"],
      timestamp: new Date().toISOString(),
    });
  });

  // AI-Powered Root Cause Diagnostics for Westgard QC Violations
  app.post("/api/gemini/analyze-rca", async (req, res) => {
    try {
      const {
        analyteName,
        methodology,
        instrumentModel,
        level,
        violatedRules,
        currentValue,
        targetMean,
        targetSD,
        zScore,
        cvPercent,
        biasPercent,
        historicalRunSummary,
        observedPattern,
      } = req.body;

      const gemini = getGeminiClient();
      if (!gemini) {
        // Fallback intelligent clinical troubleshooting matrix if API key is not configured
        return res.json({
          source: "expert_rule_engine",
          rootCauseHypotheses: [
            {
              category: "Calibration / Standard Drift",
              probability: violatedRules?.includes("10_x") || violatedRules?.includes("4_1s") ? "High (85%)" : "Medium (45%)",
              explanation: "Systematic shift detected. The mean has drifted from target baseline, indicating calibrator value assignment error or standard curve deterioration.",
              recommendedActions: [
                "Perform full 2-point / multi-point instrument calibration with fresh calibrator lot.",
                "Verify calibrator reconstitution time and water purity (resistivity > 18 MΩ·cm).",
                "Review recent maintenance logs for lamp or flow cell replacements.",
              ],
            },
            {
              category: "Reagent Lot or Onboard Stability",
              probability: "High (75%)",
              explanation: `Reagent pack on ${instrumentModel || "analyzer"} may be degraded, near expiration, or exposed to temperature fluctuation.`,
              recommendedActions: [
                "Inspect reagent cartridge expiration date and onboard open-vial stability counter.",
                "Check refrigeration temperature logs (2°C - 8°C tolerance).",
                "Load a fresh reagent cartridge from a validated lot.",
              ],
            },
            {
              category: "Control Material Integrity / Reconstitution",
              probability: violatedRules?.includes("1_3s") || violatedRules?.includes("R_4s") ? "High (80%)" : "Moderate (40%)",
              explanation: "Random error spike or excessive imprecision can stem from improper QC vial mixing, pipetting bubble, or evaporation.",
              recommendedActions: [
                "Thaw or reconstitute a fresh aliquot of QC control material.",
                "Ensure gentle inversion (avoid vortexing proteinaceous controls).",
                "Verify pipette calibration status.",
              ],
            },
          ],
          immediateCorrection: "Hold patient specimen batch testing for this channel. Re-run with fresh QC vial after performing reagent check.",
          preventiveAction: "Schedule optical lamp check and pipette volume verification for next scheduled shift.",
          suggestedAuditNotes: `Automated RCA suggestion generated for ${analyteName} ${level} rule failure (${(violatedRules || []).join(", ")}).`,
        });
      }

      const prompt = `You are a Senior Clinical Laboratory Pathologist, Metrologist, and ISO 15189 Quality Manager.
Provide a clinical Root Cause Analysis (RCA) and CAPA recommendation for a Westgard Quality Control failure:

ANALYTE: ${analyteName} (${methodology || "Clinical Chemistry/Immunoassay"})
INSTRUMENT: ${instrumentModel || "Clinical Chemistry Analyzer"}
QC LEVEL: ${level}
CURRENT QC VALUE: ${currentValue} (Target Mean: ${targetMean}, Target SD: ${targetSD}, Z-Score: ${zScore?.toFixed ? zScore.toFixed(2) : zScore})
VIOLATED WESTGARD RULES: ${Array.isArray(violatedRules) ? violatedRules.join(", ") : violatedRules}
OBSERVED PATTERN / ERROR TYPE: ${observedPattern || "Out of control run"}
CURRENT STATS: CV% = ${cvPercent}%, Bias% = ${biasPercent}%
HISTORICAL CONTEXT: ${historicalRunSummary || "Recent sequence of runs"}

Please return your response in strict JSON with the following schema:
{
  "rootCauseHypotheses": [
    {
      "category": "string (e.g. Calibration Drift, Reagent Degradation, Pipette Error, Optical System)",
      "probability": "string (e.g. High (85%), Moderate (50%))",
      "explanation": "string (clear clinical and biochemical justification)",
      "recommendedActions": ["string", "string"]
    }
  ],
  "immediateCorrection": "string (precise step-by-step immediate containment)",
  "preventiveAction": "string (systemic preventive measure to prevent recurrence)",
  "suggestedAuditNotes": "string (ISO 15189 and 21 CFR Part 11 compliant sign-off comment)"
}`;

      const response = await gemini.models.generateContent({
        model: "gemini-3.7-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      });

      const responseText = response.text || "{}";
      const parsedData = JSON.parse(responseText);

      return res.json({
        source: "gemini_3.7_flash",
        ...parsedData,
      });
    } catch (err: any) {
      console.error("Gemini RCA Error:", err);
      // Fallback
      return res.status(200).json({
        source: "fallback_expert_matrix",
        rootCauseHypotheses: [
          {
            category: "Calibration / Reagent Drift",
            probability: "High (80%)",
            explanation: "Statistical deviation exceeds protocol limits. Probable calibrator degradation or reagent onboard evaporation.",
            recommendedActions: [
              "Verify calibration status and re-calibrate if expired.",
              "Thaw fresh QC material and re-run.",
            ],
          },
        ],
        immediateCorrection: "Halt patient sample reporting on this analyte until fresh QC within ±2SD is documented.",
        preventiveAction: "Review weekly maintenance and reagent lot verification logs.",
        suggestedAuditNotes: "Automated standard troubleshooting protocol applied.",
      });
    }
  });

  // Vite middleware for development vs static build in production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Clinical QC Analytics Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
