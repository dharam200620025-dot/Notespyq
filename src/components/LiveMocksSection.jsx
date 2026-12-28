import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';

const NP_INK_PRESETS = {
  cobalt: {
    lightPrimary: '#1D4B8F',
    lightHover: '#163A70',
    lightWash: '#EDF2F9',
    darkPrimary: '#3B6CB7',
    darkHover: '#2E589A',
    darkAccentText: '#8CB6F5',
    darkWash: 'rgba(59, 108, 183, 0.16)',
  },
  forest: {
    lightPrimary: '#206A4E',
    lightHover: '#18523C',
    lightWash: '#EBF4F0',
    darkPrimary: '#2E8A67',
    darkHover: '#247053',
    darkAccentText: '#72CFA9',
    darkWash: 'rgba(46, 138, 103, 0.16)',
  },
  burgundy: {
    lightPrimary: '#7A283B',
    lightHover: '#5E1E2D',
    lightWash: '#F7EEF0',
    darkPrimary: '#A34258',
    darkHover: '#8A3548',
    darkAccentText: '#E796A8',
    darkWash: 'rgba(163, 66, 88, 0.18)',
  },
};

function buildStationeryTokens(propTokens) {
  if (propTokens && typeof propTokens === 'object' && propTokens.primary) {
    return propTokens;
  }

  let savedInk = 'cobalt';
  let savedMode = 'light';
  try {
    const rawInk = window.localStorage.getItem('notespyq_stationery_ink');
    if (rawInk && NP_INK_PRESETS[rawInk]) savedInk = rawInk;
    const rawMode = window.localStorage.getItem('notespyq_stationery_mode');
    if (rawMode === 'dark' || rawMode === 'light') savedMode = rawMode;
  } catch (_) {
    // Ignore restricted storage
  }

  let rootMode = '';
  const readVar = (name, fallback) => {
    try {
      const val = window.getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return val || fallback;
    } catch (_) {
      return fallback;
    }
  };

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    rootMode = readVar('--np-mode', '');
    if (rootMode === 'dark' || rootMode === 'light') {
      savedMode = rootMode;
    } else {
      const rootBg = readVar('--np-bg', '').toLowerCase();
      if (rootBg === '#171613' || rootBg === '#060e24' || rootBg.startsWith('#1') || rootBg.startsWith('#0')) {
        savedMode = 'dark';
      }
    }
  }

  const isDark = savedMode === 'dark';
  const preset = NP_INK_PRESETS[savedInk] || NP_INK_PRESETS.cobalt;

  const base = {
    key: savedInk,
    isDark,
    mode: isDark ? 'dark' : 'light',
    bg: isDark ? '#171613' : '#F8F6F1',
    sheet: isDark ? '#1F1E1A' : '#FFFFFF',
    stone: isDark ? '#272520' : '#EFECE4',
    border: isDark ? '#35322B' : '#E2DDD2',
    borderStrong: isDark ? '#4B473E' : '#CBC4B6',
    text: isDark ? '#F2EFE8' : '#1A1916',
    muted: isDark ? '#BDB7AA' : '#5A564E',
    faint: isDark ? '#8E887B' : '#7E7970',
    primary: isDark ? preset.darkPrimary : preset.lightPrimary,
    primaryHover: isDark ? preset.darkHover : preset.lightHover,
    primaryText: '#FFFFFF',
    primaryInk: isDark ? preset.darkAccentText : preset.lightPrimary,
    primaryWash: isDark ? preset.darkWash : preset.lightWash,
    danger: isDark ? '#E37369' : '#B83227',
    dangerSolid: '#B83227',
    dangerWash: isDark ? 'rgba(184, 50, 39, 0.16)' : '#FAEEEC',
    success: isDark ? '#69C29D' : '#206A4E',
    successSolid: '#206A4E',
    successWash: isDark ? 'rgba(32, 106, 78, 0.18)' : '#EBF4F0',
    amber: isDark ? '#E5B65C' : '#9A6700',
    amberWash: isDark ? 'rgba(154, 103, 0, 0.18)' : '#FAF2DE',
    inputBg: isDark ? '#161512' : '#FFFFFF',
    navBg: isDark ? 'rgba(23, 22, 19, 0.96)' : 'rgba(248, 246, 241, 0.96)',
    shadow: isDark ? '0 14px 36px rgba(0, 0, 0, 0.42)' : '0 12px 32px rgba(26, 25, 22, 0.10)',
  };

  if (typeof window === 'undefined' || typeof document === 'undefined') return base;

  // Prefer live CSS custom properties when NotesPYQ.jsx exposes them on :root
  return {
    ...base,
    bg: readVar('--np-bg', base.bg),
    sheet: readVar('--np-sheet', readVar('--np-surface', base.sheet)),
    stone: readVar('--np-stone', readVar('--np-surface-subtle', base.stone)),
    border: readVar('--np-border', base.border),
    borderStrong: readVar('--np-border-strong', base.borderStrong),
    text: readVar('--np-text', base.text),
    muted: readVar('--np-muted', base.muted),
    faint: readVar('--np-faint', readVar('--np-subtle-text', base.faint)),
    primary: readVar('--np-primary', base.primary),
    primaryHover: readVar('--np-primary-hover', base.primaryHover),
    primaryText: readVar('--np-primary-text', base.primaryText),
    primaryInk: readVar('--np-primary-ink', readVar('--np-accent', base.primaryInk)),
    primaryWash: readVar('--np-primary-wash', base.primaryWash),
    inputBg: readVar('--np-input-bg', base.inputBg),
    navBg: readVar('--np-nav-bg', base.navBg),
    shadow: readVar('--np-shadow', base.shadow),
  };
}

