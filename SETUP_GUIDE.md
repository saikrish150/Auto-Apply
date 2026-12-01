# 🚀 AutoApply AI — Complete Setup & Onboarding Guide (`For_all` Branch)

Welcome! This guide walks you through setting up **AutoApply AI** on your own computer from scratch — cloning the project, getting free AI API keys, generating your candidate profile automatically using Gemini, configuring Chrome safely, and running automated applications on **LinkedIn**, **Naukri**, **Foundit**, and **Instahyre**.

> 🔒 **Privacy Note:** This `For_all` branch ships **100% sanitized** with neutral templates and empty history logs. None of your personal data, passwords, resumes, or API keys are committed unless you manually commit them.

---

## 📋 Table of Contents
1. [Prerequisites](#-1-prerequisites)
2. [Clone & Install Dependencies](#-2-clone--install-dependencies)
3. [Get Free AI API Keys (Groq + Google Gemini)](#-3-get-free-ai-api-keys-groq--google-gemini)
4. [Auto-Generate Your Profile Using Gemini (Copy-Paste Prompt)](#-4-auto-generate-your-profile-using-gemini-copy-paste-prompt)
5. [Profile Fields Explained (What Everything Means)](#-5-profile-fields-explained-what-everything-means)
6. [Add Your Resume & Optional ATS Credentials](#-6-add-your-resume--optional-ats-credentials)
7. [Configure Search Keywords & Automation Settings](#-7-configure-search-keywords--automation-settings)
8. [Run the App & Connect Chrome Browser](#-8-run-the-app--connect-chrome-browser)
9. [Test Safely Before Going Live](#-9-test-safely-before-going-live)
10. [Safety Rules & Best Practices](#-10-safety-rules--best-practices)
11. [Troubleshooting FAQ](#-11-troubleshooting-faq)

---

## ✅ 1. Prerequisites

Make sure these 3 tools are installed on your system:

| Requirement | Version / Details | Download |
|---|---|---|
| **Node.js** | v18.0 or newer (LTS recommended) | [nodejs.org](https://nodejs.org/) |
| **Git** | Any recent version | [git-scm.com](https://git-scm.com/) |
| **Google Chrome** | Latest Desktop Chrome (Windows / macOS / Linux) | [google.com/chrome](https://www.google.com/chrome/) |

Verify Node and Git in your terminal / PowerShell:
```bash
node -v
npm -v
git --version
```

---

## 📦 2. Clone & Install Dependencies

Clone **specifically the `For_all` branch** and install packages:

```bash
git clone -b For_all https://github.com/saikrish150/Auto-Apply.git
cd Auto-Apply
npm install
```

> 💡 **Tip:** All config templates (`config/*.example.*` and `.env.example`) are included. The server automatically creates `config/settings.json` and `config/credentials.json` from those templates on first launch.

---

## 🔑 3. Get Free AI API Keys (Groq + Google Gemini)

AutoApply uses a **3-tier hybrid AI engine**:
1. **⚡ Local Deterministic Rules (0ms, free):** Handles email, phone, CTC, notice period, experience years, relocation, work auth, and legal declarations offline with zero API calls.
2. **🚀 Groq Cloud (Fast Primary AI, free tier):** Answers unknown/custom screening questions in ~200–400ms.
3. **🤖 Google Gemini Rotation Pool (Free Backup AI):** Automatically takes over if Groq hits a rate limit, rotating through multiple Gemini API keys.

### Step 3A: Get a Free Groq API Key (Recommended)
1. Open **[https://console.groq.com/keys](https://console.groq.com/keys)** and sign in (Google/GitHub).
2. Click **Create API Key**, name it `AutoApply`, and copy the key starting with `gsk_...`.
3. No credit card is required.

### Step 3B: Get Free Google Gemini API Keys (1 to 4 Keys for Failover)
1. Open **[https://aistudio.google.com/apikey](https://aistudio.google.com/apikey)** and sign in with your Google account.
2. Click **Create API key** → choose or create a Google Cloud project → copy the key starting with `AIzaSy...`.
3. *(Optional Pro Tip)* Create 2–3 keys across different Google projects/accounts so AutoApply rotates automatically if one key hits a temporary `429` quota cooldown.

### Step 3C: Add Your API Keys (Pick Any One Method)

#### Method 1: Through the Dashboard UI (Easiest)
Start the server (`npm start`), open `http://localhost:3000`, go to **Automation Settings → AI Provider & Fast Cloud Inference**, paste your **Groq API Key** and **Gemini API Key**, and click **Save & Activate**.

#### Method 2: Using a `.env` File (Cleanest for Developers)
Copy `.env.example` to `.env`:
```bash
# Windows PowerShell:
Copy-Item .env.example .env

# macOS / Linux:
cp .env.example .env
```
Edit `.env`:
```env
GROQ_API_KEY=gsk_your_groq_key_here
GEMINI_API_KEY=AIzaSy_your_primary_gemini_key
GEMINI_API_KEYS=AIzaSy_key1,AIzaSy_key2,AIzaSy_key3
PORT=3000
```

#### Method 3: Directly in `config/settings.json`
After starting the server once (or copying `config/settings.example.json` to `config/settings.json`), add your keys under `"ai"`:
```json
  "ai": {
    "provider": "auto",
    "model": "gemini-3.5-flash",
    "groqApiKey": "gsk_your_groq_key_here",
    "groqModel": "openai/gpt-oss-120b",
    "apiKey": "AIzaSy_your_primary_key_here",
    "apiKeys": [
      "AIzaSy_backup_key_1",
      "AIzaSy_backup_key_2"
    ]
  }
```
> 🔒 **Security:** `.env` and `config/settings.json` are already in `.gitignore` and will **never** be committed to Git.

---

## 🤖 4. Auto-Generate Your Profile Using Gemini (Copy-Paste Prompt)

Instead of manually typing every JSON field, you can attach your **Resume PDF** in **[Google Gemini](https://gemini.google.com)** (or ChatGPT/Claude), fill in the small `[MY INFO]` block below, and let Gemini generate both `config/profile.json` and `config/CANDIDATE_KNOWLEDGE_BASE.md` in one shot!

### Step 4A: Copy This Prompt Into Gemini (Attach Your Resume PDF!)

````text
I am setting up an automated job application tool called AutoApply AI.
I have attached my resume. Using ONLY verified facts from my attached resume plus the personal/compensation/logistics details I provide below, please generate TWO complete files for me:

1. `config/profile.json` (strictly valid JSON matching the schema below)
2. `config/CANDIDATE_KNOWLEDGE_BASE.md` (clean Markdown matching the structure below)

HARD RULES:
- NEVER invent companies, degrees, dates, grades, metrics, or skills not present in my resume or my notes below.
- Convert my total work experience accurately into both `totalYearsExperience` (numeric, e.g. 2.5 or 3) and `experienceDecimal`.
- Put technologies I do NOT have real experience with into `career.zeroExperienceSkills` so forms answer "0" or "No" honestly instead of guessing.
- Format `dateOfBirth`, `dateOfJoining`, and `lastWorkingDay` as `DD/MM/YYYY`.
- Keep all numbers in `currentSalaryLPA`, `expectedSalaryLPA`, `noticePeriodDays`, `officialNoticePeriodDays`, and skill `years` accurate and numeric.

--- MY EXTRA DETAILS (NOT ON RESUME) ---
- Email & Phone (with country code): [e.g. name@gmail.com, +91 9876543210]
- Date of Birth (DD/MM/YYYY) & Gender: [e.g. 15/06/1999, Male]
- Father's / Guardian's Full Name (only if needed for Indian corporate portals): [e.g. ...]
- Current Address & PIN Code: [e.g. Indiranagar, Bengaluru, Karnataka - 560038]
- Permanent Address: [e.g. Same as current / ...]
- LinkedIn URL, GitHub URL, Portfolio URL: [paste links]
- Current Company Joining Date (DD/MM/YYYY): [e.g. 01/07/2023]
- Current CTC (LPA) & Expected CTC (LPA) & Minimum Acceptable CTC (LPA): [e.g. 6.5 LPA / 11 LPA / 9.5 LPA]
- Official Notice Period (days), Negotiable Notice Period (days): [e.g. 60 days official, 30 days negotiable]
- Currently Serving Notice? (true/false) & Last Working Day (DD/MM/YYYY or ""): [e.g. false, ""]
- Willing to Relocate? (true/false) & Preferred Locations: [e.g. true; Bengaluru, Hyderabad, Pune, Remote]
- Work Preferences — 5 Days Office (true/false), Saturday Working (true/false), Contract/C2H (true/false), Third-Party Payroll (true/false), 1-Year Service Bond (true/false), Visa Sponsorship Needed (true/false): [e.g. true, false, false, true, false, false]
- 10th & 12th School/Board/Year/Percentage (optional): [e.g. 10th CBSE 2017 88%, 12th State 2019 91%]
- Graduation CGPA / Percentage & Active Backlogs: [e.g. 8.6 CGPA, 0 backlogs]
- Skills I have ZERO experience in (for zeroExperienceSkills array): [e.g. Kubernetes, Rust, Go, Ruby, PHP, C#, .NET]
-----------------------------------------

EXACT SCHEMA FOR `config/profile.json`:
{
  "personal": {
    "fullName": "",
    "firstName": "",
    "lastName": "",
    "email": "",
    "phone": "",
    "phoneCountryCode": "India (+91)",
    "phoneDigits": "10-digit number only",
    "dateOfBirth": "DD/MM/YYYY",
    "gender": "",
    "maritalStatus": "",
    "fatherName": "",
    "nationality": "",
    "hasPassport": true,
    "location": "City, State, Country",
    "city": "",
    "state": "",
    "country": "",
    "postalCode": "",
    "streetAddress": "",
    "address": "",
    "permanentAddress": "",
    "linkedInUrl": "",
    "githubUrl": "",
    "portfolioUrl": "",
    "resumePath": ""
  },
  "career": {
    "primaryRole": "",
    "targetRoles": ["3 to 8 exact job titles to search and apply for"],
    "totalYearsExperience": 0,
    "experienceInteger": 0,
    "experienceDecimal": "0.0",
    "dateOfJoining": "DD/MM/YYYY",
    "lastWorkingDay": "",
    "careerGap": "No",
    "reasonForChange": "",
    "currentCompany": "",
    "currentClient": "",
    "currentDesignation": "",
    "currentSalaryLPA": 0,
    "currentSalaryFormatted": "0.00 LPA",
    "expectedSalaryLPA": 0,
    "expectedSalaryFormatted": "0.00 LPA",
    "minimumSalaryLPA": 0,
    "monthlyInHandExpectation": 0,
    "officialNoticePeriodDays": 30,
    "negotiableNoticePeriodDays": 30,
    "noticePeriodDays": 30,
    "currentlyServingNotice": false,
    "currentlyEmployed": true,
    "noticePeriodDescription": "",
    "willingToRelocate": true,
    "fiveDaysInOffice": true,
    "saturdayWorking": false,
    "contractOrC2H": false,
    "thirdPartyPayroll": true,
    "employmentBondCommitment": false,
    "clientHandling": true,
    "hasPfAccount": false,
    "preferredLocations": [],
    "workModePreferences": ["Office", "Hybrid", "Remote"],
    "needsVisaSponsorship": false,
    "workAuthorization": "",
    "shiftPreference": "Flexible / Day",
    "offersInHand": "None",
    "interviewAvailability": "Available for Virtual and In-Person interviews",
    "previousCompanies": [],
    "zeroExperienceSkills": []
  },
  "skills": [
    { "name": "Skill Name", "years": 2, "proficiency": "Expert | Advanced | Intermediate | Beginner" }
  ],
  "experience": [
    { "title": "", "company": "", "duration": "", "highlights": "" }
  ],
  "projects": [
    { "name": "", "techStack": "", "liveUrl": "", "highlights": "" }
  ],
  "education": {
    "degree": "",
    "fieldOfStudy": "",
    "institution": "",
    "graduationYear": 2024,
    "cgpa": "",
    "percentage": "",
    "backlogs": 0,
    "ssc": { "school": "", "board": "", "year": 2018, "percentage": "" },
    "intermediate": { "college": "", "board": "", "stream": "", "year": 2020, "percentage": "" }
  },
  "achievements": [],
  "certifications": [],
  "screeningQA": [
    { "pattern": "how.*did.*hear.*about", "answerType": "fixed", "defaultAnswer": "LinkedIn", "notes": "Job discovery source" }
  ],
  "customCoverLetterIntro": "2-3 sentences tailored cover statement"
}

AND FOR `config/CANDIDATE_KNOWLEDGE_BASE.md`, write clear Markdown sections:
0. HOW TO ANSWER (Output JSON format + hard rules: never guess, answer 0/No for unlisted skills, DD/MM/YYYY dates)
1. Personal & Identity (never store Aadhaar/PAN/Passport numbers — set needs_human: true)
2. Education (10th, 12th, Degree, CGPA, Backlogs, Certifications)
3. Work History (Employers, DOJ, Experience numbers, Highlights, Reason for change)
4. Compensation & Notice (Current CTC, Expected CTC, Minimum, Notice Period, LWD, Documents)
5. Skills Table + Skills with ZERO Experience
6. Projects
7. Work Preferences & Logistics
8. Compliance Declarations (Criminal: No, Litigation: No, Disciplinary: No, Military: No, etc.)
9. Free-text & Essay Guidance (use only Sections 3-6)

Output BOTH files inside clean code blocks so I can copy and paste them directly.
````

### Step 4B: Save the Generated Files
1. Paste Gemini's JSON output into **`config/profile.json`** (replacing the placeholder template).
2. Paste Gemini's Markdown output into **`config/CANDIDATE_KNOWLEDGE_BASE.md`**.
3. You can also view and edit your profile anytime in the Dashboard under **Candidate Profile → Save Profile**.

---

## 📝 5. Profile Fields Explained (What Everything Means)

Make sure these key sections in `config/profile.json` are accurate for your profile:

| Field Path | Purpose & Why It Matters |
|---|---|
| `personal.fullName`, `firstName`, `lastName`, `email`, `phoneDigits` | Autofilled on Easy Apply, Naukri, Career Sites, and Recruiter Outreach emails. `phoneDigits` is your 10-digit number without country code. |
| `personal.city`, `state`, `country`, `postalCode`, `address` | Used for LinkedIn typeahead location dropdowns and ATS address fields. Prevents cross-bleeding email with street address. |
| `career.targetRoles` | List of roles you are targeting; used by `MatchingEngine` to boost relevant job titles. |
| `career.totalYearsExperience` | **Critical!** Controls both job matching (jobs requiring more than `yourExp + 0.9` years are automatically skipped) and numeric "total experience" screening questions. |
| `career.currentSalaryLPA` / `expectedSalaryLPA` | Stored separately as numbers (e.g., `6` for 6 LPA) so forms asking "in LPA" get `6` while forms asking "in INR / local currency" automatically get `600000`! |
| `career.officialNoticePeriodDays` / `negotiableNoticePeriodDays` | Official vs negotiable notice period in days. |
| `career.currentlyServingNotice` & `career.lastWorkingDay` | Boolean (`true`/`false`) + `DD/MM/YYYY` date. Automatically converts to `YYYY-MM-DD` for HTML `<input type="date">` fields! |
| `skills` (`[{ name, years, proficiency }]`) | **Used in two places:** (1) `MatchingEngine` matches job descriptions against YOUR skills; (2) Form filler answers "How many years of experience with X?" accurately. |
| `career.zeroExperienceSkills` | Explicit list of technologies you have **0 years** in — guarantees you never lie or hallucinate on screening questions. |
| `career.preferredLocations` & `willingToRelocate` | Controls location scoring & relocation radio/checkbox questions. |
| `career.fiveDaysInOffice`, `saturdayWorking`, `contractOrC2H`, `thirdPartyPayroll`, `employmentBondCommitment` | Controls logistics screening questions on Naukri, Foundit, and LinkedIn. |
| `screeningQA` | Custom regex rules for recurring questions you want answered identically every time (you can also learn new rules directly from the **Missing Fields** & **Q&A Audit Log** tabs). |

---

## 📄 6. Add Your Resume & Optional ATS Credentials

### Add Your Resume PDF
Copy your resume PDF to:
```
Auto-Apply/config/resume.pdf
```
- `config/resume.pdf` is automatically detected by LinkedIn, Naukri, and Career Site bots.
- If you prefer a custom filename (e.g. `Alex_Rivera_Resume.pdf`), either drop it inside `config/` (AutoApply automatically picks up `.pdf` files in `config/`) or set `"resumePath"` in `config/profile.json`.
- `.pdf` files are ignored by `.gitignore` so your resume stays private on your machine.

### Optional: External ATS Auto-Login Credentials
If you turn ON external ATS portal automation (`autoSubmitCareerSites: true` in Settings) for **Workday / Greenhouse / Lever / iCIMS / Taleo**, you can save portal logins in the Dashboard under **External ATS Logins** (saved locally in `config/credentials.json`, ignored by Git).
> For most users, leaving **`autoSubmitCareerSites: false`** (the default) is safer — high-match external jobs are saved to your **Manual Apply Queue** so you can click **Apply on Website** and review forms yourself.

---

## 🎯 7. Configure Search Keywords & Automation Settings

Open **Automation Settings** in the Dashboard (or edit `config/settings.json` directly):

| Setting | Recommended Starter Value | Explanation |
|---|---|---|
| **Platforms** (`linkedin`, `naukri`, `foundit`, `instahyre`) | Enable the portals you use & log into | Only enable portals where you've signed in inside the debug Chrome browser. |
| `search.keywords` & `search.scenarios` | Your target roles (e.g. `"React Developer, Node.js Developer"`) | Each scenario is searched sequentially across pages on every enabled portal. |
| `search.locations` | `"Bengaluru, Hyderabad, Remote"` | Your target cities. |
| `search.datePosted` | `"past_24h"` or `"past_48h"` | Fresh postings get highest recruiter reply rates. |
| `automation.minMatchScore` | `65` | Minimum ATS fit score (%) before applying. |
| `automation.maxApplicationsPerSession` | `15` to `25` initially (`0` = unlimited) | Start low to verify behavior safely! |
| `automation.simulationMode` | `true` for first test → `false` for real runs | **Keep `true` on your very first run** to dry-run matching & Q&A without applying live! |
| `automation.reviewBeforeSubmit` | `false` (or `true` for Semi-Auto) | Semi-Auto pauses before final submit if you prefer visual inspection. |
| `automation.shortlistNonEasyApplyJobs` | `false` (Easy Apply only) or `true` (discover external jobs for Manual Queue) | Set `false` for fast Easy Apply only; `true` populates the Manual Apply Queue. |
| `automation.autoSubmitCareerSites` | `false` (Recommended) | Keeps risky external ATS portals manual instead of auto-submitting. |

---

## 🌐 8. Run the App & Connect Chrome Browser

### Step 8A: Start the Local AutoApply Server
- **Windows:** Double-click `start.bat` OR run:
  ```powershell
  npm start
  ```
- **macOS / Linux:**
  ```bash
  npm start
  ```
Then open **[http://localhost:3000](http://localhost:3000)** in your browser.

### Step 8B: Launch Chrome with Remote Debugging (`Port 9222`)
AutoApply controls an interactive Chrome window on port `9222` so it uses **your real authenticated browser session** (no risky headless password scraping):

- **Option 1 (Easiest):** Click **Launch** next to Chrome Status in the top-right header of the Dashboard (`http://localhost:3000`). Chrome auto-detects on Windows, macOS, and Linux and opens with an isolated profile at `~/.autoapply-chrome-profile`.
- **Option 2 (Windows Script):** Double-click `launch_chrome_debug.bat`.
- **Option 3 (macOS / Linux Script):**
  ```bash
  chmod +x launch_chrome_debug.sh
  ./launch_chrome_debug.sh
  ```
- **Option 4 (Use Your Main Chrome Profile — Windows):** Close all Chrome windows completely, then run `launch_real_chrome.bat` (`%LOCALAPPDATA%\Google\Chrome\User Data`). *(Note: Using Option 1's isolated `.autoapply-chrome-profile` is cleaner and won't interfere with your daily browser tabs!)*

### Step 8C: Sign Into Your Job Portals Once
In the Chrome window that opened with port `9222`, manually log into your own accounts:
1. [LinkedIn](https://www.linkedin.com/login)
2. [Naukri](https://www.naukri.com/nlogin/login)
3. [Foundit](https://www.foundit.in/rio/login)
4. [Instahyre](https://www.instahyre.com/login/)

Your cookies remain saved inside `~/.autoapply-chrome-profile` so you don't have to re-login every time!

---

## 🧪 9. Test Safely Before Going Live

Follow these 3 quick checks before starting live applications:

1. **Run Unit Tests:**
   ```bash
   npm test
   ```
   Verifies matching logic, screening Q&A classification, security filters, and state transitions.

2. **Test Screening Answers in the UI:**
   - Open `http://localhost:3000` → **Candidate Profile** tab → **🤖 AI Screening Tester** on the right.
   - Click sample chips (*Notice period*, *Expected salary*, *Why join*, etc.) and test skills you both DO and DO NOT have!
   - Verify the output uses YOUR numbers and skills accurately.

3. **Dry Run in Simulation Mode:**
   - Ensure **Simulation Mode** toggle in the Dashboard is **ON**.
   - Click **Start AutoApply**.
   - Watch the live console verify match scoring and Q&A answers without touching any real job site.
   - When happy, toggle **Simulation Mode OFF**, double-check `maxApplicationsPerSession` (`15–25` for your first live run), and click **Start AutoApply**!

---

## 🛡️ 10. Safety Rules & Best Practices

1. **Respect Rate Limits & Platform Rules:**
   - Keep `humanDelayMinMs >= 1200` and `humanDelayMaxMs >= 2400` in Settings.
   - Don't run excessively high volume in one burst (`maxApplicationsPerSession: 20–40` per session with breaks is much safer for LinkedIn/Naukri account health).
2. **Never Falsify Experience:**
   - Always list technologies you don't know in `career.zeroExperienceSkills` and avoid generic inflated years. Screening Q&A defaults unknown tech to `0` so recruiters get accurate data.
3. **Review Audit Logs Regularly:**
   - Check the **Missing Fields** and **Q&A Audit Log** tabs after your first session. Save verified answers for any new domain-specific questions you encounter so the bot handles them automatically next time.
4. **Keep Your Personal Files Out of Shared Git Branches:**
   - `.env`, `config/settings.json`, `config/credentials.json`, and `config/*.pdf` are in `.gitignore`.
   - Note that `config/profile.json`, `config/CANDIDATE_KNOWLEDGE_BASE.md`, and `data/*.json` **are tracked** as starter templates on `For_all`. After cloning, if you don't plan to push upstream—or before pushing to a fork—keep your personal repo **Private** or avoid pushing personal data commits to public branches!

---

## 🔧 11. Troubleshooting FAQ

| Issue | Fix |
|---|---|
| **`Chrome executable not found` or `ECONNREFUSED 127.0.0.1:9222`** | Check if Chrome is already running without debug flags, close all Chrome windows, or set the exact browser path in **Settings → Chrome Executable Path** (e.g. `C:\Program Files\Google\Chrome\Application\chrome.exe` on Windows, `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` on Mac, `/usr/bin/google-chrome` on Linux). |
| **Bot logs `Session detected as Guest` on LinkedIn / Naukri / Foundit** | Sign into that portal inside the **debug Chrome window** launched on port `9222`, not your regular Chrome window. |
| **AI says `Local Only` instead of `Groq` or `Gemini`** | Ensure your API key in `.env` or **Settings → AI Provider** was saved cleanly (click **Save & Activate**) and check your internet connection. |
| **`429 Rate Limit` / Quota Throttled errors** | Add both a **Groq API Key** and 2–3 **Gemini API Keys** (`ai.apiKeys` in `config/settings.json` or `GEMINI_API_KEYS` in `.env`) with Provider set to **`auto`**. Even when all keys cool down temporarily, the **Local Fallback** keeps your session running without stalling. |
| **Bot applies to wrong seniority (e.g., 6+ yrs when I have 2 yrs)** | Verify `career.totalYearsExperience` in `config/profile.json` and `Profile` tab is your real experience number. `MatchingEngine` automatically skips roles requiring more than `yourExp + 0.9` years. |
| **Resume PDF wasn't attached** | Ensure your resume exists at `config/resume.pdf` (a valid PDF file, not empty) and verify in logs on startup. |
