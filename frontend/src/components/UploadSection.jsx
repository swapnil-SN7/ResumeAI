import React, { useState, useRef } from "react";
import { UploadCloud, FileText, Trash2, X, AlertCircle, Play } from "lucide-react";

export default function UploadSection({ onAnalyze, isLoading }) {
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const validateFile = (selectedFile) => {
    if (!selectedFile) return false;
    
    if (selectedFile.type !== "application/pdf") {
      setError("Please upload a PDF file only.");
      return false;
    }
    
    if (selectedFile.size > 20 * 1024 * 1024) {
      setError("File is too large. Maximum size is 20MB.");
      return false;
    }
    
    setError("");
    return true;
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (validateFile(droppedFile)) {
        setFile(droppedFile);
      }
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (validateFile(selectedFile)) {
        setFile(selectedFile);
      }
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current.click();
  };

  const clearFile = (e) => {
    e.stopPropagation();
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please upload your resume first.");
      return;
    }
    if (!jobDescription.trim() || jobDescription.trim().length < 10) {
      setError("Please provide a job description (at least 10 characters) to proceed.");
      return;
    }
    
    setError("");
    onAnalyze(file, jobDescription);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch mt-4">
      
      {/* Left Card: Resume Upload */}
      <div className="flex flex-col p-6 rounded-3xl border border-white/5 bg-zinc-900/30 backdrop-blur-xl shadow-2xl">
        <h3 className="text-lg font-semibold tracking-tight text-white mb-5 flex items-center gap-2">
          <UploadCloud className="w-5 h-5 text-indigo-400" />
          Upload Resume
        </h3>
        
        <div 
          className={`flex-grow flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-300 ${dragActive ? "border-indigo-500 bg-indigo-500/5 shadow-[0_0_20px_rgba(99,102,241,0.15)]" : "border-white/10 hover:border-white/20 hover:bg-white/[0.01]"}`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={triggerFileInput}
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept=".pdf" 
            style={{ display: "none" }}
          />

          {!file ? (
            <div className="flex flex-col items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 transition-transform duration-300 hover:scale-105">
                <UploadCloud className="w-6 h-6" />
              </div>
              <div>
                <p className="font-semibold text-sm text-zinc-200">
                  Drag & drop your resume PDF
                </p>
                <p className="text-zinc-500 text-xs mt-1">
                  or click to browse files
                </p>
              </div>
              <p className="text-zinc-600 text-xxs bg-white/5 px-2.5 py-1 rounded-full border border-white/5">
                PDF format (Max 20MB)
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 w-full">
              <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl p-3 w-full max-w-sm text-left relative overflow-hidden group">
                <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0 pr-6">
                  <div className="text-xs font-semibold text-zinc-200 truncate" title={file.name}>
                    {file.name}
                  </div>
                  <div className="text-xxs text-zinc-500 mt-0.5">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB
                  </div>
                </div>
                <button 
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-400 hover:text-red-400 hover:bg-red-500/10 hover:border-red-500/20 transition-all cursor-pointer" 
                  onClick={clearFile}
                  title="Remove file"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-zinc-500 text-xs">
                Drag or click another file to replace
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Right Card: Job Description Input */}
      <div className="flex flex-col p-6 rounded-3xl border border-white/5 bg-zinc-900/30 backdrop-blur-xl shadow-2xl">
        <h3 className="text-lg font-semibold tracking-tight text-white mb-5 flex items-center gap-2">
          <FileText className="w-5 h-5 text-purple-400" />
          Job Description
        </h3>
        
        <div className="flex-grow flex flex-col">
          <textarea
            className="w-full h-56 md:h-full min-h-[180px] bg-black/30 border border-white/10 rounded-2xl p-4 text-zinc-200 font-sans text-sm outline-none resize-none transition-all duration-300 focus:border-indigo-500/50 focus:shadow-[0_0_15px_rgba(99,102,241,0.08)] placeholder-zinc-600"
            placeholder="Paste target job requirements details here (experience, mandatory skills, keywords, responsibilities)..."
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
          />
        </div>

        {error && (
          <div className="text-red-400 text-xs mt-4 flex gap-1.5 items-center bg-red-500/5 border border-red-500/10 px-3.5 py-2 rounded-xl">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button 
          className="relative mt-5 w-full h-11 bg-white hover:bg-zinc-100 disabled:bg-zinc-800 disabled:text-zinc-600 disabled:border-zinc-800/40 text-black border border-white/10 font-semibold text-sm rounded-xl cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(255,255,255,0.1)] hover:shadow-[0_4px_25px_rgba(255,255,255,0.15)] transition-all duration-300"
          onClick={handleSubmit} 
          disabled={isLoading || !file || !jobDescription.trim()}
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
              Parsing & Scoring Resume...
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" />
              Analyze Resume & ATS Score
            </>
          )}
        </button>
      </div>
    </div>
  );
}
