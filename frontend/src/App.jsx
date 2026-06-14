import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, FileText, Cpu, AlertCircle, Sparkles, CheckCircle2 } from "lucide-react";
import UploadSection from "./components/UploadSection";
import ScoreDashboard from "./components/ScoreDashboard";
import LiveOptimizer from "./components/LiveOptimizer";

export default function App() {
  const [activeTab, setActiveTab] = useState("upload");
  const [analysisData, setAnalysisData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);
  
  // Toast & Error state
  const [toast, setToast] = useState({ message: "", visible: false });
  const [errorMsg, setErrorMsg] = useState(null);

  const showToast = (message) => {
    setToast({ message, visible: true });
    setTimeout(() => {
      setToast({ message: "", visible: false });
    }, 3000);
  };

  // Perform PDF + Job Description Analysis
  const handleAnalyze = async (file, jobDescription) => {
    setIsLoading(true);
    setErrorMsg(null);
    
    try {
      const formData = new FormData();
      formData.append("resume", file);
      formData.append("jobDescription", jobDescription);

      const response = await fetch("http://localhost:5000/api/analyze", {
        method: "POST",
        body: formData
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || result.error || "Analysis failed.");
      }

      setAnalysisData(result);
      showToast("Resume Analysis Complete!");
      setActiveTab("results");
    } catch (error) {
      console.error("Analysis Error:", error);
      setErrorMsg(error.message || "An unexpected error occurred during resume analysis.");
    } finally {
      setIsLoading(false);
    }
  };

  // Recalculate scores after inline resume editing
  const handleRecalculate = async (updatedResumeJSON) => {
    setIsRecalculating(true);
    try {
      const response = await fetch("http://localhost:5000/api/recalculate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          resumeJSON: updatedResumeJSON,
          jobJSON: analysisData.jobJSON
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || result.error || "Recalculation failed.");
      }

      setAnalysisData(prev => ({
        ...prev,
        resumeJSON: updatedResumeJSON,
        scoreBreakdown: {
          ...prev.scoreBreakdown,
          totalScore: result.liveTotalScore,
          model1: result.scoreBreakdown.model1,
          model2: result.scoreBreakdown.model2
        }
      }));

      showToast("ATS Score updated!");
      return result;
    } catch (error) {
      console.error("Recalculation Error:", error);
      showToast("Error recalculating score.");
      return null;
    } finally {
      setIsRecalculating(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-black text-zinc-100 overflow-x-hidden font-sans select-none">
      
      {/* Aceternity Grid Background with Radial Mask */}
      <div className="absolute inset-0 bg-grid-white radial-mask pointer-events-none z-0" />
      
      {/* Header / Floating Dock */}
      <header className="sticky top-4 z-50 flex justify-center w-full px-4">
        <div className="flex items-center justify-between w-full max-w-5xl h-16 px-6 glass-panel rounded-full border border-white/10 shadow-2xl backdrop-blur-md">
          
          {/* Logo Section */}
          <div className="flex items-center gap-2.5">
            <div className="relative w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center font-bold text-white shadow-[0_0_15px_rgba(99,102,241,0.5)] overflow-hidden">
              <span className="relative z-10 text-sm">AI</span>
              <div className="absolute inset-0 bg-white/20 animate-pulse" />
            </div>
            <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
              ATS Optimizer
            </span>
          </div>
          
          {/* Floating Dock Tabs */}
          <nav className="flex items-center gap-1.5 bg-white/5 p-1 rounded-full border border-white/5">
            <button 
              className={`relative px-4 py-1.5 text-xs font-semibold rounded-full transition-all duration-300 cursor-pointer ${activeTab === "upload" ? "text-white" : "text-zinc-400 hover:text-zinc-200"}`}
              onClick={() => setActiveTab("upload")}
            >
              {activeTab === "upload" && (
                <motion.div 
                  layoutId="active-pill"
                  className="absolute inset-0 bg-white/10 rounded-full border border-white/10"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" /> Upload & Scan
              </span>
            </button>
            
            <button 
              className={`relative px-4 py-1.5 text-xs font-semibold rounded-full transition-all duration-300 ${!analysisData ? "opacity-40 cursor-not-allowed" : "text-white cursor-pointer hover:text-zinc-200"}`}
              disabled={!analysisData}
              onClick={() => setActiveTab("results")}
            >
              {activeTab === "results" && (
                <motion.div 
                  layoutId="active-pill"
                  className="absolute inset-0 bg-white/10 rounded-full border border-white/10"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" /> Results & Live Optimizer
              </span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 py-10 mt-6">
        
        {/* Error notification banner */}
        <AnimatePresence>
          {errorMsg && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex items-center justify-between p-4 mb-6 rounded-2xl border border-red-500/20 bg-red-500/10 text-red-400"
            >
              <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <div>
                  <strong className="font-semibold text-sm">Analysis Error:</strong> 
                  <span className="text-sm ml-1">{errorMsg}</span>
                </div>
              </div>
              <button 
                onClick={() => setErrorMsg(null)} 
                className="text-red-400 hover:text-red-300 text-lg font-bold leading-none p-1 cursor-pointer"
              >
                ×
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tab Pages */}
        <AnimatePresence mode="wait">
          {activeTab === "upload" ? (
            <motion.div
              key="upload-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            >
              <div className="text-center mb-10 mt-4">
                <motion.h2 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="text-4xl md:text-5xl font-extrabold tracking-tight mb-3 bg-gradient-to-b from-white via-zinc-100 to-zinc-500 bg-clip-text text-transparent"
                >
                  Evaluate & Optimize Your Resume
                </motion.h2>
                <motion.p 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="text-zinc-400 text-base md:text-lg max-w-2xl mx-auto"
                >
                  Upload your resume PDF and paste the target job description. We run three intelligent AI models to score keywords, visual structure, and semantic fit.
                </motion.p>
              </div>
              
              <UploadSection onAnalyze={handleAnalyze} isLoading={isLoading} />
            </motion.div>
          ) : (
            activeTab === "results" && analysisData && (
              <motion.div
                key="results-tab"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                className="flex flex-col gap-16"
              >
                {/* Score Dashboard widget */}
                <ScoreDashboard data={analysisData} />
                
                {/* Visual Separator */}
                <div className="relative flex py-5 items-center">
                  <div className="flex-grow border-t border-white/5"></div>
                  <span className="flex-shrink mx-4 text-xs font-semibold uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-indigo-500" /> Interactive Sandbox & suggestions
                  </span>
                  <div className="flex-grow border-t border-white/5"></div>
                </div>

                {/* Live Optimizer widget */}
                <LiveOptimizer
                  resumeJSON={analysisData.resumeJSON}
                  jobJSON={analysisData.jobJSON}
                  scoreBreakdown={analysisData.scoreBreakdown}
                  recommendations={analysisData.recommendations}
                  onRecalculate={handleRecalculate}
                  isRecalculating={isRecalculating}
                />
              </motion.div>
            )
          )}
        </AnimatePresence>
      </main>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast.visible && (
          <motion.div 
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4.5 py-3 rounded-2xl glass-panel border border-white/10 shadow-2xl backdrop-blur-lg"
          >
            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500" />
            <span className="text-xs font-semibold text-zinc-200">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
