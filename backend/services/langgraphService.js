import { StateGraph, Annotation } from "@langchain/langgraph";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { HumanMessage } from "@langchain/core/messages";
import {
  calculateModel1,
  calculateCosineSimilarity,
  normalizeSimilarityScore,
} from "../utils/scoring.js";

// console.log("Annotation =", Annotation);
// console.log("Annotation.String =", Annotation.String);
// console.log("Annotation.Object =", Annotation.Object);

function extractJsonFromModelResponse(response) {
  const rawContent = Array.isArray(response?.content)
    ? response.content
        .map((part) => {
          if (typeof part === "string") return part;
          if (part && typeof part.text === "string") return part.text;
          return "";
        })
        .join("")
    : typeof response?.content === "string"
      ? response.content
      : response?.content != null
        ? String(response.content)
        : "";

  const trimmed = rawContent.trim();
  const withoutFences = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "");

  try {
    return JSON.parse(withoutFences);
  } catch {
    const match = withoutFences.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (match) {
      return JSON.parse(match[0]);
    }

    throw new Error(
      `Model response is not valid JSON. Raw content: ${withoutFences.slice(0, 500)}`,
    );
  }
}

// Helper to serialize Resume JSON to a textual description for embeddings
function serializeResumeForEmbedding(resumeJSON) {
  const parts = [];
  if (resumeJSON.summary) parts.push(`Summary: ${resumeJSON.summary}`);
  if (Array.isArray(resumeJSON.skills) && resumeJSON.skills.length > 0) {
    parts.push(`Skills: ${resumeJSON.skills.join(", ")}`);
  }
  if (Array.isArray(resumeJSON.experience)) {
    resumeJSON.experience.forEach((exp) => {
      parts.push(
        `Experience: ${exp.role} at ${exp.company}. Duration: ${exp.duration}. Description: ${exp.description || ""}`,
      );
    });
  }
  if (Array.isArray(resumeJSON.projects)) {
    resumeJSON.projects.forEach((p) => {
      const tech = Array.isArray(p.technologies)
        ? p.technologies.join(", ")
        : "";
      parts.push(
        `Project: ${p.title}. Technologies: ${tech}. Description: ${p.description || ""}`,
      );
    });
  }
  return parts.join("\n");
}

// Helper to serialize Job Description JSON to a textual description for embeddings
function serializeJobForEmbedding(jobJSON) {
  const parts = [];
  if (jobJSON.title) parts.push(`Job Title: ${jobJSON.title}`);
  if (
    Array.isArray(jobJSON.skillsRequired) &&
    jobJSON.skillsRequired.length > 0
  ) {
    parts.push(`Required Skills: ${jobJSON.skillsRequired.join(", ")}`);
  }
  if (
    Array.isArray(jobJSON.skillsPreferred) &&
    jobJSON.skillsPreferred.length > 0
  ) {
    parts.push(`Preferred Skills: ${jobJSON.skillsPreferred.join(", ")}`);
  }
  if (jobJSON.experienceRequired !== undefined) {
    parts.push(`Required Experience: ${jobJSON.experienceRequired} years`);
  }
  if (
    Array.isArray(jobJSON.responsibilities) &&
    jobJSON.responsibilities.length > 0
  ) {
    parts.push(`Responsibilities: ${jobJSON.responsibilities.join("; ")}`);
  }
  return parts.join("\n");
}

// ==========================================
// 1. PRIMARY WORKFLOW GRAPH (Upload & Scan)
// ==========================================

// Define the Graph State Schema
export const ATSState = Annotation.Root({
  resumeText: Annotation({
    default: () => ""
  }),

  resumePdfBuffer: Annotation({
    default: () => null
  }),

  jobDescriptionText: Annotation({
    default: () => ""
  }),

  apiKey: Annotation({
    default: () => ""
  }),

  resumeJSON: Annotation({
    default: () => ({})
  }),

  jobJSON: Annotation({
    default: () => ({})
  }),

  model3Result: Annotation({
    default: () => ({})
  }),

  scoreBreakdown: Annotation({
    default: () => ({})
  }),

  recommendations: Annotation({
    default: () => ({})
  }),
});

// console.dir(ATSState, { depth: null });

