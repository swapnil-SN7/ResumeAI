import React from "react";
import { Award, AlertTriangle, ShieldCheck, FileText, CheckCircle2, AlertCircle } from "lucide-react";

export default function ScoreDashboard({ data }) {
  if (!data || !data.scoreBreakdown) return null;

  const { totalScore, model1, model2, model3 } = data.scoreBreakdown;

  // Radial progress calculations
  const size = 180;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (totalScore / 100) * circumference;

  // Color mapping based on score value
  const getStrokeColor = (score) => {
    if (score >= 85) return "#6366f1"; // Indigo
    if (score >= 70) return "#10b981"; // Green
    if (score >= 50) return "#f97316"; // Orange
    return "#ef4444"; // Red
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-8 items-start">
      
      {/* Sidebar: Overall Score & Model Breakdown */}
      <div className="flex flex-col gap-6 w-full">
        
        {/* Overall Score Circle Card */}
        <div className="flex flex-col items-center p-6 rounded-3xl border border-white/5 bg-zinc-900/30 backdrop-blur-xl shadow-2xl relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          
          <h4 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-6">
            Overall ATS Score
          </h4>
          
          <div className="relative flex items-center justify-center">
            <svg width={size} height={size} className="transform -rotate-90">
              {/* Background track circle */}
              <circle
                className="text-zinc-800"
                strokeWidth={strokeWidth}
                stroke="currentColor"
                fill="transparent"
                r={radius}
                cx={size / 2}
                cy={size / 2}
              />
              {/* Progress active circle */}
              <circle
                strokeWidth={strokeWidth}
                stroke={getStrokeColor(totalScore)}
                fill="transparent"
                r={radius}
                cx={size / 2}
                cy={size / 2}
                style={{
                  strokeDasharray: `${circumference} ${circumference}`,
                  strokeDashoffset: strokeDashoffset,
                  filter: `drop-shadow(0 0 8px ${getStrokeColor(totalScore)}40)`
                }}
                className="transition-all duration-1000 ease-out"
              />
            </svg>
            
            {/* Center percentage label */}
            <div className="absolute text-center flex flex-col items-center">
              <span 
                className="text-4xl font-extrabold tracking-tighter" 
                style={{ color: getStrokeColor(totalScore) }}
              >
                {totalScore}
              </span>
              <span className="text-xxs uppercase tracking-wider text-zinc-500 mt-0.5">
                of 100 pts
              </span>
            </div>
          </div>

          <div className="mt-6 text-center text-xxs font-medium text-zinc-500 font-mono bg-white/5 px-3 py-1.5 rounded-full border border-white/5">
            equation: 0.6*M1 + 0.3*M2 + 0.1*M3
          </div>
        </div>

        {/* Model 1 Widget (60% weight) */}
        <div className="flex flex-col p-5 rounded-2xl border border-white/5 bg-zinc-900/30 backdrop-blur-xl shadow-xl">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-bold text-zinc-200">Model 1: Criteria Match</span>
            <span className="text-sm font-extrabold text-indigo-400">{model1.score}%</span>
          </div>
          <div className="text-xxs text-zinc-500">
            Weight: 60% of total score
          </div>
          <div className="w-full h-1.5 bg-zinc-800 rounded-full mt-3 overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-1000"
              style={{ width: `${model1.score}%` }} 
            />
          </div>
          
          <div className="flex flex-col gap-2 mt-4.5 border-t border-white/5 pt-3.5">
            <div className="flex justify-between text-xxs text-zinc-400">
              <span>Title Overlap (20%):</span>
              <span className="font-semibold text-zinc-200">{model1.titleScore}/100</span>
            </div>
            <div className="flex justify-between text-xxs text-zinc-400">
              <span>Keywords Found (20%):</span>
              <span className="font-semibold text-zinc-200">{model1.keywordScore}/100</span>
            </div>
            <div className="flex justify-between text-xxs text-zinc-400">
              <span>Skills Strength (20%):</span>
              <span className="font-semibold text-zinc-200">{model1.skillScore}/100</span>
            </div>
            <div className="flex justify-between text-xxs text-zinc-400">
              <span>Years of Exp (15%):</span>
              <span className="font-semibold text-zinc-200">
                {model1.expScore === 100 ? "Full" : model1.expScore === 50 ? "Partial" : "Needs work"} ({model1.candidateYears} yrs)
              </span>
            </div>
            <div className="flex justify-between text-xxs text-zinc-400">
              <span>Completeness (25%):</span>
              <span className="font-semibold text-zinc-200">{model1.completenessScore}/100</span>
            </div>
          </div>
        </div>

        {/* Model 2 Widget (30% weight) */}
        <div className="flex flex-col p-5 rounded-2xl border border-white/5 bg-zinc-900/30 backdrop-blur-xl shadow-xl">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-bold text-zinc-200">Model 2: Semantic Fit</span>
            <span className="text-sm font-extrabold text-purple-400">{model2.score}%</span>
          </div>
          <div className="text-xxs text-zinc-500">
            Weight: 30% of total score
          </div>
          <div className="w-full h-1.5 bg-zinc-800 rounded-full mt-3 overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transition-all duration-1000"
              style={{ width: `${model2.score}%` }} 
            />
          </div>
          
          <div className="flex flex-col gap-2 mt-4.5 border-t border-white/5 pt-3.5">
            <div className="flex justify-between text-xxs text-zinc-400">
              <span>Cosine Similarity:</span>
              <span className="font-semibold text-zinc-200 font-mono">{(model2.cosineSimilarity || 0).toFixed(3)}</span>
            </div>
            <div className="flex justify-between text-xxs text-zinc-400">
              <span>Semantic Fit:</span>
              <span className="font-semibold text-zinc-200">
                {model2.score >= 80 ? "Exceptional" : model2.score >= 60 ? "Good Fit" : "Poor Match"}
              </span>
            </div>
          </div>
        </div>

        {/* Model 3 Widget (10% weight) */}
        <div className="flex flex-col p-5 rounded-2xl border border-white/5 bg-zinc-900/30 backdrop-blur-xl shadow-xl">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-bold text-zinc-200">Model 3: PDF Layout Review</span>
            <span className="text-sm font-extrabold text-sky-400">{model3.score}%</span>
          </div>
          <div className="text-xxs text-zinc-500">
            Weight: 10% of total score
          </div>
          <div className="w-full h-1.5 bg-zinc-800 rounded-full mt-3 overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-sky-500 to-indigo-500 rounded-full transition-all duration-1000"
              style={{ width: `${model3.score}%` }} 
            />
          </div>
          
          <div className="flex flex-col gap-2 mt-4.5 border-t border-white/5 pt-3.5">
            <div className="flex justify-between text-xxs text-zinc-400">
              <span>Formatting Quality:</span>
              <span className="font-semibold text-zinc-200">{model3.formattingScore}/100</span>
            </div>
            <div className="flex justify-between text-xxs text-zinc-400">
              <span>Layout & Hierarchy:</span>
              <span className="font-semibold text-zinc-200">{model3.structureScore}/100</span>
            </div>
            <div className="flex justify-between text-xxs text-zinc-400">
              <span>ATS Parseability:</span>
              <span className="font-semibold text-zinc-200">{model3.atsFriendlinessScore}/100</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content: Layout check details & warnings */}
      <div className="flex flex-col p-6 rounded-3xl border border-white/5 bg-zinc-900/30 backdrop-blur-xl shadow-2xl h-full">
        <div className="flex items-center justify-between border-b border-white/5 pb-4.5 mb-5">
          <h3 className="text-lg font-semibold tracking-tight text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-400" />
            PDF Visual Layout Scan
          </h3>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2.5 py-1 rounded-full">
            Model 3 Result
          </span>
        </div>

        <p className="text-sm text-zinc-400 leading-relaxed mb-6">
          Automated Applicant Tracking Systems (ATS) read resumes top-to-bottom, left-to-right. Complicated layouts—such as custom columns, Canva rating bubbles, visual sidebars, headers, or icons—can easily break the parsing engines.
        </p>

        <h4 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-4.5">
          Detected Formatting Issues ({model3.issues?.length || 0})
        </h4>

        {model3.issues && model3.issues.length > 0 ? (
          <div className="flex flex-col gap-4">
            {model3.issues.map((issue, idx) => {
              const isHigh = issue.impact.toLowerCase() === "high";
              const isMedium = issue.impact.toLowerCase() === "medium";
              
              return (
                <div 
                  key={idx} 
                  className={`flex gap-4 p-4 rounded-xl border bg-black/20 ${
                    isHigh ? "border-red-500/10 border-l-3 border-l-red-500" :
                    isMedium ? "border-amber-500/10 border-l-3 border-l-amber-500" :
                    "border-sky-500/10 border-l-3 border-l-sky-500"
                  }`}
                >
                  <div className="mt-0.5">
                    {isHigh ? (
                      <AlertCircle className="w-4.5 h-4.5 text-red-400 flex-shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4.5 h-4.5 text-amber-400 flex-shrink-0" />
                    )}
                  </div>
                  <div className="flex-grow min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-xs font-bold text-zinc-200">
                        {issue.issue}
                      </span>
                      <span className={`text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded ${
                        isHigh ? "bg-red-500/10 text-red-400" :
                        isMedium ? "bg-amber-500/10 text-amber-400" :
                        "bg-sky-500/10 text-sky-400"
                      }`}>
                        {issue.impact} Impact
                      </span>
                    </div>
                    {issue.suggestion && (
                      <div className="text-xxs text-indigo-300 mt-2.5 bg-indigo-500/5 border border-indigo-500/10 px-3 py-1.5 rounded-lg inline-block">
                        <strong className="font-semibold mr-1">Action:</strong> {issue.suggestion}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-8 rounded-2xl border border-dashed border-emerald-500/20 bg-emerald-500/5 text-center gap-3 mt-2">
            <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.15)]">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h5 className="text-sm font-bold text-emerald-400">Excellent Visual Hierarchy!</h5>
              <p className="text-zinc-500 text-xs mt-1 max-w-sm">
                No major parsing errors, rating indicators, or double-column layouts were identified in this PDF.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
