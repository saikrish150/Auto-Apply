/**
 * Typed Screening Question Classification & Answering Engine
 * Strictly prevents cross-field bleeding (e.g. Email receiving Residential Address,
 * Expected CTC receiving Current CTC, or unverified skills hallucinating experience).
 */

class ScreeningClassifier {
  static get INTENTS() {
    return Object.freeze({
      EMAIL: 'INTENT_EMAIL',
      RESIDENTIAL_ADDRESS: 'INTENT_RESIDENTIAL_ADDRESS',
      PERMANENT_ADDRESS: 'INTENT_PERMANENT_ADDRESS',
      STREET_ADDRESS: 'INTENT_STREET_ADDRESS',
      CITY: 'INTENT_CITY',
      STATE: 'INTENT_STATE',
      COUNTRY: 'INTENT_COUNTRY',
      POSTAL_CODE: 'INTENT_POSTAL_CODE',
      PHONE_NUMBER: 'INTENT_PHONE_NUMBER',
      PHONE_COUNTRY_CODE: 'INTENT_PHONE_COUNTRY_CODE',
      LINKEDIN_URL: 'INTENT_LINKEDIN_URL',
      PORTFOLIO_URL: 'INTENT_PORTFOLIO_URL',
      GITHUB_URL: 'INTENT_GITHUB_URL',

      DATE_OF_BIRTH: 'INTENT_DATE_OF_BIRTH',
      GENDER: 'INTENT_GENDER',
      MARITAL_STATUS: 'INTENT_MARITAL_STATUS',
      FATHER_NAME: 'INTENT_FATHER_NAME',
      PASSPORT: 'INTENT_PASSPORT',

      ACADEMIC_10TH: 'INTENT_ACADEMIC_10TH',
      ACADEMIC_12TH: 'INTENT_ACADEMIC_12TH',
      ACADEMIC_BACKLOGS: 'INTENT_ACADEMIC_BACKLOGS',

      TOTAL_EXPERIENCE: 'INTENT_TOTAL_EXPERIENCE',
      SKILL_EXPERIENCE: 'INTENT_SKILL_EXPERIENCE',
      AI_EXPERIENCE: 'INTENT_AI_EXPERIENCE',

      CURRENT_CTC: 'INTENT_CURRENT_CTC',
      EXPECTED_CTC: 'INTENT_EXPECTED_CTC',

      OFFICIAL_NOTICE_PERIOD: 'INTENT_OFFICIAL_NOTICE_PERIOD',
      NEGOTIABLE_NOTICE_PERIOD: 'INTENT_NEGOTIABLE_NOTICE_PERIOD',
      EARLIEST_JOINING_DATE: 'INTENT_EARLIEST_JOINING_DATE',
      CURRENTLY_SERVING_NOTICE: 'INTENT_CURRENTLY_SERVING_NOTICE',

      WILLING_TO_RELOCATE: 'INTENT_WILLING_TO_RELOCATE',
      WORK_MODE_PREFERENCE: 'INTENT_WORK_MODE_PREFERENCE',
      SHIFT_PREFERENCE: 'INTENT_SHIFT_PREFERENCE',

      WORK_AUTHORIZATION: 'INTENT_WORK_AUTHORIZATION',
      VISA_SPONSORSHIP: 'INTENT_VISA_SPONSORSHIP',

      PREVIOUS_EMPLOYEE: 'INTENT_PREVIOUS_EMPLOYEE',
      CURRENTLY_EMPLOYED: 'INTENT_CURRENTLY_EMPLOYED',
      EDUCATION_DEGREE: 'INTENT_EDUCATION_DEGREE',
      FIELD_OF_STUDY: 'INTENT_FIELD_OF_STUDY',
      GRADUATION_YEAR: 'INTENT_GRADUATION_YEAR',
      PF_ACCOUNT: 'INTENT_PF_ACCOUNT',
      INTERVIEW_AVAILABILITY: 'INTENT_INTERVIEW_AVAILABILITY',
      BACKGROUND_CHECK_CONSENT: 'INTENT_BACKGROUND_CHECK_CONSENT',

      CAREER_GAP: 'INTENT_CAREER_GAP',
      REASON_FOR_JOB_CHANGE: 'INTENT_REASON_FOR_JOB_CHANGE',
      LAST_WORKING_DAY: 'INTENT_LAST_WORKING_DAY',
      MONTHLY_GROSS: 'INTENT_MONTHLY_GROSS',
      FIVE_DAYS_OFFICE: 'INTENT_FIVE_DAYS_OFFICE',
      SATURDAY_WORKING: 'INTENT_SATURDAY_WORKING',
      CONTRACT_ROLES: 'INTENT_CONTRACT_ROLES',
      THIRD_PARTY_PAYROLL: 'INTENT_THIRD_PARTY_PAYROLL',
      GOVERNMENT_ID: 'INTENT_GOVERNMENT_ID',
      SERVICE_BOND: 'INTENT_SERVICE_BOND',
      CLIENT_HANDLING: 'INTENT_CLIENT_HANDLING',
      SPECIFIC_STATE_LOCATION: 'INTENT_SPECIFIC_STATE_LOCATION',

      CONSEQUENTIAL_LEGAL: 'INTENT_CONSEQUENTIAL_LEGAL',
      UNKNOWN_OR_UNSUPPORTED: 'INTENT_UNKNOWN_OR_UNSUPPORTED'
    });
  }

  static get CONFIDENCE_LEVELS() {
    return Object.freeze({
      HIGH: 0.95,
      MEDIUM: 0.75,
      LOW: 0.40,
      CONSEQUENTIAL: 0.60
    });
  }

  /**
   * Formats a DD/MM/YYYY date string for the target HTML input type.
   */
  static formatDateForInput(dateStr, inputType = 'text') {
    const raw = String(dateStr || '').trim();
    if (inputType === 'date' && /^\d{2}\/\d{2}\/\d{4}$/.test(raw)) {
      const [dd, mm, yyyy] = raw.split('/');
      return `${yyyy}-${mm}-${dd}`;
    }
    return raw;
  }