// Node A: Parse Resume raw text to structured JSON
const parseResumeNode = async (state) => {
  console.log("===== PARSE RESUME NODE =====");

  console.dir(state, { depth: null });

  const apiKey = state.apiKey || process.env.GEMINI_API_KEY;
  const model = new ChatGoogleGenerativeAI({
    apiKey,
    model: "gemini-2.5-flash",
    modelKwargs: { responseMimeType: "application/json" },
  });

  const prompt = `
    Analyze the following resume text and parse it into a clean structured JSON object matching this schema and remember Return ONLY valid JSON.

Do not include explanations.
Do not include markdown.
Do not include code fences.
Ensure all arrays and objects are valid JSON.:
    {
      "personalInfo": {
        "name": "Candidate Name (or empty if not found)",
        "email": "Email (or empty if not found)",
        "phone": "Phone number (or empty if not found)",
        "location": "City, State/Country (or empty if not found)",
        "linkedin": "LinkedIn URL (or empty if not found)",
        "github": "GitHub URL (or empty if not found)",
        "website": "Portfolio website URL (or empty if not found)"
      },
      "summary": "Brief summary or objective statement of the candidate",
      "experience": [
        {
          "role": "Job Title/Role",
          "company": "Company Name",
          "duration": "e.g., Jan 2022 - Present",
          "startDate": "Start date",
          "endDate": "End date",
          "description": "Responsibilities and achievements",
          "yearsOfExperience": 1.5 (A floating point number representing years of experience in this role, calculated based on start/end dates. If not calculable, estimate it based on details)
        }
      ],
      "skills": ["Array of skills found throughout the resume"],
      "education": [
        {
          "degree": "e.g. Bachelor of Science",
          "field": "e.g. Computer Science",
          "institution": "University/College",
          "graduationYear": "e.g. 2023"
        }
      ],
      "projects": [
        {
          "title": "Project Title",
          "description": "Project details",
          "technologies": ["languages, libraries, framework names used"]
        }
      ],
      "certifications": ["e.g. AWS Certified Solutions Architect"]
    }

    Resume Text:
    """
    ${state.resumeText}
    """
  `;

  const res = await model.invoke(prompt);
  console.log("Raw response ->", res.content);
  const resultJSON = extractJsonFromModelResponse(res);
  console.log("Resulted response:");
console.log(JSON.stringify(resultJSON, null, 2));

  return { resumeJSON: resultJSON };
};

// Node B: Parse Job description raw text to structured JSON
const parseJobNode = async (state) => {
  console.log("===== PARSE JOB NODE =====");
 console.log("resumeJSON from state:");
 console.log(JSON.stringify(state.resumeJSON, null, 2));
  const apiKey = state.apiKey || process.env.GEMINI_API_KEY;
  const model = new ChatGoogleGenerativeAI({
    apiKey,
    model: "gemini-2.5-flash",
    modelKwargs: { responseMimeType: "application/json" },
  });

  const prompt = `
    Analyze the following job description text and parse it into a structured JSON object matching this schema and remember Return ONLY valid JSON.

Do not include explanations.
Do not include markdown.
Do not include code fences.
Ensure all arrays and objects are valid JSON.:
    {
      "title": "Target Job Title",
      "skillsRequired": ["List of core, mandatory skills, frameworks, or languages required"],
      "skillsPreferred": ["List of nice-to-have/preferred skills, certifications, or experience elements"],
      "experienceRequired": 3 (The minimum number of years of experience required as a single integer. If not specified or entry-level, default to 0),
      "educationRequired": "Minimum education level required, e.g. Bachelor's in CS or equivalent",
      "responsibilities": ["Array of key job duties or responsibilities"],
      "keywords": ["Common industry keywords, methodologies (e.g. Agile, CI/CD), or technologies found in this job post for keyword matching"]
    }

    Job Description Text:
    """
    ${state.jobDescriptionText}
    """
  `;

  const res = await model.invoke(prompt);
  console.log("===== JOB RESPONSE =====");
console.log(res.content);
console.log("========================");
  const resultJSON = extractJsonFromModelResponse(res);
  return { jobJSON: resultJSON };
};

