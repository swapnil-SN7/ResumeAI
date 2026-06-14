import React, { useState, useEffect } from "react";
import { Sparkles, Plus, Trash2, CheckCircle2, RefreshCw, Briefcase, PlusCircle, AlertTriangle } from "lucide-react";

export default function LiveOptimizer({ resumeJSON, jobJSON, scoreBreakdown, recommendations, onRecalculate, isRecalculating }) {
  const [editedResume, setEditedResume] = useState(JSON.parse(JSON.stringify(resumeJSON)));
  const [skillInput, setSkillInput] = useState("");
  const [appliedImprovements, setAppliedImprovements] = useState([]);
  const [recalcScoreBreakdown, setRecalcScoreBreakdown] = useState(null);
  
  useEffect(() => {
    setEditedResume(JSON.parse(JSON.stringify(resumeJSON)));
    setRecalcScoreBreakdown(null);
    setAppliedImprovements([]);
  }, [resumeJSON]);

  const activeScoreDetails = recalcScoreBreakdown || scoreBreakdown;
  const currentTotalScore = activeScoreDetails.totalScore;
  const currentModel1 = activeScoreDetails.model1;
  const currentModel2 = activeScoreDetails.model2;

  const handlePersonalInfoChange = (field, value) => {
    const updated = { ...editedResume };
    if (!updated.personalInfo) updated.personalInfo = {};
    updated.personalInfo[field] = value;
    setEditedResume(updated);
  };

  const handleSummaryChange = (value) => {
    const updated = { ...editedResume, summary: value };
    setEditedResume(updated);
  };

  const handleExperienceChange = (index, field, value) => {
    const updated = { ...editedResume };
    if (!Array.isArray(updated.experience)) updated.experience = [];
    
    let finalVal = value;
    if (field === "yearsOfExperience") {
      finalVal = parseFloat(value) || 0;
    }
    
    updated.experience[index] = {
      ...updated.experience[index],
      [field]: finalVal
    };
    setEditedResume(updated);
  };

  const addExperience = () => {
    const updated = { ...editedResume };
    if (!Array.isArray(updated.experience)) updated.experience = [];
    updated.experience.push({
      role: "",
      company: "",
      duration: "",
      description: "",
      yearsOfExperience: 0
    });
    setEditedResume(updated);
  };

  const removeExperience = (index) => {
    const updated = { ...editedResume };
    updated.experience.splice(index, 1);
    setEditedResume(updated);
  };

  const handleAddSkill = (e) => {
    if (e.key === "Enter" && skillInput.trim()) {
      e.preventDefault();
      const newSkill = skillInput.trim();
      const updated = { ...editedResume };
      if (!Array.isArray(updated.skills)) updated.skills = [];
      
      if (!updated.skills.map(s => s.toLowerCase()).includes(newSkill.toLowerCase())) {
        updated.skills.push(newSkill);
      }
      setEditedResume(updated);
      setSkillInput("");
    }
  };

  const removeSkill = (index) => {
    const updated = { ...editedResume };
    updated.skills.splice(index, 1);
    setEditedResume(updated);
  };

  const addMissingSkill = (skillName) => {
    const updated = { ...editedResume };
    if (!Array.isArray(updated.skills)) updated.skills = [];
    
    if (!updated.skills.map(s => s.toLowerCase()).includes(skillName.toLowerCase())) {
      updated.skills.push(skillName);
      setEditedResume(updated);
      handleRecalculate(updated);
    }
  };

  const applySentenceImprovement = (originalText, improvedText, suggestionIndex) => {
    const updated = { ...editedResume };
    let found = false;

    if (updated.summary && updated.summary.toLowerCase().includes(originalText.toLowerCase())) {
      updated.summary = replaceCaseInsensitive(updated.summary, originalText, improvedText);
      found = true;
    }

    if (!found && Array.isArray(updated.experience)) {
      updated.experience = updated.experience.map(exp => {
        if (exp.description && exp.description.toLowerCase().includes(originalText.toLowerCase())) {
          found = true;
          return {
            ...exp,
            description: replaceCaseInsensitive(exp.description, originalText, improvedText)
          };
        }
        return exp;
      });
    }

    if (!found && Array.isArray(updated.projects)) {
      updated.projects = updated.projects.map(proj => {
        if (proj.description && proj.description.toLowerCase().includes(originalText.toLowerCase())) {
          found = true;
          return {
            ...proj,
            description: replaceCaseInsensitive(proj.description, originalText, improvedText)
          };
        }
        return proj;
      });
    }

    if (found) {
      setEditedResume(updated);
      setAppliedImprovements(prev => [...prev, originalText]);
      handleRecalculate(updated);
    } else {
      alert("Could not automatically find the sentence. Copy & paste the improved version manually.");
    }
  };

  const replaceCaseInsensitive = (fullText, search, replace) => {
    const index = fullText.toLowerCase().indexOf(search.toLowerCase());
    if (index === -1) return fullText;
    return fullText.substring(0, index) + replace + fullText.substring(index + search.length);
  };

  const handleRecalculate = async (customResumeState) => {
    const resumeToCalculate = customResumeState || editedResume;
    const response = await onRecalculate(resumeToCalculate);
    if (response && response.success) {
      setRecalcScoreBreakdown(response.scoreBreakdown);
    }
  };

  const initialScore = scoreBreakdown.totalScore;
  const scoreDiff = currentTotalScore - initialScore;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-8 items-start">
      
      {/* Left Workspace: Resume Content Editor Form Fields */}
      <div className="flex flex-col p-6 rounded-3xl border border-white/5 bg-zinc-900/30 backdrop-blur-xl shadow-2xl gap-6">
        <div className="flex items-center justify-between border-b border-white/5 pb-4.5 mb-2">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-white">Resume Content Sandbox</h3>
            <p className="text-xxs text-zinc-500 mt-1">
              Modify elements in real time and see changes computed live.
            </p>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-white/5 text-zinc-400 border border-white/10 px-2.5 py-1 rounded-full">
            Interactive Editor
          </span>
        </div>

        {/* Section: Personal Info */}
        <div className="flex flex-col gap-4">
          <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-widest border-b border-white/5 pb-2">
            Personal Information
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-zinc-500 font-semibold">Name</label>
              <input 
                type="text" 
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:border-indigo-500/50 outline-none transition-all duration-300" 
                value={editedResume.personalInfo?.name || ""} 
                onChange={(e) => handlePersonalInfoChange("name", e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-zinc-500 font-semibold">Email</label>
              <input 
                type="email" 
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:border-indigo-500/50 outline-none transition-all duration-300" 
                value={editedResume.personalInfo?.email || ""} 
                onChange={(e) => handlePersonalInfoChange("email", e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-zinc-500 font-semibold">Phone</label>
              <input 
                type="text" 
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:border-indigo-500/50 outline-none transition-all duration-300" 
                value={editedResume.personalInfo?.phone || ""} 
                onChange={(e) => handlePersonalInfoChange("phone", e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-zinc-500 font-semibold">Location</label>
              <input 
                type="text" 
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:border-indigo-500/50 outline-none transition-all duration-300" 
                value={editedResume.personalInfo?.location || ""} 
                onChange={(e) => handlePersonalInfoChange("location", e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Section: Summary */}
        <div className="flex flex-col gap-3.5 mt-2">
          <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-widest border-b border-white/5 pb-2">
            Professional Summary
          </h4>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-zinc-500 font-semibold">Summary details (Optimize key impact metrics)</label>
            <textarea 
              className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm text-zinc-200 focus:border-indigo-500/50 outline-none resize-none h-28 transition-all duration-300" 
              value={editedResume.summary || ""} 
              onChange={(e) => handleSummaryChange(e.target.value)}
            />
          </div>
        </div>

        {/* Section: Skills Tags */}
        <div className="flex flex-col gap-3.5 mt-2">
          <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-widest border-b border-white/5 pb-2">
            Skills & Competencies
          </h4>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-zinc-500 font-semibold">Add missing keywords (Press Enter to save tags)</label>
            <div className="flex flex-wrap items-center gap-2 p-3 bg-black/30 border border-white/10 rounded-2xl min-h-[50px] w-full">
              {(editedResume.skills || []).map((skill, idx) => (
                <span 
                  key={idx} 
                  className="text-xs font-semibold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all duration-200 hover:bg-indigo-500/25"
                >
                  {skill}
                  <button 
                    className="p-0.5 rounded-full hover:bg-indigo-500/20 text-indigo-300 hover:text-red-400 cursor-pointer" 
                    onClick={() => removeSkill(idx)}
                  >
                    <Plus className="w-3 h-3 transform rotate-45" />
                  </button>
                </span>
              ))}
              <input 
                type="text" 
                className="flex-1 bg-transparent text-sm text-zinc-200 outline-none border-none min-w-[140px] px-1 placeholder-zinc-700" 
                placeholder="Type skill and press Enter..."
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={handleAddSkill}
              />
            </div>
          </div>
        </div>

        {/* Section: Work Experience */}
        <div className="flex flex-col gap-4.5 mt-2">
          <div className="flex justify-between items-center border-b border-white/5 pb-2">
            <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-widest">
              Work History
            </h4>
            <button 
              className="text-[10px] font-bold uppercase tracking-wider text-zinc-200 bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer transition-all duration-300" 
              onClick={addExperience}
            >
              <PlusCircle className="w-3.5 h-3.5 text-indigo-400" /> Add Role
            </button>
          </div>

          <div className="flex flex-col gap-4">
            {(editedResume.experience || []).map((exp, idx) => (
              <div 
                key={idx} 
                className="flex flex-col p-4.5 rounded-2xl border border-white/5 bg-zinc-900/10 hover:bg-zinc-900/20 relative group transition-colors duration-300 relative pr-32"
              >
                <button 
                  className="absolute right-4.5 top-4.5 text-xxs font-bold text-red-400/70 hover:text-red-400 bg-red-500/5 hover:bg-red-500/10 border border-red-500/10 px-2.5 py-1 rounded-lg cursor-pointer transition-all" 
                  onClick={() => removeExperience(idx)}
                >
                  Remove Role
                </button>
                
                <div className="grid grid-cols-1 sm:grid-cols-[2fr_2fr_1fr] gap-4 mb-4 mt-2">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xxs text-zinc-500 font-semibold">Job Title</label>
                    <input 
                      type="text" 
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-zinc-200 focus:border-indigo-500/50 outline-none transition-all" 
                      value={exp.role || ""} 
                      onChange={(e) => handleExperienceChange(idx, "role", e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xxs text-zinc-500 font-semibold">Company</label>
                    <input 
                      type="text" 
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-zinc-200 focus:border-indigo-500/50 outline-none transition-all" 
                      value={exp.company || ""} 
                      onChange={(e) => handleExperienceChange(idx, "company", e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xxs text-zinc-500 font-semibold">Years Exp</label>
                    <input 
                      type="number" 
                      step="0.5"
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-zinc-200 focus:border-indigo-500/50 outline-none transition-all" 
                      value={exp.yearsOfExperience || 0} 
                      onChange={(e) => handleExperienceChange(idx, "yearsOfExperience", e.target.value)}
                    />
                  </div>
                </div>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-xxs text-zinc-500 font-semibold">Description & Achievements</label>
                  <textarea 
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-zinc-200 focus:border-indigo-500/50 outline-none h-20 resize-none transition-all" 
                    value={exp.description || ""} 
                    onChange={(e) => handleExperienceChange(idx, "description", e.target.value)}
                  />
                </div>
              </div>
            ))}

            {(!editedResume.experience || editedResume.experience.length === 0) && (
              <div className="text-center text-zinc-500 text-xs py-8 border border-dashed border-white/5 rounded-2xl bg-white/[0.01]">
                No experience records added yet. Click "+ Add Role" to start.
              </div>
            )}
          </div>
        </div>

        <button 
          className="w-full h-11 bg-white hover:bg-zinc-100 text-black border border-white/10 font-semibold text-sm rounded-xl cursor-pointer shadow-[0_4px_20px_rgba(255,255,255,0.08)] flex items-center justify-center gap-2 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed mt-4"
          onClick={() => handleRecalculate()}
          disabled={isRecalculating}
        >
          {isRecalculating ? (
            <>
              <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
              Recalculating...
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4" /> Recalculate ATS Score
            </>
          )}
        </button>
      </div>

      {/* Right Sidebar: Real-Time Score Tracker and Improvements List */}
      <div className="flex flex-col gap-6 lg:sticky lg:top-24 h-fit w-full">
        
        {/* Live Score Widget Card */}
        <div 
          className="flex flex-col p-6 rounded-3xl border bg-zinc-950/80 backdrop-blur-xl shadow-2xl relative overflow-hidden group transition-all duration-500"
          style={{ borderColor: currentTotalScore >= initialScore ? "rgba(16, 185, 129, 0.2)" : "rgba(255,255,255,0.05)" }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          
          <h4 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-4">
            Live Sandbox Score
          </h4>
          
          <div className="flex items-baseline gap-2.5">
            <span className="text-5xl font-extrabold tracking-tighter text-white">{currentTotalScore}</span>
            <span className="text-zinc-500 text-sm font-semibold">/ 100</span>
            
            {scoreDiff > 0 && (
              <span className="ml-auto text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full animate-pulse">
                +{scoreDiff} pts gained
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 text-[10px] text-zinc-500 font-mono mt-3 mb-5">
            <span>Formula:</span>
            <span>0.6 * Model 1 + 0.4 * Model 2</span>
          </div>

          <div className="flex flex-col gap-3.5">
            <div>
              <div className="flex justify-between text-xs mb-1.5 font-medium">
                <span className="text-zinc-400">Model 1 (Rule Match):</span>
                <span className="text-indigo-400">{currentModel1.score}%</span>
              </div>
              <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500 rounded-full transition-all duration-600" style={{ width: `${currentModel1.score}%` }} />
              </div>
            </div>
            
            <div>
              <div className="flex justify-between text-xs mb-1.5 font-medium">
                <span className="text-zinc-400">Model 2 (Semantic Fit):</span>
                <span className="text-purple-400">{currentModel2.score}%</span>
              </div>
              <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-purple-500 rounded-full transition-all duration-600" style={{ width: `${currentModel2.score}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Missing Skills Card */}
        <div className="flex flex-col p-5 rounded-3xl border border-white/5 bg-zinc-900/30 backdrop-blur-xl shadow-2xl">
          <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-widest border-b border-white/5 pb-3 mb-4 flex items-center justify-between">
            <span>Missing Skills ({recommendations.missingSkills?.length || 0})</span>
          </h4>
          <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
            {recommendations.missingSkills && recommendations.missingSkills.length > 0 ? (
              recommendations.missingSkills.map((sk, idx) => {
                const alreadyAdded = (editedResume.skills || [])
                  .map(s => s.toLowerCase())
                  .includes(sk.skill.toLowerCase());
                
                const isHigh = sk.importance.toLowerCase() === "high";
                  
                return (
                  <div key={idx} className="flex items-center gap-3 p-3 rounded-xl border border-white/5 bg-black/10 hover:bg-black/25 transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-xs font-bold text-zinc-200 truncate">{sk.skill}</span>
                        <span className={`text-[8px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                          isHigh ? "bg-red-500/10 text-red-400 border border-red-500/15" : "bg-amber-500/10 text-amber-400 border border-amber-500/15"
                        }`}>
                          {sk.importance}
                        </span>
                      </div>
                      <div className="text-[10px] text-zinc-500 mt-1 truncate" title={sk.reason}>{sk.reason}</div>
                    </div>
                    {!alreadyAdded ? (
                      <button 
                        className="text-[10px] font-bold text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/25 px-2.5 py-1.5 rounded-lg cursor-pointer transition-all" 
                        onClick={() => addMissingSkill(sk.skill)}
                      >
                        + Add
                      </button>
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded">
                        Added ✓
                      </span>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="text-center text-emerald-400 text-xs py-4 flex gap-1.5 items-center justify-center bg-emerald-500/5 rounded-xl border border-emerald-500/10">
                <CheckCircle2 className="w-4 h-4" /> All required skills are present!
              </div>
            )}
          </div>
        </div>

        {/* Sentence Improvements suggestions list */}
        <div className="flex flex-col p-5 rounded-3xl border border-white/5 bg-zinc-900/30 backdrop-blur-xl shadow-2xl">
          <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-widest border-b border-white/5 pb-3 mb-4">
            AI Sentence Improver
          </h4>
          <div className="flex flex-col gap-4 max-h-[380px] overflow-y-auto pr-1">
            {recommendations.sentenceImprovements && recommendations.sentenceImprovements.length > 0 ? (
              recommendations.sentenceImprovements.map((sug, idx) => {
                const isApplied = appliedImprovements.includes(sug.original);
                
                return (
                  <div key={idx} className="flex flex-col p-3 rounded-xl border border-white/5 bg-black/10 hover:border-white/10 transition-colors">
                    <div className="text-[9px] font-extrabold uppercase tracking-widest text-purple-400 mb-2">
                      {sug.section}
                    </div>
                    
                    <div className="flex flex-col gap-2 text-xxs leading-relaxed">
                      <div className="text-zinc-500 line-through pl-2 border-l border-zinc-700">
                        "{sug.original}"
                      </div>
                      <div className="text-zinc-200 bg-emerald-500/5 border border-emerald-500/10 px-2 py-1.5 rounded-lg border-l-3 border-l-emerald-500">
                        "{sug.improved}"
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between gap-4 mt-3 border-t border-white/5 pt-2.5">
                      <span className="text-[10px] text-zinc-500 truncate" title={sug.rationale}>
                        {sug.rationale}
                      </span>
                      
                      {!isApplied ? (
                        <button 
                          className="text-[10px] font-bold text-white bg-indigo-500 hover:bg-indigo-600 border border-indigo-500 px-3 py-1 rounded-lg cursor-pointer transition-all"
                          onClick={() => applySentenceImprovement(sug.original, sug.improved, idx)}
                        >
                          Apply
                        </button>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
                          Applied ✓
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center text-zinc-500 text-xs py-4">
                No sentence improvements suggested.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
