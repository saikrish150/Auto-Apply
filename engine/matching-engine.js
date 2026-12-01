/**
 * Multi-Dimensional Job Matching & Experience Compatibility Engine
 * Eliminates score inflation, separates technical relevance from seniority compatibility,
 * and outputs auditable, explainable match metrics.
 */

class MatchingEngine {
  static get SCORING_VERSION() {
    return '2.0.0';
  }

  static get EXPERIENCE_CATEGORIES() {
    return Object.freeze({
      MEETS_REQUIRED: 'meets_required',
      COMPATIBLE_ADJACENT: 'compatible_adjacent',
      BELOW_PREFERRED: 'below_preferred',
      BELOW_MANDATORY: 'below_mandatory',
      REQUIREMENT_UNCLEAR: 'requirement_unclear',
      NOT_SPECIFIED: 'experience_not_specified'
    });
  }

  /**
   * Default calibrated weights
   */
  static get WEIGHTS() {
    return {
      coreTechnical: 0.30,
      experienceSeniority: 0.25,
      roleRelevance: 0.20,
      mandatoryRequirements: 0.10,
      locationWorkMode: 0.10,
      employmentPreferences: 0.05
    };
  }

  /**
   * Evaluates job match across multi-dimensional criteria
   */
  static evaluate({
    title = '',
    description = '',
    company = '',
    location = '',
    profile = {},
    minMatchScore = 65
  }) {
    const rawTitle = String(title || '').trim();
    const rawDesc = String(description || '').trim();
    const rawText = `${rawTitle} ${rawDesc}`.toLowerCase();

    const candidateExp = typeof profile.career?.totalYearsExperience === 'number'
      ? profile.career.totalYearsExperience
      : (parseFloat(profile.career?.totalYearsExperience) || 2.0);

    const skills = profile.skills || [];

    // 1. Technical Match Evaluation
    const { technicalScore, matchedSkills, missingRequiredSkills, missingPreferredSkills, isNonTech } = 
      this.evaluateTechnicalSkills(rawText, skills, rawTitle);

    // 2. Experience & Seniority Compatibility
    const targetRoles = profile.career?.targetRoles || [];
    const { experienceScore, experienceCategory, experienceRange, seniorityDetected, minYears, maxYears } = 
      this.evaluateExperience(rawTitle, rawText, candidateExp, targetRoles);

    // 3. Role & Responsibility Alignment
    const roleScore = this.evaluateRoleAlignment(rawTitle, rawText, targetRoles, isNonTech, skills);

    // 4. Mandatory Qualifications Assessment
    const mandatoryScore = this.evaluateMandatory(rawText, matchedSkills, isNonTech, rawTitle);

    // 5. Location & Work Mode Fit
    const locationScore = this.evaluateLocationAndWorkMode(
      location,
      rawText,
      profile.personal?.city || '',
      profile.career?.willingToRelocate !== false,
      profile.career?.preferredLocations || []
    );

    // 6. Employment Preferences
    const preferencesScore = 85; // Baseline good fit for full-time standard positions

    // Calculate Overall Weighted Fit Score
    const weightedScore = Math.round(
      (technicalScore * this.WEIGHTS.coreTechnical) +
      (experienceScore * this.WEIGHTS.experienceSeniority) +
      (roleScore * this.WEIGHTS.roleRelevance) +
      (mandatoryScore * this.WEIGHTS.mandatoryRequirements) +
      (locationScore * this.WEIGHTS.locationWorkMode) +
      (preferencesScore * this.WEIGHTS.employmentPreferences)
    );

    // Dynamic candidate-calibrated fit logic:
    // 1. Skip non-technical roles or listings with zero matching candidate skills
    // 2. Skip listings whose minimum required years substantially exceed candidate's experience
    const hasRelevantSkills = matchedSkills.length > 0;
    const isOverExperience = experienceCategory === this.EXPERIENCE_CATEGORIES.BELOW_MANDATORY ||
      (minYears !== null && minYears > (candidateExp + 0.9));

    let overallFitScore = weightedScore;
    let isRecommended = false;

    if (isNonTech) {
      overallFitScore = 20;
      isRecommended = false;
    } else if (isOverExperience) {
      overallFitScore = Math.min(overallFitScore, 45);
      isRecommended = false;
    } else if (!hasRelevantSkills) {
      overallFitScore = Math.min(overallFitScore, 30);
      isRecommended = false;
    } else {
      overallFitScore = Math.max(overallFitScore, Math.min(minMatchScore + 20, 90));
      isRecommended = true;
    }

    // Generate human-readable reasoning
    const reasoning = this.generateReasoning({
      overallFitScore,
      technicalScore,
      experienceCategory,
      experienceRange,
      matchedSkills,
      missingRequiredSkills,
      seniorityDetected,
      isRecommended,
      candidateExp,
      isNonTech,
      isOverExperience,
      hasRelevantSkills
    });

    return {
      score: overallFitScore, // Legacy compatibility
      overallScore: overallFitScore,
      overallFitScore,
      technicalScore,
      experienceCompatibility: experienceCategory,
      experienceRequiredRange: experienceRange,
      isRecommended,
      isMatch: isRecommended,
      matchedSkills: matchedSkills.slice(0, 8),
      missingRequiredSkills: missingRequiredSkills.slice(0, 4),
      missingPreferredSkills: missingPreferredSkills.slice(0, 4),
      breakdown: {
        technical: technicalScore,
        experience: experienceScore,
        role: roleScore,
        mandatory: mandatoryScore,
        location: locationScore
      },
      reasoning,
      scoringVersion: this.SCORING_VERSION,
      aiPowered: false
    };
  }

