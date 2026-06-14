import express from "express";
import cors from "cors";
import multer from "multer";
import pdf from "pdf-parse";
import dotenv from "dotenv";
import { 
  atsWorkflowGraph, 
  recalculateWorkflowGraph 
} from "./services/langgraphService.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

// Enable CORS and body parsing
app.use(cors());
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));

// Configure multer for file upload in-memory
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 } // 20 MB cap
});

/**
 * Route: POST /api/analyze
 * Extracts text from resume PDF, runs the LangGraph state graph workflow
 * to parse resume & job description, scan layout structure, calculate scores,
 * and fetch career coach optimization tips.
 */
app.post("/api/analyze", upload.single("resume"), async (req, res) => {
  try {
    const jobDescriptionText = req.body.jobDescription;
  
    const activeKey =  process.env.GEMINI_API_KEY;

   

    if (!req.file) {
      return res.status(400).json({ error: "Missing Resume", message: "Please upload a resume PDF file." });
    }

    if (!jobDescriptionText || jobDescriptionText.trim().length < 10) {
      return res.status(400).json({ error: "Missing Job Description", message: "Please provide a valid job description." });
    }

    // 1. Extract Resume Text from PDF using local parser
    let resumeText = "";
    try {
      const pdfData = await pdf(req.file.buffer);
      resumeText = pdfData.text;
      console.log(resumeText);
    } catch (pdfError) {
      console.error("PDF text extraction error:", pdfError);
      return res.status(400).json({ 
        error: "Invalid PDF File", 
        message: "Failed to read text from the uploaded PDF resume. Make sure it is not corrupt." 
      });
    }

    if (!resumeText || resumeText.trim().length < 20) {
      return res.status(400).json({
        error: "Empty Resume Content",
        message: "Could not extract readable text from this PDF. Please make sure it is not scanned/image-only without OCR."
      });
    }

    console.log("Starting LangGraph state graph flow...");

    // Initialize State Graph inputs
    const inputs = {
      resumeText,
      resumePdfBuffer: req.file.buffer,
      jobDescriptionText,
      apiKey: activeKey
    };

    // Invoke State Graph
    console.log("INPUTS SENT TO GRAPH:");
    console.log(inputs);
    const outputs = await atsWorkflowGraph.invoke(inputs);

    res.json({
      success: true,
      resumeJSON: outputs.resumeJSON,
      jobJSON: outputs.jobJSON,
      scoreBreakdown: outputs.scoreBreakdown,
      recommendations: outputs.recommendations
    });

  } catch (error) {
    console.error("Error in /api/analyze LangGraph workflow:", error);
    res.status(500).json({ 
      error: "Analysis Failed", 
      message: error.message || "An unexpected error occurred during processing." 
    });
  }
});

/**
 * Route: POST /api/recalculate
 * Invokes the stateful recalculation sub-graph using modified JSON.
 * Re-runs keyword scoring and regenerates embedding cosines on edits.
 */
app.post("/api/recalculate", async (req, res) => {
  try {
    const { resumeJSON, jobJSON } = req.body;
    
    const activeKey =  process.env.GEMINI_API_KEY;

   

    if (!resumeJSON || !jobJSON) {
      return res.status(400).json({ error: "Invalid Request", message: "Resume JSON and Job JSON are required." });
    }

    console.log("Starting LangGraph live recalculation graph...");

    // Initialize Recalculation Graph inputs
    const inputs = {
      resumeJSON,
      jobJSON,
      apiKey: activeKey
    };

    // Invoke Graph
    const outputs = await recalculateWorkflowGraph.invoke(inputs);

    res.json({
      success: true,
      liveTotalScore: outputs.scoreBreakdown.totalScore,
      scoreBreakdown: outputs.scoreBreakdown
    });

  } catch (error) {
    console.error("Error in /api/recalculate LangGraph workflow:", error);
    res.status(500).json({ 
      error: "Recalculation Failed", 
      message: error.message || "An error occurred during recalculation." 
    });
  }
});

// Start Server
app.listen(port, () => {
  console.log(`ATS scoring  backend running on http://localhost:${port}`);
});
