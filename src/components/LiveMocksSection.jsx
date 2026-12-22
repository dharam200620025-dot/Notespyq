import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';

const KATEX_CSS_ID = 'notespyq-katex-css';
const KATEX_JS_ID = 'notespyq-katex-js';
const KATEX_VERSION = '0.16.11';

// Default Midnight Blue glass tokens (used if rendered standalone without tokens prop)
const FALLBACK_DARK_TOKENS = {
  key: 'navy',
  label: 'Midnight Blue',
  isDark: true,
  mode: 'dark',
  primary: '#2563EB',
  primaryHover: '#1D4ED8',
  primaryText: '#FFFFFF',
  accent: '#FACC15',
  accentHover: '#EAB308',
  accentText: '#0F172A',
  bg: '#060E24',
  bgGradient:
    'radial-gradient(circle at 12% 10%, rgba(37, 99, 235, 0.34) 0%, transparent 42%), radial-gradient(circle at 88% 12%, rgba(250, 204, 21, 0.14) 0%, transparent 38%), linear-gradient(160deg, #0E1F4D 0%, #060E24 58%, #040814 100%)',
  surface: 'rgba(15, 29, 68, 0.80)',
  surfaceSolid: '#0F1D44',
  surfaceSubtle: 'rgba(255, 255, 255, 0.06)',
  inputBg: 'rgba(6, 14, 36, 0.72)',
  navBg: 'rgba(10, 20, 48, 0.82)',
  border: 'rgba(148, 163, 184, 0.24)',
  text: '#F8FAFC',
  muted: '#CBD5E1',
  subtleText: '#94A3B8',
  shadow: '0 12px 32px rgba(2, 6, 23, 0.42)',
};

function resolveThemeTokens(propTokens) {
  if (propTokens && typeof propTokens === 'object' && propTokens.primary) {
    return { ...FALLBACK_DARK_TOKENS, ...propTokens };
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const cs = window.getComputedStyle(document.documentElement);
    const readVar = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;
    const mode = readVar('--np-mode', 'dark');
    const isDark = mode !== 'light';
    return {
      ...FALLBACK_DARK_TOKENS,
      mode,
      isDark,
      bg: readVar('--np-bg', FALLBACK_DARK_TOKENS.bg),
      bgGradient: readVar('--np-bg-gradient', FALLBACK_DARK_TOKENS.bgGradient),
      surface: readVar('--np-surface-glass', isDark ? FALLBACK_DARK_TOKENS.surface : 'rgba(255,255,255,0.96)'),
      surfaceSolid: readVar('--np-surface', isDark ? FALLBACK_DARK_TOKENS.surfaceSolid : '#FFFFFF'),
      surfaceSubtle: readVar('--np-surface-subtle', isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9'),
      inputBg: readVar('--np-input-bg', isDark ? FALLBACK_DARK_TOKENS.inputBg : '#FFFFFF'),
      navBg: readVar('--np-nav-bg', isDark ? FALLBACK_DARK_TOKENS.navBg : 'rgba(255,255,255,0.92)'),
      border: readVar('--np-border', isDark ? FALLBACK_DARK_TOKENS.border : '#CBD5E1'),
      text: readVar('--np-text', isDark ? '#F8FAFC' : '#0F172A'),
      muted: readVar('--np-muted', isDark ? '#CBD5E1' : '#475569'),
      subtleText: readVar('--np-subtle-text', isDark ? '#94A3B8' : '#64748B'),
      primary: readVar('--np-primary', FALLBACK_DARK_TOKENS.primary),
      primaryHover: readVar('--np-primary-hover', FALLBACK_DARK_TOKENS.primaryHover),
      primaryText: readVar('--np-primary-text', '#FFFFFF'),
      accent: readVar('--np-accent', FALLBACK_DARK_TOKENS.accent),
      accentText: readVar('--np-accent-text', '#0F172A'),
      shadow: readVar('--np-shadow', FALLBACK_DARK_TOKENS.shadow),
    };
  }

  return FALLBACK_DARK_TOKENS;
}

// Lightweight inline SVG icons (zero extra packages needed)
function CapLogoIcon({ color = '#FACC15', size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 3L2 8.5L12 14L22 8.5L12 3Z" fill={color} />
      <path
        d="M6 11.2V16C6 16 8.5 18.5 12 18.5C15.5 18.5 18 16 18 16V11.2L12 14.5L6 11.2Z"
        fill={color}
        fillOpacity="0.82"
      />
      <path d="M21 9.5V15.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <circle cx="21" cy="16.5" r="1.3" fill={color} />
    </svg>
  );
}

function ClockIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15.5 14" />
    </svg>
  );
}

function DownloadIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function RefreshIcon({ spinning = false }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={spinning ? 'animate-spin' : ''}
      aria-hidden="true"
    >
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <polyline points="21 3 21 9 15 9" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function loadKatexAssets(onReady) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.katex) {
    onReady();
    return;
  }

  if (!document.getElementById(KATEX_CSS_ID)) {
    const link = document.createElement('link');
    link.id = KATEX_CSS_ID;
    link.rel = 'stylesheet';
    link.href = `https://cdn.jsdelivr.net/npm/katex@${KATEX_VERSION}/dist/katex.min.css`;
    link.crossOrigin = 'anonymous';
    document.head.appendChild(link);
  }

  const existingScript = document.getElementById(KATEX_JS_ID);
  if (existingScript) {
    existingScript.addEventListener('load', onReady, { once: true });
    return;
  }

  const script = document.createElement('script');
  script.id = KATEX_JS_ID;
  script.src = `https://cdn.jsdelivr.net/npm/katex@${KATEX_VERSION}/dist/katex.min.js`;
  script.defer = true;
  script.crossOrigin = 'anonymous';
  script.onload = onReady;
  document.head.appendChild(script);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeFilename(name) {
  return (
    String(name || 'notespyq_mock')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60) || 'notespyq_mock'
  );
}

function triggerBlobDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Delay revoke slightly so Android Chrome finishes initiating the download
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

function renderRichTextForHtml(text) {
  const raw = String(text ?? '');
  if (!raw) return '';

  const hasKatex = typeof window !== 'undefined' && Boolean(window.katex);
  if (!raw.includes('$') || !hasKatex) {
    return escapeHtml(raw).replace(/\n/g, '<br/>');
  }

  const parts = raw.split(/(\$\$[\s\S]+?\$\$|\$[^$]+\$)/g);
  return parts
    .map((part) => {
      if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
        try {
          return window.katex.renderToString(part.slice(2, -2).trim(), {
            throwOnError: false,
            trust: false,
            displayMode: true,
          });
        } catch (_) {
          return escapeHtml(part);
        }
      }
      if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
        try {
          return window.katex.renderToString(part.slice(1, -1).trim(), {
            throwOnError: false,
            trust: false,
            displayMode: false,
          });
        } catch (_) {
          return escapeHtml(part);
        }
      }
      return escapeHtml(part).replace(/\n/g, '<br/>');
    })
    .join('');
}