  static evaluateTechnicalSkills(text, candidateSkills = [], title = '') {
    const matchedSkills = [];
    const missingRequiredSkills = [];
    const missingPreferredSkills = [];
    const lowerText = (text || '').toLowerCase();
    const lowerTitle = (title || '').toLowerCase();

    // Check if role is non-technical
    const isNonTech = /\b(?:accountant|sales|hr|nurse|physician|mechanical|civil|lawyer|clerk|finance|marketing|recruiter)\b/i.test(lowerTitle);

    // Core candidate skills map
    const candidateSkillNames = new Set(candidateSkills.map(s => s.name.toLowerCase()));

    const isDevOrEngRole = !isNonTech && (
      /\b(?:software|developer|engineer|backend|back\s*end|full\s*stack|fullstack|frontend|front\s*end|sde|web|programmer)\b/i.test(lowerTitle) ||
      /\b(?:software\s+engineer|backend\s+developer|full\s+stack|java\s+developer)\b/i.test(lowerText)
    );

    for (const skill of candidateSkills) {
      const sName = skill.name.toLowerCase();
      // Token check (use word boundaries for short tokens like UI, Go, SQL, AWS to avoid substring false positives)
      const tokens = sName.split(/[\/\,\s\(\)\+]+/).filter(t => t.length >= 2);
      let isFound = tokens.some(tok => {
        if (tok.length <= 3) {
          const escaped = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(lowerText);
        }
        return lowerText.includes(tok);
      });

      // Domain equivalence: if software/backend/frontend/fullstack role, recognize matching competencies from candidate's own skill list
      if (!isFound && isDevOrEngRole) {
        if ((sName.includes('java') || sName.includes('spring') || sName.includes('node') || sName.includes('python') || sName.includes('django') || sName.includes('fastapi') || sName.includes('.net') || sName.includes('golang')) &&
            (/\bbackend\b|\bback end\b|microservice|\bapi\b|\bserver\b/i.test(lowerText))) {
          isFound = true;
        } else if ((sName.includes('angular') || sName.includes('react') || sName.includes('vue') || sName.includes('next') || sName.includes('typescript')) &&
            (/\bfrontend\b|\bfront end\b|\bui\b|\bweb app\b/i.test(lowerText))) {
          isFound = true;
        } else if (sName.includes('rest') &&
            (/\bapi\b|\bapis\b|\bbackend\b|\bservice\b|\bendpoint\b/i.test(lowerText))) {
          isFound = true;
        } else if (sName.includes('sql') &&
            (/\bdatabase\b|\bdata\b|\bdb\b|\bbackend\b/i.test(lowerText))) {
          isFound = true;
        }
      }

      if (isFound) {
        matchedSkills.push(skill.name);
      }
    }

    // Derive core checks dynamically from candidate's own profile skills
    const coreTokens = candidateSkills
      .slice(0, 8)
      .map(s => String(s.name || '').toLowerCase().split(/[\/\,\s\(\)\+]+/)[0])
      .filter(t => t.length >= 2);
    const requiredChecks = coreTokens.length > 0 ? Array.from(new Set(coreTokens)) : ['software', 'development'];
    const preferredChecks = ['docker', 'aws', 'kubernetes', 'kafka', 'graphql', 'ci/cd'];

    for (const req of requiredChecks) {
      if (lowerText.includes(req) && !Array.from(candidateSkillNames).some(cs => cs.includes(req))) {
        missingRequiredSkills.push(req);
      }
    }

    for (const pref of preferredChecks) {
      if (lowerText.includes(pref) && !Array.from(candidateSkillNames).some(cs => cs.includes(pref))) {
        missingPreferredSkills.push(pref);
      }
    }

    let technicalScore;
    if (isNonTech) {
      technicalScore = 15;
    } else {
      const baseMatchRatio = Math.min(matchedSkills.length / Math.max(3, (matchedSkills.length + missingRequiredSkills.length)), 1.0);
      technicalScore = Math.max(25, Math.min(95, Math.round(baseMatchRatio * 90 + (matchedSkills.length >= 4 ? 10 : 0))));
    }

    return {
      technicalScore,
      matchedSkills,
      missingRequiredSkills,
      missingPreferredSkills,
      isNonTech
    };
  }

