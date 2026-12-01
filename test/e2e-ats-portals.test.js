/**
 * End-to-End Test Suite: External ATS Automated Login & Submission Flows
 * Tests 4 realistic, production-like scenarios using isolated fictional fixtures:
 * 1. Workday (Login wall bypass -> Auto-login -> Multi-step application -> Submit -> Confirmed)
 * 2. Greenhouse (Direct ATS form -> Resume upload -> Candidate info -> Screening Q&A -> Submit -> Confirmed)
 * 3. Lever (Apply Now button -> Autofill links & experience -> Resume upload -> Submit -> Confirmed)
 * 4. Enterprise iCIMS / Taleo (Account wall -> Universal credential auto-login -> Questionnaire -> Confirmed)
 */

const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');

const CareerSiteBot = require('../engine/career-site-bot');
const AIAgent = require('../engine/ai-agent');
const ProfileManager = require('../engine/profile-manager');
const { ApplicationStates } = require('../engine/state-machine');

describe('E2E ATS Portals - Automated Login & Submission Verification', () => {
  const tempDir = path.join(__dirname, '..', 'scratch', 'test_e2e_ats');
  const tempResumePath = path.join(tempDir, 'sample_resume.pdf');

  before(() => {
    fs.mkdirSync(tempDir, { recursive: true });
    fs.writeFileSync(tempResumePath, '%PDF-1.4\n%Mock Resume PDF\n');
  });

  after(() => {
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  const fixtureProfile = ProfileManager.normalizeProfile({
    personal: {
      fullName: 'Alex Rivera',
      firstName: 'Alex',
      lastName: 'Rivera',
      email: 'alex.rivera@example.com',
      phone: '+91 9000000001',
      phoneDigits: '9000000001',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      linkedInUrl: 'https://www.linkedin.com/in/alex-rivera-demo',
      githubUrl: 'https://github.com/alex-rivera-demo',
      portfolioUrl: 'https://alexrivera.example.com/',
      resumePath: tempResumePath
    },
    career: {
      primaryRole: 'Full Stack Developer',
      currentCompany: 'Example Systems',
      totalYearsExperience: 3,
      officialNoticePeriodDays: 30,
      noticePeriodDays: 30,
      currentSalaryLPA: 6.0,
      expectedSalaryLPA: 10.0
    },
    skills: [
      { name: 'Angular', years: 3, proficiency: 'Expert' },
      { name: 'Java', years: 3, proficiency: 'Expert' },
      { name: 'Spring Boot', years: 3, proficiency: 'Expert' }
    ]
  });

  const fixtureSettings = {
    ai: { provider: 'gemini' },
    automation: {
      reviewBeforeSubmit: false,
      autoSubmitCareerSites: true,
      closeCareerTabAfterSubmit: false,
      speedMode: 'turbo',
      humanDelayMinMs: 30,
      humanDelayMaxMs: 60
    }
  };

  const mockCreds = () => ({
    globalEmail: 'alex.rivera@example.com',
    globalPassword: 'TestPassword123!',
    portals: {
      workday: { label: 'Workday', useGlobal: true },
      greenhouse: { label: 'Greenhouse', useGlobal: true },
      lever: { label: 'Lever', useGlobal: true },
      icims: { label: 'iCIMS', useGlobal: true }
    }
  });

  const ai = new AIAgent(fixtureProfile, fixtureSettings);

  const logs = [];
  const mockLogger = (level, tag, msg) => {
    logs.push({ level, tag, msg, time: new Date().toISOString() });
  };

  function createTestBot() {
    const bot = new CareerSiteBot(null, ai, fixtureSettings, mockLogger);
    bot.resumePath = tempResumePath;
    bot.loadCredentials = mockCreds;
    return bot;
  }

  test('Scenario 1: Workday ATS — Detects login wall, auto-logs in, fills form, uploads resume & submits', async () => {
    const bot = createTestBot();

    let loginAttempted = false;
    let loginSubmitted = false;
    let postLoginLanded = false;
    let resumeUploaded = false;
    let formSubmitted = false;

    const candidateCreds = bot.getCredentialsForUrl('https://acme.myworkdayjobs.com/en-US/Careers/job/Full-Stack-Java-Developer_R10293');
    assert.ok(candidateCreds, 'Should resolve credentials for Workday');
    assert.strictEqual(candidateCreds.email, 'alex.rivera@example.com');
    assert.strictEqual(candidateCreds.password, 'TestPassword123!');

    const mockWorkdayPage = {
      _currentUrl: 'https://acme.myworkdayjobs.com/en-US/Careers/job/Full-Stack-Java-Developer_R10293',
      url() { return this._currentUrl; },
      async waitForNavigation() {},
      async $$() {
        return [{
          uploadFile: async (filePath) => {
            assert.ok(fs.existsSync(filePath), 'Resume PDF must exist on disk');
            resumeUploaded = true;
          },
          evaluate: async () => ({ label: 'resume', id: 'resume', name: 'resume', parentText: 'resume' })
        }];
      },
      async evaluate(fn, ...args) {
        const fnStr = fn.toString();

        if (args.length === 2 && typeof args[0] === 'string' && typeof args[1] === 'string') {
          assert.strictEqual(args[0], 'alex.rivera@example.com');
          assert.strictEqual(args[1], 'TestPassword123!');
          loginAttempted = true;
          return { found: true, filledEmail: true, filledPassword: true };
        }

        if (args.length === 1 && typeof args[0] === 'object' && args[0].fullName) {
          return [
            { field: 'Full Name', val: 'Alex Rivera' },
            { field: 'Email', val: 'alex.rivera@example.com' },
            { field: 'Mobile Phone', val: '9000000001' },
            { field: 'Current Company', val: 'Example Systems' },
            { field: 'Total Experience', val: '3' },
            { field: 'Notice Period', val: '30' },
            { field: 'Work Authorization', val: 'Yes' },
            { field: 'Visa Sponsorship', val: 'No' },
            { field: 'Willing to Relocate', val: 'Yes' }
          ];
        }

        if (fnStr.includes('readyState')) return 'complete';
        if (fnStr.includes('mailtoLinks')) {
          return { bodyText: 'HR Contact: careers@acme-example.com', mailtoLinks: ['careers@acme-example.com'] };
        }
        if (fnStr.includes('adventureButton')) return true;

        if (fnStr.includes('prioritySelectors') || fnStr.includes('signInSubmitButton')) {
          loginSubmitted = true;
          postLoginLanded = true;
          this._currentUrl = 'https://acme.myworkdayjobs.com/en-US/Careers/apply/step1';
          return { clicked: true, text: 'Sign In' };
        }

        if (fnStr.includes('password') && fnStr.includes('stuck')) return { stuck: false };
        if (fnStr.includes('visibleInputs') || fnStr.includes('apply for this job')) return true;
        if (fnStr.includes('missing.push') || fnStr.includes('missing = []')) return [];
        if (fnStr.includes('requiredInputs')) return [];

        if (fnStr.includes('selectors') && fnStr.includes('app-submit')) {
          formSubmitted = true;
          return { clicked: true, text: 'Submit Application' };
        }

        if (fnStr.includes('application submitted') || fnStr.includes('alert-success')) {
          return {
            isSuccess: true,
            isError: false,
            msg: 'Thank you! Your application has been successfully submitted to Acme Corp.'
          };
        }

        return null;
      }
    };

    const result = await bot.applyToCareerPage(mockWorkdayPage, {
      title: 'Full Stack Java Developer',
      company: 'Acme Corp'
    });

    assert.strictEqual(loginAttempted, true, 'Workday automated login should be triggered');
    assert.strictEqual(loginSubmitted, true, 'Workday login credentials should be submitted');
    assert.strictEqual(postLoginLanded, true, 'Should successfully navigate past login wall');
    assert.strictEqual(resumeUploaded, true, 'Candidate resume PDF must be uploaded');
    assert.strictEqual(formSubmitted, true, 'Application submit button must be clicked');
    assert.strictEqual(result.success, true, 'Overall application must succeed');
    assert.strictEqual(result.status, ApplicationStates.APPLIED_CONFIRMED, 'Status must be APPLIED_CONFIRMED');
    assert.ok(result.filledFields.length >= 5, 'Should have filled candidate fields');
  });

  test('Scenario 2: Greenhouse ATS — Direct form filling, custom screening Q&A with AI, resume upload & submit', async () => {
    const bot = createTestBot();

    let resumeUploaded = false;
    let submitted = false;
    let customQuestionAnswered = false;

    const mockGreenhousePage = {
      _url: 'https://boards.greenhouse.io/stripe/jobs/7483920',
      url() { return this._url; },
      async waitForNavigation() {},
      async $$() {
        return [{
          uploadFile: async () => { resumeUploaded = true; },
          evaluate: async () => ({ label: 'resume', id: 'resume', name: 'resume', parentText: 'Attach resume' })
        }];
      },
      async evaluate(fn, ...args) {
        const fnStr = fn.toString();

        if (fnStr.includes('readyState')) return 'complete';
        if (fnStr.includes('mailtoLinks')) return { bodyText: '', mailtoLinks: [] };
        if (fnStr.includes('form[action*="login"]') || fnStr.includes('pwdInput')) return false;
        if (fnStr.includes('visibleInputs') || fnStr.includes('apply for this job')) return true;

        if (args.length === 1 && typeof args[0] === 'object' && args[0].fullName) {
          return [
            { field: 'First Name', val: 'Alex' },
            { field: 'Last Name', val: 'Rivera' },
            { field: 'Email', val: 'alex.rivera@example.com' },
            { field: 'Mobile Phone', val: '9000000001' },
            { field: 'LinkedIn URL', val: 'https://www.linkedin.com/in/alex-rivera-demo' },
            { field: 'GitHub URL', val: 'https://github.com/alex-rivera-demo' },
            { field: 'Portfolio', val: 'https://alexrivera.example.com/' },
            { field: 'Terms & Privacy Consent', val: 'Checked (Agreed)' }
          ];
        }

        if (fnStr.includes('missing.push') || fnStr.includes('missing = []')) {
          return [{
            id: 'custom_question_angular_exp',
            name: 'question_102',
            question: 'How many years of experience do you have with Angular?',
            tagName: 'INPUT',
            type: 'text',
            required: true
          }];
        }

        if (args.length >= 2 && typeof args[1] === 'string') {
          customQuestionAnswered = true;
          assert.strictEqual(args[1], '3', 'AI should answer 3 years experience for Angular');
          return true;
        }

        if (fnStr.includes('requiredInputs')) return [];

        if (fnStr.includes('selectors') && fnStr.includes('app-submit')) {
          submitted = true;
          return { clicked: true, text: 'Submit Application' };
        }

        if (fnStr.includes('application submitted') || fnStr.includes('alert-success')) {
          return {
            isSuccess: true,
            isError: false,
            msg: 'Thank you for applying to Stripe! Your application has been received.'
          };
        }

        return null;
      }
    };

    const result = await bot.applyToCareerPage(mockGreenhousePage, {
      title: 'Senior Frontend Engineer - Angular',
      company: 'Stripe'
    });

    assert.strictEqual(resumeUploaded, true, 'Resume must be attached on Greenhouse');
    assert.strictEqual(customQuestionAnswered, true, 'Custom screening question must be answered');
    assert.strictEqual(submitted, true, 'Greenhouse submit button must be clicked');
    assert.strictEqual(result.success, true);
    assert.strictEqual(result.status, ApplicationStates.APPLIED_CONFIRMED);
  });

  test('Scenario 3: Lever ATS — Handles "Apply for this job" trigger, link fields, notice period & submission', async () => {
    const bot = createTestBot();

    let applyBtnClicked = false;
    let resumeUploaded = false;
    let formSubmitted = false;

    const mockLeverPage = {
      _url: 'https://jobs.lever.co/netflix/backend-engineer-4920',
      url() { return this._url; },
      async waitForNavigation() {},
      async $$() {
        return [{
          uploadFile: async () => { resumeUploaded = true; },
          evaluate: async () => ({ label: 'cv', id: 'resume-upload', name: 'resume', parentText: 'Attach resume file' })
        }];
      },
      async evaluate(fn, ...args) {
        const fnStr = fn.toString();

        if (fnStr.includes('readyState')) return 'complete';
        if (fnStr.includes('mailtoLinks')) return { bodyText: '', mailtoLinks: [] };
        if (fnStr.includes('form[action*="login"]') || fnStr.includes('pwdInput')) return false;

        if (fnStr.includes('apply for this job') || fnStr.includes('postings-btn')) {
          applyBtnClicked = true;
          return true;
        }

        if (args.length === 1 && typeof args[0] === 'object' && args[0].fullName) {
          return [
            { field: 'Full Name', val: 'Alex Rivera' },
            { field: 'Email', val: 'alex.rivera@example.com' },
            { field: 'Mobile Phone', val: '9000000001' },
            { field: 'Current Company', val: 'Example Systems' },
            { field: 'LinkedIn URL', val: 'https://www.linkedin.com/in/alex-rivera-demo' },
            { field: 'GitHub URL', val: 'https://github.com/alex-rivera-demo' },
            { field: 'Total Experience', val: '3' },
            { field: 'Notice Period', val: '30' }
          ];
        }

        if (fnStr.includes('missing.push') || fnStr.includes('missing = []')) return [];
        if (fnStr.includes('requiredInputs')) return [];

        if (fnStr.includes('selectors') && fnStr.includes('app-submit')) {
          formSubmitted = true;
          return { clicked: true, text: 'Submit application' };
        }

        if (fnStr.includes('application submitted') || fnStr.includes('received your application')) {
          return {
            isSuccess: true,
            isError: false,
            msg: 'Application submitted! Thank you for your interest in Netflix.'
          };
        }

        return null;
      }
    };

    const result = await bot.applyToCareerPage(mockLeverPage, {
      title: 'Backend Engineer - Java / Spring Boot',
      company: 'Netflix'
    });

    assert.strictEqual(applyBtnClicked, true, 'Must click Apply button to reveal Lever form');
    assert.strictEqual(resumeUploaded, true, 'Resume must be attached');
    assert.strictEqual(formSubmitted, true, 'Must submit Lever application');
    assert.strictEqual(result.success, true);
    assert.strictEqual(result.status, ApplicationStates.APPLIED_CONFIRMED);
  });

  test('Scenario 4: Enterprise iCIMS / Taleo Account Wall — Auto-authenticates & confirms application', async () => {
    const bot = createTestBot();

    let loginFilled = false;
    let loginSubmitted = false;
    let submitted = false;

    const candidateCreds = bot.getCredentialsForUrl('https://careers-example.icims.com/jobs/92819/login');
    assert.ok(candidateCreds, 'Should resolve credentials for iCIMS');
    assert.strictEqual(candidateCreds.email, 'alex.rivera@example.com');
    assert.strictEqual(candidateCreds.password, 'TestPassword123!');

    const mockIcimsPage = {
      _url: 'https://careers-example.icims.com/jobs/92819/login',
      url() { return this._url; },
      async waitForNavigation() {},
      async $$() {
        return [{
          uploadFile: async () => {},
          evaluate: async () => ({ label: 'resume', id: 'cv', name: 'cv', parentText: 'resume' })
        }];
      },
      async evaluate(fn, ...args) {
        const fnStr = fn.toString();

        if (args.length === 2 && typeof args[0] === 'string' && typeof args[1] === 'string') {
          assert.strictEqual(args[0], 'alex.rivera@example.com');
          assert.strictEqual(args[1], 'TestPassword123!');
          loginFilled = true;
          return { found: true, filledEmail: true, filledPassword: true };
        }

        if (args.length === 1 && typeof args[0] === 'object' && args[0].fullName) {
          return [
            { field: 'Full Name', val: 'Alex Rivera' },
            { field: 'Email', val: 'alex.rivera@example.com' },
            { field: 'Mobile Phone', val: '9000000001' },
            { field: 'Notice Period', val: '30' }
          ];
        }

        if (fnStr.includes('readyState')) return 'complete';
        if (fnStr.includes('mailtoLinks')) return { bodyText: '', mailtoLinks: [] };

        if (fnStr.includes('prioritySelectors') || fnStr.includes('signInSubmitButton')) {
          loginSubmitted = true;
          this._url = 'https://careers-example.icims.com/jobs/92819/profile';
          return { clicked: true, text: 'Log In' };
        }

        if (fnStr.includes('password') && fnStr.includes('stuck')) return { stuck: false };
        if (fnStr.includes('visibleInputs') || fnStr.includes('apply for this job')) return true;
        if (fnStr.includes('missing.push') || fnStr.includes('missing = []')) return [];
        if (fnStr.includes('requiredInputs')) return [];

        if (fnStr.includes('selectors') && fnStr.includes('app-submit')) {
          submitted = true;
          return { clicked: true, text: 'Submit Profile' };
        }

        if (fnStr.includes('application submitted') || fnStr.includes('alert-success')) {
          return {
            isSuccess: true,
            isError: false,
            msg: 'Profile submitted successfully.'
          };
        }

        return null;
      }
    };

    const result = await bot.applyToCareerPage(mockIcimsPage, {
      title: 'Full Stack Developer',
      company: 'Example Corp'
    });

    assert.strictEqual(loginFilled, true, 'Must fill candidate credentials');
    assert.strictEqual(loginSubmitted, true, 'Must submit login credentials');
    assert.strictEqual(submitted, true, 'Must submit application profile');
    assert.strictEqual(result.success, true);
    assert.strictEqual(result.status, ApplicationStates.APPLIED_CONFIRMED);
  });
});
