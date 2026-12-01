# ⚡ AutoApply AI Agent — Local Job Automation & Screening Suite

An autonomous, local-first AI job-application and opportunity-management platform for **LinkedIn**, **Naukri**, **Foundit**, and **Instahyre**. Built for privacy and control: runs 100% locally on your machine, connects to your own Chrome session via CDP (`port 9222`), and uses a **3-tier hybrid AI engine** (**Local Rules → Groq Cloud → Google Gemini Rotation Pool**) to evaluate job fit and fill screening questionnaires accurately from your profile.

> 🚀 **New User Setup (`For_all` Branch)?**  
> Follow **[SETUP_GUIDE.md](SETUP_GUIDE.md)** for complete step-by-step instructions — including free Groq/Gemini API key setup, a ready-to-copy **Gemini prompt** to auto-generate your `profile.json` & `CANDIDATE_KNOWLEDGE_BASE.md` from your resume, Chrome setup on Windows/macOS/Linux, and safety guidelines.

---

## ⚡ 5-Minute Quick Start

```bash
# 1. Clone the public template branch and install dependencies
git clone -b For_all https://github.com/saikrish150/Auto-Apply.git
cd Auto-Apply
npm install

# 2. Configure environment / API keys (optional .env or configure via Dashboard UI)
cp .env.example .env

# 3. Drop your resume PDF into config/
#    -> Save as config/resume.pdf

# 4. Generate & paste your profile (see Gemini Prompt in SETUP_GUIDE.md)
#    -> Update config/profile.json and config/CANDIDATE_KNOWLEDGE_BASE.md

# 5. Run tests and start the dashboard
npm test
npm start
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser, click **Launch** to open Chrome with remote debugging, log into your job portals, run **Simulation Mode** first, and then start automating!

---

## 🎯 Key Capabilities & Architecture

- **100% Local-First & Security-Hardened**:
  - Server bound strictly to loopback (`127.0.0.1:3000`) with CORS restricted to localhost.
  - Zero-dependency `.env` loader + automatic creation of `config/*.json` from `.example` templates on first run.
  - Secret scrubbing: Gemini, Groq, and ATS credentials are masked (`AIzaSy...` / `••••••••`) in API and WebSocket payloads, and excluded via `.gitignore`.
- **Profile-Driven Matching Engine (`engine/matching-engine.js`)**:
  - Dynamically scores every listing against **your** configured `skills`, `targetRoles`, `totalYearsExperience`, and `preferredLocations` (with anti-seniority-inflation guards).
- **3-Tier Screening Q&A Engine (`engine/screening-classifier.js` + `engine/ai-agent.js`)**:
  - Strict typed classification prevents cross-field mistakes (Email vs Address, Current vs Expected CTC, Official vs Negotiable Notice, Text vs `<input type="date">` formatting).
  - Unlisted technologies and `zeroExperienceSkills` default strictly to `0` / `No`.
  - Consequential legal/compliance/ID fields trigger `requiresReview` instead of guessing.
  - Automatically fails over across **Local Rules → Groq Cloud → Google Gemini multi-key rotation pool**.
- **Cross-Platform Chrome Automation (`engine/chrome-manager.js`)**:
  - Automatically locates Chrome/Chromium across **Windows**, **macOS**, and **Linux** and launches an isolated browser profile (`~/.autoapply-chrome-profile`) on port `9222`.
- **High-Match Manual Apply Queue & Recruiter Outreach**:
  - Preserves complex external applications with direct URLs and confirmation tracking (`data/manual_queue.json`).
  - Extracts verified recruiter email contacts from job posts/descriptions and drafts outreach pitches tailored dynamically from your profile (`engine/recruiter-emails-service.js`).

---

## 🏗️ Architecture Blueprint

```mermaid
flowchart TD
    subgraph UI ["Dashboard (localhost:3000)"]
        Dashboard["Web Dashboard"]
        ManualQueueUI["Manual Apply Queue"]
        ProfileMgrUI["Candidate Profile & Knowledge Base"]
        Controls["Start / Pause / Resume / Stop / Simulation"]
        LiveConsole["Live WebSocket Console & Q&A Audit"]
    end

    subgraph Backend ["Local Engine (Node.js)"]
        Server["Express + WebSocket Server (127.0.0.1)"]
        Orchestrator["Bot Orchestrator"]
        StateMachine["Canonical State Machine"]
        ManualQueue["Manual Queue Service"]
        MatchingEngine["Calibrated Matching Engine"]
        Classifier["Typed Screening Classifier + AI Agent"]
        ChromeMgr["Chrome CDP Manager (Port 9222)"]
    end

    subgraph Browser ["Local Chrome (Port 9222)"]
        Chrome["Interactive Chrome (Your Saved Logins)"]
        LinkedIn["LinkedIn Easy Apply & Posts"]
        Naukri["Naukri Fast Apply"]
        Foundit["Foundit / Instahyre"]
    end

    Dashboard <-->|WebSocket & REST| Server
    Server --> Orchestrator
    Orchestrator --> MatchingEngine
    Orchestrator --> Classifier
    Orchestrator --> StateMachine
    Orchestrator --> ManualQueue
    Orchestrator --> ChromeMgr
    ChromeMgr -->|CDP| Chrome
    Chrome --> LinkedIn
    Chrome --> Naukri
    Chrome --> Foundit
```

---

## 🧪 Running Automated Tests

The repository includes an automated test suite built on Node's native test runner (`node --test`):

```bash
npm test
```

All suites run with isolated mock fixtures so they execute cleanly offline right after cloning without needing live credentials or personal data.

---

## 📖 Full Documentation

See **[SETUP_GUIDE.md](SETUP_GUIDE.md)** for:
- Free **Groq** & **Google Gemini** API key walkthrough
- Ready-to-copy **Gemini Master Prompt** to convert your Resume PDF into `config/profile.json` and `config/CANDIDATE_KNOWLEDGE_BASE.md`
- Chrome debugging launch instructions (`launch_chrome_debug.bat` / `launch_chrome_debug.sh`)
- Safety rules, daily limits, and troubleshooting
