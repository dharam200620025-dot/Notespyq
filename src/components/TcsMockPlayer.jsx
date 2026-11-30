import React, { useState, useEffect, useRef } from 'react';

// Automatic KaTeX loader & $ ... $ renderer (Zero package.json setup required)
function MathText({ text }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const renderMath = () => {
      if (!containerRef.current) return;
      const raw = String(text || '');
      if (!raw.includes('$') || !window.katex) {
        containerRef.current.textContent = raw;
        return;
      }

      const parts = raw.split(/(\$[^$]+\$)/g);
      containerRef.current.innerHTML = '';

      parts.forEach((part) => {
        if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
          const span = document.createElement('span');
          try {
            window.katex.render(part.slice(1, -1), span, { throwOnError: false });
          } catch {
            span.textContent = part;
          }
          containerRef.current.appendChild(span);
        } else {
          containerRef.current.appendChild(document.createTextNode(part));
        }
      });
    };

    if (!window.katex && !document.getElementById('katex-cdn-js')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css';
      document.head.appendChild(link);

      const script = document.createElement('script');
      script.id = 'katex-cdn-js';
      script.src = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js';
      script.onload = renderMath;
      document.head.appendChild(script);
    } else {
      renderMath();
    }
  }, [text]);

  return <span ref={containerRef}>{text}</span>;
}