function buildScorecardHtml({
  test,
  studentName,
  lang,
  resultSummary,
  unlockedQuestions,
  answers,
  accuracyPct,
  mode = 'SCORECARD',
  autoPrint = false,
}) {
  const isPaperOnly = mode === 'PAPER';
  const title = escapeHtml(test?.title || 'Mock Test');
  const docTitle = `${safeFilename(test?.title || 'notespyq_mock')}_${
    isPaperOnly ? 'paper' : 'scorecard'
  }`;
  const examCode = escapeHtml(test?.exam_code || test?.exam_name || 'EXAM');
  const candidate = escapeHtml(studentName || 'Aspirant');
  const dateStr = escapeHtml(new Date().toLocaleString('en-IN'));
  const pos = Number(test?.positive_marks) || 1;
  const neg = Number(test?.negative_marks) || 0;
  const duration = Number(test?.duration_minutes) || '';
  const score = escapeHtml(resultSummary?.score ?? 0);
  const maxScore = escapeHtml(resultSummary?.maxScore ?? 0);
  const correct = escapeHtml(resultSummary?.correct ?? 0);
  const wrong = escapeHtml(resultSummary?.wrong ?? 0);
  const unattempted = escapeHtml(resultSummary?.unattempted ?? 0);
  const acc = escapeHtml(accuracyPct ?? 0);

  const list = Array.isArray(unlockedQuestions) ? unlockedQuestions : [];

  const itemsHtml = list
    .map((q, idx) => {
      const key = q.id || `q_${idx + 1}`;
      const chosen = answers?.[key] || null;
      const outcome = !chosen
        ? 'UNATTEMPTED'
        : chosen === q.correctOptionId
        ? 'CORRECT'
        : 'WRONG';

      const loc = lang === 'hi' && q.hi?.question ? q.hi : q.en || {};
      const opts =
        Array.isArray(loc.options) && loc.options.length === 4
          ? loc.options
          : q.en?.options || [];
      const solutionText = loc.solution || q.en?.solution || '';

      const badgeClass =
        outcome === 'CORRECT'
          ? 'badge-correct'
          : outcome === 'WRONG'
          ? 'badge-wrong'
          : 'badge-skip';

      const optionsHtml = opts
        .map((opt) => {
          const isCorrectOpt = !isPaperOnly && opt.id === q.correctOptionId;
          const isUserWrong = !isPaperOnly && chosen === opt.id && opt.id !== q.correctOptionId;
          const cls = isCorrectOpt
            ? 'opt opt-correct'
            : isUserWrong
            ? 'opt opt-wrong'
            : 'opt';
          return `<div class="${cls}"><strong>(${escapeHtml(
            opt.id
          )})</strong> ${renderRichTextForHtml(opt.text)}</div>`;
        })
        .join('');

      const solutionHtml =
        !isPaperOnly && solutionText
          ? `<div class="solution"><strong>Solution:</strong> ${renderRichTextForHtml(
              solutionText
            )}</div>`
          : '';

      if (isPaperOnly) {
        return `
          <div class="q-card">
            <div class="q-head">
              <span class="q-meta">Q.${idx + 1} &bull; ${escapeHtml(q.section || 'General')}</span>
            </div>
            <div class="q-text">${renderRichTextForHtml(loc.question || q.en?.question || '')}</div>
            <div class="opt-grid">${optionsHtml}</div>
          </div>
        `;
      }

      return `
        <div class="q-card">
          <div class="q-head">
            <span class="q-meta">Q.${idx + 1} &bull; ${escapeHtml(q.section || 'General')}</span>
            <span class="badge ${badgeClass}">${outcome}</span>
          </div>
          <div class="q-text">${renderRichTextForHtml(loc.question || q.en?.question || '')}</div>
          <div class="opt-grid">${optionsHtml}</div>
          <div class="q-foot">
            <span><strong>Your Answer:</strong> ${chosen ? escapeHtml(chosen) : 'Not Attempted'}</span>
            <span><strong>Correct Answer:</strong> ${escapeHtml(q.correctOptionId || '-')}</span>
          </div>
          ${solutionHtml}
        </div>
      `;
    })
    .join('');

  const answerKeyHtml = isPaperOnly
    ? `
      <div class="page-break">
        <h2 class="ak-heading">Answer Key &amp; Solutions</h2>
        <div class="ak-grid">
          ${list
            .map(
              (q, idx) =>
                `<div class="ak-cell">Q.${idx + 1}: <strong>${escapeHtml(
                  q.correctOptionId || '-'
                )}</strong></div>`
            )
            .join('')}
        </div>
        ${list
          .map((q, idx) => {
            const loc = lang === 'hi' && q.hi?.solution ? q.hi : q.en || {};
            const sol = loc.solution || q.en?.solution || '';
            if (!sol) return '';
            return `<div class="solution"><strong>Q.${idx + 1} (${escapeHtml(
              q.correctOptionId || '-'
            )}):</strong> ${renderRichTextForHtml(sol)}</div>`;
          })
          .join('')}
      </div>
    `
    : '';

  const summaryHtml = isPaperOnly
    ? ''
    : `
      <div class="summary-grid">
        <div class="sum-box sum-blue">
          <div class="sum-lbl">Score</div>
          <div class="sum-val">${score} / ${maxScore}</div>
        </div>
        <div class="sum-box sum-green">
          <div class="sum-lbl">Correct</div>
          <div class="sum-val">${correct}</div>
        </div>
        <div class="sum-box sum-red">
          <div class="sum-lbl">Wrong</div>
          <div class="sum-val">${wrong}</div>
        </div>
        <div class="sum-box sum-gray">
          <div class="sum-lbl">Skipped</div>
          <div class="sum-val">${unattempted}</div>
        </div>
        <div class="sum-box sum-amber">
          <div class="sum-lbl">Accuracy</div>
          <div class="sum-val">${acc}%</div>
        </div>
      </div>
    `;

  const closeScript = '<' + '/script>';
  const printScript = autoPrint
    ? `<script>
        (function () {
          var printed = false;
          function runPrint() {
            if (printed) return;
            printed = true;
            try {
              window.focus();
              window.print();
            } catch (e) {}
          }
          window.addEventListener('load', function () {
            var fallbackTimer = setTimeout(runPrint, 900);
            if (document.fonts && document.fonts.ready) {
              document.fonts.ready.then(function () {
                clearTimeout(fallbackTimer);
                setTimeout(runPrint, 200);
              }).catch(function () {
                clearTimeout(fallbackTimer);
                runPrint();
              });
            }
          });
        })();
      ${closeScript}`
    : '';

  // Clean white print layout saves printer ink while matching Notespyq brand identity
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(docTitle)}</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@${KATEX_VERSION}/dist/katex.min.css" crossorigin="anonymous" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;600;700;800&family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Noto Sans", "Noto Sans Devanagari", system-ui, Arial, sans-serif;
      color: #0F172A;
      background: #FFFFFF;
      margin: 0;
      padding: 16px;
      line-height: 1.45;
      font-size: 12px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      background: #0F1D44;
      color: #FFFFFF;
      padding: 10px 14px;
      border-radius: 10px;
      margin-bottom: 14px;
    }
    .toolbar-btn {
      background: #FACC15;
      color: #0F172A;
      border: 0;
      border-radius: 8px;
      padding: 6px 12px;
      font-weight: 800;
      font-size: 12px;
      cursor: pointer;
    }
    .toolbar-btn-alt {
      background: #334155;
      color: #FFFFFF;
      margin-left: 6px;
    }
    .header {
      border: 1.5px solid #1E3A8A;
      background: linear-gradient(135deg, #EFF6FF 0%, #FFFFFF 65%, #FEFCE8 100%);
      border-radius: 12px;
      padding: 14px 16px;
      margin-bottom: 14px;
    }
    .brand-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 7px;
      font-size: 20px;
      font-weight: 800;
      color: #0F172A;
    }
    .brand-accent { color: #2563EB; }
    .exam-pill {
      border: 1px solid #BFDBFE;
      background: #EFF6FF;
      color: #1D4ED8;
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
    }
    .title {
      font-size: 16px;
      font-weight: 800;
      color: #0F172A;
      margin: 7px 0 4px;
    }
    .meta {
      font-size: 11px;
      font-weight: 600;
      color: #475569;
    }
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 8px;
      margin-bottom: 14px;
    }
    .sum-box {
      border: 1px solid #CBD5E1;
      border-radius: 10px;
      padding: 8px;
      text-align: center;
    }
    .sum-lbl { font-size: 10px; font-weight: 800; text-transform: uppercase; }
    .sum-val { font-size: 15px; font-weight: 800; margin-top: 2px; }
    .sum-blue { background: #EFF6FF; border-color: #93C5FD; color: #1D4ED8; }
    .sum-green { background: #ECFDF5; border-color: #6EE7B7; color: #047857; }
    .sum-red { background: #FEF2F2; border-color: #FCA5A5; color: #B91C1C; }
    .sum-gray { background: #F1F5F9; border-color: #CBD5E1; color: #334155; }
    .sum-amber { background: #FFFBEB; border-color: #FCD34D; color: #92400E; }
    .q-card {
      border: 1px solid #CBD5E1;
      border-radius: 10px;
      padding: 10px 12px;
      margin-bottom: 10px;
      background: #FFFFFF;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .q-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 5px;
      gap: 8px;
    }
    .q-meta { font-size: 11px; font-weight: 800; color: #1D4ED8; }
    .badge {
      font-size: 9.5px;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 999px;
      text-transform: uppercase;
    }
    .badge-correct { background: #DCFCE7; color: #15803D; }
    .badge-wrong { background: #FEE2E2; color: #B91C1C; }
    .badge-skip { background: #E2E8F0; color: #334155; }
    .q-text { font-size: 12.5px; font-weight: 600; margin-bottom: 8px; }
    .opt-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .opt {
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 5px 8px;
      font-size: 11.5px;
      background: #F8FAFC;
    }
    .opt-correct {
      border: 1.5px solid #16A34A;
      background: #DCFCE7;
      color: #14532D;
      font-weight: 700;
    }
    .opt-wrong {
      border: 1.5px solid #DC2626;
      background: #FEE2E2;
      color: #7F1D1D;
      font-weight: 700;
    }
    .q-foot {
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 7px;
      font-size: 10.5px;
      color: #475569;
    }
    .solution {
      margin-top: 7px;
      border: 1px solid #FCD34D;
      background: #FFFBEB;
      border-radius: 8px;
      padding: 6px 8px;
      font-size: 11px;
      color: #78350F;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .page-break { page-break-before: always; break-before: page; }
    .ak-heading {
      font-size: 15px;
      font-weight: 800;
      border-bottom: 2px solid #0F172A;
      padding-bottom: 4px;
      margin: 0 0 10px;
    }
    .ak-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 6px;
      margin-bottom: 12px;
    }
    .ak-cell {
      border: 1px solid #CBD5E1;
      background: #F8FAFC;
      padding: 4px 6px;
      text-align: center;
      font-size: 11px;
      border-radius: 6px;
    }
    .footer {
      margin-top: 16px;
      text-align: center;
      font-size: 10px;
      font-weight: 700;
      color: #64748B;
    }
    @media (max-width: 560px) {
      .opt-grid { grid-template-columns: 1fr; }
      .summary-grid { grid-template-columns: repeat(2, 1fr); }
    }
    @media print {
      body { padding: 0; }
      .no-print { display: none !important; }
      .opt-grid { grid-template-columns: 1fr 1fr !important; }
      .summary-grid { grid-template-columns: repeat(5, 1fr) !important; }
    }
  </style>
</head>
<body>
  <div class="toolbar no-print">
    <span><strong>Notespyq PDF Ready</strong> &bull; Choose "Save as PDF" in the print dialog.</span>
    <div>
      <button type="button" class="toolbar-btn" onclick="window.print()">Save as PDF / Print</button>
      <button type="button" class="toolbar-btn toolbar-btn-alt" onclick="window.close()">Close</button>
    </div>
  </div>

  <div class="header">
    <div class="brand-row">
      <div class="brand">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3L2 8.5L12 14L22 8.5L12 3Z" fill="#2563EB" />
          <path d="M6 11.2V16C6 16 8.5 18.5 12 18.5C15.5 18.5 18 16 18 16V11.2L12 14.5L6 11.2Z" fill="#FACC15" />
        </svg>
        <span>Notes<span class="brand-accent">pyq</span></span>
      </div>
      <div class="exam-pill">${examCode} &bull; ${isPaperOnly ? 'PRACTICE PAPER' : 'SCORECARD & SOLUTIONS'}</div>
    </div>
    <div class="title">${title}</div>
    <div class="meta">
      Candidate: ${candidate} &bull; Date: ${dateStr} &bull; Total Qs: ${list.length}${
        duration ? ` &bull; Duration: ${escapeHtml(duration)} mins` : ''
      } &bull; Marking: +${escapeHtml(pos)} / -${escapeHtml(neg)}
    </div>
  </div>

  ${summaryHtml}
  ${itemsHtml}
  ${answerKeyHtml}

  <div class="footer">notespyq.vercel.app &bull; Free Notes, PYQs, Live CBT Mocks &amp; Virtual OMR</div>
  ${printScript}
</body>
</html>`;
}

function openMockPdfWindow({ html, title }) {
  try {
    const printWin = window.open('', '_blank', 'width=960,height=720');
    if (printWin) {
      printWin.document.open();
      printWin.document.write(html);
      printWin.document.close();
      try {
        printWin.document.title = title;
      } catch (_) {}
      return 'WINDOW';
    }
  } catch (_) {
    // Fall through to hidden iframe fallback
  }

  try {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(iframe);
    iframe.onload = () => {
      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } finally {
          setTimeout(() => iframe.remove(), 3000);
        }
      }, 450);
    };
    iframe.srcdoc = html;
    return 'IFRAME';
  } catch (_) {
    return 'BLOCKED';
  }
}

function MathText({ text, katexReady, className = '' }) {
  const rendered = useMemo(() => {
    const safeText = String(text ?? '');
    if (!safeText) return null;
    if (!safeText.includes('$') || !katexReady || typeof window === 'undefined' || !window.katex) {
      return safeText;
    }

    const parts = safeText.split(/(\$\$[\s\S]+?\$\$|\$[^$]+\$)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
        const expr = part.slice(2, -2).trim();
        try {
          const html = window.katex.renderToString(expr, {
            throwOnError: false,
            trust: false,
            displayMode: true,
          });
          return (
            <span
              key={idx}
              className="my-1.5 block overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        } catch (_) {
          return <span key={idx}>{part}</span>;
        }
      }

      if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
        const expr = part.slice(1, -1).trim();
        try {
          const html = window.katex.renderToString(expr, {
            throwOnError: false,
            trust: false,
            displayMode: false,
          });
          return (
            <span
              key={idx}
              className="mx-0.5 inline-block align-middle"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        } catch (_) {
          return <span key={idx}>{part}</span>;
        }
      }

      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  }, [text, katexReady]);

  return <span className={`whitespace-pre-line ${className}`}>{rendered}</span>;
}

// Circular Progress Ring for Test Results (matching dashboard mockup)
function ScoreProgressRing({ rawPct, tokens }) {
  const clamped = Math.max(0, Math.min(100, Number(rawPct) || 0));
  const size = 132;
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;
  const gradId = `np-score-ring-${tokens.key || 'navy'}`;

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="55%" stopColor={tokens.primary} />
            <stop offset="100%" stopColor={tokens.accent} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={tokens.isDark ? 'rgba(255,255,255,0.10)' : '#E2E8F0'}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-2xl font-black" style={{ color: tokens.text }}>
          {Math.round(Number(rawPct) || 0)}%
        </span>
        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: tokens.muted }}>
          Your Score
        </span>
      </div>
    </div>
  );
}

async function safeParseJson(response) {
  const rawText = await response.text();
  try {
    return JSON.parse(rawText);
  } catch (_) {
    if (response.status === 404) {
      throw new Error('Mock Engine API (/api/mock-engine) was not found (404).');
    }
    throw new Error(`Unexpected server response (HTTP ${response.status}).`);
  }
}

function formatTimer(totalSeconds) {
  const sec = Math.max(0, Number(totalSeconds) || 0);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

function isOmrMode(mode) {
  return String(mode || 'CBT').toUpperCase().includes('OMR');
}

export default function LiveMocksSection({ initialMode = 'ALL', onStartLiveTest, tokens: propTokens }) {
  const tokens = useMemo(() => resolveThemeTokens(propTokens), [propTokens]);

  // Catalog state
  const [liveTests, setLiveTests] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState('');
  const [modeFilter, setModeFilter] = useState(initialMode); // 'ALL' | 'CBT' | 'OMR'
  const [examFilter, setExamFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [studentName, setStudentName] = useState('Aspirant');
  const [startingTestId, setStartingTestId] = useState(null);
  const [startError, setStartError] = useState('');

  // KaTeX readiness
  const [katexReady, setKatexReady] = useState(false);

  // Active player state
  const [playerOpen, setPlayerOpen] = useState(false);
  const [playerView, setPlayerView] = useState('TEST'); // 'TEST' | 'RESULT'
  const [activeTest, setActiveTest] = useState(null);
  const [attemptId, setAttemptId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [lang, setLang] = useState('en'); // 'en' | 'hi'
  const [answers, setAnswers] = useState({});
  const [statuses, setStatuses] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [saveLabel, setSaveLabel] = useState('');
  const [showMobilePalette, setShowMobilePalette] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [playerError, setPlayerError] = useState('');

  // Result state
  const [resultSummary, setResultSummary] = useState(null);
  const [unlockedQuestions, setUnlockedQuestions] = useState([]);
  const [reviewFilter, setReviewFilter] = useState('ALL'); // 'ALL' | 'CORRECT' | 'WRONG' | 'UNATTEMPTED'
  const [downloadNotice, setDownloadNotice] = useState('');

  // Refs for timer & auto-save closures
  const answersRef = useRef({});
  const statusesRef = useRef({});
  const secondsLeftRef = useRef(0);
  const attemptIdRef = useRef(null);
  const activeTestRef = useRef(null);
  const timerRef = useRef(null);
  const hasAutoSubmittedRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    statusesRef.current = statuses;
  }, [statuses]);

  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
  }, [secondsLeft]);

  useEffect(() => {
    attemptIdRef.current = attemptId;
  }, [attemptId]);

  useEffect(() => {
    activeTestRef.current = activeTest;
  }, [activeTest]);

  useEffect(() => {
    loadKatexAssets(() => setKatexReady(true));
  }, []);

  useEffect(() => {
    if (!playerOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [playerOpen]);

  const fetchLiveTests = useCallback(async () => {
    setLoadingList(true);
    setListError('');
    try {
      const res = await fetch('/api/mock-engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'list-tests' }),
      });
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(data?.error || 'Could not load live mock tests.');
      }
      const activeOnly = (Array.isArray(data?.tests) ? data.tests : []).filter(
        (t) => t.is_active !== false
      );
      setLiveTests(activeOnly);
    } catch (err) {
      setListError(err.message || 'Failed to connect to live mock tests server.');
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    fetchLiveTests();
  }, [fetchLiveTests]);

  const modeCounts = useMemo(() => {
    const omr = liveTests.filter((t) => isOmrMode(t.mode)).length;
    const cbt = liveTests.length - omr;
    return { all: liveTests.length, cbt, omr };
  }, [liveTests]);

  const testsInMode = useMemo(() => {
    if (modeFilter === 'ALL') return liveTests;
    if (modeFilter === 'OMR') return liveTests.filter((t) => isOmrMode(t.mode));
    return liveTests.filter((t) => !isOmrMode(t.mode));
  }, [liveTests, modeFilter]);

  const examFilterChips = useMemo(() => {
    const map = {};
    testsInMode.forEach((t) => {
      const code = String(t.exam_code || t.exam_name || 'GENERAL').trim();
      map[code] = (map[code] || 0) + 1;
    });
    return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
  }, [testsInMode]);

  useEffect(() => {
    if (examFilter !== 'ALL' && !examFilterChips.some(([code]) => code === examFilter)) {
      setExamFilter('ALL');
    }
  }, [examFilter, examFilterChips]);

  const filteredTests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return testsInMode.filter((t) => {
      const code = String(t.exam_code || t.exam_name || 'GENERAL').trim();
      if (examFilter !== 'ALL' && code !== examFilter) return false;
      if (!q) return true;
      return (
        String(t.title || '').toLowerCase().includes(q) ||
        code.toLowerCase().includes(q)
      );
    });
  }, [testsInMode, examFilter, searchQuery]);

  const saveAttemptProgress = useCallback(async (overrideAnswers, overrideStatuses) => {
    const currentAttempt = attemptIdRef.current;
    if (!currentAttempt) return;
    try {
      const res = await fetch('/api/mock-engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save',
          attemptId: currentAttempt,
          answers: overrideAnswers || answersRef.current,
          statuses: overrideStatuses || statusesRef.current,
          timeLeft: secondsLeftRef.current,
        }),
      });
      if (res.ok) {
        setSaveLabel('Auto-saved');
        setTimeout(() => setSaveLabel(''), 2000);
      }
    } catch (_) {
      // Silent retry on next interval so flaky networks never interrupt students
    }
  }, []);

  const submitCurrentAttempt = useCallback(async () => {
    const currentTest = activeTestRef.current;
    if (!currentTest) return;
    setShowSubmitConfirm(false);
    setSubmitting(true);
    setPlayerError('');
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    try {
      const res = await fetch('/api/mock-engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit',
          attemptId: attemptIdRef.current,
          testId: currentTest.id,
          answers: answersRef.current,
        }),
      });
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to submit mock test.');
      }
      setResultSummary(data.result || null);
      setUnlockedQuestions(Array.isArray(data.unlockedQuestions) ? data.unlockedQuestions : []);
      setReviewFilter('ALL');
      setDownloadNotice('');
      setPlayerView('RESULT');
    } catch (err) {
      setPlayerError(
        err.message || 'Submission failed. Your answers are preserved—please try again.'
      );
      hasAutoSubmittedRef.current = false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  useEffect(() => {
    if (!playerOpen || playerView !== 'TEST') {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return undefined;
    }

    timerRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (!hasAutoSubmittedRef.current) {
            hasAutoSubmittedRef.current = true;
            setTimeout(() => {
              submitCurrentAttempt();
            }, 0);
          }
          return 0;
        }
        const next = prev - 1;
        if (next % 15 === 0) {
          saveAttemptProgress();
        }
        return next;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [playerOpen, playerView, saveAttemptProgress, submitCurrentAttempt]);

  const handleStartTest = async (testRow) => {
    setStartError('');
    setStartingTestId(testRow.id);
    try {
      const res = await fetch('/api/mock-engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'start',
          testId: testRow.id,
          studentName: studentName.trim() || 'Aspirant',
        }),
      });
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(data?.error || 'Could not start this mock test.');
      }

      if (typeof onStartLiveTest === 'function') {
        onStartLiveTest(data);
        return;
      }

      const loadedQuestions = Array.isArray(data.questions) ? data.questions : [];
      if (loadedQuestions.length === 0) {
        throw new Error('This mock test does not contain any questions yet.');
      }

      const firstKey = loadedQuestions[0].id || 'q_1';
      const initialStatuses = { [firstKey]: 'not_answered' };
      const durationSec = Math.max(60, (Number(data.test?.duration_minutes) || 60) * 60);

      hasAutoSubmittedRef.current = false;
      setActiveTest(data.test || testRow);
      setAttemptId(data.attemptId || null);
      setQuestions(loadedQuestions);
      setCurrentIdx(0);
      setLang('en');
      setAnswers({});
      setStatuses(initialStatuses);
      setSecondsLeft(durationSec);
      setSaveLabel('');
      setDownloadNotice('');
      setPlayerError('');
      setResultSummary(null);
      setUnlockedQuestions([]);
      setShowMobilePalette(false);
      setShowSubmitConfirm(false);
      setShowExitConfirm(false);
      setPlayerView('TEST');
      setPlayerOpen(true);
    } catch (err) {
      setStartError(err.message || 'Unable to launch mock test.');
    } finally {
      setStartingTestId(null);
    }
  };

  const sections = useMemo(() => {
    const list = [];
    const indexByName = {};
    questions.forEach((q, idx) => {
      const name = String(q.section || 'General').trim();
      if (!(name in indexByName)) {
        indexByName[name] = { name, firstIndex: idx, count: 1 };
        list.push(indexByName[name]);
      } else {
        indexByName[name].count += 1;
      }
    });
    return list;
  }, [questions]);

  const currentQuestion = questions[currentIdx] || null;
  const currentQKey = currentQuestion ? currentQuestion.id || `q_${currentIdx + 1}` : '';

  const localizedCurrent = useMemo(() => {
    if (!currentQuestion) return { question: '', options: [] };
    const preferred = lang === 'hi' ? currentQuestion.hi : currentQuestion.en;
    const fallback = currentQuestion.en || { question: '', options: [] };
    return {
      question: preferred?.question || fallback.question || '',
      options:
        Array.isArray(preferred?.options) && preferred.options.length === 4
          ? preferred.options
          : fallback.options || [],
    };
  }, [currentQuestion, lang]);

  const hasHindiTranslation = useMemo(() => {
    return questions.some(
      (q) => q.hi?.question && q.en?.question && q.hi.question.trim() !== q.en.question.trim()
    );
  }, [questions]);

  const markVisited = useCallback(
    (idx, nextStatusesBase) => {
      const target = questions[idx];
      if (!target) return nextStatusesBase;
      const key = target.id || `q_${idx + 1}`;
      if (!nextStatusesBase[key]) {
        return { ...nextStatusesBase, [key]: 'not_answered' };
      }
      return nextStatusesBase;
    },
    [questions]
  );

  const jumpToQuestion = (idx) => {
    if (idx < 0 || idx >= questions.length) return;
    setStatuses((prev) => markVisited(idx, prev));
    setCurrentIdx(idx);
    setShowMobilePalette(false);
  };

  const handleSelectOption = (optionId) => {
    if (!currentQKey) return;
    setAnswers((prev) => ({ ...prev, [currentQKey]: optionId }));
  };

  const handleClearResponse = () => {
    if (!currentQKey) return;
    const nextAnswers = { ...answers };
    delete nextAnswers[currentQKey];
    const nextStatuses = { ...statuses, [currentQKey]: 'not_answered' };
    setAnswers(nextAnswers);
    setStatuses(nextStatuses);
    saveAttemptProgress(nextAnswers, nextStatuses);
  };

  const handleSaveAndNext = () => {
    if (!currentQKey) return;
    const hasAns = Boolean(answers[currentQKey]);
    let nextStatuses = {
      ...statuses,
      [currentQKey]: hasAns ? 'answered' : 'not_answered',
    };
    const nextIdx = currentIdx < questions.length - 1 ? currentIdx + 1 : currentIdx;
    nextStatuses = markVisited(nextIdx, nextStatuses);
    setStatuses(nextStatuses);
    setCurrentIdx(nextIdx);
    saveAttemptProgress(answers, nextStatuses);
  };

  const handleMarkReviewAndNext = () => {
    if (!currentQKey) return;
    const hasAns = Boolean(answers[currentQKey]);
    let nextStatuses = {
      ...statuses,
      [currentQKey]: hasAns ? 'answered_review' : 'review',
    };
    const nextIdx = currentIdx < questions.length - 1 ? currentIdx + 1 : currentIdx;
    nextStatuses = markVisited(nextIdx, nextStatuses);
    setStatuses(nextStatuses);
    setCurrentIdx(nextIdx);
    saveAttemptProgress(answers, nextStatuses);
  };

  const paletteCounts = useMemo(() => {
    let answered = 0;
    let notAnswered = 0;
    let review = 0;
    let answeredReview = 0;
    let notVisited = 0;

    questions.forEach((q, idx) => {
      const key = q.id || `q_${idx + 1}`;
      const st = statuses[key];
      if (st === 'answered') answered += 1;
      else if (st === 'answered_review') answeredReview += 1;
      else if (st === 'review') review += 1;
      else if (st === 'not_answered') notAnswered += 1;
      else notVisited += 1;
    });

    return { answered, notAnswered, review, answeredReview, notVisited };
  }, [questions, statuses]);

  const handleClosePlayer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setShowExitConfirm(false);
    setShowSubmitConfirm(false);
    setPlayerOpen(false);
  };

  const filteredReviewItems = useMemo(() => {
    return unlockedQuestions
      .map((q, idx) => {
        const key = q.id || `q_${idx + 1}`;
        const chosen = answers[key] || null;
        const outcome = !chosen
          ? 'UNATTEMPTED'
          : chosen === q.correctOptionId
          ? 'CORRECT'
          : 'WRONG';
        return { q, idx, key, chosen, outcome };
      })
      .filter((item) => reviewFilter === 'ALL' || item.outcome === reviewFilter);
  }, [unlockedQuestions, answers, reviewFilter]);

  const accuracyPct = useMemo(() => {
    if (!resultSummary) return 0;
    const attempted = (resultSummary.correct || 0) + (resultSummary.wrong || 0);
    if (attempted === 0) return 0;
    return Math.round(((resultSummary.correct || 0) / attempted) * 100);
  }, [resultSummary]);

  const scorePct = useMemo(() => {
    if (!resultSummary) return 0;
    const maxS = Number(resultSummary.maxScore) || 0;
    if (maxS <= 0) return 0;
    return Math.round(((Number(resultSummary.score) || 0) / maxS) * 100);
  }, [resultSummary]);

  const performanceBanner = useMemo(() => {
    if (scorePct >= 80) {
      return {
        label: 'Excellent Performance',
        bg: 'rgba(16, 185, 129, 0.16)',
        border: 'rgba(16, 185, 129, 0.45)',
        color: tokens.isDark ? '#6EE7B7' : '#047857',
      };
    }
    if (scorePct >= 60) {
      return {
        label: 'Strong Attempt — Keep Pushing',
        bg: `${tokens.primary}24`,
        border: tokens.primary,
        color: tokens.isDark ? '#93C5FD' : '#1D4ED8',
      };
    }
    if (scorePct >= 40) {
      return {
        label: 'Good Progress — Review Missed Topics',
        bg: 'rgba(245, 158, 11, 0.16)',
        border: 'rgba(245, 158, 11, 0.45)',
        color: tokens.isDark ? '#FDE68A' : '#B45309',
      };
    }
    return {
      label: 'Keep Practising — Check Solutions Below',
      bg: 'rgba(239, 68, 68, 0.14)',
      border: 'rgba(239, 68, 68, 0.42)',
      color: tokens.isDark ? '#FCA5A5' : '#B91C1C',
    };
  }, [scorePct, tokens]);

  // Dynamic subject-wise breakdown computed from real evaluated questions
  const subjectBreakdown = useMemo(() => {
    const map = {};
    unlockedQuestions.forEach((q, idx) => {
      const name = String(q.section || 'General').trim();
      const key = q.id || `q_${idx + 1}`;
      const chosen = answers[key] || null;
      if (!map[name]) {
        map[name] = { name, total: 0, correct: 0, wrong: 0, skipped: 0 };
      }
      map[name].total += 1;
      if (!chosen) map[name].skipped += 1;
      else if (chosen === q.correctOptionId) map[name].correct += 1;
      else map[name].wrong += 1;
    });
    return Object.values(map).map((s) => ({
      ...s,
      pct: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
    }));
  }, [unlockedQuestions, answers]);

  const handleDownloadPdf = (mode = 'SCORECARD') => {
    if (!activeTest || unlockedQuestions.length === 0) return;
    const html = buildScorecardHtml({
      test: activeTest,
      studentName: studentName.trim() || 'Aspirant',
      lang,
      resultSummary,
      unlockedQuestions,
      answers,
      accuracyPct,
      mode,
      autoPrint: true,
    });
    const suffix = mode === 'PAPER' ? 'paper' : 'scorecard';
    const docTitle = `${safeFilename(activeTest.title)}_${suffix}`;
    const result = openMockPdfWindow({ html, title: docTitle });

    if (result === 'WINDOW') {
      setDownloadNotice(
        mode === 'PAPER'
          ? 'Practice Paper PDF dialog opened — choose "Save as PDF".'
          : 'Scorecard PDF dialog opened — choose "Save as PDF".'
      );
    } else if (result === 'IFRAME') {
      setDownloadNotice('Print dialog opened — choose "Save as PDF" to save the file.');
    } else {
      const filename = `${docTitle}.html`;
      triggerBlobDownload(html, filename, 'text/html;charset=utf-8');
      setDownloadNotice(
        `Popup blocked — downloaded "${filename}". Open it and tap "Save as PDF / Print".`
      );
    }
    setTimeout(() => setDownloadNotice(''), 6000);
  };

  const handleDownloadScorecardHtml = () => {
    if (!activeTest || unlockedQuestions.length === 0) return;
    const html = buildScorecardHtml({
      test: activeTest,
      studentName: studentName.trim() || 'Aspirant',
      lang,
      resultSummary,
      unlockedQuestions,
      answers,
      accuracyPct,
      mode: 'SCORECARD',
      autoPrint: false,
    });
    const filename = `${safeFilename(activeTest.title)}_scorecard.html`;
    triggerBlobDownload(html, filename, 'text/html;charset=utf-8');
    setDownloadNotice(
      `Downloaded "${filename}". Open it in any browser and tap "Save as PDF / Print".`
    );
    setTimeout(() => setDownloadNotice(''), 4000);
  };

  const handleDownloadSolvedJson = () => {
    if (!activeTest || unlockedQuestions.length === 0) return;
    const filename = `${safeFilename(activeTest.title)}_questions.json`;
    const jsonContent = JSON.stringify(unlockedQuestions, null, 2);
    triggerBlobDownload(jsonContent, filename, 'application/json;charset=utf-8');
    setDownloadNotice(
      `Downloaded "${filename}" (${unlockedQuestions.length} questions with solutions).`
    );
    setTimeout(() => setDownloadNotice(''), 4000);
  };

  // Circular palette button style matching mockup (green answered, gold review, red unattempted)
  const getPaletteCircleStyle = (st, isCurrent) => {
    const baseRing = isCurrent ? `0 0 0 2px ${tokens.surfaceSolid}, 0 0 0 4px ${tokens.accent}` : 'none';
    if (st === 'answered') {
      return {
        backgroundColor: '#10B981',
        color: '#052E16',
        borderColor: '#34D399',
        boxShadow: baseRing,
      };
    }
    if (st === 'answered_review') {
      return {
        backgroundColor: '#7C3AED',
        color: '#FFFFFF',
        borderColor: '#10B981',
        boxShadow: isCurrent ? baseRing : '0 0 0 2px #10B981',
      };
    }
    if (st === 'review') {
      return {
        backgroundColor: '#FACC15',
        color: '#0F172A',
        borderColor: '#FDE047',
        boxShadow: baseRing,
      };
    }
    if (st === 'not_answered') {
      return {
        backgroundColor: '#EF4444',
        color: '#FFFFFF',
        borderColor: '#F87171',
        boxShadow: baseRing,
      };
    }
    return {
      backgroundColor: tokens.isDark ? 'rgba(226, 232, 240, 0.14)' : '#E2E8F0',
      color: tokens.isDark ? '#E2E8F0' : '#334155',
      borderColor: tokens.border,
      boxShadow: baseRing,
    };
  };

  const inputStyle = {
    backgroundColor: tokens.inputBg,
    borderColor: tokens.border,
    color: tokens.text,
  };

  return (
    <div className="space-y-4">
      {/* Live Uploaded Mock Tests Glass Card */}
      <div
        className="rounded-2xl border p-4 backdrop-blur-xl sm:p-6"
        style={{
          backgroundColor: tokens.surface,
          borderColor: tokens.border,
          boxShadow: tokens.shadow,
        }}
      >
        <div
          className="mb-5 flex flex-wrap items-start justify-between gap-4 border-b pb-4"
          style={{ borderColor: tokens.border }}
        >
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span
                className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
                style={{
                  backgroundColor: 'rgba(16, 185, 129, 0.16)',
                  color: tokens.isDark ? '#6EE7B7' : '#047857',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                }}
              >
                Live Published Tests
              </span>
              <span
                className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
                style={{
                  backgroundColor: `${tokens.primary}26`,
                  color: tokens.accent,
                  border: `1px solid ${tokens.border}`,
                }}
              >
                Full Question Banks
              </span>
            </div>
            <h3 className="text-lg font-extrabold tracking-tight sm:text-xl" style={{ color: tokens.text }}>
              Uploaded CBT &amp; OMR Mock Tests{' '}
              <span className="text-sm font-bold" style={{ color: tokens.accent }}>
                ({liveTests.length})
              </span>
            </h3>
            <p className="mt-1 text-xs" style={{ color: tokens.muted }}>
              Attempt tests published from Admin Desk with instant scoring, subject breakdown, solutions, and PDF export.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Candidate Name"
              aria-label="Student name"
              className="w-40 rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
              style={inputStyle}
            />
            <button
              type="button"
              onClick={fetchLiveTests}
              disabled={loadingList}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition hover:opacity-90 disabled:opacity-60"
              style={{
                backgroundColor: tokens.surfaceSubtle,
                borderColor: tokens.border,
                color: tokens.text,
              }}
            >
              <RefreshIcon spinning={loadingList} />
              <span>{loadingList ? 'Refreshing...' : 'Refresh List'}</span>
            </button>
          </div>
        </div>

        {/* Filters Row: Mode Pills + Exam Chips + Search */}
        <div className="mb-5 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: `All Live (${modeCounts.all})` },
              { id: 'CBT', label: `CBT (${modeCounts.cbt})` },
              { id: 'OMR', label: `OMR (${modeCounts.omr})` },
            ].map((tab) => {
              const active = modeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModeFilter(tab.id)}
                  className="rounded-full border px-3.5 py-1.5 text-xs font-bold transition hover:opacity-90"
                  style={{
                    backgroundColor: active ? tokens.primary : tokens.surfaceSubtle,
                    borderColor: active ? tokens.accent : tokens.border,
                    color: active ? tokens.primaryText : tokens.muted,
                  }}
                >
                  {tab.label}
                </button>
              );
            })}

            {examFilterChips.length > 0 && (
              <>
                <span className="mx-1 opacity-30" style={{ color: tokens.text }}>
                  |
                </span>
                <button
                  type="button"
                  onClick={() => setExamFilter('ALL')}
                  className="rounded-full border px-3 py-1 text-[11px] font-bold transition"
                  style={{
                    backgroundColor: examFilter === 'ALL' ? tokens.accent : tokens.surfaceSubtle,
                    borderColor: examFilter === 'ALL' ? tokens.accent : tokens.border,
                    color: examFilter === 'ALL' ? tokens.accentText : tokens.text,
                  }}
                >
                  All Exams
                </button>
                {examFilterChips.map(([code, count]) => {
                  const active = examFilter === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setExamFilter(code)}
                      className="rounded-full border px-3 py-1 text-[11px] font-bold transition"
                      style={{
                        backgroundColor: active ? tokens.accent : tokens.surfaceSubtle,
                        borderColor: active ? tokens.accent : tokens.border,
                        color: active ? tokens.accentText : tokens.text,
                      }}
                    >
                      {code} ({count})
                    </button>
                  );
                })}
              </>
            )}
          </div>

          <div
            className="flex items-center gap-2 rounded-xl border px-3 py-2"
            style={inputStyle}
          >
            <span style={{ color: tokens.subtleText }}>
              <SearchIcon />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search uploaded mock tests by exam or title..."
              className="w-full bg-transparent text-xs font-semibold focus:outline-none"
              style={{ color: tokens.text }}
            />
          </div>
        </div>

        {/* Error Messages */}
        {(listError || startError) && (
          <div className="mb-4 rounded-xl border border-red-500/45 bg-red-500/15 p-3.5 text-xs font-bold text-red-400">
            {startError || listError}
          </div>
        )}

        {/* Loading / Empty / Tests Grid */}
        {loadingList ? (
          <div
            className="rounded-2xl border border-dashed p-8 text-center text-xs font-bold"
            style={{
              backgroundColor: tokens.inputBg,
              borderColor: tokens.border,
              color: tokens.accent,
            }}
          >
            Loading published mock tests...
          </div>
        ) : filteredTests.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed p-8 text-center"
            style={{
              backgroundColor: tokens.inputBg,
              borderColor: tokens.border,
            }}
          >
            <p className="text-sm font-extrabold" style={{ color: tokens.text }}>
              No published mock tests found for the selected filter.
            </p>
            <p className="mt-1 text-xs" style={{ color: tokens.muted }}>
              Publish a test from Admin Desk using a .JSON file, then tap Refresh List.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTests.map((t) => {
              const omr = isOmrMode(t.mode);
              const modeLabel = omr ? 'OMR MODE' : 'CBT MODE';
              const pos = Number(t.positive_marks) || 1;
              const neg = Number(t.negative_marks) || 0;
              const totalQs = Number(t.total_questions) || 0;
              const dur = Number(t.duration_minutes) || 60;
              const maxMarks = Number((totalQs * pos).toFixed(2));
              const isStarting = startingTestId === t.id;

              return (
                <div
                  key={t.id}
                  className="flex h-full flex-col justify-between rounded-2xl border p-4 backdrop-blur-xl transition-shadow hover:shadow-lg"
                  style={{
                    background: `linear-gradient(155deg, ${tokens.primary}20 0%, ${tokens.inputBg} 85%)`,
                    borderColor: tokens.border,
                  }}
                >
                  <div>
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="rounded-lg border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide"
                        style={{
                          backgroundColor: tokens.surfaceSubtle,
                          borderColor: tokens.border,
                          color: tokens.text,
                        }}
                      >
                        {t.exam_code || t.exam_name || 'EXAM'}
                      </span>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase"
                        style={{
                          backgroundColor: omr ? 'rgba(244, 63, 94, 0.16)' : `${tokens.primary}2E`,
                          color: omr
                            ? tokens.isDark
                              ? '#FDA4AF'
                              : '#BE123C'
                            : tokens.isDark
                            ? '#93C5FD'
                            : '#1D4ED8',
                          border: `1px solid ${omr ? 'rgba(244, 63, 94, 0.35)' : tokens.border}`,
                        }}
                      >
                        {modeLabel}
                      </span>
                    </div>

                    <h4 className="text-base font-extrabold leading-snug" style={{ color: tokens.text }}>
                      {t.title}
                    </h4>

                    <div
                      className="mt-3.5 grid grid-cols-3 gap-2 rounded-xl border p-2.5 text-center"
                      style={{
                        backgroundColor: tokens.surfaceSubtle,
                        borderColor: tokens.border,
                      }}
                    >
                      <div>
                        <div className="text-[9px] font-bold uppercase tracking-wider" style={{ color: tokens.subtleText }}>
                          Total Qs
                        </div>
                        <div className="mt-0.5 text-xs font-extrabold" style={{ color: tokens.text }}>
                          {totalQs} Qs
                        </div>
                      </div>
                      <div className="border-x" style={{ borderColor: tokens.border }}>
                        <div className="text-[9px] font-bold uppercase tracking-wider" style={{ color: tokens.subtleText }}>
                          Duration
                        </div>
                        <div className="mt-0.5 text-xs font-extrabold" style={{ color: tokens.accent }}>
                          {dur} Mins
                        </div>
                      </div>
                      <div>
                        <div className="text-[9px] font-bold uppercase tracking-wider" style={{ color: tokens.subtleText }}>
                          Negative
                        </div>
                        <div className="mt-0.5 text-xs font-extrabold text-rose-400">-{neg}</div>
                      </div>
                    </div>

                    <p className="mt-2.5 text-[11px] font-semibold" style={{ color: tokens.muted }}>
                      +{pos} Correct • -{neg} Wrong • {maxMarks} Marks
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isStarting || totalQs === 0}
                    onClick={() => handleStartTest(t)}
                    className="mt-4 w-full rounded-xl px-3 py-2.5 text-xs font-extrabold transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-55"
                    style={{
                      backgroundColor: totalQs === 0 ? tokens.surfaceSubtle : tokens.primary,
                      color: totalQs === 0 ? tokens.muted : tokens.primaryText,
                    }}
                  >
                    {isStarting
                      ? 'Loading Test Paper...'
                      : totalQs === 0
                      ? 'No Questions Yet'
                      : `Start ${omr ? 'Mock Test' : 'CBT Mock Test'} →`}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Full-Screen Glassmorphic Bilingual CBT Player & Results Dashboard */}
      {playerOpen && activeTest && (
        <div
          className="fixed inset-0 z-[100] flex flex-col"
          style={{
            background: tokens.bgGradient,
            color: tokens.text,
          }}
        >
          {/* Top Glass Header */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2.5 backdrop-blur-xl sm:px-5"
            style={{
              backgroundColor: tokens.navBg,
              borderColor: tokens.border,
            }}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
                <CapLogoIcon color={tokens.accent} size={22} />
                <span className="text-sm font-black tracking-tight" style={{ color: tokens.text }}>
                  Notes<span style={{ color: tokens.accent }}>pyq</span>
                </span>
              </div>
              <span
                className="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase"
                style={{
                  backgroundColor: `${tokens.primary}30`,
                  color: tokens.accent,
                  border: `1px solid ${tokens.border}`,
                }}
              >
                {activeTest.exam_code || activeTest.exam_name || 'EXAM'}
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-xs font-extrabold sm:text-sm" style={{ color: tokens.text }}>
                  {activeTest.title}
                </h2>
                <p className="text-[10px] font-medium" style={{ color: tokens.muted }}>
                  Candidate: {studentName.trim() || 'Aspirant'}
                  {saveLabel && playerView === 'TEST' ? ` • ${saveLabel}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {hasHindiTranslation && (
                <button
                  type="button"
                  onClick={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
                  className="rounded-full border px-2.5 py-1 text-[11px] font-bold transition hover:opacity-90"
                  style={{
                    backgroundColor: tokens.surfaceSubtle,
                    borderColor: tokens.border,
                    color: tokens.text,
                  }}
                >
                  {lang === 'en' ? 'EN / हिन्दी' : 'हिन्दी / EN'}
                </button>
              )}

              {playerView === 'TEST' && (
                <>
                  <div
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-black"
                    style={{
                      backgroundColor: secondsLeft <= 300 ? 'rgba(239, 68, 68, 0.22)' : tokens.surfaceSubtle,
                      borderColor: secondsLeft <= 300 ? '#F87171' : tokens.border,
                      color: secondsLeft <= 300 ? '#FCA5A5' : tokens.accent,
                    }}
                  >
                    <ClockIcon size={13} />
                    <span>{formatTimer(secondsLeft)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowMobilePalette((prev) => !prev)}
                    className="rounded-full border px-2.5 py-1 text-[11px] font-bold lg:hidden"
                    style={{
                      backgroundColor: tokens.surfaceSubtle,
                      borderColor: tokens.border,
                      color: tokens.text,
                    }}
                  >
                    Palette ({paletteCounts.answered + paletteCounts.answeredReview}/{questions.length})
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setShowSubmitConfirm(true)}
                    className="rounded-full bg-rose-600 px-3.5 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-rose-700 disabled:opacity-60"
                  >
                    {submitting ? 'Submitting...' : 'End Test'}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => (playerView === 'TEST' ? setShowExitConfirm(true) : handleClosePlayer())}
                className="rounded-full border px-3 py-1 text-[11px] font-bold transition hover:opacity-90"
                style={{
                  backgroundColor: tokens.surfaceSubtle,
                  borderColor: tokens.border,
                  color: tokens.muted,
                }}
              >
                {playerView === 'TEST' ? 'Exit' : 'Close'}
              </button>
            </div>
          </div>

          {playerError && (
            <div className="border-b border-red-500/45 bg-red-500/15 px-4 py-2 text-xs font-bold text-red-400">
              Error: {playerError}
            </div>
          )}

          {playerView === 'TEST' && currentQuestion ? (
            <div className="relative flex flex-1 overflow-hidden p-2.5 sm:p-4 lg:gap-4">
              {/* Left Question Workspace Glass Card */}
              <div
                className="flex flex-1 flex-col overflow-hidden rounded-2xl border backdrop-blur-xl"
                style={{
                  backgroundColor: tokens.surface,
                  borderColor: tokens.border,
                  boxShadow: tokens.shadow,
                }}
              >
                {/* Section Tabs */}
                {sections.length > 1 && (
                  <div
                    className="flex items-center gap-1.5 overflow-x-auto border-b px-3 py-2.5 sm:px-5"
                    style={{
                      borderColor: tokens.border,
                      backgroundColor: tokens.surfaceSubtle,
                    }}
                  >
                    {sections.map((sec) => {
                      const isActiveSec = (currentQuestion.section || 'General').trim() === sec.name;
                      return (
                        <button
                          key={sec.name}
                          type="button"
                          onClick={() => jumpToQuestion(sec.firstIndex)}
                          className="shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition"
                          style={{
                            backgroundColor: isActiveSec ? tokens.primary : 'transparent',
                            borderColor: isActiveSec ? tokens.accent : tokens.border,
                            color: isActiveSec ? tokens.primaryText : tokens.muted,
                          }}
                        >
                          {sec.name} ({sec.count})
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Question Body */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                  <div
                    className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b pb-3"
                    style={{ borderColor: tokens.border }}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="rounded-full px-3 py-1 font-mono text-xs font-extrabold"
                        style={{
                          backgroundColor: `${tokens.primary}26`,
                          color: tokens.accent,
                          border: `1px solid ${tokens.border}`,
                        }}
                      >
                        Question {currentIdx + 1} of {questions.length}
                      </span>
                      <span
                        className="rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: tokens.surfaceSubtle,
                          borderColor: tokens.border,
                          color: tokens.muted,
                        }}
                      >
                        {currentQuestion.section || 'General'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-xs font-black">
                      <span
                        className="rounded-full px-2.5 py-0.5"
                        style={{
                          backgroundColor: 'rgba(16, 185, 129, 0.16)',
                          color: tokens.isDark ? '#6EE7B7' : '#047857',
                        }}
                      >
                        +{Number(activeTest.positive_marks) || 1}
                      </span>
                      <span
                        className="rounded-full px-2.5 py-0.5"
                        style={{
                          backgroundColor: 'rgba(239, 68, 68, 0.16)',
                          color: tokens.isDark ? '#FCA5A5' : '#B91C1C',
                        }}
                      >
                        -{Number(activeTest.negative_marks) || 0}
                      </span>
                    </div>
                  </div>

                  <div
                    className="mb-6 text-sm font-semibold leading-relaxed sm:text-base"
                    style={{ color: tokens.text }}
                  >
                    <MathText text={localizedCurrent.question} katexReady={katexReady} />
                  </div>

                  <div className="space-y-3">
                    {localizedCurrent.options.map((opt) => {
                      const isSelected = answers[currentQKey] === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectOption(opt.id)}
                          className="flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition"
                          style={{
                            background: isSelected
                              ? `linear-gradient(90deg, ${tokens.primary}45 0%, ${tokens.primary}20 100%)`
                              : tokens.inputBg,
                            borderColor: isSelected ? tokens.accent : tokens.border,
                            boxShadow: isSelected ? `0 0 0 1px ${tokens.accent}55` : 'none',
                          }}
                        >
                          <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-extrabold transition"
                            style={{
                              backgroundColor: isSelected ? tokens.accent : tokens.surfaceSubtle,
                              borderColor: isSelected ? tokens.accent : tokens.border,
                              color: isSelected ? tokens.accentText : tokens.muted,
                            }}
                          >
                            {opt.id}
                          </span>
                          <span className="pt-0.5 text-sm font-medium" style={{ color: tokens.text }}>
                            <MathText text={opt.text} katexReady={katexReady} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom Action Controls */}
                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-3 sm:px-5"
                  style={{
                    borderColor: tokens.border,
                    backgroundColor: tokens.surfaceSubtle,
                  }}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleMarkReviewAndNext}
                      className="rounded-xl border px-3 py-2 text-[11px] font-bold transition hover:opacity-90 sm:text-xs"
                      style={{
                        backgroundColor: 'rgba(250, 204, 21, 0.14)',
                        borderColor: 'rgba(250, 204, 21, 0.45)',
                        color: tokens.isDark ? '#FDE047' : '#A16207',
                      }}
                    >
                      Mark for Review &amp; Next
                    </button>
                    <button
                      type="button"
                      onClick={handleClearResponse}
                      className="rounded-xl border px-3 py-2 text-[11px] font-bold transition hover:opacity-90 sm:text-xs"
                      style={{
                        backgroundColor: tokens.inputBg,
                        borderColor: tokens.border,
                        color: tokens.muted,
                      }}
                    >
                      Clear
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentIdx === 0}
                      onClick={() => jumpToQuestion(currentIdx - 1)}
                      className="rounded-xl border px-3.5 py-2 text-[11px] font-bold transition hover:opacity-90 disabled:opacity-40 sm:text-xs"
                      style={{
                        backgroundColor: tokens.inputBg,
                        borderColor: tokens.border,
                        color: tokens.text,
                      }}
                    >
                      ← Prev
                    </button>
                    {currentIdx < questions.length - 1 ? (
                      <button
                        type="button"
                        onClick={handleSaveAndNext}
                        className="rounded-xl px-4 py-2 text-[11px] font-extrabold transition hover:opacity-90 sm:text-xs"
                        style={{
                          backgroundColor: tokens.primary,
                          color: tokens.primaryText,
                        }}
                      >
                        Save &amp; Next →
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowSubmitConfirm(true)}
                        className="rounded-xl bg-emerald-600 px-4 py-2 text-[11px] font-extrabold text-white transition hover:bg-emerald-700 sm:text-xs"
                      >
                        Submit Test
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Question Palette Glass Panel (Circular numbered buttons like mockup) */}
              <aside
                className={`${
                  showMobilePalette
                    ? 'absolute inset-y-2.5 right-2.5 z-30 flex w-72 max-w-[85vw]'
                    : 'hidden'
                } flex-col rounded-2xl border p-4 backdrop-blur-xl lg:static lg:flex lg:w-80`}
                style={{
                  backgroundColor: showMobilePalette ? tokens.surfaceSolid : tokens.surface,
                  borderColor: tokens.border,
                  boxShadow: tokens.shadow,
                }}
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-extrabold" style={{ color: tokens.text }}>
                    Question Palette
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowMobilePalette(false)}
                    className="rounded-full border px-2.5 py-0.5 text-[11px] font-bold lg:hidden"
                    style={{
                      backgroundColor: tokens.surfaceSubtle,
                      borderColor: tokens.border,
                      color: tokens.text,
                    }}
                  >
                    Close
                  </button>
                </div>

                {/* Circular Number Grid */}
                <div className="flex-1 overflow-y-auto px-1 py-1">
                  <div className="grid grid-cols-5 gap-2.5">
                    {questions.map((q, idx) => {
                      const key = q.id || `q_${idx + 1}`;
                      const st = statuses[key];
                      const circleStyle = getPaletteCircleStyle(st, idx === currentIdx);
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => jumpToQuestion(idx)}
                          className="mx-auto flex h-9 w-9 items-center justify-center rounded-full border font-mono text-xs font-extrabold transition hover:scale-105"
                          style={circleStyle}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Circular Legend */}
                <div
                  className="mt-3 grid grid-cols-2 gap-2 rounded-xl border p-3 text-[11px] font-semibold"
                  style={{
                    backgroundColor: tokens.inputBg,
                    borderColor: tokens.border,
                    color: tokens.muted,
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full bg-emerald-500" />
                    <span>Answered ({paletteCounts.answered})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full bg-yellow-400" />
                    <span>Marked ({paletteCounts.review})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full bg-red-500" />
                    <span>Not Ans ({paletteCounts.notAnswered})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full border-2 border-emerald-400 bg-violet-600" />
                    <span>Ans &amp; Rev ({paletteCounts.answeredReview})</span>
                  </div>
                  <div className="col-span-2 flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full border"
                      style={{
                        backgroundColor: tokens.isDark ? 'rgba(226,232,240,0.2)' : '#CBD5E1',
                        borderColor: tokens.border,
                      }}
                    />
                    <span>Not Visited ({paletteCounts.notVisited})</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setShowSubmitConfirm(true)}
                  className="mt-3 w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  {submitting ? 'Evaluating...' : 'Finish & View Results'}
                </button>
              </aside>
            </div>
          ) : (
            /* Test Results / Scorecard Glass Dashboard (inspired by mockup center panel) */
            <div className="flex-1 overflow-y-auto p-3 sm:p-6">
              <div className="mx-auto max-w-5xl space-y-5">
                <div
                  className="rounded-3xl border p-5 backdrop-blur-xl sm:p-6"
                  style={{
                    backgroundColor: tokens.surface,
                    borderColor: tokens.border,
                    boxShadow: tokens.shadow,
                  }}
                >
                  <div
                    className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b pb-4"
                    style={{ borderColor: tokens.border }}
                  >
                    <div>
                      <span
                        className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
                        style={{
                          backgroundColor: 'rgba(16, 185, 129, 0.16)',
                          color: tokens.isDark ? '#6EE7B7' : '#047857',
                        }}
                      >
                        Test Results
                      </span>
                      <h3 className="mt-1 text-xl font-extrabold sm:text-2xl" style={{ color: tokens.text }}>
                        {activeTest.title}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownloadPdf('SCORECARD')}
                        className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition hover:opacity-90"
                        style={{
                          backgroundColor: tokens.accent,
                          color: tokens.accentText,
                        }}
                      >
                        <DownloadIcon size={13} />
                        <span>Download PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadPdf('PAPER')}
                        className="rounded-full border px-3.5 py-2 text-xs font-bold transition hover:opacity-90"
                        style={{
                          backgroundColor: tokens.surfaceSubtle,
                          borderColor: tokens.border,
                          color: tokens.text,
                        }}
                      >
                        Paper PDF
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadScorecardHtml}
                        className="rounded-full border px-3 py-2 text-xs font-bold transition hover:opacity-90"
                        style={{
                          backgroundColor: tokens.inputBg,
                          borderColor: tokens.border,
                          color: tokens.muted,
                        }}
                      >
                        .html
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadSolvedJson}
                        className="rounded-full border px-3 py-2 text-xs font-bold transition hover:opacity-90"
                        style={{
                          backgroundColor: tokens.inputBg,
                          borderColor: tokens.border,
                          color: tokens.muted,
                        }}
                      >
                        .json
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartTest(activeTest)}
                        className="rounded-full px-3.5 py-2 text-xs font-extrabold transition hover:opacity-90"
                        style={{
                          backgroundColor: tokens.primary,
                          color: tokens.primaryText,
                        }}
                      >
                        Try Again
                      </button>
                      <button
                        type="button"
                        onClick={handleClosePlayer}
                        className="rounded-full border px-3.5 py-2 text-xs font-bold transition hover:opacity-90"
                        style={{
                          backgroundColor: tokens.surfaceSubtle,
                          borderColor: tokens.border,
                          color: tokens.text,
                        }}
                      >
                        Back to Tests
                      </button>
                    </div>
                  </div>

                  {downloadNotice && (
                    <div
                      className="mb-4 rounded-xl border px-3.5 py-2 text-xs font-bold"
                      style={{
                        backgroundColor: `${tokens.primary}22`,
                        borderColor: tokens.accent,
                        color: tokens.text,
                      }}
                    >
                      {downloadNotice}
                    </div>
                  )}

                  {resultSummary && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-12">
                        {/* Left Circular Score Ring */}
                        <div className="flex justify-center md:col-span-3">
                          <ScoreProgressRing rawPct={scorePct} tokens={tokens} />
                        </div>

                        {/* Right KPI Cards */}
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:col-span-9 lg:grid-cols-5">
                          <div
                            className="rounded-2xl border p-3.5 text-center"
                            style={{
                              background: `linear-gradient(145deg, ${tokens.primary}2A 0%, ${tokens.inputBg} 90%)`,
                              borderColor: tokens.border,
                            }}
                          >
                            <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: tokens.muted }}>
                              Score
                            </div>
                            <div className="mt-1 font-mono text-lg font-black" style={{ color: tokens.text }}>
                              {resultSummary.score}/{resultSummary.maxScore}
                            </div>
                          </div>
                          <div
                            className="rounded-2xl border p-3.5 text-center"
                            style={{
                              backgroundColor: 'rgba(16, 185, 129, 0.14)',
                              borderColor: 'rgba(16, 185, 129, 0.40)',
                            }}
                          >
                            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                              Correct
                            </div>
                            <div className="mt-1 font-mono text-lg font-black" style={{ color: tokens.isDark ? '#6EE7B7' : '#047857' }}>
                              {resultSummary.correct}
                            </div>
                          </div>
                          <div
                            className="rounded-2xl border p-3.5 text-center"
                            style={{
                              backgroundColor: 'rgba(239, 68, 68, 0.14)',
                              borderColor: 'rgba(239, 68, 68, 0.40)',
                            }}
                          >
                            <div className="text-[10px] font-bold uppercase tracking-wider text-rose-400">
                              Wrong
                            </div>
                            <div className="mt-1 font-mono text-lg font-black" style={{ color: tokens.isDark ? '#FCA5A5' : '#B91C1C' }}>
                              {resultSummary.wrong}
                            </div>
                          </div>
                          <div
                            className="rounded-2xl border p-3.5 text-center"
                            style={{
                              backgroundColor: tokens.surfaceSubtle,
                              borderColor: tokens.border,
                            }}
                          >
                            <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: tokens.muted }}>
                              Skipped
                            </div>
                            <div className="mt-1 font-mono text-lg font-black" style={{ color: tokens.text }}>
                              {resultSummary.unattempted}
                            </div>
                          </div>
                          <div
                            className="col-span-2 rounded-2xl border p-3.5 text-center sm:col-span-1"
                            style={{
                              backgroundColor: 'rgba(250, 204, 21, 0.14)',
                              borderColor: 'rgba(250, 204, 21, 0.40)',
                            }}
                          >
                            <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: tokens.isDark ? '#FDE047' : '#B45309' }}>
                              Accuracy
                            </div>
                            <div className="mt-1 font-mono text-lg font-black" style={{ color: tokens.isDark ? '#FEF08A' : '#92400E' }}>
                              {accuracyPct}%
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Dynamic Performance Status Banner */}
                      <div
                        className="rounded-xl border px-4 py-2.5 text-center text-sm font-extrabold"
                        style={{
                          backgroundColor: performanceBanner.bg,
                          borderColor: performanceBanner.border,
                          color: performanceBanner.color,
                        }}
                      >
                        {performanceBanner.label}
                      </div>

                      {/* Subject-wise Performance Bars */}
                      {subjectBreakdown.length > 0 && (
                        <div
                          className="rounded-2xl border p-4"
                          style={{
                            backgroundColor: tokens.inputBg,
                            borderColor: tokens.border,
                          }}
                        >
                          <h4 className="mb-3 text-sm font-extrabold" style={{ color: tokens.text }}>
                            Subject-wise Performance
                          </h4>
                          <div className="space-y-2.5">
                            {subjectBreakdown.map((sec) => (
                              <div key={sec.name} className="grid grid-cols-12 items-center gap-3 text-xs">
                                <span
                                  className="col-span-5 truncate font-bold sm:col-span-4"
                                  style={{ color: tokens.muted }}
                                >
                                  {sec.name}
                                </span>
                                <div className="col-span-5 h-2.5 overflow-hidden rounded-full bg-white/10 sm:col-span-6">
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{
                                      width: `${sec.pct}%`,
                                      background: `linear-gradient(90deg, ${tokens.primary} 0%, ${tokens.accent} 100%)`,
                                    }}
                                  />
                                </div>
                                <span
                                  className="col-span-2 text-right font-mono font-extrabold"
                                  style={{ color: tokens.text }}
                                >
                                  {sec.pct}% ({sec.correct}/{sec.total})
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Review Filters */}
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'ALL', label: `All (${unlockedQuestions.length})` },
                    { id: 'CORRECT', label: `Correct (${resultSummary?.correct || 0})` },
                    { id: 'WRONG', label: `Wrong (${resultSummary?.wrong || 0})` },
                    { id: 'UNATTEMPTED', label: `Unattempted (${resultSummary?.unattempted || 0})` },
                  ].map((tab) => {
                    const active = reviewFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setReviewFilter(tab.id)}
                        className="rounded-full border px-3.5 py-1.5 text-xs font-bold transition"
                        style={{
                          backgroundColor: active ? tokens.primary : tokens.surface,
                          borderColor: active ? tokens.accent : tokens.border,
                          color: active ? tokens.primaryText : tokens.muted,
                        }}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Question Solutions List */}
                <div className="space-y-3">
                  {filteredReviewItems.map(({ q, idx, key, chosen, outcome }) => {
                    const loc = lang === 'hi' && q.hi?.question ? q.hi : q.en || {};
                    const opts =
                      Array.isArray(loc.options) && loc.options.length === 4
                        ? loc.options
                        : q.en?.options || [];
                    const solutionText = loc.solution || q.en?.solution || '';

                    const badgeStyle =
                      outcome === 'CORRECT'
                        ? {
                            backgroundColor: 'rgba(16, 185, 129, 0.18)',
                            color: tokens.isDark ? '#6EE7B7' : '#047857',
                          }
                        : outcome === 'WRONG'
                        ? {
                            backgroundColor: 'rgba(239, 68, 68, 0.18)',
                            color: tokens.isDark ? '#FCA5A5' : '#B91C1C',
                          }
                        : {
                            backgroundColor: tokens.surfaceSubtle,
                            color: tokens.muted,
                          };

                    return (
                      <div
                        key={key}
                        className="space-y-3 rounded-2xl border p-4 backdrop-blur-xl sm:p-5"
                        style={{
                          backgroundColor: tokens.surface,
                          borderColor: tokens.border,
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold" style={{ color: tokens.accent }}>
                            Q.{idx + 1} • {q.section || 'General'}
                          </span>
                          <span className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase" style={badgeStyle}>
                            {outcome}
                          </span>
                        </div>

                        <div className="text-sm font-semibold leading-relaxed" style={{ color: tokens.text }}>
                          <MathText text={loc.question || q.en?.question || ''} katexReady={katexReady} />
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {opts.map((opt) => {
                            const isCorrectOpt = opt.id === q.correctOptionId;
                            const isUserWrong = chosen === opt.id && !isCorrectOpt;
                            const optStyle = isCorrectOpt
                              ? {
                                  backgroundColor: 'rgba(16, 185, 129, 0.18)',
                                  borderColor: '#10B981',
                                  color: tokens.isDark ? '#A7F3D0' : '#065F46',
                                }
                              : isUserWrong
                              ? {
                                  backgroundColor: 'rgba(239, 68, 68, 0.18)',
                                  borderColor: '#EF4444',
                                  color: tokens.isDark ? '#FECACA' : '#991B1B',
                                }
                              : {
                                  backgroundColor: tokens.inputBg,
                                  borderColor: tokens.border,
                                  color: tokens.muted,
                                };

                            return (
                              <div
                                key={opt.id}
                                className="flex items-start gap-2 rounded-xl border p-2.5 text-xs font-semibold"
                                style={optStyle}
                              >
                                <span className="font-mono font-black">({opt.id})</span>
                                <MathText text={opt.text} katexReady={katexReady} />
                              </div>
                            );
                          })}
                        </div>

                        {solutionText && (
                          <div
                            className="rounded-xl border p-3 text-xs leading-relaxed"
                            style={{
                              backgroundColor: 'rgba(245, 158, 11, 0.12)',
                              borderColor: 'rgba(245, 158, 11, 0.35)',
                              color: tokens.isDark ? '#FDE68A' : '#78350F',
                            }}
                          >
                            <span className="font-extrabold">Solution: </span>
                            <MathText text={solutionText} katexReady={katexReady} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Submit Confirmation Glass Modal */}
          {showSubmitConfirm && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
              <div
                className="w-full max-w-sm space-y-4 rounded-2xl border p-5"
                style={{
                  backgroundColor: tokens.surfaceSolid,
                  borderColor: tokens.border,
                  boxShadow: tokens.shadow,
                }}
              >
                <h4 className="text-lg font-extrabold" style={{ color: tokens.text }}>
                  End &amp; Submit Mock Test?
                </h4>
                <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold">
                  <div
                    className="rounded-xl border p-2.5"
                    style={{
                      backgroundColor: 'rgba(16, 185, 129, 0.16)',
                      borderColor: 'rgba(16, 185, 129, 0.4)',
                      color: tokens.isDark ? '#6EE7B7' : '#047857',
                    }}
                  >
                    <div className="font-mono text-base font-black">{Object.keys(answers).length}</div>
                    <div>Answered</div>
                  </div>
                  <div
                    className="rounded-xl border p-2.5"
                    style={{
                      backgroundColor: 'rgba(250, 204, 21, 0.16)',
                      borderColor: 'rgba(250, 204, 21, 0.4)',
                      color: tokens.isDark ? '#FDE047' : '#A16207',
                    }}
                  >
                    <div className="font-mono text-base font-black">
                      {paletteCounts.review + paletteCounts.answeredReview}
                    </div>
                    <div>Marked</div>
                  </div>
                  <div
                    className="rounded-xl border p-2.5"
                    style={{
                      backgroundColor: tokens.surfaceSubtle,
                      borderColor: tokens.border,
                      color: tokens.muted,
                    }}
                  >
                    <div className="font-mono text-base font-black">
                      {Math.max(0, questions.length - Object.keys(answers).length)}
                    </div>
                    <div>Remaining</div>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSubmitConfirm(false)}
                    className="rounded-xl border px-3.5 py-2 text-xs font-bold"
                    style={{
                      backgroundColor: tokens.surfaceSubtle,
                      borderColor: tokens.border,
                      color: tokens.text,
                    }}
                  >
                    Continue Test
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={submitCurrentAttempt}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {submitting ? 'Submitting...' : 'Confirm Submit'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Exit Confirmation Glass Modal */}
          {showExitConfirm && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
              <div
                className="w-full max-w-sm space-y-4 rounded-2xl border p-5"
                style={{
                  backgroundColor: tokens.surfaceSolid,
                  borderColor: tokens.border,
                  boxShadow: tokens.shadow,
                }}
              >
                <h4 className="text-lg font-extrabold" style={{ color: tokens.text }}>
                  Exit Mock Test?
                </h4>
                <p className="text-xs leading-relaxed" style={{ color: tokens.muted }}>
                  Your current test session will close. Submit instead if you want your final scorecard and solutions.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowExitConfirm(false)}
                    className="rounded-xl border px-3.5 py-2 text-xs font-bold"
                    style={{
                      backgroundColor: tokens.surfaceSubtle,
                      borderColor: tokens.border,
                      color: tokens.text,
                    }}
                  >
                    Stay in Test
                  </button>
                  <button
                    type="button"
                    onClick={handleClosePlayer}
                    className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-rose-700"
                  >
                    Exit Anyway
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