function useStationeryTokens(propTokens) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (propTokens && typeof propTokens === 'object' && propTokens.primary) return undefined;
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    const bump = () => setTick((t) => t + 1);

    let observer = null;
    if (typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(bump);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['style', 'class', 'data-theme'],
      });
    }

    const onStorage = (e) => {
      if (!e.key || e.key.includes('notespyq_stationery')) bump();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('notespyq-theme-change', bump);

    // Light safety poll only if parent toggles localStorage without mutating :root style
    const interval = setInterval(bump, 800);

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('notespyq-theme-change', bump);
      clearInterval(interval);
    };
  }, [propTokens]);

  return useMemo(() => buildStationeryTokens(propTokens), [propTokens, tick]);
}

const KATEX_CSS_ID = 'notespyq-katex-css';
const KATEX_JS_ID = 'notespyq-katex-js';
const KATEX_VERSION = '0.16.11';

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
        <div class="sum-box"><div class="sum-lbl">Score</div><div class="sum-val">${score} / ${maxScore}</div></div>
        <div class="sum-box sum-green"><div class="sum-lbl">Correct</div><div class="sum-val">${correct}</div></div>
        <div class="sum-box sum-red"><div class="sum-lbl">Wrong</div><div class="sum-val">${wrong}</div></div>
        <div class="sum-box"><div class="sum-lbl">Skipped</div><div class="sum-val">${unattempted}</div></div>
        <div class="sum-box"><div class="sum-lbl">Accuracy</div><div class="sum-val">${acc}%</div></div>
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
            try { window.focus(); window.print(); } catch (e) {}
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

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(docTitle)}</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@${KATEX_VERSION}/dist/katex.min.css" crossorigin="anonymous" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,500;0,6..72,600;1,6..72,500&family=Noto+Sans:wght@400;600;700&family=Noto+Sans+Devanagari:wght@400;600;700&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Noto Sans", "Noto Sans Devanagari", system-ui, Arial, sans-serif;
      color: #1A1916;
      background: #FFFFFF;
      margin: 0;
      padding: 16px;
      line-height: 1.48;
      font-size: 12px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      background: #1A1916;
      color: #F8F6F1;
      padding: 10px 14px;
      border-radius: 5px;
      margin-bottom: 14px;
    }
    .toolbar-btn {
      background: #FFFFFF;
      color: #1A1916;
      border: 0;
      border-radius: 4px;
      padding: 6px 12px;
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
    }
    .toolbar-btn-alt { background: #3D3A34; color: #F8F6F1; margin-left: 6px; }
    .header {
      border: 1px solid #CBC4B6;
      border-top: 3px solid #1A1916;
      background: #F8F6F1;
      border-radius: 4px;
      padding: 14px 16px;
      margin-bottom: 14px;
    }
    .brand-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
    .brand { font-family: "Newsreader", Georgia, serif; font-size: 22px; font-weight: 600; color: #1A1916; }
    .brand em { color: #B83227; font-style: italic; }
    .exam-pill { border: 1px solid #CBC4B6; background: #FFFFFF; color: #1A1916; padding: 2px 8px; border-radius: 3px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; }
    .title { font-family: "Newsreader", Georgia, serif; font-size: 18px; font-weight: 500; color: #1A1916; margin: 6px 0 4px; }
    .meta { font-size: 11px; color: #5A564E; }
    .summary-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-bottom: 14px; }
    .sum-box { border: 1px solid #E2DDD2; border-radius: 4px; padding: 8px; text-align: center; background: #F8F6F1; }
    .sum-lbl { font-size: 9.5px; font-weight: 700; text-transform: uppercase; color: #7E7970; letter-spacing: 0.05em; }
    .sum-val { font-size: 15px; font-weight: 700; margin-top: 2px; }
    .sum-green { background: #EBF4F0; border-color: #206A4E; color: #206A4E; }
    .sum-red { background: #FAEEEC; border-color: #B83227; color: #B83227; }
    .q-card { border: 1px solid #E2DDD2; border-radius: 4px; padding: 10px 12px; margin-bottom: 9px; background: #FFFFFF; break-inside: avoid; page-break-inside: avoid; }
    .q-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; gap: 8px; }
    .q-meta { font-size: 10.5px; font-weight: 700; color: #5A564E; text-transform: uppercase; letter-spacing: 0.04em; }
    .badge { font-size: 9.5px; font-weight: 700; padding: 2px 7px; border-radius: 3px; text-transform: uppercase; }
    .badge-correct { background: #EBF4F0; color: #206A4E; }
    .badge-wrong { background: #FAEEEC; color: #B83227; }
    .badge-skip { background: #EFECE4; color: #5A564E; }
    .q-text { font-size: 12.5px; font-weight: 600; margin-bottom: 8px; }
    .opt-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .opt { border: 1px solid #E2DDD2; border-radius: 4px; padding: 5px 8px; font-size: 11.5px; background: #F8F6F1; }
    .opt-correct { border: 1px solid #206A4E; background: #EBF4F0; color: #174B37; font-weight: 700; }
    .opt-wrong { border: 1px solid #B83227; background: #FAEEEC; color: #8A221A; font-weight: 700; }
    .q-foot { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-top: 7px; font-size: 10.5px; color: #5A564E; }
    .solution { margin-top: 7px; border: 1px solid #E2DDD2; border-left: 3px solid #9A6700; background: #FAF2DE; border-radius: 3px; padding: 6px 8px; font-size: 11px; color: #5C3D00; break-inside: avoid; page-break-inside: avoid; }
    .page-break { page-break-before: always; break-before: page; }
    .ak-heading { font-family: "Newsreader", Georgia, serif; font-size: 18px; font-weight: 500; border-bottom: 1.5px solid #1A1916; padding-bottom: 4px; margin: 0 0 10px; }
    .ak-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin-bottom: 12px; }
    .ak-cell { border: 1px solid #E2DDD2; background: #F8F6F1; padding: 4px 6px; text-align: center; font-size: 11px; border-radius: 3px; }
    .footer { margin-top: 16px; text-align: center; font-size: 10px; color: #7E7970; }
    @media (max-width: 560px) { .opt-grid { grid-template-columns: 1fr; } .summary-grid { grid-template-columns: repeat(2, 1fr); } }
    @media print { body { padding: 0; } .no-print { display: none !important; } .opt-grid { grid-template-columns: 1fr 1fr !important; } .summary-grid { grid-template-columns: repeat(5, 1fr) !important; } }
  </style>
</head>
<body>
  <div class="toolbar no-print">
    <span><strong>NotesPYQ PDF Ready</strong> &bull; Choose &ldquo;Save as PDF&rdquo; in the print dialog.</span>
    <div>
      <button type="button" class="toolbar-btn" onclick="window.print()">Save as PDF / Print</button>
      <button type="button" class="toolbar-btn toolbar-btn-alt" onclick="window.close()">Close</button>
    </div>
  </div>

  <div class="header">
    <div class="brand-row">
      <div class="brand">Notes<em>PYQ</em></div>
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

  <div class="footer">notespyq.vercel.app &bull; Student Archive &middot; Free Notes, PYQs, Live Mocks &amp; Virtual OMR</div>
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
  } catch (_) {}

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
        try {
          const html = window.katex.renderToString(part.slice(2, -2).trim(), {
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
        try {
          const html = window.katex.renderToString(part.slice(1, -1).trim(), {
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
  if (h > 0) return `${String(h).padStart(2, '0')}:${mm}:${ss}`;
  return `${mm}:${ss}`;
}

function isOmrMode(mode) {
  return String(mode || 'CBT').toUpperCase().includes('OMR');
}

export default function LiveMocksSection({ initialMode = 'ALL', onStartLiveTest, tokens: propTokens }) {
  const tokens = useStationeryTokens(propTokens);

  const [liveTests, setLiveTests] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState('');
  const [modeFilter, setModeFilter] = useState(initialMode);
  const [examFilter, setExamFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [studentName, setStudentName] = useState('Aspirant');
  const [startingTestId, setStartingTestId] = useState(null);
  const [startError, setStartError] = useState('');

  const [katexReady, setKatexReady] = useState(false);

  const [playerOpen, setPlayerOpen] = useState(false);
  const [playerView, setPlayerView] = useState('TEST');
  const [activeTest, setActiveTest] = useState(null);
  const [attemptId, setAttemptId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [lang, setLang] = useState('en');
  const [answers, setAnswers] = useState({});
  const [statuses, setStatuses] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [saveLabel, setSaveLabel] = useState('');
  const [showMobilePalette, setShowMobilePalette] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [playerError, setPlayerError] = useState('');

  const [resultSummary, setResultSummary] = useState(null);
  const [unlockedQuestions, setUnlockedQuestions] = useState([]);
  const [reviewFilter, setReviewFilter] = useState('ALL');
  const [downloadNotice, setDownloadNotice] = useState('');

  const answersRef = useRef({});
  const statusesRef = useRef({});
  const secondsLeftRef = useRef(0);
  const attemptIdRef = useRef(null);
  const activeTestRef = useRef(null);
  const timerRef = useRef(null);
  const hasAutoSubmittedRef = useRef(false);

  useEffect(() => { answersRef.current = answers; }, [answers]);
  useEffect(() => { statusesRef.current = statuses; }, [statuses]);
  useEffect(() => { secondsLeftRef.current = secondsLeft; }, [secondsLeft]);
  useEffect(() => { attemptIdRef.current = attemptId; }, [attemptId]);
  useEffect(() => { activeTestRef.current = activeTest; }, [activeTest]);

  useEffect(() => {
    loadKatexAssets(() => setKatexReady(true));
  }, []);

  useEffect(() => {
    if (!playerOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prevOverflow; };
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
      if (!res.ok) throw new Error(data?.error || 'Could not load live mock tests.');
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

  useEffect(() => { fetchLiveTests(); }, [fetchLiveTests]);

  const modeCounts = useMemo(() => {
    const omr = liveTests.filter((t) => isOmrMode(t.mode)).length;
    return { all: liveTests.length, cbt: liveTests.length - omr, omr };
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
      return String(t.title || '').toLowerCase().includes(q) || code.toLowerCase().includes(q);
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
    } catch (_) {}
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
      if (!res.ok) throw new Error(data?.error || 'Failed to submit mock test.');
      setResultSummary(data.result || null);
      setUnlockedQuestions(Array.isArray(data.unlockedQuestions) ? data.unlockedQuestions : []);
      setReviewFilter('ALL');
      setDownloadNotice('');
      setPlayerView('RESULT');
    } catch (err) {
      setPlayerError(err.message || 'Submission failed. Your answers are preserved—please try again.');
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
            setTimeout(() => { submitCurrentAttempt(); }, 0);
          }
          return 0;
        }
        const next = prev - 1;
        if (next % 15 === 0) saveAttemptProgress();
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
      if (!res.ok) throw new Error(data?.error || 'Could not start this mock test.');

      if (typeof onStartLiveTest === 'function') {
        onStartLiveTest(data);
        return;
      }

      const loadedQuestions = Array.isArray(data.questions) ? data.questions : [];
      if (loadedQuestions.length === 0) throw new Error('This mock test does not contain any questions yet.');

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

  const hasHindiTranslation = useMemo(
    () =>
      questions.some(
        (q) => q.hi?.question && q.en?.question && q.hi.question.trim() !== q.en.question.trim()
      ),
    [questions]
  );

  const markVisited = useCallback(
    (idx, nextStatusesBase) => {
      const target = questions[idx];
      if (!target) return nextStatusesBase;
      const key = target.id || `q_${idx + 1}`;
      if (!nextStatusesBase[key]) return { ...nextStatusesBase, [key]: 'not_answered' };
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
    let nextStatuses = { ...statuses, [currentQKey]: hasAns ? 'answered' : 'not_answered' };
    const nextIdx = currentIdx < questions.length - 1 ? currentIdx + 1 : currentIdx;
    nextStatuses = markVisited(nextIdx, nextStatuses);
    setStatuses(nextStatuses);
    setCurrentIdx(nextIdx);
    saveAttemptProgress(answers, nextStatuses);
  };

  const handleMarkReviewAndNext = () => {
    if (!currentQKey) return;
    const hasAns = Boolean(answers[currentQKey]);
    let nextStatuses = { ...statuses, [currentQKey]: hasAns ? 'answered_review' : 'review' };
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

  const subjectBreakdown = useMemo(() => {
    const map = {};
    unlockedQuestions.forEach((q, idx) => {
      const name = String(q.section || 'General').trim();
      const key = q.id || `q_${idx + 1}`;
      const chosen = answers[key] || null;
      if (!map[name]) map[name] = { name, total: 0, correct: 0 };
      map[name].total += 1;
      if (chosen && chosen === q.correctOptionId) map[name].correct += 1;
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
      setDownloadNotice(`Popup blocked — downloaded "${filename}". Open it and tap "Save as PDF / Print".`);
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
    setDownloadNotice(`Downloaded "${filename}". Open it in any browser to save as PDF.`);
    setTimeout(() => setDownloadNotice(''), 4000);
  };

  const handleDownloadSolvedJson = () => {
    if (!activeTest || unlockedQuestions.length === 0) return;
    const filename = `${safeFilename(activeTest.title)}_questions.json`;
    triggerBlobDownload(JSON.stringify(unlockedQuestions, null, 2), filename, 'application/json;charset=utf-8');
    setDownloadNotice(`Downloaded "${filename}" (${unlockedQuestions.length} questions).`);
    setTimeout(() => setDownloadNotice(''), 4000);
  };

  const getPaletteStyle = (st, isCurrent) => {
    if (st === 'answered') {
      return {
        borderColor: isCurrent ? tokens.text : tokens.success,
        backgroundColor: tokens.successWash,
        color: tokens.success,
      };
    }
    if (st === 'answered_review') {
      return {
        borderColor: tokens.success,
        backgroundColor: tokens.amberWash,
        color: tokens.amber,
      };
    }
    if (st === 'review') {
      return {
        borderColor: isCurrent ? tokens.text : tokens.amber,
        backgroundColor: tokens.amberWash,
        color: tokens.amber,
      };
    }
    if (st === 'not_answered') {
      return {
        borderColor: isCurrent ? tokens.text : tokens.danger,
        backgroundColor: tokens.dangerWash,
        color: tokens.danger,
      };
    }
    return {
      borderColor: isCurrent ? tokens.text : tokens.borderStrong,
      backgroundColor: tokens.sheet,
      color: tokens.text,
    };
  };

  return (
    <div className="space-y-4">
      <div
        className="space-y-4 rounded-[5px] border p-4 sm:p-5"
        style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
      >
        <div
          className="flex flex-wrap items-start justify-between gap-3 border-b pb-3.5"
          style={{ borderColor: tokens.border }}
        >
          <div>
            <p className="np-mono text-[10.5px] font-semibold uppercase tracking-wider" style={{ color: tokens.success }}>
              Live Uploaded Mocks
            </p>
            <h3 className="np-serif text-[21px] font-medium leading-snug sm:text-[23px]" style={{ color: tokens.text }}>
              Uploaded CBT &amp; OMR Mock Tests ({liveTests.length})
            </h3>
            <p className="mt-0.5 text-[12.5px]" style={{ color: tokens.muted }}>
              Attempt published tests with instant scoring, solutions, and printable PDF scorecards.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Candidate name"
              aria-label="Candidate name"
              className="w-36 rounded-[4px] border px-2.5 py-1.5 text-[12.5px] focus:outline-none"
              style={{
                backgroundColor: tokens.inputBg,
                borderColor: tokens.borderStrong,
                color: tokens.text,
              }}
            />
            <button
              type="button"
              onClick={fetchLiveTests}
              disabled={loadingList}
              className="rounded-[4px] border px-3 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-80 disabled:opacity-60"
              style={{
                backgroundColor: tokens.bg,
                borderColor: tokens.borderStrong,
                color: tokens.text,
              }}
            >
              {loadingList ? 'Refreshing...' : 'Refresh List'}
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'ALL', label: `All (${modeCounts.all})` },
              { id: 'CBT', label: `CBT (${modeCounts.cbt})` },
              { id: 'OMR', label: `OMR (${modeCounts.omr})` },
            ].map((tab) => {
              const active = modeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModeFilter(tab.id)}
                  className="rounded-[4px] border px-3 py-1 text-[12px] font-medium transition-colors"
                  style={{
                    backgroundColor: active ? tokens.text : tokens.bg,
                    borderColor: active ? tokens.text : tokens.borderStrong,
                    color: active ? tokens.bg : tokens.muted,
                  }}
                >
                  {tab.label}
                </button>
              );
            })}

            {examFilterChips.length > 0 && (
              <>
                <span className="mx-1 opacity-40" style={{ color: tokens.faint }}>|</span>
                <button
                  type="button"
                  onClick={() => setExamFilter('ALL')}
                  className="rounded-[4px] border px-2.5 py-1 text-[11.5px] font-medium"
                  style={{
                    backgroundColor: examFilter === 'ALL' ? tokens.primaryWash : tokens.bg,
                    borderColor: examFilter === 'ALL' ? tokens.primary : tokens.border,
                    color: examFilter === 'ALL' ? tokens.primaryInk : tokens.muted,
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
                      className="rounded-[4px] border px-2.5 py-1 text-[11.5px] font-medium"
                      style={{
                        backgroundColor: active ? tokens.primaryWash : tokens.bg,
                        borderColor: active ? tokens.primary : tokens.border,
                        color: active ? tokens.primaryInk : tokens.muted,
                      }}
                    >
                      {code} ({count})
                    </button>
                  );
                })}
              </>
            )}
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search uploaded mock tests by exam or title..."
            className="w-full rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
            style={{
              backgroundColor: tokens.inputBg,
              borderColor: tokens.borderStrong,
              color: tokens.text,
            }}
          />
        </div>

        {(listError || startError) && (
          <div
            className="rounded-[4px] border p-3 text-[12.5px] font-medium"
            style={{
              backgroundColor: tokens.dangerWash,
              borderColor: tokens.danger,
              color: tokens.danger,
            }}
          >
            {startError || listError}
          </div>
        )}

        {loadingList ? (
          <div
            className="rounded-[4px] border border-dashed p-6 text-center text-[13px]"
            style={{ borderColor: tokens.borderStrong, color: tokens.faint, backgroundColor: tokens.bg }}
          >
            Loading published mock tests...
          </div>
        ) : filteredTests.length === 0 ? (
          <div
            className="rounded-[4px] border border-dashed p-6 text-center"
            style={{ borderColor: tokens.borderStrong, backgroundColor: tokens.bg }}
          >
            <p className="text-[13.5px] font-medium" style={{ color: tokens.text }}>
              No published mock tests found for the selected filter.
            </p>
            <p className="mt-1 text-[12px]" style={{ color: tokens.faint }}>
              Publish a test from Admin Desk using a .JSON file, then select Refresh List.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3">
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
                  className="flex h-full flex-col justify-between gap-4 rounded-[5px] border p-4"
                  style={{ backgroundColor: tokens.bg, borderColor: tokens.border }}
                >
                  <div className="space-y-2">
                    <div className="np-mono flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                      <span
                        className="rounded-[3px] border px-2 py-0.5 font-semibold"
                        style={{ borderColor: tokens.borderStrong, color: tokens.text }}
                      >
                        {t.exam_code || t.exam_name || 'EXAM'}
                      </span>
                      <span
                        className="uppercase tracking-wider"
                        style={{ color: omr ? tokens.danger : tokens.primaryInk }}
                      >
                        {modeLabel}
                      </span>
                    </div>

                    <h4 className="np-serif text-[19px] font-medium leading-snug" style={{ color: tokens.text }}>
                      {t.title}
                    </h4>

                    <div
                      className="grid grid-cols-3 divide-x rounded-[4px] border py-2 text-center"
                      style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
                    >
                      <div>
                        <div className="np-mono text-[9.5px] uppercase" style={{ color: tokens.faint }}>Total Qs</div>
                        <div className="np-mono np-tnum text-[12.5px] font-semibold" style={{ color: tokens.text }}>{totalQs} Qs</div>
                      </div>
                      <div style={{ borderColor: tokens.border }}>
                        <div className="np-mono text-[9.5px] uppercase" style={{ color: tokens.faint }}>Duration</div>
                        <div className="np-mono np-tnum text-[12.5px] font-semibold" style={{ color: tokens.primaryInk }}>{dur} Mins</div>
                      </div>
                      <div style={{ borderColor: tokens.border }}>
                        <div className="np-mono text-[9.5px] uppercase" style={{ color: tokens.faint }}>Negative</div>
                        <div className="np-mono np-tnum text-[12.5px] font-semibold" style={{ color: tokens.danger }}>-{neg}</div>
                      </div>
                    </div>

                    <p className="np-mono np-tnum text-[11px]" style={{ color: tokens.muted }}>
                      +{pos} Correct &middot; -{neg} Wrong &middot; {maxMarks} Marks
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isStarting || totalQs === 0}
                    onClick={() => handleStartTest(t)}
                    className="min-h-[38px] w-full rounded-[4px] px-4 py-2 text-[13px] font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
                    style={{
                      backgroundColor: totalQs === 0 ? tokens.stone : tokens.primary,
                      color: totalQs === 0 ? tokens.faint : tokens.primaryText,
                    }}
                  >
                    {isStarting
                      ? 'Loading Test Paper...'
                      : totalQs === 0
                      ? 'No Questions Yet'
                      : `Start ${omr ? 'Mock Test' : 'CBT Mock Test'} \u2192`}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Full-Screen Stationery CBT Player & Scorecard */}
      {playerOpen && activeTest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4"
          style={{ backgroundColor: 'rgba(26, 25, 22, 0.62)', backdropFilter: 'blur(2px)' }}
        >
          <div
            className="flex h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-[6px] border"
            style={{
              backgroundColor: tokens.sheet,
              borderColor: tokens.borderStrong,
              boxShadow: tokens.shadow,
            }}
          >
            {/* Header */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5"
              style={{ backgroundColor: tokens.bg, borderColor: tokens.border }}
            >
              <div className="min-w-0">
                <span className="np-mono text-[10.5px] font-semibold uppercase tracking-wider" style={{ color: tokens.primaryInk }}>
                  {activeTest.exam_code || activeTest.exam_name || 'EXAM'} &middot; +{Number(activeTest.positive_marks) || 1} / -{Number(activeTest.negative_marks) || 0}
                  {saveLabel && playerView === 'TEST' ? ` \u00b7 ${saveLabel}` : ''}
                </span>
                <h2 className="np-serif truncate text-[19px] font-medium" style={{ color: tokens.text }}>
                  {activeTest.title}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {hasHindiTranslation && (
                  <button
                    type="button"
                    onClick={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
                    className="rounded-[4px] border px-2.5 py-1.5 text-[12px] font-medium"
                    style={{ borderColor: tokens.borderStrong, backgroundColor: tokens.sheet, color: tokens.text }}
                  >
                    {lang === 'en' ? 'EN / \u0939\u093f\u0902\u0926\u0940' : '\u0939\u093f\u0902\u0926\u0940 / EN'}
                  </button>
                )}

                {playerView === 'TEST' && (
                  <>
                    <span
                      className="np-mono np-tnum rounded-[4px] border px-2.5 py-1.5 text-[12.5px] font-semibold"
                      style={{
                        borderColor: secondsLeft <= 300 ? tokens.danger : tokens.borderStrong,
                        backgroundColor: secondsLeft <= 300 ? tokens.dangerWash : tokens.stone,
                        color: secondsLeft <= 300 ? tokens.danger : tokens.text,
                      }}
                    >
                      {formatTimer(secondsLeft)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowMobilePalette((prev) => !prev)}
                      className="rounded-[4px] border px-2.5 py-1.5 text-[12px] font-medium lg:hidden"
                      style={{ borderColor: tokens.borderStrong, backgroundColor: tokens.sheet, color: tokens.text }}
                    >
                      Palette ({paletteCounts.answered + paletteCounts.answeredReview}/{questions.length})
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setShowSubmitConfirm(true)}
                      className="rounded-[4px] px-3.5 py-1.5 text-[12px] font-medium text-white disabled:opacity-60"
                      style={{ backgroundColor: tokens.successSolid }}
                    >
                      {submitting ? 'Submitting...' : 'Submit'}
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => (playerView === 'TEST' ? setShowExitConfirm(true) : handleClosePlayer())}
                  className="rounded-[4px] border px-3 py-1.5 text-[12px] font-medium"
                  style={{ borderColor: tokens.borderStrong, color: tokens.muted }}
                >
                  {playerView === 'TEST' ? 'Exit' : 'Close'}
                </button>
              </div>
            </div>

            {playerError && (
              <div
                className="border-b px-4 py-2 text-[12.5px] font-medium"
                style={{ borderColor: tokens.danger, backgroundColor: tokens.dangerWash, color: tokens.danger }}
              >
                Error: {playerError}
              </div>
            )}

            {playerView === 'TEST' && currentQuestion ? (
              <div className="relative flex flex-1 overflow-hidden">
                <div className="flex flex-1 flex-col overflow-hidden">
                  {sections.length > 1 && (
                    <div
                      className="flex items-center gap-1.5 overflow-x-auto border-b px-4 py-2"
                      style={{ borderColor: tokens.border, backgroundColor: tokens.stone }}
                    >
                      {sections.map((sec) => {
                        const active = (currentQuestion.section || 'General').trim() === sec.name;
                        return (
                          <button
                            key={sec.name}
                            type="button"
                            onClick={() => jumpToQuestion(sec.firstIndex)}
                            className="shrink-0 rounded-[4px] border px-2.5 py-1 text-[11.5px] font-medium"
                            style={{
                              backgroundColor: active ? tokens.text : tokens.sheet,
                              borderColor: active ? tokens.text : tokens.borderStrong,
                              color: active ? tokens.bg : tokens.muted,
                            }}
                          >
                            {sec.name} ({sec.count})
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                    <div
                      className="np-mono mb-4 flex items-center justify-between border-b pb-2 text-[11px]"
                      style={{ borderColor: tokens.border }}
                    >
                      <span style={{ color: tokens.primaryInk }}>
                        Question {currentIdx + 1} of {questions.length} &middot; {currentQuestion.section || 'General'}
                      </span>
                      <span style={{ color: tokens.faint }}>Single Choice MCQ</span>
                    </div>

                    <div className="mb-5 text-[15px] font-medium leading-relaxed sm:text-[16px]" style={{ color: tokens.text }}>
                      <MathText text={localizedCurrent.question} katexReady={katexReady} />
                    </div>

                    <div className="space-y-2.5">
                      {localizedCurrent.options.map((opt) => {
                        const selected = answers[currentQKey] === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleSelectOption(opt.id)}
                            className="flex w-full items-start gap-3 rounded-[4px] border px-3.5 py-3 text-left text-[13.5px] transition-colors"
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
                            <span className="pt-0.5">
                              <MathText text={opt.text} katexReady={katexReady} />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div
                    className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 sm:px-5"
                    style={{ borderColor: tokens.border, backgroundColor: tokens.bg }}
                  >
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleMarkReviewAndNext}
                        className="rounded-[4px] border px-3 py-1.5 text-[12px] font-medium"
                        style={{
                          borderColor: tokens.amber,
                          backgroundColor: tokens.amberWash,
                          color: tokens.amber,
                        }}
                      >
                        Mark &amp; Next
                      </button>
                      <button
                        type="button"
                        onClick={handleClearResponse}
                        className="rounded-[4px] border px-3 py-1.5 text-[12px] font-medium"
                        style={{ borderColor: tokens.border, color: tokens.muted }}
                      >
                        Clear
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={currentIdx === 0}
                        onClick={() => jumpToQuestion(currentIdx - 1)}
                        className="rounded-[4px] border px-3.5 py-1.5 text-[12.5px] font-medium disabled:opacity-40"
                        style={{ borderColor: tokens.borderStrong, color: tokens.text }}
                      >
                        &larr; Prev
                      </button>
                      {currentIdx < questions.length - 1 ? (
                        <button
                          type="button"
                          onClick={handleSaveAndNext}
                          className="rounded-[4px] px-4 py-1.5 text-[12.5px] font-medium"
                          style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
                        >
                          Save &amp; Next &rarr;
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowSubmitConfirm(true)}
                          className="rounded-[4px] px-4 py-1.5 text-[12.5px] font-medium text-white"
                          style={{ backgroundColor: tokens.successSolid }}
                        >
                          Submit Test
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Question Palette */}
                <aside
                  className={`${
                    showMobilePalette ? 'absolute inset-y-0 right-0 z-30 flex w-72 max-w-[85vw]' : 'hidden'
                  } flex-col border-l p-4 lg:static lg:flex lg:w-72`}
                  style={{
                    backgroundColor: tokens.stone,
                    borderColor: tokens.border,
                    boxShadow: showMobilePalette ? tokens.shadow : 'none',
                  }}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="np-mono text-[10.5px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                      Question Palette
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowMobilePalette(false)}
                      className="rounded-[3px] border px-2 py-0.5 text-[11px] lg:hidden"
                      style={{ borderColor: tokens.borderStrong, backgroundColor: tokens.sheet, color: tokens.text }}
                    >
                      Close
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto pr-1">
                    <div className="grid grid-cols-5 gap-2">
                      {questions.map((q, idx) => {
                        const key = q.id || `q_${idx + 1}`;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => jumpToQuestion(idx)}
                            className="np-mono np-tnum h-9 rounded-[4px] border text-[12px] font-semibold transition-colors"
                            style={getPaletteStyle(statuses[key], idx === currentIdx)}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div
                    className="mt-3 grid grid-cols-2 gap-1.5 rounded-[4px] border p-2.5 text-[10.5px]"
                    style={{ backgroundColor: tokens.sheet, borderColor: tokens.border, color: tokens.muted }}
                  >
                    <div>Answered: <strong>{paletteCounts.answered}</strong></div>
                    <div>Marked: <strong>{paletteCounts.review}</strong></div>
                    <div>Not Ans: <strong>{paletteCounts.notAnswered}</strong></div>
                    <div>Ans &amp; Rev: <strong>{paletteCounts.answeredReview}</strong></div>
                    <div className="col-span-2">Not Visited: <strong>{paletteCounts.notVisited}</strong></div>
                  </div>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setShowSubmitConfirm(true)}
                    className="mt-3 min-h-[40px] w-full rounded-[4px] px-4 py-2 text-[13px] font-medium disabled:opacity-60"
                    style={{ backgroundColor: tokens.text, color: tokens.bg }}
                  >
                    {submitting ? 'Evaluating...' : 'Finish & Evaluate Scorecard'}
                  </button>
                </aside>
              </div>
            ) : (
              /* Evaluated Scorecard & Solutions */
              <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
                <div
                  className="space-y-4 rounded-[5px] border p-5"
                  style={{ backgroundColor: tokens.bg, borderColor: tokens.border }}
                >
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 border-b pb-3"
                    style={{ borderColor: tokens.border }}
                  >
                    <div>
                      <p className="np-mono text-[10.5px] font-semibold uppercase tracking-wider" style={{ color: tokens.success }}>
                        Test Evaluated
                      </p>
                      <h3 className="np-serif text-[22px] font-medium" style={{ color: tokens.text }}>
                        {activeTest.title} &mdash; Scorecard
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownloadPdf('SCORECARD')}
                        className="rounded-[4px] px-3.5 py-1.5 text-[12px] font-medium"
                        style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
                      >
                        Download PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadPdf('PAPER')}
                        className="rounded-[4px] border px-3 py-1.5 text-[12px] font-medium"
                        style={{ borderColor: tokens.borderStrong, backgroundColor: tokens.sheet, color: tokens.text }}
                      >
                        Paper PDF
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadScorecardHtml}
                        className="rounded-[4px] border px-2.5 py-1.5 text-[12px] font-medium"
                        style={{ borderColor: tokens.border, color: tokens.muted }}
                      >
                        .html
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadSolvedJson}
                        className="rounded-[4px] border px-2.5 py-1.5 text-[12px] font-medium"
                        style={{ borderColor: tokens.border, color: tokens.muted }}
                      >
                        .json
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartTest(activeTest)}
                        className="rounded-[4px] border px-3 py-1.5 text-[12px] font-medium"
                        style={{ borderColor: tokens.borderStrong, backgroundColor: tokens.stone, color: tokens.text }}
                      >
                        Reattempt
                      </button>
                    </div>
                  </div>

                  {downloadNotice && (
                    <div
                      className="rounded-[4px] border px-3 py-2 text-[12px] font-medium"
                      style={{
                        borderColor: tokens.primary,
                        backgroundColor: tokens.primaryWash,
                        color: tokens.primaryInk,
                      }}
                    >
                      {downloadNotice}
                    </div>
                  )}

                  {resultSummary && (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                      {[
                        { label: 'Score', val: `${resultSummary.score} / ${resultSummary.maxScore}`, color: tokens.primaryInk },
                        { label: 'Correct', val: resultSummary.correct, color: tokens.success },
                        { label: 'Wrong', val: resultSummary.wrong, color: tokens.danger },
                        { label: 'Skipped', val: resultSummary.unattempted, color: tokens.muted },
                        { label: 'Accuracy', val: `${accuracyPct}%`, color: tokens.text },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="rounded-[4px] border p-3 text-center"
                          style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
                        >
                          <div className="np-mono text-[10px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                            {stat.label}
                          </div>
                          <div className="np-serif np-tnum mt-1 text-[21px] font-semibold" style={{ color: stat.color }}>
                            {stat.val}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {subjectBreakdown.length > 1 && (
                    <div className="space-y-2 border-t pt-3" style={{ borderColor: tokens.border }}>
                      <p className="np-mono text-[10px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                        Section-wise accuracy
                      </p>
                      {subjectBreakdown.map((sec) => (
                        <div key={sec.name} className="grid grid-cols-12 items-center gap-2 text-[12px]">
                          <span className="col-span-4 truncate font-medium" style={{ color: tokens.muted }}>
                            {sec.name}
                          </span>
                          <div className="col-span-6 h-2 overflow-hidden rounded-full" style={{ backgroundColor: tokens.stone }}>
                            <div
                              className="h-full"
                              style={{ width: `${sec.pct}%`, backgroundColor: tokens.primary }}
                            />
                          </div>
                          <span className="np-mono np-tnum col-span-2 text-right font-semibold" style={{ color: tokens.text }}>
                            {sec.pct}%
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'ALL', label: `All (${unlockedQuestions.length})` },
                    { id: 'CORRECT', label: `Correct (${resultSummary?.correct || 0})` },
                    { id: 'WRONG', label: `Wrong (${resultSummary?.wrong || 0})` },
                    { id: 'UNATTEMPTED', label: `Unattempted (${resultSummary?.unattempted || 0})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setReviewFilter(tab.id)}
                      className="rounded-[4px] border px-3 py-1 text-[12px] font-medium"
                      style={{
                        backgroundColor: reviewFilter === tab.id ? tokens.text : tokens.sheet,
                        borderColor: reviewFilter === tab.id ? tokens.text : tokens.borderStrong,
                        color: reviewFilter === tab.id ? tokens.bg : tokens.muted,
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {filteredReviewItems.map(({ q, idx, key, chosen, outcome }) => {
                    const loc = lang === 'hi' && q.hi?.question ? q.hi : q.en || {};
                    const opts =
                      Array.isArray(loc.options) && loc.options.length === 4
                        ? loc.options
                        : q.en?.options || [];
                    const solutionText = loc.solution || q.en?.solution || '';

                    return (
                      <div
                        key={key}
                        className="space-y-2.5 rounded-[5px] border p-4"
                        style={{ backgroundColor: tokens.bg, borderColor: tokens.border }}
                      >
                        <div className="np-mono flex items-center justify-between text-[11px]">
                          <span style={{ color: tokens.faint }}>Q.{idx + 1} &middot; {q.section || 'General'}</span>
                          <span
                            className="font-semibold uppercase"
                            style={{
                              color:
                                outcome === 'CORRECT'
                                  ? tokens.success
                                  : outcome === 'WRONG'
                                  ? tokens.danger
                                  : tokens.faint,
                            }}
                          >
                            {outcome}
                          </span>
                        </div>
                        <div className="text-[13.5px] font-medium" style={{ color: tokens.text }}>
                          <MathText text={loc.question || q.en?.question || ''} katexReady={katexReady} />
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {opts.map((opt) => {
                            const isCorrectOpt = opt.id === q.correctOptionId;
                            const isUserWrong = chosen === opt.id && !isCorrectOpt;
                            return (
                              <div
                                key={opt.id}
                                className="flex items-start gap-2 rounded-[4px] border p-2 text-[12.5px]"
                                style={{
                                  borderColor: isCorrectOpt
                                    ? tokens.success
                                    : isUserWrong
                                    ? tokens.danger
                                    : tokens.border,
                                  backgroundColor: isCorrectOpt
                                    ? tokens.successWash
                                    : isUserWrong
                                    ? tokens.dangerWash
                                    : tokens.sheet,
                                  color: isCorrectOpt
                                    ? tokens.success
                                    : isUserWrong
                                    ? tokens.danger
                                    : tokens.muted,
                                }}
                              >
                                <span className="np-mono font-semibold">({opt.id})</span>
                                <MathText text={opt.text} katexReady={katexReady} />
                              </div>
                            );
                          })}
                        </div>
                        {solutionText && (
                          <div
                            className="rounded-[4px] border p-2.5 text-[12px]"
                            style={{
                              borderColor: tokens.amber,
                              backgroundColor: tokens.amberWash,
                              color: tokens.text,
                            }}
                          >
                            <strong>Solution: </strong>
                            <MathText text={solutionText} katexReady={katexReady} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Submit Confirmation */}
            {showSubmitConfirm && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center p-4"
                style={{ backgroundColor: 'rgba(26, 25, 22, 0.6)' }}
              >
                <div
                  className="w-full max-w-sm space-y-4 rounded-[6px] border p-5"
                  style={{
                    backgroundColor: tokens.sheet,
                    borderColor: tokens.borderStrong,
                    boxShadow: tokens.shadow,
                  }}
                >
                  <h4 className="np-serif text-[20px] font-medium" style={{ color: tokens.text }}>
                    Submit Mock Test?
                  </h4>
                  <div className="grid grid-cols-3 gap-2 text-center text-[11.5px]">
                    <div className="rounded-[4px] border p-2" style={{ borderColor: tokens.success, backgroundColor: tokens.successWash, color: tokens.success }}>
                      <div className="np-mono text-[16px] font-semibold">{Object.keys(answers).length}</div>
                      <div>Answered</div>
                    </div>
                    <div className="rounded-[4px] border p-2" style={{ borderColor: tokens.amber, backgroundColor: tokens.amberWash, color: tokens.amber }}>
                      <div className="np-mono text-[16px] font-semibold">{paletteCounts.review + paletteCounts.answeredReview}</div>
                      <div>Marked</div>
                    </div>
                    <div className="rounded-[4px] border p-2" style={{ borderColor: tokens.borderStrong, backgroundColor: tokens.stone, color: tokens.text }}>
                      <div className="np-mono text-[16px] font-semibold">{Math.max(0, questions.length - Object.keys(answers).length)}</div>
                      <div>Left</div>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSubmitConfirm(false)}
                      className="rounded-[4px] border px-3.5 py-2 text-[12px] font-medium"
                      style={{ borderColor: tokens.borderStrong, color: tokens.text }}
                    >
                      Continue Test
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={submitCurrentAttempt}
                      className="rounded-[4px] px-4 py-2 text-[12px] font-medium text-white disabled:opacity-60"
                      style={{ backgroundColor: tokens.successSolid }}
                    >
                      {submitting ? 'Submitting...' : 'Confirm Submit'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Exit Confirmation */}
            {showExitConfirm && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center p-4"
                style={{ backgroundColor: 'rgba(26, 25, 22, 0.6)' }}
              >
                <div
                  className="w-full max-w-sm space-y-4 rounded-[6px] border p-5"
                  style={{
                    backgroundColor: tokens.sheet,
                    borderColor: tokens.borderStrong,
                    boxShadow: tokens.shadow,
                  }}
                >
                  <h4 className="np-serif text-[20px] font-medium" style={{ color: tokens.text }}>
                    Exit Mock Test?
                  </h4>
                  <p className="text-[12.5px] leading-relaxed" style={{ color: tokens.muted }}>
                    Your active session will close. Submit instead if you want to generate your scorecard and solutions.
                  </p>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowExitConfirm(false)}
                      className="rounded-[4px] border px-3.5 py-2 text-[12px] font-medium"
                      style={{ borderColor: tokens.borderStrong, color: tokens.text }}
                    >
                      Stay in Test
                    </button>
                    <button
                      type="button"
                      onClick={handleClosePlayer}
                      className="rounded-[4px] px-4 py-2 text-[12px] font-medium text-white"
                      style={{ backgroundColor: tokens.dangerSolid }}
                    >
                      Exit Anyway
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