  /**
   * Normalizes question text for robust semantic matching
   */
  static normalize(text) {
    if (!text) return '';
    return String(text)
      .toLowerCase()
      .replace(/\byou\b/g, 'your')
      .replace(/\bu\b/g, 'your')
      .replace(/[\(\)\[\]\{\}\*:,!;?"']/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Classifies a question into a strongly-typed intent with extracted parameters.
   * STRICT ORDERING: Email is evaluated BEFORE Address to prevent cross-bleeding!
   */
  static classifyIntent(questionText) {
    const raw = String(questionText || '').trim();
    const norm = this.normalize(raw);
    if (!norm) {
      return { intent: this.INTENTS.UNKNOWN_OR_UNSUPPORTED, confidence: 0, params: {} };
    }

    // 1. EMAIL (CRITICAL: Must check BEFORE generic 'address'!)
    if (/\b(?:email|e-mail|email\s*id|email\s*address|mail\s*id|electronic\s*mail)\b/i.test(norm)) {
      return { intent: this.INTENTS.EMAIL, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // 2. PHONE & COUNTRY CODE
    if (/\b(?:phone\s*country\s*code|country\s*dial\s*code|dialing\s*code|country\s*code)\b/i.test(norm)) {
      return { intent: this.INTENTS.PHONE_COUNTRY_CODE, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:phone|mobile|cell|contact\s*number|phone\s*number|mobile\s*number|whatsapp\s*number)\b/i.test(norm)) {
      return { intent: this.INTENTS.PHONE_NUMBER, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // 3. URLs
    if (/\b(?:linkedin|linkedin\s*profile|linkedin\s*url)\b/i.test(norm)) {
      return { intent: this.INTENTS.LINKEDIN_URL, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:portfolio|website|personal\s*website)\b/i.test(norm)) {
      return { intent: this.INTENTS.PORTFOLIO_URL, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:github\s*(?:url|link|handle|profile|account|username)|git\s*repo)\b/i.test(norm) ||
        (/\bgithub\b/i.test(norm) && !/copilot/i.test(norm))) {
      return { intent: this.INTENTS.GITHUB_URL, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // 3B. IDENTITY & PERSONAL DETAILS
    if (/\b(?:date\s*of\s*birth|dob|birth\s*date|when\s*were\s*you\s*born|born\s*on)\b/i.test(norm)) {
      return { intent: this.INTENTS.DATE_OF_BIRTH, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:gender|sex)\b/i.test(norm) && !norm.includes('sexual')) {
      return { intent: this.INTENTS.GENDER, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:marital\s*status|marital|single\s*or\s*married)\b/i.test(norm)) {
      return { intent: this.INTENTS.MARITAL_STATUS, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:father|guardian|parent)\b/i.test(norm) && /\b(?:name)\b/i.test(norm)) {
      return { intent: this.INTENTS.FATHER_NAME, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:passport|valid\s*passport|hold\s*(?:a\s*)?passport)\b/i.test(norm)) {
      return { intent: this.INTENTS.PASSPORT, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // 3C. ACADEMIC MARKS, DEGREES & BACKLOGS
    if (/\b(?:highest\s*qualification\s*year|year\s*of\s*(?:pass(?:ed|ing)?(?:\s*out)?|graduation)|passing\s*year|graduation\s*year|pass\s*out\s*year|year\s*passed\s*out|passed\s*out)\b/i.test(norm)) {
      return { intent: this.INTENTS.GRADUATION_YEAR, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:highest\s*qualification(?:\s*degree)?|qualification\s*degree|graduation\s*degree|highest\s*degree|degree\s*name|degree\s*specialization|education\s*level)\b/i.test(norm) &&
        !/\b(?:year|passed\s*out|passing)\b/i.test(norm)) {
      return { intent: this.INTENTS.EDUCATION_DEGREE, confidence: this.CONFIDENCE_LEVELS.HIGH, params: { norm } };
    }
    if (/\b(?:10th|tenth|ssc|matriculation)\b/i.test(norm) &&
        /\b(?:marks|percentage|cgpa|score|percent|board|school|passing)\b/i.test(norm)) {
      return { intent: this.INTENTS.ACADEMIC_10TH, confidence: this.CONFIDENCE_LEVELS.HIGH, params: { norm } };
    }
    if (/\b(?:12th|twelfth|intermediate|inter|hsc|10\+2)\b/i.test(norm) &&
        /\b(?:marks|percentage|cgpa|score|percent|board|college|stream|passing)\b/i.test(norm)) {
      return { intent: this.INTENTS.ACADEMIC_12TH, confidence: this.CONFIDENCE_LEVELS.HIGH, params: { norm } };
    }
    if (/\b(?:backlogs?|active\s*backlogs?|history\s*of\s*backlogs?|arrears?)\b/i.test(norm)) {
      return { intent: this.INTENTS.ACADEMIC_BACKLOGS, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:holding\s*pf|have\s*(?:a\s*)?pf|pf\s*account|provident\s*fund|experienced.*holding\s*pf|experienced\s*\?\s*if\s*experienced)\b/i.test(norm)) {
      return { intent: this.INTENTS.PF_ACCOUNT, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // 4. COMPENSATION (Strict Current vs Expected Separation)
    const isCurrentCTC = /\b(?:current\s*ctc|current\s*salary|present\s*ctc|present\s*salary|current\s*annual|cctc|current\s*package)\b/i.test(norm) ||
      (norm.includes('current') && (norm.includes('ctc') || norm.includes('salary') || norm.includes('compensation') || norm.includes('package')));

    const isExpectedCTC = /\b(?:expected\s*ctc|expected\s*salary|desired\s*salary|salary\s*expectations?|compensation\s*expectations?|ectc|expected\s*package|base\s*salary|salary\s*range|salary.*looking\s*for|compensation.*looking\s*for|expected\s*remuneration|salary\s*requirements?)\b/i.test(norm) ||
      (norm.includes('expect') && (norm.includes('ctc') || norm.includes('salary') || norm.includes('compensation') || norm.includes('package') || norm.includes('annual'))) ||
      (/\b(?:base\s*salary|salary\s*range|salary|compensation|annual\s*(?:salary|ctc|package))\b/i.test(norm) && /\b(?:looking\s*for|requirements?|expects?(?:ations?)?|desired|in\s*local\s*currency)\b/i.test(norm));

    const isINR = /\b(?:in\s*inr|in\s*rupees|inr|rupees|annual\s*compensation|annual\s*ctc|annual\s*salary|local\s*currency)\b/i.test(norm) || /\b(?:example\s*:\s*\d{5,})\b/i.test(raw);
    const isLPA = /\b(?:in\s*lpa|in\s*lakhs?|lpa|lakhs?)\b/i.test(norm);
    const compParams = { isINR: isINR && !isLPA, isLPA, raw };

    if (isExpectedCTC && !isCurrentCTC) {
      return { intent: this.INTENTS.EXPECTED_CTC, confidence: this.CONFIDENCE_LEVELS.HIGH, params: compParams };
    }
    if (isCurrentCTC && !isExpectedCTC) {
      return { intent: this.INTENTS.CURRENT_CTC, confidence: this.CONFIDENCE_LEVELS.HIGH, params: compParams };
    }
    if (isExpectedCTC && isCurrentCTC) {
      // If both appear in the same prompt string, evaluate which is the primary subject
      if (norm.startsWith('expected') || norm.includes('your expected')) {
        return { intent: this.INTENTS.EXPECTED_CTC, confidence: this.CONFIDENCE_LEVELS.MEDIUM, params: compParams };
      }
      return { intent: this.INTENTS.CURRENT_CTC, confidence: this.CONFIDENCE_LEVELS.MEDIUM, params: compParams };
    }

    // 5. NOTICE PERIOD & JOINING TIME / START DATE
    if (/\b(?:last\s*working\s*day|last\s*working\s*date|lwd|end\s*date\s*of\s*notice)\b/i.test(norm)) {
      return { intent: this.INTENTS.LAST_WORKING_DAY, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:serving\s*notice|currently\s*serving|on\s*notice)\b/i.test(norm)) {
      return { intent: this.INTENTS.CURRENTLY_SERVING_NOTICE, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:(?:desired|earliest|target|intended|expected)?\s*(?:start\s*date|joining\s*date)|earliest\s*(?:possible\s*)?joining|when\s*can\s*your?\s*join|available\s*to\s*start(?:\s*from)?|how\s*soon\s*can\s*your?\s*start)\b/i.test(norm)) {
      return { intent: this.INTENTS.EARLIEST_JOINING_DATE, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:negotiable\s*notice|can\s*you\s*negotiate\s*notice|minimum\s*days\s*to\s*join)\b/i.test(norm)) {
      return { intent: this.INTENTS.NEGOTIABLE_NOTICE_PERIOD, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:notice\s*period|days\s*to\s*join|np\s*in\s*days)\b/i.test(norm)) {
      return { intent: this.INTENTS.OFFICIAL_NOTICE_PERIOD, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // 6. TOTAL EXPERIENCE (Check BEFORE skill experience so "total experience in years" is not parsed as skill "years"!)
    if (/\b(?:total\s*(?:years\s*(?:of\s*)?)?(?:work\s*)?experience|overall\s*experience|total\s*it\s*experience|total\s*experience)\b/i.test(norm) ||
        /\bhow\s*many\s*years\s*(?:of\s*)?work\s*experience\b/i.test(norm) ||
        norm === 'how many years of work experience do you have' ||
        norm === 'total years of experience' ||
        norm === 'total experience') {
      return { intent: this.INTENTS.TOTAL_EXPERIENCE, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // 6B. SKILL-SPECIFIC EXPERIENCE
    const skillExpMatch = norm.match(/(?:years|experience).*(?:with|in|using|on)\s+([a-zA-Z0-9#\+\.\s_-]+)/i) ||
                          norm.match(/(?:with|in|using|on)\s+([a-zA-Z0-9#\+\.\s_-]+)\s*(?:experience|years)/i);
    if (skillExpMatch && skillExpMatch[1]) {
      const candidateTech = skillExpMatch[1].trim().toLowerCase().replace(/[^a-z0-9#+.]/g, '');
      const nonSkillWords = ['total', 'overall', 'it', 'software', 'softwaredevelopment', 'fullstack', 'all', 'industry', 'field', 'role', 'programming', 'localcurrency', 'currency', 'salary', 'compensation', 'responsibilities', 'base', 'basesalary', 'years', 'year', 'yrs', 'yr', 'months', 'month'];
      if (!nonSkillWords.includes(candidateTech) && candidateTech.length > 1) {
        return {
          intent: this.INTENTS.SKILL_EXPERIENCE,
          confidence: this.CONFIDENCE_LEVELS.HIGH,
          params: { skillName: candidateTech }
        };
      }
    }

    // 6C. CLIENT HANDLING & INTERACTION
    if (/\b(?:handling\s*clients?|client\s*(?:facing|handling|interaction|communication)|experience\s*(?:with|handling)\s*clients?)\b/i.test(norm)) {
      return { intent: this.INTENTS.CLIENT_HANDLING, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // 6D. LEGAL WORK AUTHORIZATION (CRITICAL: Must evaluate BEFORE generic 'country'!)
    if (/\b(?:legally\s*(?:authorized|eligible|permitted)|authorized\s*to\s*work|legal\s*(?:right|status)\s*to\s*work|eligible\s*to\s*work|eligibility\s*to\s*work|work\s*authorization|legally\s*work)\b/i.test(norm)) {
      return { intent: this.INTENTS.WORK_AUTHORIZATION, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // 6E. AI TOOLS, VIBE CODING, CHATGPT, COPILOT, CLAUDE, GEMINI, ANTIGRAVITY, AI AGENTS
    if (/\b(?:vibe\s*coding|white\s*coding|ai\s*assisted\s*coding|coding\s*with\s*ai|ai\s*agents?|chatgpt|chat\s*gpt|copilot|github\s*copilot|claude|gemini|antigravity|generative\s*ai|gen\s*ai|prompt\s*engineering)\b/i.test(norm)) {
      return { intent: this.INTENTS.AI_EXPERIENCE, confidence: this.CONFIDENCE_LEVELS.HIGH, params: { norm } };
    }

    // 7. LOCATION & ADDRESS (Only matches residential/physical address now!)
    if (/\b(?:which\s*part\s*of|where\s*in|located\s*in)\s+(?:tamil\s*nadu|karnataka|maharashtra|kerala|andhra|telangana)\b/i.test(norm) ||
        /\b(?:which\s*part\s*of\s+[a-z\s]+are\s*your\s*currently\s*located)\b/i.test(norm)) {
      return { intent: this.INTENTS.SPECIFIC_STATE_LOCATION, confidence: this.CONFIDENCE_LEVELS.HIGH, params: { norm } };
    }
    if (/\b(?:city|current\s*city|city\s*of\s*residence|current\s*(?:job\s*|work\s*)?location|preferred\s*(?:job\s*|work\s*)?location|base\s*location|work\s*location|job\s*location)\b/i.test(norm)) {
      return { intent: this.INTENTS.CITY, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:country|current\s*country|nationality)\b/i.test(norm)) {
      return { intent: this.INTENTS.COUNTRY, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:state|province|region)\b/i.test(norm)) {
      return { intent: this.INTENTS.STATE, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:postal\s*code|zip\s*code|pincode|pin\s*code)\b/i.test(norm)) {
      return { intent: this.INTENTS.POSTAL_CODE, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:permanent\s*address|native\s*address|hometown\s*address|native\s*place|permanent\s*residence)\b/i.test(norm)) {
      return { intent: this.INTENTS.PERMANENT_ADDRESS, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:street\s*address|residence\s*address|residential\s*address|home\s*address|address\s*line)\b/i.test(norm) ||
        (norm.includes('address') && !norm.includes('email') && !norm.includes('mail') && !norm.includes('web'))) {
      return { intent: this.INTENTS.RESIDENTIAL_ADDRESS, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // 7B. EDUCATION DEGREE & FIELD OF STUDY
    if (/\b(?:degree|education\s*degree|highest\s*(?:level\s*of\s*)?education|highest\s*degree|degree\s*level|qualification)\b/i.test(norm)) {
      return { intent: this.INTENTS.EDUCATION_DEGREE, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:field\s*of\s*study|major|specialization|discipline|branch\s*of\s*study|course\s*of\s*study)\b/i.test(norm)) {
      return { intent: this.INTENTS.FIELD_OF_STUDY, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // 8. WORK PREFERENCES & LEGAL AUTHORIZATION
    if (/\b(?:5\s*days?\s*(?:work\s*from\s*office|wfo|in\s*office)|work\s*from\s*office\s*5\s*days)\b/i.test(norm)) {
      return { intent: this.INTENTS.FIVE_DAYS_OFFICE, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:saturday\s*working|work\s*on\s*saturdays?|6\s*days?\s*working)\b/i.test(norm)) {
      return { intent: this.INTENTS.SATURDAY_WORKING, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:contract\s*to\s*hire|c2h|contract\s*role|contractual\s*role|fixed\s*term\s*contract)\b/i.test(norm)) {
      return { intent: this.INTENTS.CONTRACT_ROLES, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:third[\s-]*party\s*payroll|contract\s*payroll|client\s*payroll)\b/i.test(norm)) {
      return { intent: this.INTENTS.THIRD_PARTY_PAYROLL, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:relocate|willing\s*to\s*move|relocation)\b/i.test(norm)) {
      return { intent: this.INTENTS.WILLING_TO_RELOCATE, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:remote|hybrid|work\s*from\s*office|wfo|wfh|work\s*mode)\b/i.test(norm)) {
      return { intent: this.INTENTS.WORK_MODE_PREFERENCE, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:sponsorship|require\s*visa|need\s*sponsorship|visa\s*sponsorship)\b/i.test(norm)) {
      return { intent: this.INTENTS.VISA_SPONSORSHIP, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:currently\s*employed|are\s*you\s*currently\s*working)\b/i.test(norm)) {
      return { intent: this.INTENTS.CURRENTLY_EMPLOYED, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:worked\s*(?:with|at|for|in)|previous(?:ly)?\s*(?:employed|worked)|former\s*employee|ever\s*worked|ex\s*-\s*[a-z]+|ex\s+[a-z]+\s+employee)\b/i.test(norm)) {
      return { intent: this.INTENTS.PREVIOUS_EMPLOYEE, confidence: this.CONFIDENCE_LEVELS.HIGH, params: { raw } };
    }

    // 9. INTERVIEWS & CONSENTS
    if (/\b(?:interview.*(?:in\s*person|face\s*to\s*face|f2f|in-office|office|onsite)|available\s*for\s*interview)\b/i.test(norm)) {
      return { intent: this.INTENTS.INTERVIEW_AVAILABILITY, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }
    if (/\b(?:background\s*verification|bgv|background\s*check)\b/i.test(norm)) {
      return { intent: this.INTENTS.BACKGROUND_CHECK_CONSENT, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // 10. CONSEQUENTIAL LEGAL & COMPLIANCE QUESTIONS (Require Strict Verification)
    if (/\b(?:convict(?:ed|ion|ions)?|felony|criminal|misdemeanor|crime|legal\s*actions?)\b/i.test(norm) ||
        /\b(?:court|lawsuit|litigation|sued|pending\s*cases?)\b/i.test(norm) ||
        /\b(?:disciplinary|blacklisted|debarred|terminated\s*(?:for\s*)?cause|show\s*cause)\b/i.test(norm) ||
        /\b(?:military|armed\s*forces|army|navy|air\s*force|veteran|protected\s*veteran)\b/i.test(norm) ||
        /\b(?:government\s*(?:employee|official|servant|service)|civil\s*servant|psu\s*employee)\b/i.test(norm) ||
        /\b(?:political|politically\s*exposed|political\s*party|pep)\b/i.test(norm) ||
        /\b(?:non[\s-]*compete|restrictive\s*covenant)\b/i.test(norm) ||
        /\b(?:drug\s*test|drug\s*screen|substance\s*abuse)\b/i.test(norm) ||
        /\b(?:relatives?\s*(?:employed|working)|conflict\s*of\s*interest)\b/i.test(norm) ||
        /\b(?:disability|disabled|physical\s*or\s*mental\s*impairment)\b/i.test(norm) ||
        /\b(?:18\s*years|at\s*least\s*18|legal\s*age\s*to\s*work)\b/i.test(norm)) {
      return { intent: this.INTENTS.CONSEQUENTIAL_LEGAL, confidence: this.CONFIDENCE_LEVELS.CONSEQUENTIAL, params: { subType: norm } };
    }

    // 11. CANDIDATE KNOWLEDGE BASE V2 EXTENSIONS
    // Government ID numbers (Aadhaar, PAN, passport number) -> Not stored / Needs Human
    if (/\b(?:aadhaar|pan\s*(?:card|number)?|passport\s*number|government\s*id|national\s*id|ssn)\b/i.test(norm)) {
      return { intent: this.INTENTS.GOVERNMENT_ID, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // Monthly gross compensation
    if (/\b(?:monthly\s*(?:gross|in[\s-]*hand|salary|expectation|take[\s-]*home)|financial\s*expectations?\s*\(?monthly\s*gross\)?)\b/i.test(norm)) {
      return { intent: this.INTENTS.MONTHLY_GROSS, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // Career gap
    if (/\b(?:career\s*gap|gap\s*in\s*(?:career|employment|education|work)|employment\s*gap|break\s*in\s*career)\b/i.test(norm)) {
      return { intent: this.INTENTS.CAREER_GAP, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // Reason for job change
    if (/\b(?:reason\s*for\s*(?:job\s*)?change|why\s*(?:are\s*you\s*)?looking\s*(?:for\s*a\s*)?change|reason\s*for\s*leaving)\b/i.test(norm)) {
      return { intent: this.INTENTS.REASON_FOR_JOB_CHANGE, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // Last working day
    if (/\b(?:last\s*working\s*day|last\s*working\s*date|lwd|end\s*date\s*of\s*notice)\b/i.test(norm)) {
      return { intent: this.INTENTS.LAST_WORKING_DAY, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // Saturday working
    if (/\b(?:saturday\s*working|work\s*on\s*saturdays?|6\s*days?\s*working)\b/i.test(norm)) {
      return { intent: this.INTENTS.SATURDAY_WORKING, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // 5 days in office
    if (/\b(?:5\s*days?\s*(?:work\s*from\s*office|wfo|in\s*office)|work\s*from\s*office\s*5\s*days)\b/i.test(norm)) {
      return { intent: this.INTENTS.FIVE_DAYS_OFFICE, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // Contract / C2H
    if (/\b(?:contract\s*to\s*hire|c2h|contract\s*role|contractual\s*role|fixed\s*term\s*contract)\b/i.test(norm)) {
      return { intent: this.INTENTS.CONTRACT_ROLES, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // Third party payroll
    if (/\b(?:third[\s-]*party\s*payroll|contract\s*payroll|client\s*payroll)\b/i.test(norm)) {
      return { intent: this.INTENTS.THIRD_PARTY_PAYROLL, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // Employment Bond / Service Agreement (e.g. TVM Infotech one-year employment bond)
    if (/\b(?:employment\s*bond|service\s*bond|service\s*agreement|commitment\s*bond|one[\s-]year\s*(?:employment\s*)?bond|two[\s-]year\s*(?:employment\s*)?bond|committing\s*to\s*(?:a\s*)?(?:\w+[\s-])?bond|commit\s*to\s*(?:a\s*)?(?:\w+[\s-])?bond|open\s*to\s*(?:committing\s*to\s*)?(?:a\s*)?(?:\w+[\s-])?bond|ready\s*to\s*sign\s*(?:a\s*)?(?:service\s*)?bond)\b/i.test(norm)) {
      return { intent: this.INTENTS.SERVICE_BOND, confidence: this.CONFIDENCE_LEVELS.HIGH, params: {} };
    }

    // Unknown or unsupported question
    return {
      intent: this.INTENTS.UNKNOWN_OR_UNSUPPORTED,
      confidence: this.CONFIDENCE_LEVELS.LOW,
      params: { raw }
    };
  }

  /**
   * High-level helper: classifies question and resolves verified answer in one step
   */
  static classifyAndAnswer(questionText, profile = {}, options = [], inputType = 'text', context = {}) {
    const classification = this.classifyIntent(questionText);
    const resolved = this.resolveAnswer(classification, profile, options, inputType, context);
    return {
      question: questionText,
      intent: classification.intent,
      answer: resolved.proposedAnswer,
      confidence: resolved.confidence,
      requiresReview: resolved.requiresReview,
      sourceField: resolved.sourceField,
      audit: resolved
    };
  }

  /**
   * Resolves a canonical answer based on the classified intent and verified candidate profile.
   */
  static resolveAnswer(classification, profile = {}, options = [], inputType = 'text', context = {}) {
    const { intent, confidence, params } = classification;
    const personal = profile.personal || {};
    const career = profile.career || {};
    const skills = profile.skills || [];
    const education = profile.education || {};

    let proposedAnswer = '';
    let sourceField = '';
    let finalConfidence = confidence;
    let requiresReview = false;

    switch (intent) {
      case this.INTENTS.EMAIL:
        proposedAnswer = personal.email || '';
        requiresReview = !proposedAnswer;
        sourceField = 'personal.email';
        break;

      case this.INTENTS.RESIDENTIAL_ADDRESS:
      case this.INTENTS.STREET_ADDRESS:
        proposedAnswer = personal.streetAddress || personal.address || [personal.city, personal.state, personal.country].filter(Boolean).join(', ');
        requiresReview = !proposedAnswer;
        sourceField = 'personal.streetAddress';
        break;

      case this.INTENTS.CITY:
        proposedAnswer = personal.city || '';
        requiresReview = !proposedAnswer;
        sourceField = 'personal.city';
        break;

      case this.INTENTS.STATE:
        proposedAnswer = personal.state || '';
        requiresReview = !proposedAnswer;
        sourceField = 'personal.state';
        break;

      case this.INTENTS.COUNTRY:
        proposedAnswer = personal.country || '';
        requiresReview = !proposedAnswer;
        sourceField = 'personal.country';
        break;

      case this.INTENTS.POSTAL_CODE:
        proposedAnswer = personal.postalCode || '';
        requiresReview = !proposedAnswer;
        sourceField = 'personal.postalCode';
        break;

      case this.INTENTS.PHONE_NUMBER:
        proposedAnswer = personal.phoneDigits || String(personal.phone || '').replace(/\D/g, '').slice(-10);
        requiresReview = !proposedAnswer;
        sourceField = 'personal.phoneDigits';
        break;

      case this.INTENTS.PHONE_COUNTRY_CODE:
        proposedAnswer = personal.phoneCountryCode || '';
        requiresReview = !proposedAnswer;
        sourceField = 'personal.phoneCountryCode';
        break;

      case this.INTENTS.LINKEDIN_URL:
        proposedAnswer = personal.linkedInUrl || '';
        requiresReview = !proposedAnswer;
        sourceField = 'personal.linkedInUrl';
        break;

      case this.INTENTS.PORTFOLIO_URL:
        proposedAnswer = personal.portfolioUrl || personal.githubUrl || '';
        requiresReview = !proposedAnswer;
        sourceField = 'personal.portfolioUrl';
        break;

      case this.INTENTS.GITHUB_URL:
        proposedAnswer = personal.githubUrl || '';
        requiresReview = !proposedAnswer;
        sourceField = 'personal.githubUrl';
        break;

      case this.INTENTS.DATE_OF_BIRTH:
        proposedAnswer = personal.dateOfBirth || '';
        requiresReview = !proposedAnswer;
        sourceField = 'personal.dateOfBirth';
        break;

      case this.INTENTS.GENDER:
        proposedAnswer = personal.gender || '';
        requiresReview = !proposedAnswer;
        sourceField = 'personal.gender';
        break;

      case this.INTENTS.MARITAL_STATUS:
        proposedAnswer = personal.maritalStatus || '';
        requiresReview = !proposedAnswer;
        sourceField = 'personal.maritalStatus';
        break;

      case this.INTENTS.FATHER_NAME:
        proposedAnswer = personal.fatherName || '';
        requiresReview = !proposedAnswer;
        sourceField = 'personal.fatherName';
        break;

      case this.INTENTS.PERMANENT_ADDRESS:
        proposedAnswer = personal.permanentAddress || personal.address || '';
        requiresReview = !proposedAnswer;
        sourceField = 'personal.permanentAddress';
        break;

      case this.INTENTS.PASSPORT:
        proposedAnswer = personal.hasPassport === false ? 'No' : 'Yes';
        sourceField = 'personal.hasPassport';
        break;

      case this.INTENTS.ACADEMIC_10TH: {
        const sub = (params.norm || '').toLowerCase();
        const ssc = (education && education.ssc) || {};
        if (sub.includes('board')) {
          proposedAnswer = ssc.board || '';
        } else if (sub.includes('school')) {
          proposedAnswer = ssc.school || '';
        } else if (sub.includes('year') || sub.includes('passing')) {
          proposedAnswer = ssc.year ? String(ssc.year) : '';
        } else {
          const pct = String(ssc.percentage || '').replace(/[^\d.]/g, '');
          proposedAnswer = inputType === 'number' ? pct : (ssc.percentage || '');
        }
        requiresReview = !proposedAnswer;
        sourceField = 'education.ssc';
        break;
      }

      case this.INTENTS.ACADEMIC_12TH: {
        const sub = (params.norm || '').toLowerCase();
        const inter = (education && education.intermediate) || {};
        if (sub.includes('board')) {
          proposedAnswer = inter.board || '';
        } else if (sub.includes('college')) {
          proposedAnswer = inter.college || '';
        } else if (sub.includes('stream') || sub.includes('branch')) {
          proposedAnswer = inter.stream || '';
        } else if (sub.includes('year') || sub.includes('passing')) {
          proposedAnswer = inter.year ? String(inter.year) : '';
        } else {
          const pct = String(inter.percentage || '').replace(/[^\d.]/g, '');
          proposedAnswer = inputType === 'number' ? pct : (inter.percentage || '');
        }
        requiresReview = !proposedAnswer;
        sourceField = 'education.intermediate';
        break;
      }

      case this.INTENTS.ACADEMIC_BACKLOGS:
        proposedAnswer = inputType === 'number' ? String(education.backlogs ?? 0) : ((education.backlogs || 0) > 0 ? 'Yes' : 'No');
        sourceField = 'education.backlogs';
        break;

      case this.INTENTS.EDUCATION_DEGREE: {
        const edu = profile.education || {};
        const fullDegree = edu.degree || "Bachelor's Degree";
        if (options && options.length > 0) {
          const matchDeg = options.find(o => {
            const ol = o.toLowerCase();
            return fullDegree && (ol.includes(fullDegree.toLowerCase()) || (/b\.?tech|bachelor|undergraduate|graduation/i.test(fullDegree) && /bachelor|b\.?tech|\bb\.?e\b|undergraduate|graduation|college/i.test(ol)) || (/master|m\.?tech|m\.?s\b|post/i.test(fullDegree) && /master|m\.?tech|\bm\.?s\b|post/i.test(ol)));
          });
          if (matchDeg) {
            proposedAnswer = matchDeg;
            sourceField = 'education.degree';
            break;
          }
          const matchUG = options.find(o => /^ug\b|under\s*grad/i.test(o));
          if (matchUG && !/master|m\.?tech|mba|phd/i.test(fullDegree)) {
            proposedAnswer = matchUG;
            sourceField = 'education.degree';
            break;
          }
        }
        proposedAnswer = fullDegree;
        sourceField = 'education.degree';
        break;
      }

      case this.INTENTS.FIELD_OF_STUDY: {
        const edu = profile.education || {};
        const fos = edu.fieldOfStudy || edu.stream || '';
        if (options && options.length > 0 && fos) {
          const cOpt = options.find(o => o.toLowerCase().includes(fos.toLowerCase()) || /computer|information|engineering|electronics|technology/i.test(o));
          if (cOpt) {
            proposedAnswer = cOpt;
            sourceField = 'education.fieldOfStudy';
            break;
          }
        }
        proposedAnswer = fos;
        requiresReview = !proposedAnswer;
        sourceField = 'education.fieldOfStudy';
        break;
      }

      case this.INTENTS.GRADUATION_YEAR: {
        const edu = profile.education || {};
        proposedAnswer = edu.graduationYear ? String(edu.graduationYear) : '';
        requiresReview = !proposedAnswer;
        sourceField = 'education.graduationYear';
        break;
      }

      case this.INTENTS.PF_ACCOUNT:
        proposedAnswer = career.hasPfAccount !== undefined ? (career.hasPfAccount ? 'Yes' : 'No') : 'No';
        sourceField = 'career.pfAccount';
        break;

      case this.INTENTS.TOTAL_EXPERIENCE: {
        const totalVal = career.totalYearsExperience !== undefined ? career.totalYearsExperience : 0;
        proposedAnswer = inputType === 'number' ? String(Math.round(totalVal)) : (totalVal % 1 === 0 ? String(totalVal) : Number(totalVal).toFixed(1));
        sourceField = 'career.totalYearsExperience';
        break;
      }

      case this.INTENTS.AI_EXPERIENCE: {
        const aiExp = career.aiExperience || {};
        const aiYears = aiExp.years !== undefined ? aiExp.years : 0;
        const hasAiSkill = skills.some(s => /\b(?:ai|llm|copilot|chatgpt|claude|gemini|generative|vibe)\b/i.test(s.name || ''));
        const effYears = aiYears || (hasAiSkill ? (career.totalYearsExperience || 1) : 0);
        if (inputType === 'number') {
          proposedAnswer = String(effYears);
        } else if (inputType === 'radio' || inputType === 'select') {
          proposedAnswer = effYears > 0 ? (options.some(o => /\d/.test(o)) ? String(effYears) : 'Yes') : 'No';
        } else {
          proposedAnswer = aiExp.description || (effYears > 0
            ? `${effYears} years of hands-on experience using AI tools and coding assistants in software engineering.`
            : 'No direct commercial experience yet, familiar with core concepts.');
        }
        sourceField = 'career.aiExperience';
        break;
      }

      case this.INTENTS.SKILL_EXPERIENCE: {
        const targetTech = (params.skillName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const cleanTech = targetTech.replace(/(?:framework|frameworks|database|databases|technology|technologies|tools|tool|language|languages|development|developer|library|libraries|stack)$/i, '').trim();
        let matched = null;

        // Check if candidate explicitly has zero experience in this skill FIRST
        const zeroSkills = (career.zeroExperienceSkills || []).map(z => z.toLowerCase().replace(/[^a-z0-9]/g, ''));
        if (zeroSkills.includes(targetTech) || (cleanTech.length >= 2 && zeroSkills.includes(cleanTech))) {
          proposedAnswer = '0';
          sourceField = 'career.zeroExperienceSkills';
          break;
        }

        // Check AI / Vibe Coding experience only if configured in candidate's profile
        const isAiOrVibe = /(?:vibe|vibecoding|whitecoding|aicoding|codingwithai|genai|generativeai|aiagents?|agentic|copilot|githubcopilot|chatgpt|claude|gemini|antigravity|promptengineering|llm)/i.test(targetTech) ||
                           /(?:vibe|vibecoding|whitecoding|aicoding|codingwithai|genai|generativeai|aiagents?|agentic|copilot|githubcopilot|chatgpt|claude|gemini|antigravity|promptengineering|llm)/i.test(cleanTech) ||
                           /^ai(?:tools?|agents?|coding|dev)?$/i.test(targetTech);
        if (isAiOrVibe && career.aiExperience?.years !== undefined) {
          proposedAnswer = String(career.aiExperience.years);
          sourceField = 'career.aiExperience';
          break;
        }

        // Check generic role experience (backend, frontend, fullstack)
        if (cleanTech === 'backend' || targetTech === 'backenddevelopment' || targetTech === 'backend' ||
            cleanTech === 'frontend' || targetTech === 'frontenddevelopment' || targetTech === 'frontend' ||
            cleanTech === 'fullstack' || targetTech === 'fullstackdevelopment') {
          const totExp = career.totalYearsExperience !== undefined ? career.totalYearsExperience : 0;
          proposedAnswer = inputType === 'number' ? String(totExp) : (totExp % 1 === 0 ? String(totExp) : Number(totExp).toFixed(1));
          sourceField = 'career.totalYearsExperience';
          break;
        }

        for (const s of skills) {
          const sClean = s.name.toLowerCase().replace(/[^a-z0-9]/g, '');
          if (sClean === targetTech || s.name.toLowerCase() === params.skillName) {
            matched = s;
            break;
          }
          if (cleanTech.length >= 2 && (sClean === cleanTech || sClean.includes(cleanTech) || cleanTech.includes(sClean))) {
            matched = s;
            break;
          }
          if (sClean.length >= 3 && targetTech.length >= 3 && (sClean.includes(targetTech) || targetTech.includes(sClean))) {
            matched = s;
            break;
          }
        }

        if (matched) {
          proposedAnswer = String(matched.years);
          sourceField = `skills[${matched.name}].years`;
        } else {
          // Unlisted skill: strictly 0 years or "No"
          proposedAnswer = '0';
          sourceField = 'unlisted_skill_zero_policy';
        }
        break;
      }

      case this.INTENTS.CURRENT_CTC: {
        const curLPA = parseFloat(career.currentSalaryLPA);
        if (isNaN(curLPA)) {
          proposedAnswer = '';
          requiresReview = true;
        } else if (params && params.isINR) {
          proposedAnswer = String(Math.round(curLPA * 100000));
        } else if (inputType === 'number') {
          proposedAnswer = String(curLPA);
        } else {
          proposedAnswer = `${curLPA.toFixed(2)} LPA`;
        }
        sourceField = 'career.currentSalaryLPA';
        break;
      }

      case this.INTENTS.EXPECTED_CTC: {
        const expLPA = parseFloat(career.expectedSalaryLPA);
        const rawQ = (params?.raw || '').toLowerCase();
        if (isNaN(expLPA)) {
          proposedAnswer = '';
          requiresReview = true;
        } else if ((params && params.isINR) || rawQ.includes('local currency') || rawQ.includes('do not enter zero')) {
          proposedAnswer = String(Math.round(expLPA * 100000));
        } else if (inputType === 'number') {
          proposedAnswer = String(expLPA);
        } else {
          proposedAnswer = `${expLPA.toFixed(2)} LPA`;
        }
        sourceField = 'career.expectedSalaryLPA';
        break;
      }

      case this.INTENTS.OFFICIAL_NOTICE_PERIOD:
        proposedAnswer = String(career.officialNoticePeriodDays ?? career.noticePeriodDays ?? 30);
        sourceField = 'career.officialNoticePeriodDays';
        break;

      case this.INTENTS.NEGOTIABLE_NOTICE_PERIOD:
        proposedAnswer = String(career.negotiableNoticePeriodDays ?? career.noticePeriodDays ?? 30);
        sourceField = 'career.negotiableNoticePeriodDays';
        break;

      case this.INTENTS.EARLIEST_JOINING_DATE: {
        const noticeDays = Number(career.negotiableNoticePeriodDays ?? career.officialNoticePeriodDays ?? career.noticePeriodDays ?? 30);
        if (inputType === 'number') {
          proposedAnswer = String(noticeDays);
        } else if (inputType === 'date') {
          const d = new Date(Date.now() + noticeDays * 86400000);
          proposedAnswer = d.toISOString().split('T')[0];
        } else {
          proposedAnswer = noticeDays <= 7 ? 'Immediately' : `${noticeDays} days`;
        }
        sourceField = 'career.negotiableNoticePeriodDays';
        break;
      }

      case this.INTENTS.CURRENTLY_SERVING_NOTICE:
        proposedAnswer = career.currentlyServingNotice === true ? 'Yes' : 'No';
        sourceField = 'career.currentlyServingNotice';
        break;

      case this.INTENTS.LAST_WORKING_DAY: {
        const rawLwd = career.lastWorkingDay || '';
        proposedAnswer = rawLwd ? this.formatDateForInput(rawLwd, inputType) : '';
        requiresReview = !proposedAnswer;
        sourceField = 'career.lastWorkingDay';
        break;
      }

      case this.INTENTS.MONTHLY_GROSS: {
        const expectedLpa = parseFloat(career.expectedSalaryLPA);
        const monthly = career.monthlyInHandExpectation || (!isNaN(expectedLpa) && expectedLpa > 0 ? Math.round((expectedLpa * 100000) / 12) : '');
        proposedAnswer = monthly ? String(monthly) : '';
        requiresReview = !proposedAnswer;
        sourceField = 'career.monthlyInHandExpectation';
        break;
      }

      case this.INTENTS.CAREER_GAP: {
        const hasGap = String(career.careerGap || 'No').toLowerCase().startsWith('yes');
        proposedAnswer = (inputType === 'select' || inputType === 'radio') ? (hasGap ? 'Yes' : 'No') : (hasGap ? String(career.careerGap) : 'No career gap');
        sourceField = 'career.careerGap';
        break;
      }

      case this.INTENTS.REASON_FOR_JOB_CHANGE:
        proposedAnswer = career.reasonForChange || 'Seeking career growth and bigger responsibilities, with greater ownership of design and delivery.';
        sourceField = 'career.reasonForChange';
        break;

      case this.INTENTS.FIVE_DAYS_OFFICE:
        proposedAnswer = career.fiveDaysInOffice === false ? 'No' : 'Yes';
        sourceField = 'career.fiveDaysInOffice';
        break;

      case this.INTENTS.SATURDAY_WORKING:
        proposedAnswer = career.saturdayWorking === true ? 'Yes' : 'No';
        sourceField = 'career.saturdayWorking';
        break;

      case this.INTENTS.CONTRACT_ROLES:
        proposedAnswer = career.contractOrC2H === true ? 'Yes' : 'No';
        sourceField = 'career.contractOrC2H';
        break;

      case this.INTENTS.THIRD_PARTY_PAYROLL:
        proposedAnswer = career.thirdPartyPayroll === false ? 'No' : 'Yes';
        sourceField = 'career.thirdPartyPayroll';
        break;

      case this.INTENTS.SERVICE_BOND:
        proposedAnswer = career.employmentBondCommitment === false ? 'No' : 'Yes';
        sourceField = 'career.employmentBondCommitment';
        break;

      case this.INTENTS.GOVERNMENT_ID:
        proposedAnswer = '';
        requiresReview = true;
        sourceField = 'security_policy_no_gov_ids';
        break;

      case this.INTENTS.WILLING_TO_RELOCATE:
        proposedAnswer = career.willingToRelocate !== false ? 'Yes' : 'No';
        sourceField = 'career.willingToRelocate';
        break;

      case this.INTENTS.WORK_MODE_PREFERENCE:
        proposedAnswer = 'Yes';
        sourceField = 'career.workModePreferences';
        break;

      case this.INTENTS.WORK_AUTHORIZATION:
        proposedAnswer = 'Yes';
        sourceField = 'career.workAuthorization';
        break;

      case this.INTENTS.CLIENT_HANDLING: {
        const isBoolOrSelect = inputType === 'radio' || inputType === 'select' || (options && options.length > 0);
        const hasClientExp = career.clientHandling !== false && (!!career.currentClient || !!career.clientHandling || !!career.currentCompany);
        if (isBoolOrSelect) {
          proposedAnswer = hasClientExp ? 'Yes' : 'No';
        } else if (career.currentClient) {
          proposedAnswer = `Yes, I have experience handling client interactions, working directly with ${career.currentClient} as a client${career.currentCompany ? ` while at ${career.currentCompany}` : ''}.`;
        } else {
          proposedAnswer = hasClientExp ? 'Yes, I have hands-on experience working closely with clients and stakeholders.' : 'No';
        }
        sourceField = 'career.clientHandling';
        break;
      }

      case this.INTENTS.SPECIFIC_STATE_LOCATION: {
        const city = personal.city || '';
        const state = personal.state || '';
        if (options && options.length > 0) {
          const cityOpt = city ? options.find(o => o.toLowerCase().includes(city.toLowerCase())) : null;
          const stateOpt = state ? options.find(o => o.toLowerCase().includes(state.toLowerCase())) : null;
          const notInStateOpt = options.find(o => /other|not\s*in|outside|none/i.test(o));
          proposedAnswer = cityOpt || stateOpt || notInStateOpt || options[0];
        } else {
          proposedAnswer = city
            ? `${city}${career.willingToRelocate !== false ? ' (willing to relocate)' : ''}`
            : (career.willingToRelocate !== false ? 'Open to relocation' : '');
        }
        requiresReview = !proposedAnswer;
        sourceField = 'personal.locationRelocation';
        break;
      }

      case this.INTENTS.VISA_SPONSORSHIP:
        proposedAnswer = career.needsVisaSponsorship ? 'Yes' : 'No';
        sourceField = 'career.needsVisaSponsorship';
        break;

      case this.INTENTS.CURRENTLY_EMPLOYED:
        proposedAnswer = career.currentlyEmployed !== undefined ? (career.currentlyEmployed ? 'Yes' : 'No') : (career.currentCompany ? 'Yes' : 'No');
        sourceField = 'career.currentCompany';
        break;

      case this.INTENTS.PREVIOUS_EMPLOYEE: {
        const lowerQ = (params.raw || '').toLowerCase();
        const comp = (context.company || '').toLowerCase();
        const knownCompanies = [
          career.currentCompany,
          career.currentClient,
          ...(Array.isArray(career.previousCompanies) ? career.previousCompanies : []),
          ...((profile.experience || []).map(e => e.company))
        ]
          .map(c => String(c || '').toLowerCase().trim())
          .filter(c => c.length >= 2);
        const wasAtCompany = knownCompanies.some(kc =>
          (comp && (comp.includes(kc) || kc.includes(comp))) ||
          lowerQ.includes(kc)
        );
        proposedAnswer = wasAtCompany ? 'Yes' : 'No';
        sourceField = 'career.experienceHistory';
        break;
      }

      case this.INTENTS.INTERVIEW_AVAILABILITY:
      case this.INTENTS.BACKGROUND_CHECK_CONSENT:
        proposedAnswer = 'Yes';
        sourceField = 'verified_affirmative_consent';
        break;

      case this.INTENTS.CONSEQUENTIAL_LEGAL: {
        requiresReview = true; // Legal compliance and declarations always require human review
        const sub = (params.subType || '').toLowerCase();
        if (sub.includes('convict') || sub.includes('felony') || sub.includes('criminal')) {
          proposedAnswer = 'No';
        } else if (sub.includes('court') || sub.includes('lawsuit') || sub.includes('litigation') || sub.includes('sued') || sub.includes('pending case')) {
          proposedAnswer = 'No';
        } else if (sub.includes('disciplinary') || sub.includes('blacklisted') || sub.includes('debarred') || sub.includes('terminated') || sub.includes('show cause') || sub.includes('declined')) {
          proposedAnswer = 'No';
        } else if (sub.includes('military') || sub.includes('armed forces') || sub.includes('army') || sub.includes('navy') || sub.includes('air force') || sub.includes('veteran')) {
          proposedAnswer = 'No';
        } else if (sub.includes('government') || sub.includes('civil servant') || sub.includes('psu')) {
          proposedAnswer = 'No';
        } else if (sub.includes('political') || sub.includes('politically exposed') || sub.includes('pep')) {
          proposedAnswer = 'No';
        } else if (sub.includes('non-compete') || sub.includes('non compete')) {
          proposedAnswer = 'No';
        } else if (sub.includes('relatives') || sub.includes('conflict of interest')) {
          proposedAnswer = 'No';
        } else if (sub.includes('disability')) {
          proposedAnswer = 'No';
        } else if (sub.includes('18 years') || sub.includes('legal age')) {
          proposedAnswer = 'Yes';
        } else if (sub.includes('drug test')) {
          proposedAnswer = 'Yes';
        } else {
          proposedAnswer = '';
        }
        sourceField = 'consequential_compliance_policy';
        break;
      }

      default:
        requiresReview = true;
        proposedAnswer = '';
        sourceField = 'none';
        finalConfidence = this.CONFIDENCE_LEVELS.LOW;
        break;
    }

    // Option Matching & Normalization for Select/Radio
    const sanitizedAnswer = this.matchOption(proposedAnswer, options, inputType);

    return {
      intent,
      proposedAnswer: sanitizedAnswer || proposedAnswer,
      rawAnswer: proposedAnswer,
      sourceField,
      confidence: finalConfidence,
      requiresReview: requiresReview || !sanitizedAnswer && options.length > 0,
      validationResult: {
        isValid: !!proposedAnswer,
        optionsAvailable: options.length > 0,
        optionMatched: !!sanitizedAnswer
      }
    };
  }

  /**
   * Safe Option Matcher: Never blindly selects first option!
   */
  static matchOption(val, options = [], inputType = 'text') {
    if (!Array.isArray(options) || options.length === 0) return val;
    if (val === null || val === undefined || val === '') return '';

    const cleanVal = String(val).trim().toLowerCase();

    // 1. Exact match
    const exact = options.find(o => String(o).trim().toLowerCase() === cleanVal);
    if (exact) return exact;

    // 1b. Substring match (e.g. "LinkedIn" matches "LinkedIn Job")
    if (cleanVal.length >= 3) {
      const sub = options.find(o => {
        const oL = String(o).trim().toLowerCase();
        return oL.includes(cleanVal) || (cleanVal.length > 5 && cleanVal.includes(oL));
      });
      if (sub) return sub;
    }

    // 2. Numeric match (e.g. "3" vs "3 years", "3" vs "Up to 4 years", "3" vs "1 - 4 years")
    const numMatch = cleanVal.match(/\d+(?:\.\d+)?/);
    if (numMatch) {
      const candNum = parseFloat(numMatch[0]);
      const numStr = numMatch[0];

      // Exact single number in option text
      const optMatch = options.find(o => {
        const oNum = String(o).match(/\d+(?:\.\d+)?/);
        return oNum && oNum[0] === numStr && !String(o).includes('-');
      });
      if (optMatch) return optMatch;

      // Range matching: "Up to X", "X - Y", "X+"
      for (const opt of options) {
        const oStr = String(opt);
        const upToMatch = oStr.match(/(?:up\s*to|under|less\s*than|<)\s*(\d+(?:\.\d+)?)/i);
        if (upToMatch) {
          const max = parseFloat(upToMatch[1]);
          if (candNum <= max) return opt;
        }
        const rangeMatch = oStr.match(/(\d+(?:\.\d+)?)\s*(?:-|to)\s*(\d+(?:\.\d+)?)/i);
        if (rangeMatch) {
          const min = parseFloat(rangeMatch[1]);
          const max = parseFloat(rangeMatch[2]);
          if (candNum >= min && candNum <= max) return opt;
        }
        const plusMatch = oStr.match(/(\d+(?:\.\d+)?)\s*(?:\+|and\s*above|or\s*more)/i);
        if (plusMatch) {
          const min = parseFloat(plusMatch[1]);
          if (candNum >= min) return opt;
        }
      }
    }

    // 3. Boolean / Affirmative match
    const candNum = parseFloat(cleanVal.match(/-?\d+(?:\.\d+)?/)?.[0]);
    const isBinaryYesNo = options.length >= 2 && options.length <= 3 &&
      options.some(o => /^(yes|agree|authorized|willing|comfortable|true)/i.test(String(o).trim())) &&
      options.some(o => /^(no|none|never|do not have|not|false)/i.test(String(o).trim()));

    if (!isNaN(candNum) && isBinaryYesNo) {
      if (candNum > 0) {
        const yesOpt = options.find(o => /^(yes|agree|authorized|willing|comfortable|true)/i.test(String(o).trim()));
        if (yesOpt) return yesOpt;
      } else {
        const noOpt = options.find(o => /^(no|none|never|do not have|not|false)/i.test(String(o).trim()));
        if (noOpt) return noOpt;
      }
    }

    if (/^(yes|true|willing|authorized|agree|comfortable|expert|experienced)$/i.test(cleanVal)) {
      const yesOpt = options.find(o => /^(yes|agree|authorized|willing|comfortable)/i.test(String(o).trim()));
      if (yesOpt) return yesOpt;
    }
    if (/^(no|false|not|none|never|0)$/i.test(cleanVal)) {
      const noOpt = options.find(o => /^(no|none|never|do not have|not)/i.test(String(o).trim()));
      if (noOpt) return noOpt;
    }

    return '';
  }
}

module.exports = ScreeningClassifier;