// Node C: Multi-modal Node evaluating visual formatting structure from buffer
const analyzePdfLayoutNode = async (state) => {
  if (!state.resumePdfBuffer) {
    return {
      model3Result: {
        formattingScore: 100,
        structureScore: 100,
        atsFriendlinessScore: 100,
        overallScore: 100,
        issues: [],
      },
    };
  }

  const apiKey = state.apiKey || process.env.GEMINI_API_KEY;
  const model = new ChatGoogleGenerativeAI({
    apiKey,
    model: "gemini-2.5-flash",
    modelKwargs: { responseMimeType: "application/json" },
  });

  const message = new HumanMessage({
    content: [
      {
        type: "text",
        text: `
          You are an ATS formatting and resume layout design expert. Review the design, format, and structure of this resume PDF.
          ATS parsers read left-to-right, top-to-bottom, and can get tripped up by complex layouts.

          Analyze the formatting of the document for:
          1. Visual design & consistency (font sizing, alignment, margins, professional appearance)
          2. ATS-friendliness (avoiding complex tables, multi-column blocks that parse incorrectly, icons/graphics instead of text, headers/footers)
          3. Structural clarity (clearly defined section headers, clean bullet point structures, standard formatting)

          Return a structured JSON with:
          - formattingScore: Integer (0 to 100) representing how visually clean, consistent, and readable the design is to a human recruiter.
          - structureScore: Integer (0 to 100) representing the clarity of section headers, structure, and hierarchy.
          - atsFriendlinessScore: Integer (0 to 100) representing how easily an ATS system can parse this without errors.
          - overallScore: Integer (0 to 100) average representation of the PDF's visual layout quality (this will be Model 3's score).
          - issues: Array of objects with issues:
            - issue: Short description of layout formatting issue (e.g. "Uses complex multi-column tables", "Inconsistent font sizes in experience section", "Margins are too narrow")
            - impact: "High", "Medium", or "Low"
            - suggestion: Actionable tip to resolve it.
        `,
      },
      {
        type: "media",
        mimeType: "application/pdf",
        data: state.resumePdfBuffer.toString("base64"),
      },
    ],
  });

  const res = await model.invoke([message]);
  const parsed = extractJsonFromModelResponse(res);
  return { model3Result: parsed };
};

// Node D: Calculate score breakdown for Model 1 (rules) and Model 2 (embeddings)
const calculateScoresNode = async (state) => {
  const apiKey = state.apiKey || process.env.GEMINI_API_KEY;
  console.log("===== CALCULATE SCORES =====");
console.log("resumeJSON =", state.resumeJSON);
console.log("jobJSON =", state.jobJSON);

  // Reconstruct embeddings text blocks
  const resumeEmbText = serializeResumeForEmbedding(state.resumeJSON);
  const jobEmbText = serializeJobForEmbedding(state.jobJSON);

  // Use LangChain GoogleGenerativeAIEmbeddings
const embeddingsModel = new GoogleGenerativeAIEmbeddings({
  apiKey,
  model: "gemini-embedding-2-preview",
});

  // Call embedding API
  const [resEmbedding, jbEmbedding] = await Promise.all([
    embeddingsModel.embedQuery(resumeEmbText),
    embeddingsModel.embedQuery(jobEmbText),
  ]);

  

  // Model 1 Score (Rules-based)
  const model1Details = calculateModel1(state.resumeJSON, state.jobJSON);
  const model1Score = model1Details.score;

  // // Model 2 Score (Similarity)
  const cosineSim = calculateCosineSimilarity(resEmbedding, jbEmbedding);
  const model2Score = normalizeSimilarityScore(cosineSim);

  // Model 3 Score
  const model3Score = state.model3Result.overallScore;

  // Combine Weighted Score (0.6 * M1 + 0.3 * M2 + 0.1 * M3)
  const totalScore = Math.round(
    0.6 * model1Score + 0.3 * model2Score + 0.1 * model3Score,
  );

  return {
    scoreBreakdown: {
      totalScore,
      model1: {
        score: model1Score,
        ...model1Details.breakdown,
      },
      model2: {
        score: model2Score,
        cosineSimilarity: cosineSim,
      },
      model3: {
        score: model3Score,
        formattingScore: state.model3Result.formattingScore,
        structureScore: state.model3Result.structureScore,
        atsFriendlinessScore: state.model3Result.atsFriendlinessScore,
        issues: state.model3Result.issues,
      },
    },
  };
};

