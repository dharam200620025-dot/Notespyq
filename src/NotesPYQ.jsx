import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';

// ============================================================================
// APPLICATION SECURITY, UPLOAD & STORAGE CONFIGURATION
// ============================================================================
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB PDF upload cap
const COOLDOWN_SECONDS = 60;
const COOLDOWN_STORAGE_KEY = 'notespyq_last_upload_ts';
const ADMIN_IDLE_TIMEOUT_SEC = 10 * 60; // 10 minutes idle auto-lock
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCKOUT_SEC = 120;

const THEME_INK_STORAGE_KEY = 'notespyq_stationery_ink';
const THEME_MODE_STORAGE_KEY = 'notespyq_stationery_mode';
const SAVED_DOCS_STORAGE_KEY = 'notespyq_saved_docs';
const FONT_LINK_ID = 'notespyq-stationery-fonts';

const DOC_TYPES = ['Notes', 'PYQ', 'Syllabus'];
const BRANCHES = ['CSE', 'ECE', 'ME', 'Civil', 'EE', 'IT', 'Other'];
const SEMESTERS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const YEARS = ['2026', '2025', '2024', '2023', '2022', '2021', '2020', '2019', '2018'];

// Safe ES2015-compatible config reader (avoids import.meta warnings)
const RUNTIME_ENV =
  typeof window !== 'undefined' && window.__NOTESPYQ_ENV__ ? window.__NOTESPYQ_ENV__ : {};
const ALLOWED_ADMIN_EMAIL = String(RUNTIME_ENV.VITE_ADMIN_EMAIL || '').trim().toLowerCase();
const SUPABASE_URL_PREFIX = String(RUNTIME_ENV.VITE_SUPABASE_URL || '')
  .trim()
  .replace(/\/$/, '');

const EXAM_CALENDAR = [
  { name: 'BTEUP Odd Sem', status: 'Jan 2027', tone: 'faint' },
  { name: 'SSC CGL Tier-I', status: 'Mock #01 Live', tone: 'faint' },
  { name: 'RRB NTPC UG', status: '100 Qs Ready', tone: 'success' },
  { name: 'UPSSSC PET', status: 'OMR Sheet', tone: 'danger' },
];

const OFFICIAL_PORTALS = [
  { label: 'BTEUP', href: 'https://bteup.ac.in' },
  { label: 'SSC Portal', href: 'https://ssc.gov.in' },
  { label: 'DBRAU Agra', href: 'https://dbrau.ac.in' },
  { label: 'UPMSP Board', href: 'https://upmsp.edu.in' },
  { label: 'RRB Board', href: 'https://www.rrbcdg.gov.in' },
  { label: 'UP Scholarship', href: 'https://scholarship.up.gov.in' },
];

// ============================================================================
// CALM ARCHIVAL STATIONERY DESIGN TOKENS
// Restrained fountain-pen ink accents + Paper (Light) & Reading Lamp (Dark)
// ============================================================================
const INK_PRESETS = {
  cobalt: {
    label: 'Cobalt Pen',
    lightPrimary: '#1D4B8F',
    lightHover: '#163A70',
    lightWash: '#EDF2F9',
    darkPrimary: '#3B6CB7',
    darkHover: '#2E589A',
    darkAccentText: '#8CB6F5',
    darkWash: 'rgba(59, 108, 183, 0.16)',
  },
  forest: {
    label: 'Archive Green',
    lightPrimary: '#206A4E',
    lightHover: '#18523C',
    lightWash: '#EBF4F0',
    darkPrimary: '#2E8A67',
    darkHover: '#247053',
    darkAccentText: '#72CFA9',
    darkWash: 'rgba(46, 138, 103, 0.16)',
  },
  burgundy: {
    label: 'Oxblood Ink',
    lightPrimary: '#7A283B',
    lightHover: '#5E1E2D',
    lightWash: '#F7EEF0',
    darkPrimary: '#A34258',
    darkHover: '#8A3548',
    darkAccentText: '#E796A8',
    darkWash: 'rgba(163, 66, 88, 0.18)',
  },
};

const INK_KEYS = Object.keys(INK_PRESETS);

const getThemeTokens = (inkKey, mode) => {
  const safeKey = INK_PRESETS[inkKey] ? inkKey : 'cobalt';
  const preset = INK_PRESETS[safeKey];
  const isDark = mode === 'dark';

  const bg = isDark ? '#171613' : '#F8F6F1';
  const sheet = isDark ? '#1F1E1A' : '#FFFFFF';
  const stone = isDark ? '#272520' : '#EFECE4';
  const border = isDark ? '#35322B' : '#E2DDD2';
  const borderStrong = isDark ? '#4B473E' : '#CBC4B6';
  const text = isDark ? '#F2EFE8' : '#1A1916';
  const muted = isDark ? '#BDB7AA' : '#5A564E';
  const faint = isDark ? '#8E887B' : '#7E7970';

  const primary = isDark ? preset.darkPrimary : preset.lightPrimary;
  const primaryHover = isDark ? preset.darkHover : preset.lightHover;
  const primaryInk = isDark ? preset.darkAccentText : preset.lightPrimary;
  const primaryWash = isDark ? preset.darkWash : preset.lightWash;

  return {
    key: safeKey,
    label: preset.label,
    isDark,
    mode: isDark ? 'dark' : 'light',
    bg,
    bgGradient: bg,
    sheet,
    stone,
    border,
    borderStrong,
    text,
    muted,
    faint,
    subtleText: faint,
    primary,
    primaryHover,
    primaryText: '#FFFFFF',
    primaryInk,
    primaryWash,
    danger: isDark ? '#E37369' : '#B83227',
    dangerSolid: '#B83227',
    dangerWash: isDark ? 'rgba(184, 50, 39, 0.16)' : '#FAEEEC',
    success: isDark ? '#69C29D' : '#206A4E',
    successSolid: '#206A4E',
    successWash: isDark ? 'rgba(32, 106, 78, 0.18)' : '#EBF4F0',
    amber: isDark ? '#E5B65C' : '#9A6700',
    amberWash: isDark ? 'rgba(154, 103, 0, 0.18)' : '#FAF2DE',
    accent: primaryInk,
    accentHover: primaryHover,
    accentText: isDark ? '#141310' : '#FFFFFF',
    surface: sheet,
    surfaceSolid: sheet,
    surfaceSubtle: stone,
    inputBg: isDark ? '#161512' : '#FFFFFF',
    navBg: isDark ? 'rgba(23, 22, 19, 0.94)' : 'rgba(248, 246, 241, 0.94)',
    shadow: isDark ? '0 14px 36px rgba(0, 0, 0, 0.42)' : '0 12px 32px rgba(26, 25, 22, 0.10)',
  };
};

// ============================================================================
// SELF-CONTAINED IN-BROWSER ARCHIVE STORE (Supabase-compatible Preview Engine)
// Enables zero-login PDF uploads, live library CRUD, mocks, and RAM-only admin
// ============================================================================
const createValidSamplePdfUrl = (title, meta, lines) => {
  if (typeof Blob === 'undefined' || typeof URL === 'undefined') return '';
  const esc = (s) =>
    String(s || '')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');

  const rows = [
    'NotesPYQ - Student Archive (Free Study PDF)',
    '----------------------------------------------------------------------',
    `Document: ${title}`,
    `Metadata: ${meta}`,
    '----------------------------------------------------------------------',
    '',
    ...(lines || []),
    '',
    '----------------------------------------------------------------------',
    'Shared openly without login on NotesPYQ.',
  ];

  let stream = 'BT\n/F1 11 Tf\n48 760 Td\n16 TL\n';
  rows.forEach((line, idx) => {
    const clipped = esc(line).slice(0, 86);
    stream += idx === 0 ? `(${clipped}) Tj\n` : `T* (${clipped}) Tj\n`;
  });
  stream += 'ET\n';

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}endstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((o) => {
    offsets.push(pdf.length);
    pdf += o;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;

  return URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
};

const SEED_MATERIALS_RAW = [
  {
    id: 'mat-101',
    title: 'Operating Systems Unit 1–5 Complete Notes (Notes · 2026)',
    doc_type: 'Notes',
    branch: 'CSE',
    semester: '4th',
    subject: 'Operating Systems',
    year: 2026,
    uploader_name: 'Ananya Verma',
    file_size: '3.2 MB',
    status: 'APPROVED',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    sample_lines: [
      'UNIT 1: Process Management & CPU Scheduling (FCFS, SJF, SRTF, Round Robin)',
      'UNIT 2: Synchronization — Semaphores, Mutex, Peterson Solution, Dining Philosophers',
      'UNIT 3: Deadlocks — Necessary Conditions, Resource Allocation Graph, Banker Algorithm',
      'UNIT 4: Memory Management — Paging, Segmentation, Virtual Memory, LRU & Optimal Replacement',
      'UNIT 5: Disk Scheduling (SCAN, C-SCAN, LOOK) & File System Allocation Methods',
    ],
  },
  {
    id: 'mat-102',
    title: 'Database Management Systems End-Sem Paper (PYQ · 2025)',
    doc_type: 'PYQ',
    branch: 'CSE',
    semester: '4th',
    subject: 'DBMS',
    year: 2025,
    uploader_name: 'Rohan Gupta',
    file_size: '1.4 MB',
    status: 'APPROVED',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 22).toISOString(),
    sample_lines: [
      'END SEMESTER EXAMINATION 2025 — DATABASE MANAGEMENT SYSTEMS',
      'Q1. Explain 1NF, 2NF, 3NF, and BCNF with a decomposition example. [10 Marks]',
      'Q2. Write SQL queries for correlated subqueries, GROUP BY HAVING, and LEFT OUTER JOIN.',
      'Q3. State ACID properties and test conflict serializability using a precedence graph.',
      'Q4. Compare Two-Phase Locking (2PL) with Timestamp Ordering concurrency control.',
    ],
  },
  {
    id: 'mat-103',
    title: 'Engineering Mathematics II Solved PYQ Set (PYQ · 2025)',
    doc_type: 'PYQ',
    branch: 'ME',
    semester: '2nd',
    subject: 'Mathematics',
    year: 2025,
    uploader_name: 'Anonymous',
    file_size: '2.1 MB',
    status: 'APPROVED',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 44).toISOString(),
    sample_lines: [
      'ENGINEERING MATHEMATICS II — SOLVED PREVIOUS YEAR PAPER (2025)',
      'Q1. Solve (D^2 - 4D + 4)y = e^(2x) sin(3x) using CF + PI method.',
      'Q2. Compute Laplace Transform of t * e^(-2t) * cos(3t) and inverse via Convolution.',
      'Q3. Expand f(x) = x^2 as a Fourier Series in (-pi, pi) and deduce sum of 1/n^2.',
      'Q4. Apply Runge-Kutta 4th order method for dy/dx = x + y, y(0) = 1 at x = 0.2.',
    ],
  },
  {
    id: 'mat-104',
    title: 'Computer Networks OSI & TCP/IP Revision Sheet (Notes · 2026)',
    doc_type: 'Notes',
    branch: 'IT',
    semester: '5th',
    subject: 'Computer Networks',
    year: 2026,
    uploader_name: 'Priya Singh',
    file_size: '1.8 MB',
    status: 'APPROVED',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 68).toISOString(),
    sample_lines: [
      'COMPUTER NETWORKS — QUICK EXAM REVISION NOTES',
      '1. OSI 7 Layers vs TCP/IP 4 Layers — Protocols & PDUs at each layer',
      '2. Subnetting & CIDR Cheat Sheet: /24 = 254 hosts, /26 = 62 hosts, /28 = 14 hosts',
      '3. Flow & Error Control: Stop-and-Wait, Go-Back-N, Selective Repeat ARQ',
      '4. Routing Algorithms: Distance Vector (Bellman-Ford) vs Link State (Dijkstra)',
    ],
  },
  {
    id: 'mat-105',
    title: 'BTEUP CSE 4th Semester Official Syllabus (Syllabus · 2026)',
    doc_type: 'Syllabus',
    branch: 'CSE',
    semester: '4th',
    subject: 'Official Curriculum',
    year: 2026,
    uploader_name: 'Archive Desk',
    file_size: '640 KB',
    status: 'APPROVED',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 110).toISOString(),
    sample_lines: [
      'BTEUP DIPLOMA IN COMPUTER SCIENCE & ENGINEERING — 4TH SEMESTER SYLLABUS',
      '1. Communication Skills-II (Theory + Practical)',
      '2. Database Management System (DBMS) — 50 Theory + 50 Practical',
      '3. Object Oriented Programming using Java — 50 Theory + 50 Practical',
      '4. Operating Systems & E-Commerce Fundamentals',
    ],
  },
];

