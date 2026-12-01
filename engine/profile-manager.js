/**
 * Canonical Candidate Profile Schema & Validator
 * Enforces typed fields, separates official vs negotiable notice, current vs expected CTC,
 * and maintains field verification status and version history.
 */

const fs = require('fs');
const path = require('path');

class ProfileManager {
  static get CANONICAL_VERSION() {
    return '2.0.0';
  }

  /**
   * Neutral baseline defaults for new setups (no personal PII).
   * Candidates populate their own data via config/profile.json or the Dashboard UI.
   */
  static get VERIFIED_BASELINE() {
    return {
      totalYearsExperience: 0,
      currentCompany: '',
      currentClient: '',
      currentSalaryLPA: 0,
      currentSalaryFormatted: '',
      expectedSalaryLPA: 0,
      expectedSalaryFormatted: '',
      officialNoticePeriodDays: 30,
      negotiableNoticePeriodDays: 30,
      willingToRelocate: true,
      workModePreferences: ['Office', 'Hybrid', 'Remote'],
      preferredCountry: '',
      targetRoles: [
        'Software Developer',
        'Software Engineer',
        'Full Stack Developer'
      ]
    };
  }

  /**
   * Normalizes any raw profile JSON into the canonical schema while preserving
   * all custom fields, skills, screeningQA rules, and projects.
   */
  static normalizeProfile(rawProfile = {}) {
    const raw = rawProfile || {};
    const personal = raw.personal || {};
    const career = raw.career || {};
    const skills = Array.isArray(raw.skills) ? raw.skills : [];
    const experience = Array.isArray(raw.experience) ? raw.experience : [];
    const projects = Array.isArray(raw.projects) ? raw.projects : [];
    const education = raw.education || {};
    const achievements = Array.isArray(raw.achievements) ? raw.achievements : [];
    const certifications = Array.isArray(raw.certifications) ? raw.certifications : [];
    const screeningQA = Array.isArray(raw.screeningQA) ? raw.screeningQA : [];

    // Parse numeric salary
    const parseSalary = (val, fallback) => {
      if (typeof val === 'number' && !isNaN(val)) return val;
      if (typeof val === 'string') {
        const match = val.match(/\d+(?:\.\d+)?/);
        if (match) return parseFloat(match[0]);
      }
      return fallback;
    };

    const currentSal = parseSalary(career.currentSalaryLPA, ProfileManager.VERIFIED_BASELINE.currentSalaryLPA);
    const expectedSal = parseSalary(career.expectedSalaryLPA, ProfileManager.VERIFIED_BASELINE.expectedSalaryLPA);

    // Official vs negotiable notice period
    const officialNotice = career.officialNoticePeriodDays !== undefined
      ? parseInt(career.officialNoticePeriodDays, 10)
      : (career.noticePeriodDays !== undefined ? parseInt(career.noticePeriodDays, 10) : ProfileManager.VERIFIED_BASELINE.officialNoticePeriodDays);
    const negotiableNotice = career.negotiableNoticePeriodDays !== undefined
      ? parseInt(career.negotiableNoticePeriodDays, 10)
      : officialNotice;

    // Total years experience (infer from max skill duration if omitted)
    const maxSkillYears = skills.reduce((max, s) => Math.max(max, parseFloat(s?.years) || 0), 0);
    const totalExp = typeof career.totalYearsExperience === 'number'
      ? career.totalYearsExperience
      : parseFloat(career.totalYearsExperience ?? (maxSkillYears > 0 ? maxSkillYears : ProfileManager.VERIFIED_BASELINE.totalYearsExperience));

    // Build verified skills map
    const verifiedSkillsMap = {};
    skills.forEach(s => {
      if (s && s.name) {
        verifiedSkillsMap[s.name.toLowerCase()] = {
          name: s.name,
          years: typeof s.years === 'number' ? s.years : parseFloat(s.years || 0),
          proficiency: s.proficiency || 'Intermediate',
          verified: s.verified !== false
        };
      }
    });

    const fullName = String(personal.fullName || '').trim();
    const nameParts = fullName ? fullName.split(/\s+/) : [];
    const derivedFirstName = personal.firstName || (nameParts.length > 1 ? nameParts.slice(0, -1).join(' ') : (nameParts[0] || ''));
    const derivedLastName = personal.lastName || (nameParts.length > 1 ? nameParts[nameParts.length - 1] : '');

    const canonicalProfile = {
      ...raw,
      canonicalVersion: raw.canonicalVersion || ProfileManager.CANONICAL_VERSION,
      profileVersion: raw.profileVersion || 1,
      lastUpdated: raw.lastUpdated || new Date().toISOString(),
      personal: {
        ...personal,
        fullName,
        firstName: derivedFirstName,
        lastName: derivedLastName,
        email: personal.email || '',
        phone: personal.phone || '',
        phoneCountryCode: personal.phoneCountryCode || '',
        phoneDigits: personal.phoneDigits || String(personal.phone || '').replace(/\D/g, '').slice(-10),
        dateOfBirth: personal.dateOfBirth || '',
        gender: personal.gender || '',
        maritalStatus: personal.maritalStatus || '',
        fatherName: personal.fatherName || '',
        nationality: personal.nationality || '',
        hasPassport: personal.hasPassport === true,
        location: personal.location || [personal.city, personal.state, personal.country].filter(Boolean).join(', '),
        city: personal.city || '',
        state: personal.state || '',
        country: personal.country || '',
        postalCode: personal.postalCode || '',
        streetAddress: personal.streetAddress || '',
        address: personal.address || '',
        permanentAddress: personal.permanentAddress || '',
        linkedInUrl: personal.linkedInUrl || '',
        githubUrl: personal.githubUrl || '',
        portfolioUrl: personal.portfolioUrl || '',
        resumePath: personal.resumePath || path.join(__dirname, '..', 'config', 'resume.pdf')
      },
      career: {
        ...career,
        primaryRole: career.primaryRole || 'Software Developer',
        targetRoles: Array.isArray(career.targetRoles) && career.targetRoles.length > 0
          ? career.targetRoles
          : ProfileManager.VERIFIED_BASELINE.targetRoles,
        totalYearsExperience: totalExp,
        currentCompany: career.currentCompany || '',
        currentClient: career.currentClient || '',
        currentDesignation: career.currentDesignation || career.primaryRole || 'Software Developer',
        // Separate and typed current vs expected CTC
        currentSalaryLPA: currentSal,
        currentSalaryFormatted: career.currentSalaryFormatted || (currentSal ? `${currentSal.toFixed(2)} LPA` : ''),
        expectedSalaryLPA: expectedSal,
        expectedSalaryFormatted: career.expectedSalaryFormatted || (expectedSal ? `${expectedSal.toFixed(2)} LPA` : ''),
        // Separate official vs negotiable notice
        officialNoticePeriodDays: officialNotice,
        negotiableNoticePeriodDays: negotiableNotice,
        noticePeriodDays: career.noticePeriodDays !== undefined ? parseInt(career.noticePeriodDays, 10) : officialNotice,
        noticePeriodDescription: career.noticePeriodDescription || `${officialNotice} days official (${negotiableNotice} days negotiable)`,
        willingToRelocate: career.willingToRelocate !== false,
        workModePreferences: Array.isArray(career.workModePreferences)
          ? career.workModePreferences
          : ProfileManager.VERIFIED_BASELINE.workModePreferences,
        needsVisaSponsorship: career.needsVisaSponsorship === true,
        workAuthorization: career.workAuthorization || '',
        shiftPreference: career.shiftPreference || 'Flexible / Day',
        offersInHand: career.offersInHand || 'None'
      },
      skills,
      verifiedSkillsMap,
      experience,
      projects,
      education: {
        ...education,
        degree: education.degree || '',
        institution: education.institution || '',
        graduationYear: education.graduationYear || '',
        cgpa: education.cgpa || '',
        percentage: education.percentage || '',
        backlogs: education.backlogs !== undefined ? education.backlogs : 0
      },
      achievements,
      certifications,
      screeningQA,
      verificationStatus: {
        experienceVerified: career.totalYearsExperience !== undefined,
        noticePeriodVerified: officialNotice !== undefined,
        ctcVerified: expectedSal > 0,
        legalAuthVerified: true,
        conflicts: ProfileManager.detectConflicts(raw)
      }
    };

    return canonicalProfile;
  }