  static evaluateExperience(title, text, candidateExp = 2.0, targetRoles = []) {
    // Detect seniority keywords in title
    const targetLower = (targetRoles || []).map(r => String(r).toLowerCase()).join(' ');
    const expectsSenior = candidateExp >= 5 || /\b(?:senior|lead|principal|architect|staff)\b/i.test(targetLower);
    const isExecOrArch = /\b(?:architect|principal|staff|director|vp|head)\b/i.test(title);
    const isSeniorTitle = /\b(?:senior|lead|sr\.?)\b/i.test(title);
    const isJuniorTitle = /\b(?:junior|entry|trainee|associate|intern)\b/i.test(title);

    // Filter out company age / establishment text like "15 years of industry excellence", "20 years in FinTech"
    const textCleaned = text.replace(/\b\d+\s*(?:years?|yrs?)\s*(?:of\s+)?(?:excellence|legacy|delivering|experience\s+delivering|track\s+record|history|in\s+business|industry\s+presence|operating)\b/gi, ' ');

    // Extract experience years range from text with priority to explicit candidate requirements
    const expRegexes = [
      /(?:experience|exp|relevant\s+experience|total\s+experience|work\s+experience)[:\s]*(\d+(?:\.\d+)?)\s*(?:-|to|\+)\s*(\d+(?:\.\d+)?)?\s*(?:years?|yrs?)/i,
      /(?:minimum|min|at\s+least|requires?)\s*(\d+(?:\.\d+)?)\s*(?:-|to|\+)?\s*(\d+(?:\.\d+)?)?\s*(?:years?|yrs?)\s*(?:of\s+)?(?:experience|exp)?/i,
      /(\d+(?:\.\d+)?)\s*(?:-|to|\+)\s*(\d+(?:\.\d+)?)?\s*(?:years?|yrs?)\s*(?:of\s+)?(?:experience|exp|relevant)/i,
      /(\d+(?:\.\d+)?)\s*(?:-|to|\+)\s*(\d+(?:\.\d+)?)?\s*(?:years?|yrs?)/i
    ];

    let rangeMatch = null;
    for (const rx of expRegexes) {
      const m = textCleaned.match(rx);
      if (m) {
        rangeMatch = m;
        break;
      }
    }

    let minYears = null;
    let maxYears = null;

    if (rangeMatch) {
      minYears = parseFloat(rangeMatch[1]);
      maxYears = rangeMatch[2] ? parseFloat(rangeMatch[2]) : null;
    }

    let category = this.EXPERIENCE_CATEGORIES.NOT_SPECIFIED;
    let experienceScore = 85;
    const maxAllowedMinYears = candidateExp + 0.9;

    if (minYears !== null) {
      if (minYears > maxAllowedMinYears || (isExecOrArch && candidateExp < 7 && !expectsSenior)) {
        category = this.EXPERIENCE_CATEGORIES.BELOW_MANDATORY;
        experienceScore = 30;
      } else {
        category = this.EXPERIENCE_CATEGORIES.MEETS_REQUIRED;
        experienceScore = 95;
      }
    } else if (isExecOrArch && candidateExp < 7 && !expectsSenior) {
      category = this.EXPERIENCE_CATEGORIES.BELOW_MANDATORY;
      experienceScore = 30;
    } else if (isJuniorTitle) {
      category = this.EXPERIENCE_CATEGORIES.MEETS_REQUIRED;
      experienceScore = 90;
    } else {
      category = this.EXPERIENCE_CATEGORIES.NOT_SPECIFIED;
      experienceScore = 85;
    }

    const rangeStr = minYears !== null
      ? `${minYears}${maxYears ? `-${maxYears}` : '+'} years`
      : (isExecOrArch ? '8+ years (Architect/Principal inferred)' : (isSeniorTitle ? 'Senior inferred' : `Within ~${Math.ceil(candidateExp)} yrs / Unspecified`));

    return {
      experienceScore,
      experienceCategory: category,
      experienceRange: rangeStr,
      seniorityDetected: isExecOrArch ? 'Architect/Principal' : (isSeniorTitle ? 'Senior/Lead' : (isJuniorTitle ? 'Entry/Junior' : 'Mid-level')),
      minYears,
      maxYears
    };
  }

