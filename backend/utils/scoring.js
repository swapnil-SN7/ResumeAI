/**
 * Calculate Model 1 score (rules-based scoring)
 * Model 1 weighting:
 * - Keyword/Title Match: 40% (20% Job Title match, 20% Keyword match)
 * - Skill Strength: 20%
 * - Experience Requirement: 15%
 * - Section Completeness: 25%
 */
export function calculateModel1(resumeJSON, jobJSON) {
  // Reconstruct full resume text for text search
  const resumeTexts = [];
  
  if (resumeJSON.summary) resumeTexts.push(resumeJSON.summary);
  
  if (Array.isArray(resumeJSON.skills)) {
    resumeTexts.push(resumeJSON.skills.join(" "));
  }
  
  if (Array.isArray(resumeJSON.experience)) {
    resumeJSON.experience.forEach(exp => {
      if (exp.role) resumeTexts.push(exp.role);
      if (exp.company) resumeTexts.push(exp.company);
      if (exp.description) resumeTexts.push(exp.description);
    });
  }
  
  if (Array.isArray(resumeJSON.projects)) {
    resumeJSON.projects.forEach(proj => {
      if (proj.title) resumeTexts.push(proj.title);
      if (proj.description) resumeTexts.push(proj.description);
      if (Array.isArray(proj.technologies)) resumeTexts.push(proj.technologies.join(" "));
    });
  }
  
  if (Array.isArray(resumeJSON.education)) {
    resumeJSON.education.forEach(edu => {
      if (edu.degree) resumeTexts.push(edu.degree);
      if (edu.field) resumeTexts.push(edu.field);
      if (edu.institution) resumeTexts.push(edu.institution);
    });
  }
  
  const fullResumeTextLower = resumeTexts.join(" ").toLowerCase();

  // 1. KEYWORD & TITLE MATCH (40%)
  // A. Job Title Match (20%)
  let titleScore = 0;
  if (jobJSON.title) {
    const jobTitleLower = jobJSON.title.toLowerCase();
    const jobTitleWords = jobTitleLower.split(/\s+/).filter(w => w.length > 2);
    
    // Check if the actual job title is mentioned in experience roles or resume summary
    let matchedRolesCount = 0;
    if (Array.isArray(resumeJSON.experience)) {
      resumeJSON.experience.forEach(exp => {
        if (exp.role && exp.role.toLowerCase().includes(jobTitleLower)) {
          matchedRolesCount += 2; // Exact role match
        } else if (exp.role) {
          // Check for word overlap
          const roleLower = exp.role.toLowerCase();
          const overlap = jobTitleWords.filter(word => roleLower.includes(word));
          if (overlap.length > 0) {
            matchedRolesCount += overlap.length / jobTitleWords.length;
          }
        }
      });
    }
    
    if (resumeJSON.summary && resumeJSON.summary.toLowerCase().includes(jobTitleLower)) {
      matchedRolesCount += 1;
    }
    
    // Cap title match score at 100
    titleScore = Math.min(100, Math.round(matchedRolesCount * 50));
  } else {
    titleScore = 100; // If no job title target, give full points
  }

  // B. Keyword Match (20%)
  let keywordScore = 0;
  const keywords = jobJSON.keywords || [];
  if (keywords.length > 0) {
    let matchedKeywords = 0;
    keywords.forEach(kw => {
      if (fullResumeTextLower.includes(kw.toLowerCase())) {
        matchedKeywords++;
      }
    });
    keywordScore = Math.round((matchedKeywords / keywords.length) * 100);
  } else {
    keywordScore = 100;
  }

  // 2. SKILL STRENGTH (20%)
  let skillScore = 0;
  const reqSkills = jobJSON.skillsRequired || [];
  const prefSkills = jobJSON.skillsPreferred || [];
  
  const resumeSkillsLower = (resumeJSON.skills || []).map(s => s.toLowerCase());

  if (reqSkills.length === 0 && prefSkills.length === 0) {
    skillScore = 100;
  } else {
    let matchedRequired = 0;
    reqSkills.forEach(skill => {
      // Check for substring match in case of minor spelling / phrasing differences
      const found = resumeSkillsLower.some(resSkill => 
        resSkill.includes(skill.toLowerCase()) || skill.toLowerCase().includes(resSkill)
      );
      if (found) matchedRequired++;
    });

    let matchedPreferred = 0;
    prefSkills.forEach(skill => {
      const found = resumeSkillsLower.some(resSkill => 
        resSkill.includes(skill.toLowerCase()) || skill.toLowerCase().includes(resSkill)
      );
      if (found) matchedPreferred++;
    });

    const reqWeight = prefSkills.length > 0 ? 0.75 : 1.0;
    const prefWeight = prefSkills.length > 0 ? 0.25 : 0.0;

    const reqScoreFraction = reqSkills.length > 0 ? (matchedRequired / reqSkills.length) : 1.0;
    const prefScoreFraction = prefSkills.length > 0 ? (matchedPreferred / prefSkills.length) : 0.0;

    skillScore = Math.round((reqScoreFraction * reqWeight + prefScoreFraction * prefWeight) * 100);
  }

  // 3. EXPERIENCE REQUIREMENT (15%)
  let expScore = 0;
  const reqYears = jobJSON.experienceRequired || 0;
  
  // Calculate total years from experiences
  let candidateYears = 0;
  if (Array.isArray(resumeJSON.experience)) {
    resumeJSON.experience.forEach(exp => {
      if (typeof exp.yearsOfExperience === "number") {
        candidateYears += exp.yearsOfExperience;
      }
    });
  }
  
  // Round to 1 decimal place
  candidateYears = Math.round(candidateYears * 10) / 10;

  if (candidateYears >= reqYears) {
    expScore = 100; // Full score
  } else if (candidateYears >= Math.max(0, reqYears - 2)) {
    expScore = 50; // Partial score
  } else {
    expScore = 0; // Too low/penalty
  }

  // 4. SECTION COMPLETENESS (25%)
  let completenessDetails = {
    personalInfo: false,
    summary: false,
    experience: false,
    education: false,
    skills: false
  };

  if (resumeJSON.personalInfo && 
      resumeJSON.personalInfo.name && 
      (resumeJSON.personalInfo.email || resumeJSON.personalInfo.phone)) {
    completenessDetails.personalInfo = true;
  }
  if (resumeJSON.summary && resumeJSON.summary.trim().length > 10) {
    completenessDetails.summary = true;
  }
  if (Array.isArray(resumeJSON.experience) && resumeJSON.experience.length > 0) {
    completenessDetails.experience = true;
  }
  if (Array.isArray(resumeJSON.education) && resumeJSON.education.length > 0) {
    completenessDetails.education = true;
  }
  if (Array.isArray(resumeJSON.skills) && resumeJSON.skills.length >= 3) {
    completenessDetails.skills = true;
  }

  let completedCount = Object.values(completenessDetails).filter(Boolean).length;
  let completenessScore = completedCount * 20; // max 100

  // Combine to final Model 1 score out of 100
  const model1Score = Math.round(
    0.20 * titleScore +
    0.20 * keywordScore +
    0.20 * skillScore +
    0.15 * expScore +
    0.25 * completenessScore
  );

  return {
    score: model1Score,
    breakdown: {
      titleScore,
      keywordScore,
      skillScore,
      expScore,
      completenessScore,
      candidateYears,
      requiredYears: reqYears
    }
  };
}

/**
 * Calculates Cosine Similarity between two numeric vectors.
 */
export function calculateCosineSimilarity(vecA, vecB) {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length !== vecB.length) {
    return 0;
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Normalizes a Cosine Similarity score from [-1, 1] range to [0, 100] for ATS mapping.
 * Typically Gemini's text-embedding-004 similarity values cluster in the [0.35, 0.85] range.
 */
export function normalizeSimilarityScore(similarity) {
  // Map 0.35 to 0%, 0.85 to 100%
  const minSim = 0.35;
  const maxSim = 0.85;
  
  if (similarity <= minSim) return 0;
  if (similarity >= maxSim) return 100;
  
  return Math.round(((similarity - minSim) / (maxSim - minSim)) * 100);
}