  /**
   * Detects structural conflicts within the user's own profile fields
   */
  static detectConflicts(rawProfile = {}) {
    const conflicts = [];
    const career = rawProfile.career || {};

    if (
      career.noticePeriodDays !== undefined &&
      career.officialNoticePeriodDays !== undefined &&
      parseInt(career.noticePeriodDays, 10) !== parseInt(career.officialNoticePeriodDays, 10)
    ) {
      conflicts.push({
        field: 'noticePeriodDays',
        foundValue: career.noticePeriodDays,
        verifiedValue: career.officialNoticePeriodDays,
        message: `noticePeriodDays (${career.noticePeriodDays}) differs from officialNoticePeriodDays (${career.officialNoticePeriodDays}).`
      });
    }

    const cur = parseFloat(career.currentSalaryLPA);
    const exp = parseFloat(career.expectedSalaryLPA);
    if (!isNaN(cur) && !isNaN(exp) && exp > 0 && cur > exp) {
      conflicts.push({
        field: 'expectedSalaryLPA',
        foundValue: career.expectedSalaryLPA,
        verifiedValue: career.currentSalaryLPA,
        message: `Expected CTC (${exp} LPA) is lower than Current CTC (${cur} LPA).`
      });
    }

    return conflicts;
  }

  /**
   * Validates a profile payload submitted via API
   */
  static validateProfile(profile) {
    const errors = [];
    if (!profile) {
      return { valid: false, errors: ['Profile payload is empty'] };
    }

    const personal = profile.personal || {};
    const career = profile.career || {};

    if (!personal.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personal.email)) {
      errors.push('A valid email address is required');
    }
    if (!personal.fullName || personal.fullName.trim().length < 2) {
      errors.push('Candidate full name is required');
    }
    if (career.totalYearsExperience !== undefined && (isNaN(career.totalYearsExperience) || career.totalYearsExperience < 0)) {
      errors.push('Total experience must be a non-negative number');
    }
    if (career.officialNoticePeriodDays !== undefined && (isNaN(career.officialNoticePeriodDays) || career.officialNoticePeriodDays < 0)) {
      errors.push('Official notice period days must be a non-negative number');
    }
    if (career.currentSalaryLPA !== undefined && isNaN(parseFloat(career.currentSalaryLPA))) {
      errors.push('Current salary must be a valid number');
    }
    if (career.expectedSalaryLPA !== undefined && isNaN(parseFloat(career.expectedSalaryLPA))) {
      errors.push('Expected salary must be a valid number');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Resolves candidate resume PDF dynamically from config/resume.pdf, profile.personal.resumePath,
   * or any .pdf file dropped into config/.
   */
  static resolveResumePath(profile = null) {
    const configDir = path.join(__dirname, '..', 'config');
    const candidates = [
      path.join(configDir, 'resume.pdf'),
      profile?.personal?.resumePath
    ];
    for (const c of candidates) {
      if (c && fs.existsSync(c)) return c;
    }
    try {
      if (fs.existsSync(configDir)) {
        const pdfs = fs.readdirSync(configDir).filter(f => f.toLowerCase().endsWith('.pdf'));
        if (pdfs.length > 0) {
          return path.join(configDir, pdfs[0]);
        }
      }
    } catch (e) {}
    return null;
  }
}

module.exports = ProfileManager;
