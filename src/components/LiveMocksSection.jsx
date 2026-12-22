import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';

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
link.href = https://cdn.jsdelivr.net/npm/katex@${KATEX_VERSION}/dist/katex.min.css;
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
script.src = https://cdn.jsdelivr.net/npm/katex@${KATEX_VERSION}/dist/katex.min.js;
script.defer = true;
script.crossOrigin = 'anonymous';
script.onload = onReady;
document.head.appendChild(script);
}

function escapeHtml(value) {
return String(value ?? '')
.replace(/&/g, '&')
.replace(/</g, '<')
.replace(/>/g, '>')
.replace(/"/g, '"')
.replace(/'/g, ''');
}

function safeFilename(name) {
return (
String(name || 'notespyq_mock')
.toLowerCase()
.replace(/[^a-z0-9]+/g, '')
.replace(/^+|_+$/g, '')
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

function buildScorecardHtml({
test,
studentName,
lang,
resultSummary,
unlockedQuestions,
answers,
accuracyPct
}) {
const title = escapeHtml(test?.title || 'Mock Test');
const examCode = escapeHtml(test?.exam_code || test?.exam_name || 'EXAM');
const candidate = escapeHtml(studentName || 'Aspirant');
const dateStr = escapeHtml(new Date().toLocaleString('en-IN'));
const pos = Number(test?.positive_marks) || 1;
const neg = Number(test?.negative_marks) || 0;
const score = escapeHtml(resultSummary?.score ?? 0);
const maxScore = escapeHtml(resultSummary?.maxScore ?? 0);
const correct = escapeHtml(resultSummary?.correct ?? 0);
const wrong = escapeHtml(resultSummary?.wrong ?? 0);
const unattempted = escapeHtml(resultSummary?.unattempted ?? 0);
const acc = escapeHtml(accuracyPct ?? 0);

const itemsHtml = (unlockedQuestions || [])
.map((q, idx) => {
const key = q.id || q_${idx + 1};
const chosen = answers[key] || null;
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
      const isCorrectOpt = opt.id === q.correctOptionId;
      const isUserWrong = chosen === opt.id && !isCorrectOpt;
      const cls = isCorrectOpt
        ? 'opt opt-correct'
        : isUserWrong
        ? 'opt opt-wrong'
        : 'opt';
      return `<div class="${cls}"><strong>(${escapeHtml(opt.id)})</strong> ${escapeHtml(
        opt.text
      )}</div>`;
    })
    .join('');

  const solutionHtml = solutionText
    ? `<div class="solution"><strong>Solution:</strong> ${escapeHtml(solutionText)}</div>`
    : '';

  return `
    <div class="q-card">
      <div class="q-head">
        <span class="q-meta">Q.${idx + 1} &bull; ${escapeHtml(q.section || 'General')}</span>
        <span class="badge ${badgeClass}">${outcome}</span>
      </div>
      <div class="q-text">${escapeHtml(loc.question || q.en?.question || '')}</div>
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


const closeScript = '<' + '/script>';

return `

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
        displayMode: true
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
        displayMode: false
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

return <span className={whitespace-pre-line ${className}}>{rendered};
}

async function safeParseJson(response) {
const rawText = await response.text();
try {
return JSON.parse(rawText);
} catch (_) {
if (response.status === 404) {
throw new Error('Mock Engine API (/api/mock-engine) was not found (404).');
}
throw new Error(Unexpected server response (HTTP ${response.status}).);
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
return ${String(h).padStart(2, '0')}:${mm}:${ss};
}
return ${mm}:${ss};
}

export default function LiveMocksSection({ initialMode = 'ALL', onStartLiveTest }) {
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
body: JSON.stringify({ action: 'list-tests' })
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
const cbt = liveTests.filter((t) => (t.mode || 'CBT').toUpperCase() === 'CBT').length;
const omr = liveTests.filter((t) => (t.mode || '').toUpperCase() === 'OMR').length;
return { all: liveTests.length, cbt, omr };
}, [liveTests]);

const testsInMode = useMemo(() => {
if (modeFilter === 'ALL') return liveTests;
return liveTests.filter((t) => (t.mode || 'CBT').toUpperCase() === modeFilter);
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
timeLeft: secondsLeftRef.current
})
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
      answers: answersRef.current
    })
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
studentName: studentName.trim() || 'Aspirant'
})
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
const currentQKey = currentQuestion ? currentQuestion.id || q_${currentIdx + 1} : '';
const localizedCurrent = useMemo(() => {
if (!currentQuestion) return { question: '', options: [] };
const preferred = lang === 'hi' ? currentQuestion.hi : currentQuestion.en;
const fallback = currentQuestion.en || { question: '', options: [] };
return {
question: preferred?.question || fallback.question || '',
options:
Array.isArray(preferred?.options) && preferred.options.length === 4
? preferred.options
: fallback.options || []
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
const key = target.id || q_${idx + 1};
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
[currentQKey]: hasAns ? 'answered' : 'not_answered'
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
[currentQKey]: hasAns ? 'answered_review' : 'review'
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
const key = q.id || q_${idx + 1};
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

const handleDownloadScorecardHtml = () => {
if (!activeTest || unlockedQuestions.length === 0) return;
const html = buildScorecardHtml({
test: activeTest,
studentName: studentName.trim() || 'Aspirant',
lang,
resultSummary,
unlockedQuestions,
answers,
accuracyPct
});
const filename = ${safeFilename(activeTest.title)}_scorecard.html;
triggerBlobDownload(html, filename, 'text/html;charset=utf-8');
setDownloadNotice(Downloaded "${filename}". Open it in any browser to view or print as PDF.);
setTimeout(() => setDownloadNotice(''), 4000);
};

const handleDownloadSolvedJson = () => {
if (!activeTest || unlockedQuestions.length === 0) return;
const filename = ${safeFilename(activeTest.title)}_questions.json;
const jsonContent = JSON.stringify(unlockedQuestions, null, 2);
triggerBlobDownload(jsonContent, filename, 'application/json;charset=utf-8');
setDownloadNotice(Downloaded "${filename}" (${unlockedQuestions.length} questions with solutions).);
setTimeout(() => setDownloadNotice(''), 4000);
};

const getPaletteButtonClass = (st, isCurrent) => {
let base = 'bg-white border-2 border-[#CBD5E1] text-[#111827]';
if (st === 'answered') base = 'bg-[#15803D] border-2 border-[#166534] text-white';
else if (st === 'answered_review') {
base = 'bg-[#7E22CE] border-2 border-[#22C55E] text-white ring-2 ring-[#22C55E]';
} else if (st === 'review') base = 'bg-[#7E22CE] border-2 border-[#581C87] text-white';
else if (st === 'not_answered') base = 'bg-[#DC2626] border-2 border-[#991B1B] text-white';
return ${base} ${isCurrent ? 'ring-2 ring-offset-2 ring-[#1D4ED8] scale-105' : ''};
};

return (

{/* Live Uploaded Mock Tests Card */}





Live Published Tests


Full Question Banks



Uploaded CBT & OMR Mock Tests ({liveTests.length})


Attempt full-length tests uploaded from your Admin Desk with instant scoring, solutions, and downloadable scorecards.



      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={studentName}
          onChange={(e) => setStudentName(e.target.value)}
          placeholder="Your Name"
          aria-label="Student name"
          className="w-36 rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-2.5 py-1.5 text-xs font-bold text-[#111827]"
        />
        <button
          type="button"
          onClick={fetchLiveTests}
          disabled={loadingList}
          className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-1.5 text-xs font-black text-[#111827] transition hover:bg-[#FEF08A] disabled:opacity-60"
        >
          {loadingList ? 'Refreshing...' : 'Refresh List'}
        </button>
      </div>
    </div>

    {/* Filters Row: Mode + Exam Chips + Search */}
    <div className="mb-4 space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'ALL', label: `All Live (${modeCounts.all})` },
          { id: 'CBT', label: `CBT (${modeCounts.cbt})` },
          { id: 'OMR', label: `OMR (${modeCounts.omr})` }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setModeFilter(tab.id)}
            className={`rounded-lg border-2 border-[#111827] px-3 py-1 text-xs font-black transition ${
              modeFilter === tab.id
                ? 'bg-[#111827] text-white'
                : 'bg-white text-[#111827] hover:bg-[#EFF6FF]'
            }`}
          >
            {tab.label}
          </button>
        ))}

        {examFilterChips.length > 0 && (
          <>
            <span className="mx-1 text-[#111827]/30">|</span>
            <button
              type="button"
              onClick={() => setExamFilter('ALL')}
              className={`rounded-lg border-2 border-[#111827] px-2.5 py-1 text-[11px] font-black transition ${
                examFilter === 'ALL'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-[#FDFBF2] text-[#111827] hover:bg-[#EFF6FF]'
              }`}
            >
              All Exams
            </button>
            {examFilterChips.map(([code, count]) => (
              <button
                key={code}
                type="button"
                onClick={() => setExamFilter(code)}
                className={`rounded-lg border-2 border-[#111827] px-2.5 py-1 text-[11px] font-black transition ${
                  examFilter === code
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-[#FDFBF2] text-[#111827] hover:bg-[#EFF6FF]'
                }`}
              >
                {code} ({count})
              </button>
            ))}
          </>
        )}
      </div>

      <input
        type="text"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search uploaded mock tests by exam or title..."
        className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-bold text-[#111827]"
      />
    </div>

    {/* Error Messages */}
    {(listError || startError) && (
      <div className="mb-4 rounded-lg border-2 border-[#DC2626] bg-[#FEF2F2] p-3 text-xs font-black text-[#DC2626]">
        {startError || listError}
      </div>
    )}

    {/* Loading / Empty / Tests Grid */}
    {loadingList ? (
      <div className="rounded-lg border-2 border-dashed border-[#111827]/30 bg-[#FDFBF2] p-6 text-center text-xs font-bold text-[#111827]/70">
        Loading published mock tests...
      </div>
    ) : filteredTests.length === 0 ? (
      <div className="rounded-lg border-2 border-dashed border-[#111827]/30 bg-[#FDFBF2] p-6 text-center">
        <p className="text-xs font-black text-[#111827]">
          No published mock tests found for the selected filter.
        </p>
        <p className="mt-1 text-[11px] font-medium text-[#111827]/70">
          Publish a test from Admin Desk using a .JSON file or AI generator, then click Refresh List.
        </p>
      </div>
    ) : (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredTests.map((t) => {
          const modeLabel = (t.mode || 'CBT').toUpperCase() === 'OMR' ? 'OMR MODE' : 'CBT MODE';
          const pos = Number(t.positive_marks) || 1;
          const neg = Number(t.negative_marks) || 0;
          const totalQs = Number(t.total_questions) || 0;
          const dur = Number(t.duration_minutes) || 60;
          const maxMarks = Number((totalQs * pos).toFixed(2));
          const isStarting = startingTestId === t.id;

          return (
            <div
              key={t.id}
              className="flex flex-col justify-between rounded-xl border-2 border-[#111827] bg-[#FDFBF2] p-4 shadow-[3px_3px_0px_#111827]"
            >
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded border-2 border-[#111827] bg-white px-2 py-0.5 text-[10px] font-black uppercase text-[#111827]">
                    {t.exam_code || t.exam_name || 'EXAM'}
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 text-[10px] font-black uppercase ${
                      modeLabel === 'OMR MODE'
                        ? 'border-[#BE123C] bg-[#FFE4E6] text-[#BE123C]'
                        : 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                    }`}
                  >
                    {modeLabel}
                  </span>
                </div>

                <h4 className="text-base font-black leading-snug text-[#1D4ED8]">
                  {t.title}
                </h4>

                <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border-2 border-[#111827] bg-white p-2 text-center">
                  <div>
                    <div className="text-[9px] font-black uppercase text-[#111827]/60">
                      Total Qs
                    </div>
                    <div className="text-xs font-black text-[#111827]">{totalQs} Qs</div>
                  </div>
                  <div className="border-x border-[#111827]/15">
                    <div className="text-[9px] font-black uppercase text-[#111827]/60">
                      Duration
                    </div>
                    <div className="text-xs font-black text-[#1D4ED8]">{dur} Mins</div>
                  </div>
                  <div>
                    <div className="text-[9px] font-black uppercase text-[#111827]/60">
                      Negative
                    </div>
                    <div className="text-xs font-black text-[#DC2626]">-{neg}</div>
                  </div>
                </div>

                <p className="mt-2 text-[11px] font-bold text-[#111827]/80">
                  +{pos} Correct • -{neg} Wrong • {maxMarks} Marks
                </p>
              </div>

              <button
                type="button"
                disabled={isStarting || totalQs === 0}
                onClick={() => handleStartTest(t)}
                className="mt-4 w-full rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-3 py-2.5 text-xs font-black text-white shadow-[2px_2px_0px_#111827] transition hover:bg-[#1E40AF] disabled:opacity-60"
              >
                {isStarting
                  ? 'Loading Test Paper...'
                  : totalQs === 0
                  ? 'No Questions Yet'
                  : `Start ${modeLabel === 'OMR MODE' ? 'Mock Test' : 'CBT Mock Test'} →`}
              </button>
            </div>
          );
        })}
      </div>
    )}
  </div>

  {/* Full-Screen Bilingual CBT Player & Scorecard Modal */}
  {playerOpen && activeTest && (
    <div className="fixed inset-0 z-[100] flex flex-col bg-[#F1F5F9]">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111827] bg-[#0F172A] px-3 py-2.5 text-white sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="shrink-0 rounded bg-[#1D4ED8] px-2 py-0.5 text-[10px] font-black uppercase">
            {activeTest.exam_code || activeTest.exam_name || 'EXAM'}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-xs font-black sm:text-sm">{activeTest.title}</h2>
            <p className="text-[10px] font-medium text-slate-300">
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
              className="rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1 text-[11px] font-black text-white hover:bg-slate-700"
            >
              {lang === 'en' ? 'EN / हिन्दी' : 'हिन्दी / EN'}
            </button>
          )}

          {playerView === 'TEST' && (
            <>
              <div
                className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-black ${
                  secondsLeft <= 300
                    ? 'border-red-400 bg-red-900/60 text-red-200'
                    : 'border-amber-400/60 bg-slate-800 text-amber-300'
                }`}
              >
                {formatTimer(secondsLeft)}
              </div>
              <button
                type="button"
                onClick={() => setShowMobilePalette((prev) => !prev)}
                className="rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1 text-[11px] font-black text-white lg:hidden"
              >
                Palette ({paletteCounts.answered + paletteCounts.answeredReview}/{questions.length})
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowSubmitConfirm(true)}
                className="rounded-lg bg-[#15803D] px-3 py-1 text-[11px] font-black text-white hover:bg-[#166534] disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit'}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => (playerView === 'TEST' ? setShowExitConfirm(true) : handleClosePlayer())}
            className="rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1 text-[11px] font-black text-slate-200 hover:bg-red-700 hover:text-white"
          >
            {playerView === 'TEST' ? 'Exit' : 'Close'}
          </button>
        </div>
      </div>

      {playerError && (
        <div className="border-b-2 border-[#DC2626] bg-[#FEF2F2] px-4 py-2 text-xs font-black text-[#DC2626]">
          Error: {playerError}
        </div>
      )}

      {playerView === 'TEST' && currentQuestion ? (
        <div className="relative flex flex-1 overflow-hidden">
          {/* Left Question Workspace */}
          <div className="flex flex-1 flex-col overflow-hidden bg-white">
            {/* Section Tabs */}
            {sections.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-200 bg-[#F8FAFC] px-3 py-2 sm:px-5">
                {sections.map((sec) => {
                  const isActiveSec = (currentQuestion.section || 'General').trim() === sec.name;
                  return (
                    <button
                      key={sec.name}
                      type="button"
                      onClick={() => jumpToQuestion(sec.firstIndex)}
                      className={`shrink-0 rounded-md border px-2.5 py-1 text-[11px] font-black transition ${
                        isActiveSec
                          ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {sec.name} ({sec.count})
                    </button>
                  );
                })}
              </div>
            )}

            {/* Question Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg border border-[#1D4ED8] bg-[#EFF6FF] px-2.5 py-1 font-mono text-xs font-black text-[#1D4ED8]">
                    Question {currentIdx + 1} of {questions.length}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                    {currentQuestion.section || 'General'}
                  </span>
                </div>
                <div className="font-mono text-xs font-black">
                  <span className="text-[#15803D]">+{Number(activeTest.positive_marks) || 1}</span>
                  {' / '}
                  <span className="text-[#DC2626]">-{Number(activeTest.negative_marks) || 0}</span>
                </div>
              </div>

              <div className="mb-5 text-sm font-semibold leading-relaxed text-[#111827] sm:text-base">
                <MathText text={localizedCurrent.question} katexReady={katexReady} />
              </div>

              <div className="space-y-2.5">
                {localizedCurrent.options.map((opt) => {
                  const isSelected = answers[currentQKey] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectOption(opt.id)}
                      className={`flex w-full items-start gap-3 rounded-xl border-2 p-3 text-left transition ${
                        isSelected
                          ? 'border-[#1D4ED8] bg-[#EFF6FF] shadow-sm'
                          : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 font-mono text-xs font-black ${
                          isSelected
                            ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                            : 'border-slate-300 bg-slate-100 text-slate-700'
                        }`}
                      >
                        {opt.id}
                      </span>
                      <span className="pt-0.5 text-sm font-medium text-[#111827]">
                        <MathText text={opt.text} katexReady={katexReady} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Action Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-slate-200 bg-[#F8FAFC] px-3 py-2.5 sm:px-5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearResponse}
                  className="rounded-lg border-2 border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-black text-slate-700 hover:bg-slate-100 sm:text-xs"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={handleMarkReviewAndNext}
                  className="rounded-lg border-2 border-purple-700 bg-purple-50 px-2.5 py-1.5 text-[11px] font-black text-purple-800 hover:bg-purple-100 sm:text-xs"
                >
                  Mark Review &amp; Next
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => jumpToQuestion(currentIdx - 1)}
                  className="rounded-lg border-2 border-slate-300 bg-white px-3 py-1.5 text-[11px] font-black text-slate-700 hover:bg-slate-100 disabled:opacity-40 sm:text-xs"
                >
                  ← Prev
                </button>
                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={handleSaveAndNext}
                    className="rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-4 py-1.5 text-[11px] font-black text-white hover:bg-[#1E40AF] sm:text-xs"
                  >
                    Save &amp; Next →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowSubmitConfirm(true)}
                    className="rounded-lg border-2 border-[#111827] bg-[#15803D] px-4 py-1.5 text-[11px] font-black text-white hover:bg-[#166534] sm:text-xs"
                  >
                    Submit Test
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Question Palette Sidebar (Desktop + Mobile Overlay) */}
          <aside
            className={`${
              showMobilePalette ? 'absolute inset-y-0 right-0 z-30 flex w-72 shadow-2xl' : 'hidden'
            } flex-col border-l-2 border-[#111827] bg-[#FDFBF2] p-4 lg:static lg:flex lg:w-80`}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-black text-[#111827]">Question Palette</h3>
              <button
                type="button"
                onClick={() => setShowMobilePalette(false)}
                className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-bold lg:hidden"
              >
                Close
              </button>
            </div>

            {/* Legend */}
            <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-lg border-2 border-[#111827]/15 bg-white p-2.5 text-[10px] font-bold text-[#111827]">
              <div className="flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded bg-[#15803D]" />
                <span>Answered ({paletteCounts.answered})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded bg-[#DC2626]" />
                <span>Not Answered ({paletteCounts.notAnswered})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded bg-[#7E22CE]" />
                <span>Review ({paletteCounts.review})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded border-2 border-[#22C55E] bg-[#7E22CE]" />
                <span>Ans &amp; Rev ({paletteCounts.answeredReview})</span>
              </div>
              <div className="col-span-2 flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded border-2 border-[#CBD5E1] bg-white" />
                <span>Not Visited ({paletteCounts.notVisited})</span>
              </div>
            </div>

            {/* Number Grid */}
            <div className="flex-1 overflow-y-auto pr-1">
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const key = q.id || `q_${idx + 1}`;
                  const st = statuses[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => jumpToQuestion(idx)}
                      className={`h-9 rounded-lg font-mono text-xs font-black transition ${getPaletteButtonClass(
                        st,
                        idx === currentIdx
                      )}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => setShowSubmitConfirm(true)}
              className="mt-3 w-full rounded-xl border-2 border-[#111827] bg-[#15803D] py-2.5 text-xs font-black text-white shadow-[3px_3px_0px_#111827] hover:bg-[#166534] disabled:opacity-60"
            >
              {submitting ? 'Evaluating...' : 'Finish & View Scorecard'}
            </button>
          </aside>
        </div>
      ) : (
        /* Scorecard & Solution Review View */
        <div className="flex-1 overflow-y-auto bg-[#FDFBF2] p-4 sm:p-6">
          <div className="mx-auto max-w-4xl space-y-5">
            <div className="rounded-xl border-2 border-[#111827] bg-white p-5 shadow-[4px_4px_0px_#111827]">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111827]/15 pb-3">
                <div>
                  <span className="inline-block rounded border border-[#15803D] bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-black uppercase text-[#15803D]">
                    Test Evaluated
                  </span>
                  <h3 className="mt-1 text-xl font-black text-[#111827]">
                    {activeTest.title} — Scorecard
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadScorecardHtml}
                    className="rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-3 py-1.5 text-xs font-black text-white hover:bg-[#1E40AF]"
                  >
                    Download Sheet (.html)
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSolvedJson}
                    className="rounded-lg border-2 border-[#111827] bg-white px-3 py-1.5 text-xs font-black text-[#111827] hover:bg-slate-100"
                  >
                    Download .json
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartTest(activeTest)}
                    className="rounded-lg border-2 border-[#111827] bg-[#FEF08A] px-3 py-1.5 text-xs font-black text-[#111827] hover:bg-yellow-300"
                  >
                    Reattempt
                  </button>
                  <button
                    type="button"
                    onClick={handleClosePlayer}
                    className="rounded-lg border-2 border-[#111827] bg-[#111827] px-3 py-1.5 text-xs font-black text-white"
                  >
                    Back to Tests
                  </button>
                </div>
              </div>

              {downloadNotice && (
                <div className="mb-3 rounded-lg border border-[#1D4ED8] bg-[#EFF6FF] px-3 py-2 text-xs font-bold text-[#1D4ED8]">
                  {downloadNotice}
                </div>
              )}

              {resultSummary && (
                <div className="grid grid-cols-2 gap-3 text-center sm:grid-cols-5">
                  <div className="rounded-lg border-2 border-[#1D4ED8] bg-[#EFF6FF] p-3">
                    <div className="text-[10px] font-black uppercase text-[#1D4ED8]">Score</div>
                    <div className="mt-0.5 font-mono text-lg font-black text-[#111827]">
                      {resultSummary.score} / {resultSummary.maxScore}
                    </div>
                  </div>
                  <div className="rounded-lg border-2 border-[#15803D] bg-[#DCFCE7] p-3">
                    <div className="text-[10px] font-black uppercase text-[#15803D]">Correct</div>
                    <div className="mt-0.5 font-mono text-lg font-black text-[#15803D]">
                      {resultSummary.correct}
                    </div>
                  </div>
                  <div className="rounded-lg border-2 border-[#DC2626] bg-[#FEF2F2] p-3">
                    <div className="text-[10px] font-black uppercase text-[#DC2626]">Wrong</div>
                    <div className="mt-0.5 font-mono text-lg font-black text-[#DC2626]">
                      {resultSummary.wrong}
                    </div>
                  </div>
                  <div className="rounded-lg border-2 border-slate-300 bg-slate-100 p-3">
                    <div className="text-[10px] font-black uppercase text-slate-600">
                      Unattempted
                    </div>
                    <div className="mt-0.5 font-mono text-lg font-black text-slate-800">
                      {resultSummary.unattempted}
                    </div>
                  </div>
                  <div className="col-span-2 rounded-lg border-2 border-[#D97706] bg-[#FEF3C7] p-3 sm:col-span-1">
                    <div className="text-[10px] font-black uppercase text-[#92400E]">
                      Accuracy
                    </div>
                    <div className="mt-0.5 font-mono text-lg font-black text-[#92400E]">
                      {accuracyPct}%
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Review Filters */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'ALL', label: `All (${unlockedQuestions.length})` },
                { id: 'CORRECT', label: `Correct (${resultSummary?.correct || 0})` },
                { id: 'WRONG', label: `Wrong (${resultSummary?.wrong || 0})` },
                { id: 'UNATTEMPTED', label: `Unattempted (${resultSummary?.unattempted || 0})` }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setReviewFilter(tab.id)}
                  className={`rounded-lg border-2 border-[#111827] px-3 py-1 text-xs font-black ${
                    reviewFilter === tab.id
                      ? 'bg-[#1D4ED8] text-white'
                      : 'bg-white text-[#111827] hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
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

                return (
                  <div
                    key={key}
                    className="rounded-xl border-2 border-[#111827] bg-white p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-black text-slate-600">
                        Q.{idx + 1} • {q.section || 'General'}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-black uppercase ${
                          outcome === 'CORRECT'
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : outcome === 'WRONG'
                            ? 'bg-[#FEF2F2] text-[#DC2626]'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {outcome}
                      </span>
                    </div>

                    <div className="text-sm font-semibold text-[#111827]">
                      <MathText text={loc.question || q.en?.question || ''} katexReady={katexReady} />
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {opts.map((opt) => {
                        const isCorrectOpt = opt.id === q.correctOptionId;
                        const isUserWrong = chosen === opt.id && !isCorrectOpt;
                        let cls = 'border-slate-200 bg-slate-50 text-slate-800';
                        if (isCorrectOpt) cls = 'border-[#15803D] bg-[#DCFCE7] text-[#14532D] font-bold';
                        else if (isUserWrong) cls = 'border-[#DC2626] bg-[#FEF2F2] text-[#7F1D1D] font-bold';

                        return (
                          <div
                            key={opt.id}
                            className={`flex items-start gap-2 rounded-lg border-2 p-2 text-xs ${cls}`}
                          >
                            <span className="font-mono font-black">({opt.id})</span>
                            <MathText text={opt.text} katexReady={katexReady} />
                          </div>
                        );
                      })}
                    </div>

                    {solutionText && (
                      <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                        <span className="font-black">Solution: </span>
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

      {/* Submit Confirmation Modal */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-sm rounded-xl border-2 border-[#111827] bg-white p-5 shadow-[5px_5px_0px_#111827] space-y-4">
            <h4 className="text-lg font-black text-[#111827]">Submit Mock Test?</h4>
            <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold">
              <div className="rounded border border-[#15803D] bg-[#DCFCE7] p-2 text-[#15803D]">
                <div className="font-mono text-base font-black">
                  {Object.keys(answers).length}
                </div>
                <div>Answered</div>
              </div>
              <div className="rounded border border-purple-400 bg-purple-50 p-2 text-purple-800">
                <div className="font-mono text-base font-black">
                  {paletteCounts.review + paletteCounts.answeredReview}
                </div>
                <div>Review</div>
              </div>
              <div className="rounded border border-slate-300 bg-slate-100 p-2 text-slate-700">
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
                className="rounded-lg border-2 border-slate-300 bg-white px-3.5 py-2 text-xs font-black text-slate-700"
              >
                Continue Test
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={submitCurrentAttempt}
                className="rounded-lg border-2 border-[#111827] bg-[#15803D] px-4 py-2 text-xs font-black text-white hover:bg-[#166534] disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Confirm Submit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-sm rounded-xl border-2 border-[#111827] bg-white p-5 shadow-[5px_5px_0px_#111827] space-y-4">
            <h4 className="text-lg font-black text-[#111827]">Exit Mock Test?</h4>
            <p className="text-xs font-medium text-slate-600">
              Your current test session will close. Submit instead if you want your final scorecard and solutions.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="rounded-lg border-2 border-slate-300 bg-white px-3.5 py-2 text-xs font-black text-slate-700"
              >
                Stay in Test
              </button>
              <button
                type="button"
                onClick={handleClosePlayer}
                className="rounded-lg border-2 border-[#111827] bg-[#DC2626] px-4 py-2 text-xs font-black text-white hover:bg-red-700"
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