const SEED_MOCK_TESTS = [
  {
    id: 'live-ssc-cgl-01',
    exam_code: 'SSC CGL',
    title: 'SSC CGL Tier-I Full Mock #01 (Bilingual)',
    mode: 'CBT',
    total_questions: 5,
    duration_minutes: 15,
    positive_marks: 2,
    negative_marks: 0.5,
    negative_rule_label: '-0.50 per wrong',
    is_active: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
    questions: [
      {
        id: 'q1',
        section: 'General Awareness',
        en: {
          question: 'Which Article of the Indian Constitution abolishes "Untouchability" and forbids its practice in any form?',
          options: [
            { id: 'A', text: 'Article 15' },
            { id: 'B', text: 'Article 17' },
            { id: 'C', text: 'Article 19' },
            { id: 'D', text: 'Article 21' },
          ],
          solution: 'Article 17 of the Indian Constitution abolishes untouchability and declares its practice punishable by law.',
        },
        hi: {
          question: 'भारतीय संविधान का कौन सा अनुच्छेद "अस्पृश्यता" का अंत करता है?',
          options: [
            { id: 'A', text: 'अनुच्छेद 15' },
            { id: 'B', text: 'अनुच्छेद 17' },
            { id: 'C', text: 'अनुच्छेद 19' },
            { id: 'D', text: 'अनुच्छेद 21' },
          ],
          solution: 'अनुच्छेद 17 अस्पृश्यता का उन्मूलन करता है।',
        },
        correctOptionId: 'B',
      },
      {
        id: 'q2',
        section: 'Quantitative Aptitude',
        en: {
          question: 'If x + 1/x = 5, what is the value of x² + 1/x²?',
          options: [
            { id: 'A', text: '21' },
            { id: 'B', text: '23' },
            { id: 'C', text: '25' },
            { id: 'D', text: '27' },
          ],
          solution: 'Squaring both sides: (x + 1/x)² = x² + 1/x² + 2 = 25 ⇒ x² + 1/x² = 23.',
        },
        hi: {
          question: 'यदि x + 1/x = 5 हो, तो x² + 1/x² का मान क्या होगा?',
          options: [
            { id: 'A', text: '21' },
            { id: 'B', text: '23' },
            { id: 'C', text: '25' },
            { id: 'D', text: '27' },
          ],
          solution: '(x + 1/x)² = 25 ⇒ x² + 1/x² = 25 - 2 = 23.',
        },
        correctOptionId: 'B',
      },
      {
        id: 'q3',
        section: 'Reasoning',
        en: {
          question: 'Find the next number in the series: 3, 7, 15, 31, 63, ?',
          options: [
            { id: 'A', text: '125' },
            { id: 'B', text: '126' },
            { id: 'C', text: '127' },
            { id: 'D', text: '129' },
          ],
          solution: 'Each term follows (previous × 2) + 1: 63 × 2 + 1 = 127.',
        },
        correctOptionId: 'C',
      },
      {
        id: 'q4',
        section: 'English',
        en: {
          question: 'Choose the most appropriate synonym of the word "EPHEMERAL":',
          options: [
            { id: 'A', text: 'Eternal' },
            { id: 'B', text: 'Short-lived' },
            { id: 'C', text: 'Rigid' },
            { id: 'D', text: 'Abundant' },
          ],
          solution: 'Ephemeral means lasting for a very short time (short-lived / transient).',
        },
        correctOptionId: 'B',
      },
      {
        id: 'q5',
        section: 'General Awareness',
        en: {
          question: 'Which river is also known as the "Dakshin Ganga" (Ganga of the South)?',
          options: [
            { id: 'A', text: 'Krishna' },
            { id: 'B', text: 'Kaveri' },
            { id: 'C', text: 'Godavari' },
            { id: 'D', text: 'Narmada' },
          ],
          solution: 'Godavari is the longest river in Peninsular India and is widely called Dakshin Ganga.',
        },
        correctOptionId: 'C',
      },
    ],
  },
  {
    id: 'live-rrb-ntpc-01',
    exam_code: 'RRB NTPC',
    title: 'RRB NTPC UG General Science & Math Sprint #01',
    mode: 'CBT',
    total_questions: 4,
    duration_minutes: 12,
    positive_marks: 1,
    negative_marks: 0.33,
    negative_rule_label: '-0.33 per wrong',
    is_active: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(),
    questions: [
      {
        id: 'r1',
        section: 'General Science',
        en: {
          question: 'What is the SI unit of electrical resistance?',
          options: [
            { id: 'A', text: 'Ampere' },
            { id: 'B', text: 'Volt' },
            { id: 'C', text: 'Ohm' },
            { id: 'D', text: 'Watt' },
          ],
          solution: 'Electrical resistance is measured in Ohms (Ω).',
        },
        correctOptionId: 'C',
      },
      {
        id: 'r2',
        section: 'Mathematics',
        en: {
          question: 'A train 180 m long crosses a pole in 9 seconds. What is its speed in km/hr?',
          options: [
            { id: 'A', text: '60 km/hr' },
            { id: 'B', text: '72 km/hr' },
            { id: 'C', text: '80 km/hr' },
            { id: 'D', text: '54 km/hr' },
          ],
          solution: 'Speed = 180/9 = 20 m/s. Converting to km/hr: 20 × (18/5) = 72 km/hr.',
        },
        correctOptionId: 'B',
      },
      {
        id: 'r3',
        section: 'General Awareness',
        en: {
          question: 'Where are the headquarters of North Central Railway (NCR) located?',
          options: [
            { id: 'A', text: 'Lucknow' },
            { id: 'B', text: 'Prayagraj' },
            { id: 'C', text: 'Gorakhpur' },
            { id: 'D', text: 'Jhansi' },
          ],
          solution: 'North Central Railway is headquartered in Prayagraj, Uttar Pradesh.',
        },
        correctOptionId: 'B',
      },
      {
        id: 'r4',
        section: 'General Science',
        en: {
          question: 'Which gas is primarily responsible for the greenhouse effect on Earth?',
          options: [
            { id: 'A', text: 'Nitrogen' },
            { id: 'B', text: 'Oxygen' },
            { id: 'C', text: 'Carbon Dioxide' },
            { id: 'D', text: 'Argon' },
          ],
          solution: 'Carbon dioxide (CO₂) is the primary anthropogenic greenhouse gas trapping infrared radiation.',
        },
        correctOptionId: 'C',
      },
    ],
  },
];

const createLocalArchiveStore = () => {
  const storageMap = new Map();
  const db = {
    materials: SEED_MATERIALS_RAW.map((m) => {
      const url = createValidSamplePdfUrl(
        m.title,
        `${m.branch} | ${m.semester} Sem | ${m.doc_type} | ${m.year}`,
        m.sample_lines
      );
      const filePath = `${m.doc_type.toLowerCase()}/${m.id}.pdf`;
      storageMap.set(filePath, url);
      return { ...m, file_url: url, file_path: filePath };
    }),
    mock_tests: SEED_MOCK_TESTS.map((t) => ({ ...t })),
  };

  let currentSession = null;
  const authListeners = new Set();

  const notifyAuth = (event, session) => {
    authListeners.forEach((cb) => {
      try {
        cb(event, session);
      } catch {
        // Ignore listener errors
      }
    });
  };

  const from = (table) => ({
    select: () => {
      const filters = [];
      let orderCol = null;
      let orderAsc = true;
      const run = () => {
        let rows = [...(db[table] || [])];
        filters.forEach(([k, v]) => {
          rows = rows.filter((r) => r[k] === v);
        });
        if (orderCol) {
          rows.sort((a, b) => {
            const av = a[orderCol] || '';
            const bv = b[orderCol] || '';
            return orderAsc ? (av > bv ? 1 : -1) : av < bv ? 1 : -1;
          });
        }
        return Promise.resolve({ data: rows, error: null });
      };
      const chain = {
        eq: (k, v) => {
          filters.push([k, v]);
          return chain;
        },
        order: (col, opts = {}) => {
          orderCol = col;
          orderAsc = opts.ascending !== false;
          return chain;
        },
        then: (resolve, reject) => run().then(resolve, reject),
      };
      return chain;
    },
    insert: (records) => {
      const created = (records || []).map((rec) => ({
        id: rec.id || `${table}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        created_at: rec.created_at || new Date().toISOString(),
        ...rec,
      }));
      db[table] = [...created, ...(db[table] || [])];
      const result = { data: created, error: null };
      return {
        select: () => ({
          single: () => Promise.resolve({ data: created[0] || null, error: null }),
          then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
        }),
        then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
      };
    },
    delete: () => ({
      eq: (col, val) => {
        db[table] = (db[table] || []).filter((row) => row[col] !== val);
        return Promise.resolve({ data: null, error: null });
      },
    }),
  });

  const storage = {
    from: () => ({
      upload: async (path, file) => {
        const blobUrl = URL.createObjectURL(file);
        storageMap.set(path, blobUrl);
        return { data: { path }, error: null };
      },
      getPublicUrl: (path) => ({
        data: { publicUrl: storageMap.get(path) || '' },
      }),
      remove: async (paths = []) => {
        paths.forEach((p) => storageMap.delete(p));
        return { data: null, error: null };
      },
    }),
  };

  const auth = {
    signInWithPassword: async ({ email, password }) => {
      if (!email || !password || password.length < 4) {
        return {
          data: null,
          error: { message: 'Please enter a valid email and a password (min 4 chars).' },
        };
      }
      currentSession = {
        access_token: 'ram-preview-token',
        user: { id: 'admin-preview', email },
      };
      notifyAuth('SIGNED_IN', currentSession);
      return { data: { user: currentSession.user, session: currentSession }, error: null };
    },
    signOut: async () => {
      currentSession = null;
      notifyAuth('SIGNED_OUT', null);
      return { error: null };
    },
    onAuthStateChange: (cb) => {
      authListeners.add(cb);
      return {
        data: {
          subscription: {
            unsubscribe: () => authListeners.delete(cb),
          },
        },
      };
    },
  };

  return {
    from,
    storage,
    auth,
    addQuestionToMock: (testId, questionObj) => {
      const target = db.mock_tests.find((t) => String(t.id) === String(testId));
      if (!target) return { error: 'Mock test not found.' };
      const existing = Array.isArray(target.questions) ? target.questions : [];
      const nextQs = [...existing, { id: `q-${Date.now()}`, ...questionObj }];
      target.questions = nextQs;
      target.total_questions = nextQs.length;
      return { totalQuestions: nextQs.length, error: null };
    },
  };
};

const supabase = createLocalArchiveStore();

const purgeStoredAuthTokens = () => {
  try {
    Object.keys(localStorage || {}).forEach((k) => {
      if (k.startsWith('sb-') || k.includes('supabase.auth')) {
        localStorage.removeItem(k);
      }
    });
  } catch {
    // Ignore storage access errors
  }
};

// ============================================================================
// UTILITY HELPERS (Formatting, Sanitization, URL Safety & Downloads)
// ============================================================================
const formatBytes = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  const kb = bytes / 1024;
  return `${Math.round(kb)} KB`;
};

const formatTimer = (sec) => {
  const safeSec = Math.max(0, Number(sec) || 0);
  const m = Math.floor(safeSec / 60);
  const s = safeSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const formatTodayDateline = () => {
  try {
    return new Date().toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return 'Student Exam Archive';
  }
};

const formatShortDate = (isoString) => {
  if (!isoString) return '';
  try {
    const dt = new Date(isoString);
    const diffMs = Date.now() - dt.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  } catch {
    return '';
  }
};

const sanitizeText = (str, maxLen = 120) =>
  String(str || '')
    .replace(/[<>{}`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);

const sanitizeFileName = (name) =>
  String(name || 'document.pdf')
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/-+/g, '-');

const isSafeStorageUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  if (url.startsWith('blob:')) return true;
  if (!url.startsWith('https://')) return false;
  if (
    SUPABASE_URL_PREFIX &&
    url.startsWith(`${SUPABASE_URL_PREFIX}/storage/v1/object/public/study-pdfs/`)
  ) {
    return true;
  }
  return /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/study-pdfs\//i.test(
    url
  );
};

const buildPdfFileName = (title, docType = 'PDF', year = '') => {
  const cleaned = String(title || '')
    .replace(/\.pdf$/i, '')
    .replace(/[^a-zA-Z0-9 _-]+/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 80);

  if (cleaned) return `${cleaned}.pdf`;
  const fallbackParts = ['NotesPYQ', docType, year].filter(Boolean);
  return `${fallbackParts.join('-')}.pdf`;
};

const getSupabaseDownloadUrl = (url, fileName) => {
  try {
    const parsed = new URL(url);
    if (!parsed.searchParams.has('download')) {
      parsed.searchParams.set('download', fileName);
    }
    return parsed.toString();
  } catch {
    return url;
  }
};

const copyTextSafely = async (text) => {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to textarea selection
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
};

const forceDownloadPdf = async (fileUrl, title, docType = 'PDF', year = '', onNotify = null) => {
  if (!isSafeStorageUrl(fileUrl)) {
    if (onNotify) onNotify('Security warning: Blocked untrusted file URL.', 'error');
    return false;
  }

  const fileName = buildPdfFileName(title, docType, year);

  if (fileUrl.startsWith('blob:')) {
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (onNotify) onNotify(`Downloading “${fileName}”`);
    return true;
  }

  const downloadUrl = getSupabaseDownloadUrl(fileUrl, fileName);

  try {
    const response = await fetch(fileUrl, { mode: 'cors' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rawBlob = await response.blob();
    if (!rawBlob || rawBlob.size === 0 || (rawBlob.type && rawBlob.type.includes('text/html'))) {
      throw new Error('Invalid PDF response');
    }

    const pdfBlob =
      rawBlob.type === 'application/pdf'
        ? rawBlob
        : new Blob([rawBlob], { type: 'application/pdf' });

    const blobUrl = window.URL.createObjectURL(pdfBlob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1500);
    if (onNotify) onNotify(`Downloading “${fileName}”`);
    return true;
  } catch {
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = fileName;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (onNotify) onNotify(`Opening download for “${fileName}”`);
    return true;
  }
};

const getDocTypeInk = (docType, tokens) => {
  if (docType === 'PYQ') return tokens.danger;
  if (docType === 'Syllabus') return tokens.muted;
  return tokens.primaryInk;
};

// ============================================================================
// MINIMAL EDITORIAL SVG ICONS
// ============================================================================
const NotebookMark = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M4 5.5A2 2 0 016 3.5h5.5a2 2 0 012 2V20a1.5 1.5 0 00-1.5-1.5H6A2 2 0 014 16.5v-11z" />
    <path d="M20 5.5A2 2 0 0018 3.5h-4.5v15H18a2 2 0 012 2v-15z" />
    <path d="M7.5 8h3M7.5 11.5h3" strokeLinecap="round" />
  </svg>
);

const SearchIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
  </svg>
);

const BookmarkIcon = ({ filled = false }) => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
  </svg>
);

const DownloadIcon = () => (
  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v11m0 0l-4-4m4 4l4-4M4 19h16" />
  </svg>
);

const SunIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
);

const MoonIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

const UploadIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0l-4 4m4-4l4 4M4 17v1a2 2 0 002 2h12a2 2 0 002-2v-1" />
  </svg>
);

