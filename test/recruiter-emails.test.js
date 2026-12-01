const { test, describe, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const RecruiterEmailsService = require('../engine/recruiter-emails-service');

describe('RecruiterEmailsService - Recruiter Outreach & Follow-Up Engine', () => {
  const testDataDir = path.join(__dirname, 'test_emails_data');
  let service;

  const candidateFixture = {
    personal: {
      fullName: 'Jordan Lee',
      email: 'jordan.lee@example.com',
      phone: '+91 9000000001',
      city: 'Bengaluru',
      linkedInUrl: 'https://www.linkedin.com/in/jordan-lee-demo',
      githubUrl: 'https://github.com/jordan-lee-demo',
      portfolioUrl: 'https://jordanlee.example.com'
    },
    career: {
      primaryRole: 'Full Stack Developer',
      totalYearsExperience: 3,
      currentCompany: 'Acme Systems',
      officialNoticePeriodDays: 30,
      noticePeriodDays: 30,
      currentlyServingNotice: true,
      preferredLocations: ['Bengaluru', 'Remote']
    },
    skills: [
      { name: 'Angular', years: 3 },
      { name: 'Java', years: 3 },
      { name: 'Spring Boot', years: 3 }
    ]
  };

  beforeEach(() => {
    if (fs.existsSync(testDataDir)) {
      try { fs.rmSync(testDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 60 }); } catch (e) {}
    }
    fs.mkdirSync(testDataDir, { recursive: true });
    service = new RecruiterEmailsService({ dataDir: testDataDir, candidateProfile: candidateFixture });
  });

  afterEach(() => {
    if (fs.existsSync(testDataDir)) {
      try { fs.rmSync(testDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 60 }); } catch (e) {}
    }
  });

  test('Correctly extracts valid recruiter emails from unstructured job descriptions', () => {
    const rawText = `
      We are hiring for Angular Developer role at Acme Tech!
      Key requirements: Angular 17, TypeScript, REST APIs.
      Interested candidates please send your resume directly to hr.talent@acmetech.in or reach out to priya.recruiter@acmetech.in.
      Do not call our office.
    `;

    const extracted = service.extractEmailsFromText(rawText, {
      title: 'Angular Developer',
      company: 'Acme Tech',
      platform: 'LinkedIn',
      url: 'https://linkedin.com/jobs/view/12345'
    });

    assert.strictEqual(extracted.length, 2);
    const emails = extracted.map(e => e.email);
    assert.ok(emails.includes('hr.talent@acmetech.in'));
    assert.ok(emails.includes('priya.recruiter@acmetech.in'));
    assert.strictEqual(extracted[0].company, 'Acme Tech');
    assert.strictEqual(extracted[0].jobTitle, 'Angular Developer');
    assert.strictEqual(extracted[0].status, 'new');
  });

  test('Filters out candidate own email, web asset noise, and documentation domains', () => {
    const noiseText = `
      Please visit https://schema.org or contact user@example.com for info.
      Image asset: icon@2x.png@domain.com
      Developer feedback: jordan.lee@example.com
      Support desk: noreply@github.com
      Real recruiter: careers@innovatesoft.com
    `;

    const extracted = service.extractEmailsFromText(noiseText, {
      title: 'Full Stack Developer',
      company: 'Innovate Soft',
      platform: 'Naukri'
    });

    assert.strictEqual(extracted.length, 1);
    assert.strictEqual(extracted[0].email, 'careers@innovatesoft.com');
  });

  test('Persists recruiter emails to disk and reloads on startup', () => {
    service.addOrUpdate({
      email: 'recruiting@geaerospace.com',
      company: 'GE Aerospace',
      jobTitle: 'Java Spring Boot Developer',
      recruiterName: 'David Miller',
      platform: 'LinkedIn'
    });

    assert.ok(fs.existsSync(path.join(testDataDir, 'recruiter_emails.json')));

    // Create a new service instance pointing to same file
    const service2 = new RecruiterEmailsService({ dataDir: testDataDir });
    const all = service2.getAll();
    assert.strictEqual(all.length, 1);
    assert.strictEqual(all[0].email, 'recruiting@geaerospace.com');
    assert.strictEqual(all[0].recruiterName, 'David Miller');
  });

  test('Deduplicates identical emails for the same company while updating context', () => {
    service.addOrUpdate({
      email: 'hr@techcorp.in',
      company: 'Tech Corp',
      jobTitle: 'Angular Developer',
      context: 'First listing'
    });

    service.addOrUpdate({
      email: 'hr@techcorp.in',
      company: 'Tech Corp',
      jobTitle: 'Full Stack Java Developer',
      context: 'Second listing with more details'
    });

    const all = service.getAll();
    assert.strictEqual(all.length, 1);
    assert.ok(all[0].jobTitles.includes('Angular Developer'));
    assert.ok(all[0].jobTitles.includes('Full Stack Java Developer'));
  });

  test('Generates personalized candidate outreach pitch tailored from candidate profile', () => {
    const record = service.addOrUpdate({
      email: 'hiring@swiggy.in',
      company: 'Swiggy',
      jobTitle: 'Senior Frontend Engineer',
      recruiterName: 'Anjali Verma',
      platform: 'LinkedIn'
    });

    assert.ok(record.subjectTemplate.includes('Senior Frontend Engineer'));
    assert.ok(record.subjectTemplate.includes('Jordan Lee'));
    assert.ok(record.bodyTemplate.includes('Hi Anjali Verma'));
    assert.ok(record.bodyTemplate.includes('Angular'));
    assert.ok(record.bodyTemplate.includes('Acme Systems'));
    assert.ok(record.bodyTemplate.includes('30 Days'));
    assert.ok(record.bodyTemplate.includes('jordan.lee@example.com'));
  });

  test('Supports status transitions, search filtering, and deletion', () => {
    const item1 = service.addOrUpdate({ email: 'alice@alpha.com', company: 'Alpha Inc', jobTitle: 'Java Dev' });
    const item2 = service.addOrUpdate({ email: 'bob.recruiter@beta.com', company: 'Beta Ltd', jobTitle: 'Angular Dev' });

    // Update status
    service.update(item1.id, { status: 'contacted', notes: 'Sent email on Oct 29' });
    const updated1 = service.getById(item1.id);
    assert.strictEqual(updated1.status, 'contacted');
    assert.strictEqual(updated1.notes, 'Sent email on Oct 29');

    // Filter by status
    const contacted = service.getAll({ status: 'contacted' });
    assert.strictEqual(contacted.length, 1);
    assert.strictEqual(contacted[0].email, 'alice@alpha.com');

    // Search
    const searchRes = service.getAll({ search: 'Beta' });
    assert.strictEqual(searchRes.length, 1);
    assert.strictEqual(searchRes[0].email, 'bob.recruiter@beta.com');

    // Filter by active status (excludes contacted/completed)
    const active = service.getAll({ status: 'active' });
    assert.strictEqual(active.length, 1);
    assert.strictEqual(active[0].email, 'bob.recruiter@beta.com');

    // Update to completed
    service.update(item2.id, { status: 'completed' });
    const updated2 = service.getById(item2.id);
    assert.strictEqual(updated2.status, 'contacted');
    assert.ok(updated2.contactedAt);

    // Active status now returns 0 since both are contacted/completed
    const activeAfter = service.getAll({ status: 'active' });
    assert.strictEqual(activeAfter.length, 0);

    // Delete
    const deleted = service.delete(item2.id);
    assert.strictEqual(deleted, true);
    assert.strictEqual(service.getAll().length, 1);
  });
});