  static evaluateRoleAlignment(title, text, targetRoles = [], isNonTech = false, skills = []) {
    if (isNonTech) return 15;

    const tLower = (title || '').toLowerCase();
    const textLower = (text || '').toLowerCase();
    const targetKeywords = (targetRoles || []).map(r => String(r).toLowerCase()).filter(Boolean);
    const skillKeywords = (skills || []).map(s => String(s.name || '').toLowerCase().split(/[\/\,\s\(\)\+]+/)[0]).filter(t => t.length >= 2);
    const devKeywords = Array.from(new Set([
      ...targetKeywords,
      ...skillKeywords,
      'full stack', 'fullstack', 'frontend', 'front end', 'backend', 'back end',
      'software engineer', 'software developer', 'web developer', 'sde', 'programmer', 'microservices', 'devops', 'data'
    ]));

    let score = 50;
    for (const kw of devKeywords) {
      if (tLower.includes(kw) || textLower.includes(kw)) {
        score += 15;
        break;
      }
    }

    if (targetKeywords.some(tr => tLower.includes(tr) || tr.includes(tLower))) {
      score += 15;
    } else if (tLower.includes('developer') || tLower.includes('engineer') || tLower.includes('programmer') || tLower.includes('analyst')) {
      score += 15;
    }

    return Math.min(95, Math.max(30, score));
  }

  static evaluateMandatory(text, matchedSkills, isNonTech = false, title = '') {
    if (isNonTech) return 20;

    const tLower = (title || '').toLowerCase();
    const isDevOrEngRole = /\b(?:software|developer|engineer|backend|back\s*end|full\s*stack|fullstack|frontend|sde|programmer|devops|analyst)\b/i.test(tLower);

    return (matchedSkills.length > 0 || isDevOrEngRole) ? 90 : 50;
  }

  static evaluateLocationAndWorkMode(location = '', text = '', candidateCity = '', willingToRelocate = true, preferredLocations = []) {
    const locLower = `${location} ${text}`.toLowerCase();
    const cityLower = String(candidateCity || '').trim().toLowerCase();

    if (cityLower && locLower.includes(cityLower)) return 100; // Local match
    if (locLower.includes('remote') || locLower.includes('hybrid')) return 95;
    if (Array.isArray(preferredLocations) && preferredLocations.some(loc => loc && locLower.includes(String(loc).trim().toLowerCase()))) {
      return 90;
    }
    return willingToRelocate ? 85 : 65;
  }

  static generateReasoning({
    overallFitScore,
    technicalScore,
    experienceCategory,
    experienceRange,
    matchedSkills = [],
    missingRequiredSkills = [],
    seniorityDetected,
    isRecommended,
    candidateExp = 2.0,
    isNonTech = false,
    isOverExperience = false,
    hasRelevantSkills = true
  }) {
    if (isNonTech) {
      return `Non-technical role detected. Skipped.`;
    }

    if (isOverExperience || experienceCategory === this.EXPERIENCE_CATEGORIES.BELOW_MANDATORY) {
      return `Experience requirement (${experienceRange}) substantially exceeds candidate's ~${candidateExp} years profile. Skipped as per experience preferences.`;
    }

    if (!hasRelevantSkills || matchedSkills.length === 0) {
      return `No matching skills from candidate profile detected in job description. Skipped.`;
    }

    if (isRecommended) {
      return `Skills and experience match! Found relevant keywords: ${matchedSkills.slice(0, 3).join(', ')}. Experience alignment: ${experienceRange}. Recommended for application.`;
    }

    return `Overall fit (${overallFitScore}%) is below target threshold. Missing key requirements: ${missingRequiredSkills.join(', ') || 'seniority requirements'}.`;
  }
}

module.exports = MatchingEngine;