// ============================================================================
// HARMONIZED CHILD COMPONENTS (CBT, OMR, Official Strip, AI Sahayak)
// ============================================================================
function InteractiveCbtRunnerModal({ test, onClose, tokens }) {
  const [lang, setLang] = useState('en');
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState((Number(test?.duration_minutes) || 15) * 60);

  const questions = useMemo(() => {
    if (Array.isArray(test?.questions) && test.questions.length > 0) return test.questions;
    return SEED_MOCK_TESTS[0].questions;
  }, [test]);

  const posMarks = Number(test?.positive_marks) || 2;
  const negMarks = Number(test?.negative_marks) || 0.5;

  const scoreSummary = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    questions.forEach((item) => {
      const picked = answers[item.id];
      if (!picked) skipped += 1;
      else if (picked === item.correctOptionId) correct += 1;
      else wrong += 1;
    });
    const rawScore = correct * posMarks - wrong * negMarks;
    const maxScore = questions.length * posMarks;
    const accuracy = correct + wrong > 0 ? Math.round((correct / (correct + wrong)) * 100) : 0;
    return { correct, wrong, skipped, rawScore: Number(rawScore.toFixed(2)), maxScore, accuracy };
  }, [questions, answers, posMarks, negMarks]);

  useEffect(() => {
    if (!test || submitted) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSubmitted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [test, submitted]);

  if (!test) return null;

  const q = questions[idx] || questions[0];
  const localized = lang === 'hi' && q.hi ? q.hi : q.en;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5"
      style={{ backgroundColor: 'rgba(26, 25, 22, 0.62)', backdropFilter: 'blur(2px)' }}
    >
      <div
        className="flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[6px] border"
        style={{ backgroundColor: tokens.sheet, borderColor: tokens.borderStrong, boxShadow: tokens.shadow }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-5"
          style={{ backgroundColor: tokens.bg, borderColor: tokens.border }}
        >
          <div className="min-w-0">
            <span className="np-mono text-[10.5px] font-semibold uppercase tracking-wider" style={{ color: tokens.primaryInk }}>
              {test.exam_code || 'CBT MOCK'} &middot; +{posMarks} / -{negMarks}
            </span>
            <h3 className="np-serif truncate text-[19px] font-medium" style={{ color: tokens.text }}>
              {test.title}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang((p) => (p === 'en' ? 'hi' : 'en'))}
              className="rounded-[4px] border px-2.5 py-1.5 text-[12px] font-medium"
              style={{ borderColor: tokens.borderStrong, backgroundColor: tokens.sheet, color: tokens.text }}
            >
              {lang === 'en' ? 'EN / हिंदी' : 'हिंदी / EN'}
            </button>
            <span
              className="np-mono np-tnum rounded-[4px] border px-2.5 py-1.5 text-[12.5px] font-semibold"
              style={{
                borderColor: secondsLeft < 120 ? tokens.danger : tokens.borderStrong,
                backgroundColor: secondsLeft < 120 ? tokens.dangerWash : tokens.stone,
                color: secondsLeft < 120 ? tokens.danger : tokens.text,
              }}
            >
              {formatTimer(secondsLeft)}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-[4px] border px-3 py-1.5 text-[12px] font-medium"
              style={{ borderColor: tokens.borderStrong, color: tokens.muted }}
            >
              Exit
            </button>
          </div>
        </div>

        {submitted ? (
          <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-7">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Net Score', value: `${scoreSummary.rawScore} / ${scoreSummary.maxScore}`, tone: tokens.primaryInk },
                { label: 'Correct', value: scoreSummary.correct, tone: tokens.success },
                { label: 'Incorrect', value: scoreSummary.wrong, tone: tokens.danger },
                { label: 'Accuracy', value: `${scoreSummary.accuracy}%`, tone: tokens.text },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-[5px] border p-4 text-center"
                  style={{ backgroundColor: tokens.bg, borderColor: tokens.border }}
                >
                  <div className="np-mono text-[10px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                    {stat.label}
                  </div>
                  <div className="np-serif np-tnum mt-1 text-[24px] font-semibold" style={{ color: stat.tone }}>
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <h4 className="np-serif text-[20px] font-medium" style={{ color: tokens.text }}>
                Answer Key &amp; Solutions
              </h4>
              {questions.map((item, qIdx) => {
                const picked = answers[item.id];
                const isRight = picked === item.correctOptionId;
                const loc = lang === 'hi' && item.hi ? item.hi : item.en;
                return (
                  <div
                    key={item.id}
                    className="space-y-1.5 rounded-[5px] border p-4"
                    style={{ backgroundColor: tokens.bg, borderColor: tokens.border }}
                  >
                    <div className="np-mono flex items-center justify-between text-[11px]">
                      <span style={{ color: tokens.faint }}>
                        Q{qIdx + 1} &middot; {item.section}
                      </span>
                      <span
                        className="font-semibold uppercase"
                        style={{
                          color: !picked ? tokens.faint : isRight ? tokens.success : tokens.danger,
                        }}
                      >
                        {!picked ? 'Unattempted' : isRight ? 'Correct' : `Wrong (Marked ${picked})`}
                      </span>
                    </div>
                    <p className="text-[13.5px] font-medium" style={{ color: tokens.text }}>
                      {loc.question}
                    </p>
                    <p className="text-[12.5px]" style={{ color: tokens.success }}>
                      Correct Option: {item.correctOptionId} —{' '}
                      {loc.options.find((o) => o.id === item.correctOptionId)?.text}
                    </p>
                    {loc.solution && (
                      <p className="text-[12px]" style={{ color: tokens.muted }}>
                        Explanation: {loc.solution}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12">
            <div className="flex flex-col justify-between p-5 sm:p-6 md:col-span-8">
              <div className="space-y-4">
                <div
                  className="np-mono flex items-center justify-between border-b pb-2 text-[11px]"
                  style={{ borderColor: tokens.border }}
                >
                  <span style={{ color: tokens.primaryInk }}>
                    Question {idx + 1} of {questions.length} &middot; {q.section}
                  </span>
                  <span style={{ color: tokens.faint }}>Single Choice MCQ</span>
                </div>

                <p className="text-[15.5px] font-medium leading-relaxed" style={{ color: tokens.text }}>
                  {localized.question}
                </p>

                <div className="space-y-2.5 pt-1">
                  {localized.options.map((opt) => {
                    const selected = answers[q.id] === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                        className="flex w-full items-center gap-3 rounded-[4px] border px-3.5 py-3 text-left text-[13.5px] transition-colors"
                        style={{
                          borderColor: selected ? tokens.primary : tokens.borderStrong,
                          backgroundColor: selected ? tokens.primaryWash : tokens.bg,
                          color: tokens.text,
                        }}
                      >
                        <span
                          className="np-mono flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11.5px] font-semibold"
                          style={{
                            backgroundColor: selected ? tokens.primary : tokens.sheet,
                            borderColor: selected ? tokens.primary : tokens.borderStrong,
                            color: selected ? tokens.primaryText : tokens.muted,
                          }}
                        >
                          {opt.id}
                        </span>
                        <span>{opt.text}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t pt-4"
                style={{ borderColor: tokens.border }}
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMarked((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                    className="rounded-[4px] border px-3 py-1.5 text-[12px] font-medium"
                    style={{
                      borderColor: marked[q.id] ? tokens.amber : tokens.borderStrong,
                      backgroundColor: marked[q.id] ? tokens.amberWash : tokens.sheet,
                      color: marked[q.id] ? tokens.amber : tokens.muted,
                    }}
                  >
                    {marked[q.id] ? 'Marked for review' : 'Mark for review'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => {
                        const copy = { ...prev };
                        delete copy[q.id];
                        return copy;
                      })
                    }
                    className="rounded-[4px] border px-3 py-1.5 text-[12px] font-medium"
                    style={{ borderColor: tokens.border, color: tokens.muted }}
                  >
                    Clear
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => setIdx((i) => Math.max(0, i - 1))}
                    className="rounded-[4px] border px-3.5 py-1.5 text-[12.5px] font-medium disabled:opacity-40"
                    style={{ borderColor: tokens.borderStrong, color: tokens.text }}
                  >
                    ← Prev
                  </button>
                  {idx < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setIdx((i) => Math.min(questions.length - 1, i + 1))}
                      className="rounded-[4px] px-4 py-1.5 text-[12.5px] font-medium"
                      style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
                    >
                      Save &amp; Next →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSubmitted(true)}
                      className="rounded-[4px] px-4 py-1.5 text-[12.5px] font-medium"
                      style={{ backgroundColor: tokens.successSolid, color: '#FFFFFF' }}
                    >
                      Submit Test
                    </button>
                  )}
                </div>
              </div>
            </div>

            <aside
              className="border-t p-4 md:col-span-4 md:border-l md:border-t-0"
              style={{ backgroundColor: tokens.stone, borderColor: tokens.border }}
            >
              <p className="np-mono mb-3 text-[10.5px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                Question Palette
              </p>
              <div className="grid grid-cols-5 gap-2">
                {questions.map((item, qIdx) => {
                  const isCurrent = qIdx === idx;
                  const isAns = Boolean(answers[item.id]);
                  const isRev = Boolean(marked[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setIdx(qIdx)}
                      className="np-mono np-tnum h-9 rounded-[4px] border text-[12px] font-semibold transition-colors"
                      style={{
                        borderColor: isCurrent
                          ? tokens.text
                          : isRev
                          ? tokens.amber
                          : isAns
                          ? tokens.success
                          : tokens.borderStrong,
                        backgroundColor: isAns
                          ? tokens.successWash
                          : isRev
                          ? tokens.amberWash
                          : tokens.sheet,
                        color: isAns ? tokens.success : isRev ? tokens.amber : tokens.text,
                      }}
                    >
                      {qIdx + 1}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setSubmitted(true)}
                className="mt-6 min-h-[40px] w-full rounded-[4px] px-4 py-2 text-[13px] font-medium"
                style={{ backgroundColor: tokens.text, color: tokens.bg }}
              >
                Finish &amp; Evaluate Scorecard
              </button>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

function LiveMocksSection({ initialMode = 'ALL', tokens }) {
  const [tests, setTests] = useState([]);
  const [modeFilter, setModeFilter] = useState(initialMode);
  const [activeTest, setActiveTest] = useState(null);

  useEffect(() => {
    supabase
      .from('mock_tests')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (Array.isArray(data)) setTests(data);
      });
  }, []);

  const visible = tests.filter((t) => (modeFilter === 'ALL' ? true : t.mode === modeFilter));

  return (
    <div
      className="space-y-4 rounded-[5px] border p-4 sm:p-5"
      style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="np-mono text-[10.5px] uppercase tracking-wider" style={{ color: tokens.success }}>
            Live Uploaded Mocks
          </p>
          <h2 className="np-serif text-[21px] font-medium" style={{ color: tokens.text }}>
            Featured Bilingual Mock Series
          </h2>
        </div>
        <div className="flex items-center gap-1.5">
          {['ALL', 'CBT', 'OMR'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModeFilter(m)}
              className="rounded-[4px] border px-2.5 py-1 text-[12px] font-medium"
              style={{
                backgroundColor: modeFilter === m ? tokens.text : tokens.bg,
                borderColor: modeFilter === m ? tokens.text : tokens.borderStrong,
                color: modeFilter === m ? tokens.bg : tokens.muted,
              }}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="text-[13px]" style={{ color: tokens.faint }}>
          No live tests found in this mode yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visible.map((test) => (
            <div
              key={test.id}
              className="flex flex-col justify-between gap-4 rounded-[5px] border p-4"
              style={{ backgroundColor: tokens.bg, borderColor: tokens.border }}
            >
              <div className="space-y-1.5">
                <div className="np-mono flex items-center justify-between text-[10.5px]">
                  <span className="font-semibold uppercase tracking-wider" style={{ color: tokens.primaryInk }}>
                    {test.exam_code}
                  </span>
                  <span style={{ color: tokens.faint }}>{test.mode} MODE</span>
                </div>
                <h3 className="np-serif text-[19px] font-medium" style={{ color: tokens.text }}>
                  {test.title}
                </h3>
                <p className="np-mono np-tnum text-[11.5px]" style={{ color: tokens.muted }}>
                  {test.total_questions} Qs &middot; {test.duration_minutes} Mins &middot; +{test.positive_marks} / -{test.negative_marks}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTest(test)}
                className="min-h-[38px] w-full rounded-[4px] px-4 py-2 text-[13px] font-medium transition-colors"
                style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
              >
                Start Live Mock →
              </button>
            </div>
          ))}
        </div>
      )}

      {activeTest && (
        <InteractiveCbtRunnerModal test={activeTest} onClose={() => setActiveTest(null)} tokens={tokens} />
      )}
    </div>
  );
}

const DEMO_CBT_EXAMS = [
  {
    id: 'demo-ssc-cgl',
    exam_code: 'SSC CGL',
    cat: 'SSC',
    title: 'SSC CGL (Tier-I CBT)',
    desc: '4 Sections (25 Qs each): General Intelligence & Reasoning, General Awareness, Quantitative Aptitude & English.',
    total_questions: 100,
    duration_minutes: 60,
    positive_marks: 2,
    negative_marks: 0.5,
  },
  {
    id: 'demo-ssc-chsl',
    exam_code: 'SSC CHSL',
    cat: 'SSC',
    title: 'SSC CHSL (10+2 Tier-I CBT)',
    desc: '100 Questions across English, General Intelligence, Quantitative Aptitude & General Awareness.',
    total_questions: 100,
    duration_minutes: 60,
    positive_marks: 2,
    negative_marks: 0.5,
  },
  {
    id: 'demo-rrb-alp',
    exam_code: 'RRB ALP',
    cat: 'Railways',
    title: 'RRB ALP (Assistant Loco Pilot CBT-1)',
    desc: 'Mathematics (20), Reasoning (25), General Science (20), General Awareness (10). 1/3rd negative marking.',
    total_questions: 75,
    duration_minutes: 60,
    positive_marks: 1,
    negative_marks: 0.33,
  },
  {
    id: 'demo-ibps-po',
    exam_code: 'IBPS PO/CLERK',
    cat: 'Banking',
    title: 'IBPS PO / Clerk (Prelims CBT)',
    desc: 'English Language (30), Quantitative Aptitude (35), Reasoning Ability (35). 0.25 negative marking.',
    total_questions: 100,
    duration_minutes: 60,
    positive_marks: 1,
    negative_marks: 0.25,
  },
  {
    id: 'demo-sbi-po',
    exam_code: 'SBI PO/CLERK',
    cat: 'Banking',
    title: 'SBI PO / Clerk (Prelims CBT)',
    desc: 'State Bank of India Prelims CBT: English (30), Quantitative Aptitude (35), Reasoning Ability (35).',
    total_questions: 100,
    duration_minutes: 60,
    positive_marks: 1,
    negative_marks: 0.25,
  },
  {
    id: 'demo-dsssb',
    exam_code: 'DSSSB',
    cat: 'Other CBT',
    title: 'DSSSB (LDC / PRT / TGT / Patwari CBT)',
    desc: 'GA, Reasoning, Arithmetic, Hindi, English & Subject Section with 0.25 negative marking.',
    total_questions: 200,
    duration_minutes: 120,
    positive_marks: 1,
    negative_marks: 0.25,
  },
];

function MockTestSection({ onOpenVirtualOMR, tokens }) {
  const [cat, setCat] = useState('All');
  const [query, setQuery] = useState('');
  const [activeExam, setActiveExam] = useState(null);

  const filtered = DEMO_CBT_EXAMS.filter((ex) => {
    if (cat !== 'All' && ex.cat !== cat) return false;
    if (query.trim()) {
      const hay = `${ex.exam_code} ${ex.title} ${ex.desc}`.toLowerCase();
      if (!hay.includes(query.toLowerCase())) return false;
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {['All', 'SSC', 'Railways', 'Banking', 'Other CBT'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className="rounded-[4px] border px-3 py-1.5 text-[12.5px] font-medium transition-colors"
              style={{
                backgroundColor: cat === c ? tokens.text : tokens.bg,
                borderColor: cat === c ? tokens.text : tokens.borderStrong,
                color: cat === c ? tokens.bg : tokens.muted,
              }}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search SSC, RRB, IBPS, DSSSB..."
            className="rounded-[4px] border px-3 py-1.5 text-[13px] focus:outline-none"
            style={{ backgroundColor: tokens.bg, borderColor: tokens.borderStrong, color: tokens.text }}
          />
          {onOpenVirtualOMR && (
            <button
              type="button"
              onClick={onOpenVirtualOMR}
              className="rounded-[4px] border px-3 py-1.5 text-[12px] font-medium"
              style={{ borderColor: tokens.danger, color: tokens.danger, backgroundColor: tokens.dangerWash }}
            >
              OMR Exams (PET, UPSC) →
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((ex) => (
          <div
            key={ex.id}
            className="flex flex-col justify-between gap-4 rounded-[5px] border p-4 sm:p-5"
            style={{ backgroundColor: tokens.bg, borderColor: tokens.border }}
          >
            <div className="space-y-2">
              <div className="np-mono flex items-center justify-between text-[10.5px]">
                <span
                  className="rounded-[3px] border px-2 py-0.5 font-semibold"
                  style={{ borderColor: tokens.borderStrong, color: tokens.text }}
                >
                  {ex.exam_code}
                </span>
                <span className="uppercase tracking-wider" style={{ color: tokens.primaryInk }}>
                  CBT Mode
                </span>
              </div>
              <h3 className="np-serif text-[20px] font-medium" style={{ color: tokens.text }}>
                {ex.title}
              </h3>
              <p className="text-[12.5px] leading-relaxed" style={{ color: tokens.muted }}>
                {ex.desc}
              </p>

              <div
                className="grid grid-cols-3 divide-x rounded-[4px] border py-2 text-center"
                style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
              >
                <div>
                  <div className="np-mono text-[9.5px] uppercase" style={{ color: tokens.faint }}>
                    Total Qs
                  </div>
                  <div className="np-mono np-tnum text-[13px] font-semibold" style={{ color: tokens.text }}>
                    {ex.total_questions} Qs
                  </div>
                </div>
                <div style={{ borderColor: tokens.border }}>
                  <div className="np-mono text-[9.5px] uppercase" style={{ color: tokens.faint }}>
                    Duration
                  </div>
                  <div className="np-mono np-tnum text-[13px] font-semibold" style={{ color: tokens.primaryInk }}>
                    {ex.duration_minutes} Mins
                  </div>
                </div>
                <div style={{ borderColor: tokens.border }}>
                  <div className="np-mono text-[9.5px] uppercase" style={{ color: tokens.faint }}>
                    Negative
                  </div>
                  <div className="np-mono np-tnum text-[13px] font-semibold" style={{ color: tokens.danger }}>
                    -{ex.negative_marks}
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveExam(ex)}
              className="min-h-[40px] w-full rounded-[4px] px-4 py-2 text-[13px] font-medium transition-colors"
              style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
            >
              Start CBT Mock Test →
            </button>
          </div>
        ))}
      </div>

      {activeExam && (
        <InteractiveCbtRunnerModal test={activeExam} onClose={() => setActiveExam(null)} tokens={tokens} />
      )}
    </div>
  );
}

function AdminMockUploader({ onTestCreated, tokens }) {
  const [jsonText, setJsonText] = useState('');
  const [status, setStatus] = useState('');

  const handlePublishSample = async () => {
    const { error } = await supabase.from('mock_tests').insert([
      {
        exam_code: 'UPSSSC PET',
        title: `UPSSSC PET Practice Set #${Math.floor(Math.random() * 90) + 10}`,
        mode: 'OMR',
        total_questions: 5,
        duration_minutes: 15,
        positive_marks: 1,
        negative_marks: 0.25,
        is_active: true,
        questions: SEED_MOCK_TESTS[0].questions,
      },
    ]);
    if (error) {
      setStatus(`Error: ${error.message}`);
    } else {
      setStatus('Published sample mock paper to the live archive.');
      if (onTestCreated) onTestCreated();
    }
  };

  const handleImportJson = async () => {
    setStatus('');
    if (!jsonText.trim()) return;
    try {
      const parsed = JSON.parse(jsonText);
      const { error } = await supabase.from('mock_tests').insert([
        {
          exam_code: parsed.exam_code || 'CUSTOM',
          title: parsed.title || 'Imported Mock Paper',
          mode: parsed.mode || 'CBT',
          total_questions: Array.isArray(parsed.questions) ? parsed.questions.length : 10,
          duration_minutes: Number(parsed.duration_minutes) || 30,
          positive_marks: Number(parsed.positive_marks) || 1,
          negative_marks: Number(parsed.negative_marks) || 0.25,
          is_active: true,
          questions: Array.isArray(parsed.questions) ? parsed.questions : SEED_MOCK_TESTS[0].questions,
        },
      ]);
      if (error) setStatus(`Import failed: ${error.message}`);
      else {
        setJsonText('');
        setStatus('JSON paper imported and published live.');
        if (onTestCreated) onTestCreated();
      }
    } catch {
      setStatus('Invalid JSON format. Please check brackets and quotes.');
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="np-mono text-[10.5px] uppercase tracking-wider" style={{ color: tokens.primaryInk }}>
            Quick JSON / Bulk Publisher
          </p>
          <h3 className="np-serif text-[19px] font-medium" style={{ color: tokens.text }}>
            Import full mock test JSON
          </h3>
        </div>
        <button
          type="button"
          onClick={handlePublishSample}
          className="rounded-[4px] border px-3 py-1.5 text-[12px] font-medium"
          style={{ borderColor: tokens.borderStrong, backgroundColor: tokens.bg, color: tokens.text }}
        >
          + Publish Ready Sample Mock
        </button>
      </div>

      <textarea
        rows={3}
        value={jsonText}
        onChange={(e) => setJsonText(e.target.value)}
        placeholder='Paste mock test JSON e.g. {"exam_code":"SSC CGL","title":"Tier-1 Set #2","duration_minutes":60,"questions":[...]}'
        className="np-mono w-full rounded-[4px] border p-3 text-[12px] focus:outline-none"
        style={{ backgroundColor: tokens.bg, borderColor: tokens.borderStrong, color: tokens.text }}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleImportJson}
          className="rounded-[4px] px-4 py-2 text-[12.5px] font-medium"
          style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
        >
          Import &amp; Publish JSON
        </button>
        {status && (
          <span className="text-[12px] font-medium" style={{ color: tokens.success }}>
            {status}
          </span>
        )}
      </div>
    </div>
  );
}

const OMR_SAMPLE_QUESTIONS = [
  {
    qNo: 1,
    section: 'SERIES A · INDIAN ECONOMY (PYQ)',
    q: 'Match List-I with List-II: (a) ISI Mark, (b) Hallmark, (c) Eco Mark, (d) BIS Standard Mark with (i) Purity of precious metals, (ii) Conformity with Indian Standards, (iii) Environment-friendly products, (iv) Product conformity certification:',
    options: [
      { id: 'A', text: 'a-i, b-ii, c-iv, d-iii' },
      { id: 'B', text: 'a-iii, b-iv, c-i, d-ii' },
      { id: 'C', text: 'a-ii, b-i, c-iii, d-iv' },
      { id: 'D', text: 'a-iv, b-iii, c-ii, d-i' },
    ],
    ans: 'C',
  },
  {
    qNo: 2,
    section: 'SERIES A · INDIAN HISTORY (PYQ)',
    q: 'Who founded the "Atmiya Sabha" in 1815 to propagate monotheistic ideals and social reform in Bengal?',
    options: [
      { id: 'A', text: 'Swami Dayananda Saraswati' },
      { id: 'B', text: 'Raja Ram Mohan Roy' },
      { id: 'C', text: 'Ishwar Chandra Vidyasagar' },
      { id: 'D', text: 'Keshab Chandra Sen' },
    ],
    ans: 'B',
  },
  {
    qNo: 3,
    section: 'SERIES A · INDIAN POLITY',
    q: 'Under which Constitutional Amendment Act was the voting age reduced from 21 years to 18 years in India?',
    options: [
      { id: 'A', text: '42nd Amendment Act' },
      { id: 'B', text: '44th Amendment Act' },
      { id: 'C', text: '61st Amendment Act' },
      { id: 'D', text: '73rd Amendment Act' },
    ],
    ans: 'C',
  },
  {
    qNo: 4,
    section: 'SERIES A · GEOGRAPHY',
    q: 'Which of the following rivers flows through a rift valley between the Vindhya and Satpura ranges?',
    options: [
      { id: 'A', text: 'Narmada' },
      { id: 'B', text: 'Mahanadi' },
      { id: 'C', text: 'Yamuna' },
      { id: 'D', text: 'Kosi' },
    ],
    ans: 'A',
  },
  {
    qNo: 5,
    section: 'SERIES A · GENERAL SCIENCE',
    q: 'Which vitamin deficiency is the primary cause of Scurvy?',
    options: [
      { id: 'A', text: 'Vitamin A' },
      { id: 'B', text: 'Vitamin B12' },
      { id: 'C', text: 'Vitamin C' },
      { id: 'D', text: 'Vitamin D' },
    ],
    ans: 'C',
  },
  {
    qNo: 6,
    section: 'SERIES A · UP SPECIAL',
    q: 'In which district of Uttar Pradesh is the famous "Nawabganj Bird Sanctuary" situated?',
    options: [
      { id: 'A', text: 'Unnao' },
      { id: 'B', text: 'Mathura' },
      { id: 'C', text: 'Varanasi' },
      { id: 'D', text: 'Agra' },
    ],
    ans: 'A',
  },
];

function VirtualOMRSheet({ tokens }) {
  const [candidateName, setCandidateName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [signature, setSignature] = useState('');
  const [series, setSeries] = useState('A');
  const [penLock, setPenLock] = useState(false);
  const [qIdx, setQIdx] = useState(0);
  const [bubbles, setBubbles] = useState({});
  const [evaluated, setEvaluated] = useState(false);

  const currentQ = OMR_SAMPLE_QUESTIONS[qIdx];

  const handleBubble = (qNo, optId) => {
    if (evaluated) return;
    if (penLock && bubbles[qNo]) return;
    setBubbles((prev) => ({ ...prev, [qNo]: optId }));
  };

  const result = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    OMR_SAMPLE_QUESTIONS.forEach((item) => {
      const b = bubbles[item.qNo];
      if (!b) return;
      if (b === item.ans) correct += 1;
      else wrong += 1;
    });
    const score = Number((correct * 1 - wrong * 0.25).toFixed(2));
    return {
      correct,
      wrong,
      unattempted: OMR_SAMPLE_QUESTIONS.length - correct - wrong,
      score,
    };
  }, [bubbles]);

  return (
    <div className="space-y-5 text-[#1A1916]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DDD2] pb-3">
        <span className="np-mono text-[11px] font-semibold uppercase tracking-widest text-[#B83227]">
          UPSSSC PET &bull; OMR ANSWER SHEET (SERIES {series})
        </span>
        <label className="flex cursor-pointer items-center gap-2 text-[12px] font-medium text-[#5A564E]">
          <input
            type="checkbox"
            checked={penLock}
            onChange={(e) => setPenLock(e.target.checked)}
            style={{ accentColor: tokens.primary }}
          />
          <span>{penLock ? 'Strict Pen-Lock (On)' : 'Practice Mode (Editable)'}</span>
        </label>
      </div>

      <div className="space-y-3 rounded-[5px] border border-[#B83227]/60 bg-white p-4">
        <div className="np-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#B83227]">
          Candidate Particulars (Use Black / Blue Ballpoint Pen)
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="np-mono mb-1 block text-[10px] uppercase text-[#7E7970]">
              Candidate Name
            </label>
            <input
              type="text"
              value={candidateName}
              onChange={(e) => setCandidateName(e.target.value.toUpperCase())}
              placeholder="FULL NAME IN BLOCK LETTERS"
              className="w-full rounded-[4px] border border-[#CBC4B6] bg-[#F8F6F1] px-3 py-2 text-[12.5px] font-medium focus:outline-none"
            />
          </div>
          <div>
            <label className="np-mono mb-1 block text-[10px] uppercase text-[#7E7970]">
              Roll Number (10 Digits)
            </label>
            <input
              type="text"
              maxLength={10}
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g. 2604051029"
              className="np-mono w-full rounded-[4px] border border-[#CBC4B6] bg-[#F8F6F1] px-3 py-2 text-[12.5px] focus:outline-none"
            />
          </div>
          <div>
            <label className="np-mono mb-1 block text-[10px] uppercase text-[#7E7970]">
              Booklet Series
            </label>
            <div className="flex items-center gap-2">
              {['A', 'B', 'C', 'D'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSeries(s)}
                  className="np-mono h-8 w-8 rounded-full border text-[12px] font-semibold transition-colors"
                  style={{
                    backgroundColor: series === s ? '#1A1916' : '#FFFFFF',
                    borderColor: series === s ? '#1A1916' : '#B83227',
                    color: series === s ? '#FFFFFF' : '#B83227',
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="np-mono mb-1 block text-[10px] uppercase text-[#7E7970]">
              Candidate Running Hand Signature
            </label>
            <input
              type="text"
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
              placeholder="Type your signature here..."
              className="w-full rounded-[4px] border border-[#CBC4B6] bg-[#F8F6F1] px-3 py-2 text-[12.5px] focus:outline-none"
            />
          </div>
          <div className="flex flex-col justify-center rounded-[4px] border border-[#CBC4B6] bg-[#F8F6F1] px-3 py-1.5 text-center">
            <span className="np-mono text-[9.5px] uppercase text-[#7E7970]">Live Signature Preview</span>
            <span className="np-serif text-[20px] italic" style={{ color: tokens.primary }}>
              {signature || 'Signature Preview'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 rounded-[5px] border border-[#CBC4B6] bg-white p-4 sm:p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2 border-b border-[#E2DDD2] pb-2.5">
            <div>
              <span className="np-mono text-[10px] font-semibold uppercase" style={{ color: tokens.primary }}>
                {currentQ.section}
              </span>
              <h3 className="np-serif text-[19px] font-medium">UPSSSC PET Question Paper (Mock #1)</h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={qIdx === 0}
                onClick={() => setQIdx((i) => Math.max(0, i - 1))}
                className="rounded-[4px] border border-[#CBC4B6] px-2.5 py-1 text-[12px] font-medium disabled:opacity-40"
              >
                ← Prev
              </button>
              <button
                type="button"
                disabled={qIdx === OMR_SAMPLE_QUESTIONS.length - 1}
                onClick={() => setQIdx((i) => Math.min(OMR_SAMPLE_QUESTIONS.length - 1, i + 1))}
                className="rounded-[4px] px-3 py-1 text-[12px] font-medium text-white"
                style={{ backgroundColor: tokens.primary }}
              >
                Next →
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <p className="np-mono text-[11px] font-semibold text-[#B83227]">
              Question {currentQ.qNo} of {OMR_SAMPLE_QUESTIONS.length}
            </p>
            <p className="text-[14.5px] font-medium leading-relaxed">{currentQ.q}</p>
            <div className="space-y-2">
              {currentQ.options.map((opt) => {
                const picked = bubbles[currentQ.qNo] === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleBubble(currentQ.qNo, opt.id)}
                    className="flex w-full items-center gap-2.5 rounded-[4px] border px-3 py-2 text-left text-[13px] transition-colors"
                    style={{
                      borderColor: picked ? tokens.primary : '#E2DDD2',
                      backgroundColor: picked ? '#EDF2F9' : '#F8F6F1',
                    }}
                  >
                    <span className="np-mono font-semibold">({opt.id})</span>
                    <span>{opt.text}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-[5px] border border-[#CBC4B6] bg-white p-4 lg:col-span-5">
          <div>
            <div className="np-mono mb-3 flex items-center justify-between border-b border-[#E2DDD2] pb-2 text-[11px] font-semibold">
              <span>Q.1–{OMR_SAMPLE_QUESTIONS.length}</span>
              <span className="tracking-[0.35em] text-[#B83227]">A B C D</span>
            </div>

            <div className="divide-y divide-[#EFECE4]">
              {OMR_SAMPLE_QUESTIONS.map((item, rowIdx) => {
                const filled = bubbles[item.qNo];
                const isActiveRow = rowIdx === qIdx;
                return (
                  <div
                    key={item.qNo}
                    onClick={() => setQIdx(rowIdx)}
                    className="flex cursor-pointer items-center justify-between px-2 py-2.5"
                    style={{ backgroundColor: isActiveRow ? '#F8F6F1' : 'transparent' }}
                  >
                    <span className="np-mono np-tnum text-[12px] font-semibold">
                      {String(item.qNo).padStart(2, '0')}
                    </span>
                    <div className="flex items-center gap-2.5">
                      {['A', 'B', 'C', 'D'].map((opt) => {
                        const isMarked = filled === opt;
                        const isCorrectOpt = evaluated && item.ans === opt;
                        const isWrongMarked = evaluated && isMarked && item.ans !== opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setQIdx(rowIdx);
                              handleBubble(item.qNo, opt);
                            }}
                            className="np-mono flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-semibold transition-all"
                            style={{
                              backgroundColor: isWrongMarked
                                ? '#B83227'
                                : isCorrectOpt
                                ? '#206A4E'
                                : isMarked
                                ? '#1A1916'
                                : '#FFFFFF',
                              borderColor: isCorrectOpt ? '#206A4E' : isMarked ? '#1A1916' : '#B83227',
                              color: isMarked || isCorrectOpt ? '#FFFFFF' : '#B83227',
                            }}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 space-y-2.5 border-t border-[#E2DDD2] pt-3">
            {evaluated && (
              <div className="rounded-[4px] border border-[#206A4E] bg-[#EBF4F0] p-3 text-[12.5px]">
                <div className="font-semibold text-[#206A4E]">
                  OMR Score: {result.score} / {OMR_SAMPLE_QUESTIONS.length}
                </div>
                <div className="text-[#5A564E]">
                  Correct: {result.correct} &middot; Wrong: {result.wrong} &middot; Blank: {result.unattempted}
                </div>
              </div>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEvaluated(true)}
                className="min-h-[38px] flex-1 rounded-[4px] px-3 py-1.5 text-[12.5px] font-medium text-white"
                style={{ backgroundColor: tokens.primary }}
              >
                Evaluate OMR Sheet
              </button>
              <button
                type="button"
                onClick={() => {
                  setBubbles({});
                  setEvaluated(false);
                }}
                className="min-h-[38px] rounded-[4px] border border-[#CBC4B6] px-3 py-1.5 text-[12px] font-medium text-[#5A564E]"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const STRIP_PORTALS = [
  { label: 'BTEUP', href: 'https://bteup.ac.in' },
  { label: 'SSC', href: 'https://ssc.gov.in' },
  { label: 'DBRAU', href: 'https://dbrau.ac.in' },
  { label: 'UP Board', href: 'https://upmsp.edu.in' },
  { label: 'CBSE Board', href: 'https://cbse.gov.in' },
  { label: 'DSSSB', href: 'https://dsssb.delhi.gov.in' },
  { label: 'RRB', href: 'https://www.rrbcdg.gov.in' },
  { label: 'UP Scholarship', href: 'https://scholarship.up.gov.in' },
  { label: 'AKTU', href: 'https://aktu.ac.in' },
  { label: 'UPSSSC', href: 'https://upsssc.gov.in' },
];

function OfficialLinksStrip({ tokens }) {
  return (
    <section
      className="rounded-[5px] border p-4 sm:p-5"
      style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className="np-mono rounded-[3px] border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
            style={{ borderColor: tokens.danger, color: tokens.danger, backgroundColor: tokens.dangerWash }}
          >
            Index Tabs
          </span>
          <h3 className="np-serif text-[18px] font-medium" style={{ color: tokens.text }}>
            Official Exam &amp; Board Portals
          </h3>
        </div>
        <span className="np-mono text-[10.5px]" style={{ color: tokens.faint }}>
          Verified Govt. &amp; University Links
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {STRIP_PORTALS.map((p) => (
          <a
            key={p.label}
            href={p.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-[12.5px] font-medium transition-colors"
            style={{
              backgroundColor: tokens.bg,
              borderColor: tokens.borderStrong,
              color: tokens.text,
            }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tokens.danger }} />
            <span>{p.label}</span>
            <span className="text-[11px]" style={{ color: tokens.faint }}>
              ↗
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

function StudyChatbot({ onNavigate, tokens }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Namaste! Main NotesPYQ AI Sahayak hoon. Kisi bhi PYQ, GK trick, ya exam doubt ke baare mein poochein!',
    },
  ]);

  const sendPrompt = (text) => {
    const q = text.trim();
    if (!q) return;
    const lower = q.toLowerCase();
    let reply =
      'Aap Library mein jaakar subject-wise free Notes & PYQs download kar sakte hain, ya bina login kiye apna PDF donate kar sakte hain.';

    if (lower.includes('pet') || lower.includes('omr')) {
      reply =
        'UPSSSC PET ke liye roz 1 OMR Practice Set lagayein (100 Qs, -0.25 negative). GK, DI/Graphs aur Hindi par 65% weightage hota hai. Aap OMR Desk tab se turant practice shuru kar sakte hain!';
    } else if (lower.includes('article') || lower.includes('14') || lower.includes('32')) {
      reply =
        'Fundamental Rights Trick (Art 14–32): "E-F-E-R-C-C" — Equality (14–18), Freedom (19–22), Exploitation (23–24), Religion (25–28), Culture/Education (29–30), Constitutional Remedies (32).';
    } else if (lower.includes('math') || lower.includes('ssc')) {
      reply =
        'SSC Maths speed badhane ke liye: 1–30 squares, 1–20 cubes, aur percentage-to-fraction table yaad rakhein. Roz 1 timed CBT Mock lagayein aur unit-digit elimination use karein.';
    } else if (lower.includes('upload') || lower.includes('donate') || lower.includes('pdf')) {
      reply =
        'Koi bhi student bina login kiye "Upload PDF" par click karke apna Notes ya PYQ PDF (max 10 MB) donate kar sakta hai — yeh turant live ho jaata hai!';
    }

    setMessages((prev) => [...prev, { role: 'user', text: q }, { role: 'bot', text: reply }]);
    setInput('');
  };

  return (
    <div className="fixed bottom-20 right-4 z-40 md:bottom-5 md:right-5">
      {open && (
        <div
          className="mb-3 flex h-[430px] w-[320px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[6px] border"
          style={{
            backgroundColor: tokens.sheet,
            borderColor: tokens.borderStrong,
            borderLeft: `3px solid ${tokens.primary}`,
            boxShadow: tokens.shadow,
          }}
        >
          <div
            className="flex items-center justify-between px-4 py-3"
            style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
          >
            <div>
              <div className="text-[14px] font-semibold leading-tight">NotesPYQ AI Sahayak</div>
              <div className="text-[11px] opacity-85">24/7 Doubt Solver &amp; Exam Guide</div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI Sahayak"
              className="rounded-[3px] px-2 py-1 text-[14px] font-semibold hover:bg-black/15"
            >
              ✕
            </button>
          </div>

          <div
            className="flex-1 space-y-2.5 overflow-y-auto p-3.5 text-[12.5px]"
            style={{ backgroundColor: tokens.bg }}
          >
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[90%] rounded-[5px] border px-3 py-2 leading-relaxed ${
                  m.role === 'user' ? 'ml-auto' : 'mr-auto'
                }`}
                style={{
                  backgroundColor: m.role === 'user' ? tokens.primary : tokens.sheet,
                  borderColor: m.role === 'user' ? tokens.primary : tokens.border,
                  color: m.role === 'user' ? tokens.primaryText : tokens.text,
                }}
              >
                {m.text}
              </div>
            ))}
          </div>

          <div
            className="flex flex-wrap gap-1.5 border-t px-3 py-2"
            style={{ borderColor: tokens.border, backgroundColor: tokens.sheet }}
          >
            {[
              'UPSSSC PET ki taiyari kaise karein?',
              'Article 14 se 32 ki short trick',
              'SSC Maths speed tips',
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendPrompt(chip)}
                className="rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors"
                style={{
                  borderColor: tokens.primary,
                  backgroundColor: tokens.primaryWash,
                  color: tokens.primaryInk,
                }}
              >
                {chip}
              </button>
            ))}
            {onNavigate && (
              <button
                type="button"
                onClick={() => {
                  onNavigate('Upload');
                  setOpen(false);
                }}
                className="rounded-full border px-2.5 py-1 text-[11px] font-medium"
                style={{
                  borderColor: tokens.success,
                  backgroundColor: tokens.successWash,
                  color: tokens.success,
                }}
              >
                + Donate PDF
              </button>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="flex items-center gap-2 border-t p-2.5"
            style={{ borderColor: tokens.border, backgroundColor: tokens.sheet }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Apna doubt ya sawal likhein..."
              className="min-w-0 flex-1 rounded-[4px] border px-3 py-1.5 text-[12.5px] focus:outline-none"
              style={{
                backgroundColor: tokens.inputBg,
                borderColor: tokens.borderStrong,
                color: tokens.text,
              }}
            />
            <button
              type="submit"
              className="shrink-0 rounded-[4px] px-3 py-1.5 text-[12.5px] font-medium"
              style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
            >
              Send
            </button>
          </form>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-medium transition-transform active:scale-95"
          style={{
            backgroundColor: tokens.primary,
            color: tokens.primaryText,
            boxShadow: tokens.shadow,
          }}
        >
          <span>{open ? '✕ Close AI' : 'Ask AI Sahayak'}</span>
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 0. QUIET STATIONERY READING CONTROLS (3 Pen Inks + Paper / Lamp Mode)
// ============================================================================
function StationeryThemeMenu({ inkColor, themeMode, onChangeInk, onToggleMode, tokens }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div ref={menuRef} className="relative flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Choose pen ink color"
        title="Pen ink & reading mode"
        className="flex h-8 w-8 items-center justify-center rounded-[4px] border transition-colors"
        style={{
          borderColor: tokens.border,
          backgroundColor: tokens.sheet,
          color: tokens.muted,
        }}
      >
        <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: tokens.primary }} />
      </button>

      <button
        type="button"
        onClick={onToggleMode}
        aria-label={themeMode === 'dark' ? 'Switch to daylight paper mode' : 'Switch to warm lamp dark mode'}
        title={themeMode === 'dark' ? 'Paper mode (Light)' : 'Warm lamp mode (Dark)'}
        className="flex h-8 w-8 items-center justify-center rounded-[4px] border transition-colors"
        style={{
          borderColor: tokens.border,
          backgroundColor: tokens.sheet,
          color: tokens.muted,
        }}
      >
        {themeMode === 'dark' ? <SunIcon /> : <MoonIcon />}
      </button>

      {open && (
        <div
          className="absolute right-0 top-10 z-50 w-48 rounded-[5px] border p-2.5"
          style={{
            backgroundColor: tokens.sheet,
            borderColor: tokens.borderStrong,
            boxShadow: tokens.shadow,
          }}
        >
          <p className="np-mono mb-2 px-1 text-[10px] uppercase tracking-wider" style={{ color: tokens.faint }}>
            Ink accent
          </p>
          <div className="space-y-1">
            {INK_KEYS.map((key) => {
              const p = INK_PRESETS[key];
              const active = inkColor === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    onChangeInk(key);
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-[3px] px-2 py-1.5 text-left text-[12.5px] font-medium transition-colors"
                  style={{
                    backgroundColor: active ? tokens.stone : 'transparent',
                    color: tokens.text,
                  }}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: tokens.isDark ? p.darkPrimary : p.lightPrimary }}
                    />
                    <span>{p.label}</span>
                  </span>
                  {active && (
                    <span className="np-mono text-[10px] uppercase" style={{ color: tokens.primaryInk }}>
                      On
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="mt-2 border-t pt-2" style={{ borderColor: tokens.border }}>
            <button
              type="button"
              onClick={onToggleMode}
              className="flex w-full items-center justify-center gap-1.5 rounded-[3px] border px-2 py-1.5 text-[12px] font-medium"
              style={{
                borderColor: tokens.border,
                backgroundColor: tokens.stone,
                color: tokens.text,
              }}
            >
              {themeMode === 'dark' ? <SunIcon /> : <MoonIcon />}
              <span>{themeMode === 'dark' ? 'Paper (Light)' : 'Lamp (Dark)'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 1. QUIET ARCHIVAL PROMO STRIP
// ============================================================================
function PromoBannerCard({ item, compact = false, tokens }) {
  return (
    <div
      className={`rounded-[5px] border ${compact ? 'p-3.5 sm:p-4' : 'p-5'}`}
      style={{
        backgroundColor: tokens.stone,
        borderColor: tokens.border,
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="flex h-6 w-6 items-center justify-center rounded-[3px]"
            style={{ backgroundColor: tokens.text, color: tokens.bg }}
          >
            <NotebookMark />
          </span>
          <span className="np-serif text-[20px] font-semibold leading-none" style={{ color: tokens.text }}>
            Notes<em className="italic" style={{ color: tokens.danger }}>PYQ</em>
          </span>
          <span className="np-mono hidden text-[10px] uppercase tracking-wider sm:inline" style={{ color: tokens.faint }}>
            &middot; Student Archive
          </span>
        </div>
        <span className="np-mono text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.success }}>
          Free &amp; open
        </span>
      </div>

      {item && (
        <div
          className="mt-3 rounded-[4px] border px-3 py-2"
          style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
        >
          <p className="truncate text-[13px] font-medium" style={{ color: tokens.text }}>
            {item.title}
          </p>
          <p className="np-mono mt-0.5 text-[11px]" style={{ color: tokens.faint }}>
            {item.branch} &middot; {item.semester} Sem &middot; {item.doc_type} &middot; {item.year}
          </p>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between text-[11.5px]" style={{ color: tokens.muted }}>
        <span>Notes, PYQs, CBT mocks &amp; Virtual OMR</span>
        <span className="np-mono" style={{ color: tokens.primaryInk }}>
          notespyq.vercel.app
        </span>
      </div>
    </div>
  );
}

// ============================================================================
// 2. SHARE MATERIAL MODAL
// ============================================================================
function ShareMaterialModal({ item, onClose, onNotify, tokens }) {
  const [copied, setCopied] = useState(false);

  if (!item) return null;

  const baseUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://notespyq.vercel.app';
  const shareUrl = `${baseUrl}/?doc=${encodeURIComponent(item.id)}`;

  const promoMessage =
    `NotesPYQ — Student Archive (Free)\n\n` +
    `${item.title}\n` +
    `Branch: ${item.branch} | Sem: ${item.semester} | Type: ${item.doc_type}\n\n` +
    `Direct PDF link:\n${shareUrl}\n\n` +
    `Free Notes, PYQs, CBT Mock Tests & OMR: ${baseUrl}`;

  const handleCopy = async () => {
    const ok = await copyTextSafely(promoMessage);
    if (ok) {
      setCopied(true);
      if (onNotify) onNotify('Share link & message copied.');
      setTimeout(() => setCopied(false), 2200);
    } else if (onNotify) {
      onNotify('Could not copy automatically. Please select the URL above.', 'error');
    }
  };

  const handleWhatsAppShare = () => {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(promoMessage)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      style={{ backgroundColor: 'rgba(26, 25, 22, 0.5)', backdropFilter: 'blur(2px)' }}
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[6px] border p-5 sm:p-6"
        style={{
          backgroundColor: tokens.sheet,
          borderColor: tokens.borderStrong,
          boxShadow: tokens.shadow,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="mb-4 flex items-start justify-between gap-4 border-b pb-3"
          style={{ borderColor: tokens.border }}
        >
          <div>
            <h3 className="np-serif text-[21px] font-medium" style={{ color: tokens.text }}>
              Share document
            </h3>
            <p className="text-[12.5px]" style={{ color: tokens.muted }}>
              Send a direct link that opens straight to this PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[3px] border px-2.5 py-1 text-[12px] font-medium"
            style={{ borderColor: tokens.border, color: tokens.muted }}
          >
            Close
          </button>
        </div>

        <PromoBannerCard item={item} tokens={tokens} />

        <div className="mt-4">
          <label className="np-mono mb-1.5 block text-[10px] uppercase tracking-wider" style={{ color: tokens.faint }}>
            Shareable URL
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              onClick={(e) => e.target.select()}
              className="np-mono min-w-0 flex-1 rounded-[4px] border px-3 py-2 text-[12px] focus:outline-none"
              style={{
                backgroundColor: tokens.inputBg,
                borderColor: tokens.borderStrong,
                color: tokens.text,
              }}
            />
            <button
              type="button"
              onClick={handleCopy}
              className="shrink-0 rounded-[4px] px-3.5 py-2 text-[12.5px] font-medium transition-colors"
              style={{ backgroundColor: tokens.text, color: tokens.bg }}
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="min-h-[40px] rounded-[4px] border px-4 py-2 text-[13px] font-medium transition-colors"
            style={{
              backgroundColor: tokens.successSolid,
              borderColor: tokens.successSolid,
              color: '#FFFFFF',
            }}
          >
            Share on WhatsApp
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[40px] rounded-[4px] px-4 py-2 text-[13px] font-medium transition-colors"
            style={{
              backgroundColor: tokens.primary,
              color: tokens.primaryText,
            }}
          >
            Copy Share Message
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. PDF PREVIEW MODAL (Calm Archival Reader)
// ============================================================================
function PdfPreviewModal({ item, isSaved, onToggleSave, onClose, onShare, onNotify, tokens }) {
  const [downloading, setDownloading] = useState(false);

  if (!item) return null;

  const safeUrl = isSafeStorageUrl(item.file_url);
  const typeColor = getDocTypeInk(item.doc_type, tokens);

  const handleModalDownload = async () => {
    if (!safeUrl || downloading) return;
    setDownloading(true);
    try {
      await forceDownloadPdf(item.file_url, item.title, item.doc_type, item.year, onNotify);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6"
      style={{ backgroundColor: 'rgba(26, 25, 22, 0.52)', backdropFilter: 'blur(2px)' }}
      onClick={onClose}
    >
      <div
        className="flex h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[6px] border"
        style={{
          backgroundColor: tokens.sheet,
          borderColor: tokens.borderStrong,
          boxShadow: tokens.shadow,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3.5 sm:px-5"
          style={{ borderColor: tokens.border, backgroundColor: tokens.bg }}
        >
          <div className="min-w-0 flex-1 pr-2">
            <div className="np-mono np-tnum flex flex-wrap items-center gap-1.5 text-[10.5px]">
              <span className="font-semibold uppercase tracking-wider" style={{ color: typeColor }}>
                {item.doc_type}
              </span>
              <span style={{ color: tokens.borderStrong }}>&middot;</span>
              <span style={{ color: tokens.faint }}>
                {item.branch} &middot; {item.semester} Sem &middot; {item.year}
              </span>
            </div>
            <h3 className="np-serif mt-0.5 truncate text-[19px] font-medium sm:text-[21px]" style={{ color: tokens.text }}>
              {item.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-[4px] border px-3 py-1.5 text-[12.5px] font-medium"
            style={{
              backgroundColor: tokens.sheet,
              borderColor: tokens.borderStrong,
              color: tokens.muted,
            }}
          >
            Close
          </button>
        </div>

        <div className="relative flex-1 overflow-y-auto" style={{ backgroundColor: tokens.stone }}>
          {safeUrl ? (
            item.file_url.startsWith('blob:') ? (
              Array.isArray(item.sample_lines) && item.sample_lines.length > 0 ? (
                <div className="mx-auto max-w-2xl p-4 sm:p-8">
                  <div
                    className="space-y-4 rounded-[5px] border p-6 sm:p-8"
                    style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
                  >
                    <div className="border-b pb-3" style={{ borderColor: tokens.border }}>
                      <span className="np-mono text-[10px] uppercase tracking-wider" style={{ color: typeColor }}>
                        {item.doc_type} &middot; {item.branch} &middot; {item.semester} Sem &middot; {item.year}
                      </span>
                      <h4 className="np-serif mt-1 text-[22px] font-medium" style={{ color: tokens.text }}>
                        {item.title}
                      </h4>
                      <p className="mt-0.5 text-[12px]" style={{ color: tokens.faint }}>
                        Contributed by {item.uploader_name || 'Anonymous'} &middot; {item.file_size || 'PDF'}
                      </p>
                    </div>
                    <div className="space-y-2.5 text-[13.5px] leading-relaxed" style={{ color: tokens.text }}>
                      {item.sample_lines.map((line, idx) => (
                        <p key={idx} className="border-b pb-2" style={{ borderColor: tokens.border }}>
                          {line}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <object data={item.file_url} type="application/pdf" className="h-full w-full">
                  <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                    <p className="text-[13.5px] font-medium" style={{ color: tokens.text }}>
                      Uploaded PDF is ready for viewing.
                    </p>
                    <button
                      type="button"
                      onClick={handleModalDownload}
                      className="rounded-[4px] px-4 py-2 text-[13px] font-medium"
                      style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
                    >
                      Download PDF
                    </button>
                  </div>
                </object>
              )
            ) : (
              <iframe
                src={`https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(item.file_url)}`}
                title={item.title}
                className="h-full w-full border-0 bg-white"
              />
            )
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center text-[13.5px] font-medium" style={{ color: tokens.danger }}>
              Security warning: Blocked untrusted file URL.
            </div>
          )}
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 sm:px-5"
          style={{ borderColor: tokens.border, backgroundColor: tokens.sheet }}
        >
          <div className="flex items-center gap-2">
            {onToggleSave && (
              <button
                type="button"
                onClick={() => onToggleSave(item)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-[12.5px] font-medium transition-colors"
                style={{
                  borderColor: isSaved ? tokens.primary : tokens.borderStrong,
                  backgroundColor: isSaved ? tokens.primaryWash : tokens.sheet,
                  color: isSaved ? tokens.primaryInk : tokens.text,
                }}
              >
                <BookmarkIcon filled={isSaved} />
                <span>{isSaved ? 'Saved on desk' : 'Save for revision'}</span>
              </button>
            )}
            {onShare && (
              <button
                type="button"
                onClick={() => onShare(item)}
                className="min-h-[38px] rounded-[4px] border px-3 py-1.5 text-[12.5px] font-medium transition-colors"
                style={{
                  borderColor: tokens.borderStrong,
                  backgroundColor: tokens.sheet,
                  color: tokens.muted,
                }}
              >
                Copy link
              </button>
            )}
          </div>

          {safeUrl && (
            <button
              type="button"
              disabled={downloading}
              onClick={handleModalDownload}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[4px] px-4 py-1.5 text-[13px] font-medium transition-colors disabled:opacity-60"
              style={{
                backgroundColor: tokens.primary,
                color: tokens.primaryText,
              }}
            >
              <DownloadIcon />
              <span>{downloading ? 'Downloading...' : 'Download PDF'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. CONTRIBUTE / ZERO-LOGIN PDF DONATION PAGE
// ============================================================================
function UploadMaterialPage({ onUploadSuccess, onGoHome, onNotify, tokens }) {
  const [docType, setDocType] = useState('Notes');
  const [branch, setBranch] = useState('CSE');
  const [semester, setSemester] = useState('4th');
  const [subject, setSubject] = useState('');
  const [year, setYear] = useState('2026');
  const [uploaderName, setUploaderName] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [pdfFile, setPdfFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [captchaVerified, setCaptchaVerified] = useState(false);
  const [cooldownLeft, setCooldownLeft] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitError, setSubmitError] = useState('');
  const [uploadSuccessBanner, setUploadSuccessBanner] = useState(false);

  const fileInputRef = useRef(null);

  useEffect(() => {
    const updateCooldown = () => {
      try {
        const lastTs = Number(localStorage.getItem(COOLDOWN_STORAGE_KEY) || 0);
        if (!lastTs) {
          setCooldownLeft(0);
          return;
        }
        const elapsed = Math.floor((Date.now() - lastTs) / 1000);
        setCooldownLeft(Math.max(0, COOLDOWN_SECONDS - elapsed));
      } catch {
        setCooldownLeft(0);
      }
    };
    updateCooldown();
    const timer = setInterval(updateCooldown, 1000);
    return () => clearInterval(timer);
  }, []);

  const validateAndSetPdf = async (file) => {
    setFileError('');
    setUploadSuccessBanner(false);
    if (!file) return;

    const hasPdfExt = file.name.toLowerCase().endsWith('.pdf');
    const hasPdfMime = file.type === 'application/pdf' || file.type === '';

    if (!hasPdfExt || !hasPdfMime) {
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFileError('Invalid file format. Only genuine .pdf files are accepted.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFileError(`File is too large (${formatBytes(file.size)}). Maximum allowed size is 10 MB.`);
      return;
    }

    if (file.size < 100) {
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFileError('Selected PDF file appears empty or corrupted.');
      return;
    }

    try {
      const headerBuffer = await file.slice(0, 5).arrayBuffer();
      const headerSignature = new TextDecoder().decode(headerBuffer);
      if (headerSignature !== '%PDF-') {
        setPdfFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        setFileError('Security check failed: file does not start with a valid %PDF- header.');
        return;
      }
    } catch {
      setPdfFile(null);
      setFileError('Could not read PDF file. Please select it again.');
      return;
    }

    setPdfFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (isSubmitting) return;
    validateAndSetPdf(e.dataTransfer.files?.[0]);
  };

  const handleRemoveFile = () => {
    setPdfFile(null);
    setFileError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const cleanSubjectPreview = sanitizeText(subject, 120);
  const isFormValid =
    DOC_TYPES.includes(docType) &&
    BRANCHES.includes(branch) &&
    SEMESTERS.includes(semester) &&
    cleanSubjectPreview.length >= 2 &&
    YEARS.includes(year) &&
    pdfFile !== null &&
    !fileError &&
    captchaVerified &&
    cooldownLeft === 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setUploadSuccessBanner(false);

    if (honeypot.trim() !== '') return;
    if (!isFormValid || isSubmitting) return;

    setIsSubmitting(true);
    setUploadProgress(20);

    const progressTimer = setInterval(() => {
      setUploadProgress((prev) => (prev < 85 ? prev + 15 : prev));
    }, 200);

    try {
      const cleanSubject = sanitizeText(subject, 120);
      const cleanUploader = sanitizeText(uploaderName, 60) || 'Anonymous';
      const generatedTitle = `${cleanSubject} (${docType} · ${year})`;
      const uniquePath = `${docType.toLowerCase()}/${Date.now()}_${sanitizeFileName(pdfFile.name)}`;

      const { error: storageError } = await supabase.storage
        .from('study-pdfs')
        .upload(uniquePath, pdfFile, {
          contentType: 'application/pdf',
          cacheControl: '3600',
          upsert: false,
        });

      if (storageError) throw new Error(`Storage upload failed: ${storageError.message}`);

      setUploadProgress(90);

      const { data: publicUrlData } = supabase.storage
        .from('study-pdfs')
        .getPublicUrl(uniquePath);

      const publicUrl = publicUrlData?.publicUrl;
      if (!isSafeStorageUrl(publicUrl)) {
        await supabase.storage.from('study-pdfs').remove([uniquePath]);
        throw new Error('Security validation failed on generated file URL.');
      }

      const { error: dbError } = await supabase.from('materials').insert([
        {
          title: generatedTitle,
          doc_type: docType,
          branch,
          semester,
          subject: cleanSubject,
          year: parseInt(year, 10),
          uploader_name: cleanUploader,
          file_url: publicUrl,
          file_path: uniquePath,
          file_size: formatBytes(pdfFile.size),
          status: 'APPROVED',
        },
      ]);

      if (dbError) {
        await supabase.storage.from('study-pdfs').remove([uniquePath]);
        throw new Error(`Database error: ${dbError.message}`);
      }

      clearInterval(progressTimer);
      setUploadProgress(100);

      try {
        localStorage.setItem(COOLDOWN_STORAGE_KEY, String(Date.now()));
      } catch {
        // Ignore storage restrictions
      }
      setCooldownLeft(COOLDOWN_SECONDS);

      setSubject('');
      setUploaderName('');
      setPdfFile(null);
      setCaptchaVerified(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setUploadSuccessBanner(true);

      if (onNotify) onNotify(`Published “${generatedTitle}” to the live library.`);
      if (onUploadSuccess) onUploadSuccess();
    } catch (err) {
      clearInterval(progressTimer);
      setSubmitError(err?.message || 'Failed to upload PDF. Please check your connection.');
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setUploadProgress(0), 600);
    }
  };

  const inputStyle = {
    backgroundColor: tokens.bg,
    borderColor: tokens.borderStrong,
    color: tokens.text,
  };

  const previewTitle = `${cleanSubjectPreview || 'Operating Systems'} (${docType} · ${year || '2026'})`;
  const previewAuthor = sanitizeText(uploaderName, 60) || 'Anonymous';

  return (
    <div className="np-view-enter space-y-6">
      <div className="space-y-1 border-b pb-4" style={{ borderColor: tokens.text }}>
        <p className="np-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: tokens.success }}>
          Zero-login community archive
        </p>
        <h1 className="np-serif text-[30px] font-medium leading-tight sm:text-[34px]" style={{ color: tokens.text }}>
          Donate study material (No login needed)
        </h1>
        <p className="text-[14px]" style={{ color: tokens.muted }}>
          Share clean notes or PYQ PDFs without creating an account. Verified documents publish directly to the live student archive.
        </p>
      </div>

      {uploadSuccessBanner && (
        <div
          className="flex flex-col items-start justify-between gap-3 rounded-[5px] border p-4 sm:flex-row sm:items-center"
          style={{
            backgroundColor: tokens.successWash,
            borderColor: tokens.success,
          }}
        >
          <div>
            <p className="text-[13.5px] font-semibold" style={{ color: tokens.success }}>
              Uploaded &amp; live now
            </p>
            <p className="mt-0.5 text-[12.5px]" style={{ color: tokens.muted }}>
              Your PDF is immediately searchable for classmates across the portal.
            </p>
          </div>
          {onGoHome && (
            <button
              type="button"
              onClick={onGoHome}
              className="shrink-0 rounded-[4px] px-4 py-2 text-[12.5px] font-medium"
              style={{ backgroundColor: tokens.text, color: tokens.bg }}
            >
              View in archive →
            </button>
          )}
        </div>
      )}

      {submitError && (
        <div
          className="rounded-[5px] border p-4 text-[13px] font-medium"
          style={{
            backgroundColor: tokens.dangerWash,
            borderColor: tokens.danger,
            color: tokens.danger,
          }}
        >
          {submitError}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5 rounded-[5px] border p-5 sm:p-6 lg:col-span-7"
          style={{
            backgroundColor: tokens.sheet,
            borderColor: tokens.border,
          }}
        >
          <div className="hidden" aria-hidden="true">
            <label htmlFor="website_url">Website URL</label>
            <input
              id="website_url"
              name="website_url"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <span className="np-mono block text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
              1. Document type
            </span>
            <div
              className="grid grid-cols-3 rounded-[4px] border p-0.5"
              style={{ borderColor: tokens.borderStrong, backgroundColor: tokens.bg }}
            >
              {DOC_TYPES.map((type) => {
                const active = docType === type;
                return (
                  <label
                    key={type}
                    className={`flex cursor-pointer items-center justify-center rounded-[3px] py-2 text-[13px] font-medium transition-colors ${
                      isSubmitting ? 'pointer-events-none opacity-60' : ''
                    }`}
                    style={{
                      backgroundColor: active ? tokens.sheet : 'transparent',
                      color: active ? tokens.text : tokens.muted,
                      border: active ? `1px solid ${tokens.border}` : '1px solid transparent',
                    }}
                  >
                    <input
                      type="radio"
                      name="docType"
                      value={type}
                      checked={active}
                      disabled={isSubmitting}
                      onChange={() => setDocType(type)}
                      className="sr-only"
                    />
                    <span>{type}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="up-branch" className="np-mono block text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
                2. Branch / stream
              </label>
              <select
                id="up-branch"
                required
                disabled={isSubmitting}
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full rounded-[4px] border px-3 py-2.5 text-[13.5px] focus:outline-none disabled:opacity-60"
                style={inputStyle}
              >
                {BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="up-semester" className="np-mono block text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
                3. Semester
              </label>
              <select
                id="up-semester"
                required
                disabled={isSubmitting}
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full rounded-[4px] border px-3 py-2.5 text-[13.5px] focus:outline-none disabled:opacity-60"
                style={inputStyle}
              >
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>
                    {s} Semester
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="up-subject" className="np-mono block text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
                4. Subject or title
              </label>
              <input
                id="up-subject"
                type="text"
                maxLength={120}
                required
                disabled={isSubmitting}
                placeholder="e.g., Operating Systems Unit 1–5"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-[4px] border px-3 py-2.5 text-[13.5px] focus:outline-none disabled:opacity-60"
                style={inputStyle}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="up-year" className="np-mono block text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
                5. Year
              </label>
              <select
                id="up-year"
                required
                disabled={isSubmitting}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full rounded-[4px] border px-3 py-2.5 text-[13.5px] focus:outline-none disabled:opacity-60"
                style={inputStyle}
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="up-uploader" className="np-mono block text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
              6. Credit name <span className="normal-case opacity-75">(optional — leave blank for Anonymous)</span>
            </label>
            <input
              id="up-uploader"
              type="text"
              maxLength={60}
              disabled={isSubmitting}
              placeholder="e.g., Ananya Verma"
              value={uploaderName}
              onChange={(e) => setUploaderName(e.target.value)}
              className="w-full rounded-[4px] border px-3 py-2.5 text-[13.5px] focus:outline-none disabled:opacity-60"
              style={inputStyle}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="np-mono font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
                7. Attach PDF
              </span>
              <span className="np-mono" style={{ color: tokens.primaryInk }}>
                Max 10 MB &middot; %PDF verified
              </span>
            </div>

            {!pdfFile ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!isSubmitting) setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => !isSubmitting && fileInputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-[5px] border border-dashed px-4 py-7 text-center transition-colors ${
                  isSubmitting ? 'pointer-events-none opacity-60' : ''
                }`}
                style={{
                  borderColor: isDragging ? tokens.primary : tokens.borderStrong,
                  backgroundColor: isDragging ? tokens.primaryWash : tokens.bg,
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={isSubmitting}
                  onChange={(e) => validateAndSetPdf(e.target.files?.[0])}
                  className="hidden"
                />
                <span className="mb-1.5" style={{ color: tokens.muted }}>
                  <UploadIcon />
                </span>
                <span className="text-[13px] font-medium" style={{ color: tokens.text }}>
                  Select or drop a PDF from your device
                </span>
                <span className="mt-0.5 text-[11.5px]" style={{ color: tokens.faint }}>
                  Genuine PDF signature checked before upload
                </span>
              </div>
            ) : (
              <div
                className="flex items-center justify-between gap-3 rounded-[5px] border p-3.5"
                style={{ borderColor: tokens.borderStrong, backgroundColor: tokens.bg }}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="np-mono flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] text-[10.5px] font-semibold text-white"
                    style={{ backgroundColor: tokens.dangerSolid }}
                  >
                    PDF
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium" style={{ color: tokens.text }}>
                      {pdfFile.name}
                    </p>
                    <p className="np-mono np-tnum text-[11px]" style={{ color: tokens.success }}>
                      {formatBytes(pdfFile.size)} &middot; Valid %PDF header
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleRemoveFile}
                  className="shrink-0 rounded-[4px] border px-2.5 py-1 text-[12px] font-medium"
                  style={{
                    borderColor: tokens.danger,
                    color: tokens.danger,
                    backgroundColor: tokens.sheet,
                  }}
                >
                  Remove
                </button>
              </div>
            )}

            {fileError && (
              <p
                className="rounded-[4px] border px-3 py-2 text-[12px] font-medium"
                style={{
                  borderColor: tokens.danger,
                  backgroundColor: tokens.dangerWash,
                  color: tokens.danger,
                }}
              >
                {fileError}
              </p>
            )}
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-[12.5px]" style={{ color: tokens.muted }}>
            <input
              type="checkbox"
              checked={captchaVerified}
              disabled={isSubmitting}
              onChange={() => !isSubmitting && setCaptchaVerified((prev) => !prev)}
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ accentColor: tokens.primary }}
            />
            <span>I confirm this PDF is clear, relevant to the syllabus, and free from spam or ads.</span>
          </label>

          {isSubmitting && (
            <div className="space-y-1.5 rounded-[4px] border p-3" style={{ borderColor: tokens.border, backgroundColor: tokens.bg }}>
              <div className="np-mono np-tnum flex justify-between text-[11.5px]" style={{ color: tokens.primaryInk }}>
                <span>Publishing to archive...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: tokens.stone }}>
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%`, backgroundColor: tokens.primary }}
                />
              </div>
            </div>
          )}

          {cooldownLeft > 0 && (
            <div
              className="rounded-[4px] border px-3.5 py-2.5 text-[12.5px] font-medium"
              style={{
                borderColor: tokens.amber,
                backgroundColor: tokens.amberWash,
                color: tokens.amber,
              }}
            >
              Anti-spam cooldown active. Please wait {cooldownLeft}s before uploading again.
            </div>
          )}

          <button
            type="submit"
            disabled={!isFormValid || isSubmitting}
            className="min-h-[42px] w-full rounded-[4px] px-6 py-2.5 text-[13.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
            style={{
              backgroundColor: tokens.primary,
              color: tokens.primaryText,
            }}
          >
            {isSubmitting ? 'Publishing...' : 'Publish to live archive'}
          </button>
        </form>

        <aside className="space-y-5 lg:col-span-5">
          <div
            className="space-y-3 rounded-[5px] border p-5"
            style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
          >
            <p className="np-mono text-[10.5px] uppercase tracking-wider" style={{ color: tokens.faint }}>
              Live listing preview
            </p>
            <div className="flex items-start justify-between gap-3 border-t pt-3" style={{ borderColor: tokens.border }}>
              <div className="min-w-0 space-y-1">
                <span
                  className="np-mono inline-block text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: getDocTypeInk(docType, tokens) }}
                >
                  {docType}
                </span>
                <h3 className="np-serif truncate text-[18px] font-medium leading-snug" style={{ color: tokens.text }}>
                  {previewTitle}
                </h3>
                <p className="np-mono np-tnum text-[12px]" style={{ color: tokens.muted }}>
                  {branch} &middot; {semester} Sem &middot; {year}
                </p>
                <p className="text-[12px]" style={{ color: tokens.faint }}>
                  Filed by {previewAuthor}
                </p>
              </div>
              <span className="np-mono mt-1 shrink-0 text-[11px]" style={{ color: tokens.faint }}>
                {pdfFile ? formatBytes(pdfFile.size) : 'PDF'}
              </span>
            </div>
          </div>

          <div
            className="space-y-2.5 rounded-[5px] border p-5 text-[13px]"
            style={{
              backgroundColor: tokens.stone,
              borderColor: tokens.border,
              color: tokens.muted,
            }}
          >
            <h3 className="np-serif text-[17px] font-medium" style={{ color: tokens.text }}>
              Quality checklist
            </h3>
            <ul className="space-y-1.5 leading-relaxed">
              <li>&bull; Keep scanned pages upright, bright, and neatly cropped.</li>
              <li>&bull; Write the full subject name instead of abbreviations like &ldquo;OS3&rdquo;.</li>
              <li>&bull; Combine multi-unit notes into a single PDF under 10 MB.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

// ============================================================================
// 5. ADMIN MODERATION DESK (Inline Two-Step Remove + Mock Test Publisher)
// ============================================================================
function AdminDashboardSection({
  session,
  idleSecondsLeft,
  onForceLogout,
  onMaterialsChanged,
  onNotify,
  tokens,
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState(0);
  const [lockoutLeft, setLockoutLeft] = useState(0);

  const [adminSubTab, setAdminSubTab] = useState('PDFS');
  const [allMaterials, setAllMaterials] = useState([]);
  const [loadingTable, setLoadingTable] = useState(false);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [modError, setModError] = useState('');
  const [previewItem, setPreviewItem] = useState(null);

  const [mockTestsList, setMockTestsList] = useState([]);
  const [mockApiError, setMockApiError] = useState('');
  const [mtCode, setMtCode] = useState('SSC CGL');
  const [mtTitle, setMtTitle] = useState('');
  const [mtMode, setMtMode] = useState('CBT');
  const [mtTotalQs, setMtTotalQs] = useState(100);
  const [mtDuration, setMtDuration] = useState(60);
  const [mtPosMarks, setMtPosMarks] = useState(2);
  const [mtNegMarks, setMtNegMarks] = useState(0.5);
  const [mtStatusMsg, setMtStatusMsg] = useState('');
  const [mtStatusType, setMtStatusType] = useState('info');

  const [selectedTestId, setSelectedTestId] = useState('');
  const [qSection, setQSection] = useState('General Awareness');
  const [qText, setQText] = useState('');
  const [qA, setQA] = useState('');
  const [qB, setQB] = useState('');
  const [qC, setQC] = useState('');
  const [qD, setQD] = useState('');
  const [qCorrect, setQCorrect] = useState('A');
  const [qExp, setQExp] = useState('');

  useEffect(() => {
    if (!lockoutUntil) {
      setLockoutLeft(0);
      return undefined;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((lockoutUntil - Date.now()) / 1000));
      setLockoutLeft(rem);
      if (rem === 0) {
        setLockoutUntil(0);
        setFailedAttempts(0);
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [lockoutUntil]);

  const fetchAdminMaterials = useCallback(async () => {
    if (!session) return;
    setLoadingTable(true);
    setModError('');
    try {
      const { data, error } = await supabase
        .from('materials')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) setModError(error.message);
      else if (data) setAllMaterials(data);
    } catch (err) {
      setModError(err?.message || 'Could not load materials.');
    }
    setLoadingTable(false);
  }, [session]);

  const loadAllMockTests = useCallback(async () => {
    setMockApiError('');
    try {
      const { data, error } = await supabase
        .from('mock_tests')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        setMockApiError(`Could not load tests: ${error.message}`);
        return;
      }
      if (Array.isArray(data)) {
        setMockTestsList(data);
        if (data.length > 0) {
          setSelectedTestId((prev) => prev || data[0].id);
        }
      }
    } catch (err) {
      setMockApiError(`Could not load tests: ${err?.message || 'Unexpected error'}`);
    }
  }, []);

  useEffect(() => {
    if (session) {
      fetchAdminMaterials();
      loadAllMockTests();
    } else {
      setAllMaterials([]);
      setMockTestsList([]);
      setMockApiError('');
      setConfirmDeleteId(null);
      setModError('');
      setPreviewItem(null);
    }
  }, [session, fetchAdminMaterials, loadAllMockTests]);

  useEffect(() => {
    if (session && adminSubTab === 'MOCKS') {
      loadAllMockTests();
    }
  }, [session, adminSubTab, loadAllMockTests]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    if (lockoutLeft > 0) return;

    setAuthError('');
    const trimmedEmail = email.trim().toLowerCase();

    if (ALLOWED_ADMIN_EMAIL && trimmedEmail !== ALLOWED_ADMIN_EMAIL) {
      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);
      if (nextFails >= MAX_LOGIN_ATTEMPTS) {
        setLockoutUntil(Date.now() + LOGIN_LOCKOUT_SEC * 1000);
      }
      setAuthError('Access denied: this email is not on the authorized admin list.');
      return;
    }

    setAuthLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        const nextFails = failedAttempts + 1;
        setFailedAttempts(nextFails);
        if (nextFails >= MAX_LOGIN_ATTEMPTS) {
          setLockoutUntil(Date.now() + LOGIN_LOCKOUT_SEC * 1000);
          setAuthError(`Too many failed attempts. Login locked for ${LOGIN_LOCKOUT_SEC}s.`);
        } else {
          setAuthError(`${error.message} (${MAX_LOGIN_ATTEMPTS - nextFails} attempts remaining)`);
        }
      } else if (
        ALLOWED_ADMIN_EMAIL &&
        data?.user?.email?.toLowerCase() !== ALLOWED_ADMIN_EMAIL
      ) {
        await onForceLogout();
        setAuthError('Unauthorized email detected. Session terminated.');
      } else {
        setFailedAttempts(0);
        setPassword('');
      }
    } catch (err) {
      setAuthError(err?.message || 'Unable to verify credentials.');
    }
    setAuthLoading(false);
  };

  const handleConfirmDelete = async (item) => {
    if (!session) return;
    setModError('');
    setActionLoadingId(item.id);
    try {
      if (item.file_path) {
        await supabase.storage.from('study-pdfs').remove([item.file_path]);
      }
      const { error } = await supabase.from('materials').delete().eq('id', item.id);
      if (error) {
        setModError(`Delete failed: ${error.message}`);
        if (onNotify) onNotify(`Delete failed: ${error.message}`, 'error');
      } else {
        setConfirmDeleteId(null);
        await fetchAdminMaterials();
        if (onMaterialsChanged) onMaterialsChanged();
        if (onNotify) onNotify(`Removed “${item.title}” from archive.`);
      }
    } catch (err) {
      setModError(`Delete failed: ${err?.message || 'Unexpected error'}`);
    }
    setActionLoadingId(null);
  };

  const handleCreateMockTest = async (e) => {
    e.preventDefault();
    setMtStatusMsg('');
    if (!mtTitle.trim()) return;
    try {
      const { data, error } = await supabase
        .from('mock_tests')
        .insert([
          {
            exam_code: sanitizeText(mtCode, 20),
            title: sanitizeText(mtTitle, 120),
            mode: mtMode,
            total_questions: Number(mtTotalQs) || 100,
            duration_minutes: Number(mtDuration) || 60,
            positive_marks: Number(mtPosMarks) || 1,
            negative_marks: Number(mtNegMarks) || 0.25,
            negative_rule_label: `-${mtNegMarks} per wrong`,
            is_active: true,
            questions: [],
          },
        ])
        .select()
        .single();

      if (error) {
        setMtStatusType('error');
        setMtStatusMsg(`Error: ${error.message}`);
      } else {
        setMtTitle('');
        setMtStatusType('success');
        setMtStatusMsg(`Created “${data.title}”. Add questions below.`);
        await loadAllMockTests();
        setSelectedTestId(data.id);
      }
    } catch (err) {
      setMtStatusType('error');
      setMtStatusMsg(`Error: ${err?.message || 'Could not create mock test.'}`);
    }
  };

  const handleAddMockQuestion = async (e) => {
    e.preventDefault();
    setMtStatusMsg('');
    if (!selectedTestId || !qText.trim() || !qA.trim() || !qB.trim() || !qC.trim() || !qD.trim()) {
      setMtStatusType('error');
      setMtStatusMsg('Select a mock test and complete the question plus all four options.');
      return;
    }

    try {
      const result = supabase.addQuestionToMock(selectedTestId, {
        section: sanitizeText(qSection, 60) || 'General',
        en: {
          question: sanitizeText(qText, 800),
          options: [
            { id: 'A', text: sanitizeText(qA, 300) },
            { id: 'B', text: sanitizeText(qB, 300) },
            { id: 'C', text: sanitizeText(qC, 300) },
            { id: 'D', text: sanitizeText(qD, 300) },
          ],
          solution: sanitizeText(qExp, 500),
        },
        correctOptionId: qCorrect,
      });

      if (result.error) {
        setMtStatusType('error');
        setMtStatusMsg(`Error: ${result.error}`);
        return;
      }

      setQText('');