// Node E: LLM Node to evaluate sentence rewrites and learning skills recommendations
const generateSuggestionsNode = async (state) => {
  const apiKey = state.apiKey || process.env.GEMINI_API_KEY;
  const model = new ChatGoogleGenerativeAI({
    apiKey,
    model: "gemini-2.5-flash",
    modelKwargs: { responseMimeType: "application/json" },
  });

  const prompt = `
    You are an expert career coach and resume writer. Compare the candidate's parsed Resume JSON with the parsed Job Description JSON.
    Provide actionable feedback:
    1. Identify specific sentences in the candidate's resume (e.g., summary or experience bullet points) that can be improved to align better with the job requirements. Provide a rewrite (improvised version) showing how to include action verbs, quantifiable metrics, or key technologies from the job description.
    2. Identify critical skills missing from the candidate's resume that are requested in the job description, along with a reason why they should learn or show this skill.

    Return a structured JSON object matching this schema:
    {
      "sentenceImprovements": [
        {
          "original": "The original sentence or bullet point found in the resume",
          "improved": "The newly rewritten/improved sentence containing achievements, impact, or keywords",
          "rationale": "Why this change makes the resume stronger and how it relates to the job",
          "section": "The section this belongs to (e.g., 'Summary', 'Experience - Software Engineer at Google', 'Projects - Portfolio Website')"
        }
      ],
      "missingSkills": [
        {
          "skill": "Name of missing skill",
          "importance": "High" or "Medium" or "Low",
          "reason": "Why this skill is relevant based on the job description duties"
        }
      ]
    }

    Resume JSON:
    ${JSON.stringify(state.resumeJSON, null, 2)}

    Job Description JSON:
    ${JSON.stringify(state.jobJSON, null, 2)}
  `;

  const res = await model.invoke(prompt);
  const parsed = extractJsonFromModelResponse(res);

  return {
    recommendations: {
      sentenceImprovements: parsed.sentenceImprovements || [],
      missingSkills: parsed.missingSkills || [],
    },
  };
};

// Compile the Upload & Scan workflow graph
export const atsWorkflowGraph = new StateGraph(ATSState)
  .addNode("parseResume", parseResumeNode)
  .addNode("parseJob", parseJobNode)
  .addNode("analyzePdfLayout", analyzePdfLayoutNode)
  .addNode("calculateScores", calculateScoresNode)
  .addNode("generateSuggestions", generateSuggestionsNode)
  .addEdge("__start__", "parseResume")
  .addEdge("__start__", "parseJob")
  .addEdge("__start__", "analyzePdfLayout")
  .addEdge("parseResume", "calculateScores")
  .addEdge("parseJob", "calculateScores")
  .addEdge("analyzePdfLayout", "calculateScores")
  .addEdge("parseResume", "generateSuggestions")
  .addEdge("parseJob", "generateSuggestions")
  .addEdge("calculateScores", "__end__")
  .addEdge("generateSuggestions", "__end__")
  .compile();

// ==========================================
// 2. LIVE RECALCULATION GRAPH
// ==========================================

// Define the Recalculation Graph State Schema
export const RecalcState = Annotation.Root({
  resumeJSON: Annotation({
    default: () => ({})
  }),

  jobJSON: Annotation({
    default: () => ({})
  }),

  apiKey: Annotation({
    default: () => ""
  }),

  scoreBreakdown: Annotation({
    default: () => ({})
  }),
});

// Single Recalculation Node: Computes Model 1 & Model 2 using embeddings
const recalculateNode = async (state) => {
  const apiKey = state.apiKey || process.env.GEMINI_API_KEY;

  // 1. Recalculate Model 1 Score
  const model1Details = calculateModel1(state.resumeJSON, state.jobJSON);
  const model1Score = model1Details.score;

  // 2. Recalculate Model 2 Score
  const resumeEmbText = serializeResumeForEmbedding(state.resumeJSON);
  const jobEmbText = serializeJobForEmbedding(state.jobJSON);

  const embeddingsModel = new GoogleGenerativeAIEmbeddings({
  apiKey,
      model: "gemini-embedding-2-preview",
    });

  const [resEmbedding, jbEmbedding] = await Promise.all([
    embeddingsModel.embedQuery(resumeEmbText),
    embeddingsModel.embedQuery(jobEmbText),
  ]);

  const cosineSim = calculateCosineSimilarity(resEmbedding, jbEmbedding);
  const model2Score = normalizeSimilarityScore(cosineSim);

  // Live Total Score = 0.6 * Model 1 + 0.4 * Model 2
  const liveTotalScore = Math.round(0.6 * model1Score + 0.4 * model2Score);

  return {
    scoreBreakdown: {
      totalScore: liveTotalScore,
      model1: {
        score: model1Score,
        ...model1Details.breakdown,
      },
      model2: {
        score: model2Score,
        cosineSimilarity: cosineSim,
      },
    },
  };
};

// Compile the Recalculation workflow graph
export const recalculateWorkflowGraph = new StateGraph(RecalcState)
  .addNode("recalculate", recalculateNode)
  .addEdge("__start__", "recalculate")
  .addEdge("recalculate", "__end__")
  .compile();