export default function TcsMockPlayer({ testId, onExit, onExplainWithAI }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [testMeta, setTestMeta] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [attemptId, setAttemptId] = useState(null);

  const [lang, setLang] = useState('hi'); // 'hi' or 'en'
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  // 0: Not Visited (Grey), 1: Not Answered (Red), 2: Answered (Green), 3: Marked for Review (Purple)
  const [statuses, setStatuses] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [syncing, setSyncing] = useState(false);

  const [submittedData, setSubmittedData] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // 1. Test Start & Sanitized Questions Load
  useEffect(() => {
    let active = true;
    async function initTest() {
      try {
        const res = await fetch('/api/mock-engine', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'start', testId })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Test load nahi ho paya');

        if (!active) return;
        setTestMeta(data.test);
        setQuestions(data.questions);
        setAttemptId(data.attemptId);
        setTimeLeft(data.test.duration_minutes * 60);

        // Initial palette state: Q1 is visited (1 = Red), baaki sab 0 (Grey)
        const initStatus = {};
        data.questions.forEach((q, i) => {
          initStatus[q.id] = i === 0 ? 1 : 0;
        });
        setStatuses(initStatus);
      } catch (e) {
        if (active) setError(e.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    initTest();
    return () => {
      active = false;
    };
  }, [testId]);

  // 2. Live Countdown Timer
  useEffect(() => {
    if (loading || submittedData || !testMeta) return;
    if (timeLeft <= 0) {
      handleSubmitTest();
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, loading, submittedData, testMeta]);

  // 3. Background Auto-Save API Call
  const syncProgressToServer = async (nextAnswers, nextStatuses) => {
    if (!attemptId) return;
    setSyncing(true);
    try {
      await fetch('/api/mock-engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save',
          attemptId,
          answers: nextAnswers,
          statuses: nextStatuses,
          timeLeft
        })
      });
    } catch {
      // Silent retry on next action
    } finally {
      setSyncing(false);
    }
  };

  const goToQuestion = (targetIdx) => {
    if (targetIdx < 0 || targetIdx >= questions.length) return;
    const targetQ = questions[targetIdx];
    setStatuses((prev) => ({
      ...prev,
      [targetQ.id]: prev[targetQ.id] === 0 ? 1 : prev[targetQ.id]
    }));
    setCurrentIndex(targetIdx);
  };

  const handleSelectOption = (optionId) => {
    const q = questions[currentIndex];
    setAnswers((prev) => ({ ...prev, [q.id]: optionId }));
  };

  const handleSaveAndNext = () => {
    const q = questions[currentIndex];
    const hasAnswered = Boolean(answers[q.id]);
    const updatedStatuses = {
      ...statuses,
      [q.id]: hasAnswered ? 2 : 1 // 2 = Green, 1 = Red
    };

    const nextIdx = currentIndex + 1 < questions.length ? currentIndex + 1 : currentIndex;
    if (nextIdx !== currentIndex && updatedStatuses[questions[nextIdx].id] === 0) {
      updatedStatuses[questions[nextIdx].id] = 1;
    }

    setStatuses(updatedStatuses);
    setCurrentIndex(nextIdx);
    syncProgressToServer(answers, updatedStatuses);
  };

  const handleMarkForReview = () => {
    const q = questions[currentIndex];
    const updatedStatuses = {
      ...statuses,
      [q.id]: 3 // 3 = Marked for Review (Purple)
    };

    const nextIdx = currentIndex + 1 < questions.length ? currentIndex + 1 : currentIndex;
    if (nextIdx !== currentIndex && updatedStatuses[questions[nextIdx].id] === 0) {
      updatedStatuses[questions[nextIdx].id] = 1;
    }

    setStatuses(updatedStatuses);
    setCurrentIndex(nextIdx);
    syncProgressToServer(answers, updatedStatuses);
  };

  const handleClearResponse = () => {
    const q = questions[currentIndex];
    const updatedAnswers = { ...answers };
    delete updatedAnswers[q.id];
    const updatedStatuses = { ...statuses, [q.id]: 1 };
    setAnswers(updatedAnswers);
    setStatuses(updatedStatuses);
  };

  const handleSubmitTest = async () => {
    if (submitting || submittedData) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/mock-engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit',
          attemptId,
          testId,
          answers
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submit error');
      setSubmittedData(data);
    } catch (e) {
      alert('Submit Error: ' + e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading) {
    return <div className="p-8 text-center font-bold text-[#1D4ED8]">TCS iON Exam Interface Load Ho Raha Hai...</div>;
  }

  if (error) {
    return (
      <div className="rounded-xl border-2 border-[#DC2626] bg-red-50 p-6 text-center">
        <p className="font-bold text-[#DC2626]">{error}</p>
        <button onClick={onExit} className="mt-4 rounded bg-[#111827] px-4 py-2 text-xs font-bold text-white">
          Wapas Jayein
        </button>
      </div>
    );
  }

  // RESULT & SERVER-EVALUATED SOLUTIONS SCREEN
  if (submittedData) {
    const { result, unlockedQuestions } = submittedData;
    return (
      <div className="space-y-5 rounded-xl border-2 border-[#111827] bg-[#FDFBF7] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111827] pb-3">
          <div>
            <span className="rounded bg-green-700 px-2 py-0.5 text-xs font-bold text-white">SERVER VERIFIED RESULT</span>
            <h2 className="mt-1 text-xl font-extrabold text-[#1D4ED8]">{testMeta.title}</h2>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')}
              className="rounded border-2 border-[#111827] bg-white px-3 py-1.5 text-xs font-bold"
            >
              {lang === 'hi' ? 'Switch to English' : 'Hindi mein dekhein'}
            </button>
            <button
              onClick={onExit}
              className="rounded border-2 border-[#111827] bg-[#111827] px-3 py-1.5 text-xs font-bold text-white"
            >
              Exit Result
            </button>
          </div>
        </div>

        {/* Score Summary Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border-2 border-[#111827] bg-blue-50 p-3 text-center">
            <div className="text-xs font-bold text-gray-600">TOTAL SCORE</div>
            <div className="text-xl font-black text-[#1D4ED8]">
              {result.score} / {result.maxScore}
            </div>
          </div>
          <div className="rounded-lg border-2 border-[#111827] bg-green-50 p-3 text-center">
            <div className="text-xs font-bold text-gray-600">CORRECT</div>
            <div className="text-xl font-black text-green-700">{result.correct}</div>
          </div>
          <div className="rounded-lg border-2 border-[#111827] bg-red-50 p-3 text-center">
            <div className="text-xs font-bold text-gray-600">WRONG (-{testMeta.negative_marks})</div>
            <div className="text-xl font-black text-[#DC2626]">{result.wrong}</div>
          </div>
          <div className="rounded-lg border-2 border-[#111827] bg-gray-100 p-3 text-center">
            <div className="text-xs font-bold text-gray-600">UNATTEMPTED</div>
            <div className="text-xl font-black text-gray-700">{result.unattempted}</div>
          </div>
        </div>

        {/* Detailed Solutions */}
        <div className="space-y-4">
          <h3 className="text-base font-extrabold text-[#111827]">Detailed Solutions & Analysis</h3>
          {unlockedQuestions.map((q, idx) => {
            const qKey = q.id || `q_${idx + 1}`;
            const content = q[lang] || q.en;
            const userAns = answers[qKey];
            const isCorrect = userAns === q.correctOptionId;

            return (
              <div key={qKey} className="rounded-lg border-2 border-[#111827] bg-white p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#1D4ED8]">Question {idx + 1}</span>
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-bold ${
                      !userAns
                        ? 'bg-gray-200 text-gray-700'
                        : isCorrect
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-[#DC2626]'
                    }`}
                  >
                    {!userAns ? 'Skipped' : isCorrect ? `+${testMeta.positive_marks} Correct` : `-${testMeta.negative_marks} Wrong`}
                  </span>
                </div>

                <p className="mb-3 text-sm font-semibold text-[#111827]">
                  <MathText text={content.question} />
                </p>

                <div className="space-y-1.5 text-xs">
                  {content.options.map((opt) => {
                    const isRightOpt = opt.id === q.correctOptionId;
                    const isUserPick = opt.id === userAns;
                    return (
                      <div
                        key={opt.id}
                        className={`rounded border p-2 font-medium ${
                          isRightOpt
                            ? 'border-green-700 bg-green-50 font-bold text-green-900'
                            : isUserPick
                            ? 'border-[#DC2626] bg-red-50 text-[#DC2626]'
                            : 'border-gray-200'
                        }`}
                      >
                        <strong>({opt.id})</strong> <MathText text={opt.text} />
                        {isRightOpt && ' (Correct)'}
                        {isUserPick && !isRightOpt && ' (Your Answer)'}
                      </div>
                    );
                  })}
                </div>

                {content.solution && (
                  <div className="mt-3 rounded border-l-4 border-[#1D4ED8] bg-blue-50 p-2.5 text-xs text-[#111827]">
                    <strong>Solution: </strong>
                    <MathText text={content.solution} />
                  </div>
                )}

                {onExplainWithAI && !isCorrect && (
                  <button
                    type="button"
                    onClick={() =>
                      onExplainWithAI(
                        `Is question ko short trick se samjhao: ${content.question} | Sahi Answer: ${q.correctOptionId}`
                      )
                    }
                    className="mt-2.5 rounded border border-[#1D4ED8] bg-white px-3 py-1 text-xs font-bold text-[#1D4ED8] hover:bg-blue-50"
                  >
                    Explain with AI Sahayak
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // LIVE CBT INTERFACE
  const currentQ = questions[currentIndex];
  const activeContent = currentQ[lang] || currentQ.en;
  const selectedOpt = answers[currentQ.id];

  const countByStatus = (code) => Object.values(statuses).filter((s) => s === code).length;

  return (
    <div className="overflow-hidden rounded-xl border-2 border-[#111827] bg-[#FDFBF7] shadow-lg">
      {/* Top TCS iON Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1D4ED8] px-4 py-3 text-white">
        <div>
          <div className="text-xs font-bold text-blue-200">{testMeta.exam_name} - {testMeta.mode}</div>
          <div className="text-sm font-extrabold">{testMeta.title}</div>
        </div>

        <div className="flex items-center gap-3">
          {/* Live Language Toggle */}
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="rounded border border-white bg-blue-900 px-2.5 py-1 text-xs font-bold text-white outline-none"
          >
            <option value="hi">Language: Hindi</option>
            <option value="en">Language: English</option>
          </select>

          {/* Timer */}
          <div className="rounded bg-[#111827] px-3 py-1 font-mono text-sm font-extrabold text-yellow-300">
            Time: {formatTime(timeLeft)}
          </div>
        </div>
      </div>

      {/* Main Split Body */}
      <div className="grid grid-cols-1 lg:grid-cols-3">
        {/* Left: Question & Options Area */}
        <div className="flex flex-col justify-between border-b-2 border-[#111827] p-4 lg:col-span-2 lg:border-b-0 lg:border-r-2">
          <div>
            <div className="mb-3 flex items-center justify-between border-b border-gray-300 pb-2 text-xs">
              <span className="font-extrabold text-[#111827]">
                Question No. {currentIndex + 1} / {questions.length}
              </span>
              <span className="font-bold text-gray-600">
                Marks: <span className="text-green-700">+{testMeta.positive_marks}</span> |{' '}
                <span className="text-[#DC2626]">-{testMeta.negative_marks}</span>
                {syncing && <span className="ml-2 text-[#1D4ED8]">- Auto-saving...</span>}
              </span>
            </div>

            <div className="mb-5 text-base font-semibold leading-relaxed text-[#111827]">
              <MathText text={activeContent.question} />
            </div>

            <div className="space-y-2.5">
              {activeContent.options.map((opt) => {
                const isSelected = selectedOpt === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectOption(opt.id)}
                    className={`flex w-full items-center gap-3 rounded-lg border-2 p-3 text-left text-sm transition ${
                      isSelected
                        ? 'border-[#1D4ED8] bg-blue-50 font-bold text-[#1D4ED8]'
                        : 'border-gray-300 bg-white text-[#111827] hover:border-[#111827]'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-extrabold ${
                        isSelected
                          ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                          : 'border-gray-400 text-gray-700'
                      }`}
                    >
                      {opt.id}
                    </span>
                    <span>
                      <MathText text={opt.text} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Action Controls */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-gray-300 pt-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleMarkForReview}
                className="rounded-lg border-2 border-[#111827] bg-purple-600 px-3 py-2 text-xs font-bold text-white"
              >
                Mark for Review & Next
              </button>
              <button
                type="button"
                onClick={handleClearResponse}
                className="rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-xs font-bold text-[#111827]"
              >
                Clear Response
              </button>
            </div>

            <button
              type="button"
              onClick={handleSaveAndNext}
              className="rounded-lg border-2 border-[#111827] bg-green-600 px-5 py-2 text-xs font-extrabold text-white shadow-[2px_2px_0px_#111827]"
            >
              Save & Next
            </button>
          </div>
        </div>

        {/* Right: TCS iON Question Palette */}
        <div className="flex flex-col justify-between bg-white p-4">
          <div>
            <div className="mb-3 text-xs font-extrabold uppercase text-[#111827]">
              Question Palette (TCS iON)
            </div>

            {/* 4-State Legend */}
            <div className="mb-4 grid grid-cols-2 gap-2 rounded-lg border border-gray-200 bg-gray-50 p-2.5 text-[11px] font-bold">
              <div className="flex items-center gap-1.5">
                <span className="inline-block h-4 w-4 rounded bg-green-600 text-center text-[10px] text-white">
                  {countByStatus(2)}
                </span>
                <span>Answered</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="inline-block h-4 w-4 rounded bg-[#DC2626] text-center text-[10px] text-white">
                  {countByStatus(1)}
                </span>
                <span>Not Answered</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="inline-block h-4 w-4 rounded bg-gray-300 text-center text-[10px] text-gray-800">
                  {countByStatus(0)}
                </span>
                <span>Not Visited</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="inline-block h-4 w-4 rounded bg-purple-600 text-center text-[10px] text-white">
                  {countByStatus(3)}
                </span>
                <span>Marked Review</span>
              </div>
            </div>

            {/* Number Buttons Grid */}
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const st = statuses[q.id] ?? 0;
                const bgClass =
                  st === 2
                    ? 'bg-green-600 text-white border-green-800'
                    : st === 1
                    ? 'bg-[#DC2626] text-white border-red-900'
                    : st === 3
                    ? 'bg-purple-600 text-white border-purple-900'
                    : 'bg-gray-200 text-gray-800 border-gray-400';

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => goToQuestion(idx)}
                    className={`h-9 rounded border-2 text-xs font-extrabold transition ${bgClass} ${
                      currentIndex === idx ? 'ring-2 ring-[#111827] ring-offset-1' : ''
                    }`}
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
            onClick={handleSubmitTest}
            className="mt-6 w-full rounded-lg border-2 border-[#111827] bg-[#1D4ED8] py-2.5 text-xs font-extrabold text-white shadow-[3px_3px_0px_#111827]"
          >
            {submitting ? 'Evaluating on Server...' : 'Submit Final Test'}
          </button>
        </div>
      </div>
    </div>
  );
}
