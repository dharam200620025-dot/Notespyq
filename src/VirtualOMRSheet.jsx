import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from './supabaseClient';
import { OMR_EXAMS, OMR_CATEGORIES } from './examData';

const BOOKLET_SERIES = ['A', 'B', 'C', 'D'];
const SERIES_OFFSET = { A: 0, B: 2, C: 4, D: 6 };

const formatTimerHMS = (seconds) => {
  const safe = Math.max(0, seconds);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

// Realistic dark blue/black ballpoint pen ink filled bubble texture
const BALLPOINT_INK_STYLE = {
  background:
    'radial-gradient(circle at 35% 32%, #1E3A8A 0%, #111827 58%, #030712 100%)',
  boxShadow: 'inset 0 0 3px rgba(255,255,255,0.28), 0 0 0 1px #111827',
};

export default function VirtualOMRSheet({ onOpenCBTMocks }) {
  const [omrExams, setOmrExams] = useState(OMR_EXAMS);
  const [loadingExams, setLoadingExams] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Active OMR Exam
  const [activeExam, setActiveExam] = useState(null);

  // Candidate Details Header State
  const [candidateName, setCandidateName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [showRollBubbles, setShowRollBubbles] = useState(false);
  const [examDate, setExamDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bookletSeries, setBookletSeries] = useState('A');
  const [signatureText, setSignatureText] = useState('');

  // OMR Behavior & Layout State
  const [strictMode, setStrictMode] = useState(false); // false = Practice Mode, true = Strict Pen-Lock
  const [sheetMode, setSheetMode] = useState('MOCK'); // 'MOCK' (Curated Paper + Auto-Eval) | 'FULL_OMR' (Full 100-180 Blank OMR)
  const [splitView, setSplitView] = useState(true);
  const [activeBlock, setActiveBlock] = useState(0);
  const [activePaperQ, setActivePaperQ] = useState(1);

  // Responses & Timer State
  const [answers, setAnswers] = useState({});
  const [lockedQuestions, setLockedQuestions] = useState({});
  const [timeLeft, setTimeLeft] = useState(120 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [isEvaluated, setIsEvaluated] = useState(false);

  // Sync additional OMR-only tests from Supabase if available
  useEffect(() => {
    const fetchSupabaseOmrTests = async () => {
      setLoadingExams(true);
      try {
        const { data: testRows, error: testErr } = await supabase
          .from('mock_tests')
          .select('*')
          .eq('is_active', true)
          .eq('mode', 'OMR BASED')
          .order('created_at', { ascending: false });

        if (!testErr && testRows && testRows.length > 0) {
          const { data: qRows } = await supabase
            .from('mock_questions')
            .select('*')
            .order('question_order', { ascending: true });

          const questionsByTest = {};
          (qRows || []).forEach((q) => {
            if (!questionsByTest[q.test_id]) questionsByTest[q.test_id] = [];
            questionsByTest[q.test_id].push({
              sec: q.section || 'General',
              q: q.question_text,
              o: [q.option_a, q.option_b, q.option_c, q.option_d],
              a: q.correct_option,
              exp: q.explanation || '',
            });
          });

          const dbOmrExams = testRows
            .map((t) => {
              const code = (t.exam_code || 'OMR').toUpperCase();
              let cat = 'Other & State PSC';
              if (
                code.includes('UPSC') ||
                code.includes('NDA') ||
                code.includes('CDS') ||
                code.includes('CAPF') ||
                code.includes('ESE') ||
                code.includes('IFOS') ||
                code.includes('GEO')
              ) {
                cat = 'UPSC OMR';
              } else if (code.includes('UP') || code.includes('PET') || code.includes('LEKHPAL') || code.includes('VDO')) {
                cat = 'UP Exams';
              }

              return {
                id: t.id,
                category: cat,
                exam_code: t.exam_code || 'OMR',
                title: t.title,
                mode: 'OMR BASED',
                total_questions: t.total_questions || 100,
                duration_minutes: t.duration_minutes || 120,
                positive_marks: Number(t.positive_marks ?? 1),
                negative_marks: Number(t.negative_marks ?? 0.25),
                negative_rule_label:
                  t.negative_rule_label || `-${t.negative_marks ?? 0.25} per wrong`,
                marking_summary: `+${t.positive_marks ?? 1} Correct • -${t.negative_marks ?? 0.25} Wrong`,
                options: ['A', 'B', 'C', 'D'],
                guidelines: t.guidelines || 'OMR Based Examination. Darken bubbles cleanly using black/blue ballpoint pen.',
                isFromSupabase: true,
                questions: questionsByTest[t.id] || [],
              };
            })
            .filter((t) => t.questions.length > 0);

          if (dbOmrExams.length > 0) {
            setOmrExams([...dbOmrExams, ...OMR_EXAMS]);
          }
        }
      } catch {
        // Fallback smoothly to OMR_EXAMS
      }
      setLoadingExams(false);
    };

    fetchSupabaseOmrTests();
  }, []);

  // Countdown timer with auto-evaluate on timeout
  useEffect(() => {
    if (!activeExam || !timerRunning || isEvaluated) return;
    if (timeLeft <= 0) {
      setIsEvaluated(true);
      setTimerRunning(false);
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setIsEvaluated(true);
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeExam, timerRunning, isEvaluated, timeLeft]);

  const openOmrExam = (exam) => {
    setActiveExam(exam);
    setAnswers({});
    setLockedQuestions({});
    setBookletSeries('A');
    setSheetMode('MOCK');
    setSplitView(true);
    setActiveBlock(0);
    setActivePaperQ(1);
    setTimeLeft((exam.duration_minutes || 120) * 60);
    setTimerRunning(false);
    setIsEvaluated(false);
  };

  const exitToOmrCatalog = () => {
    setActiveExam(null);
    setTimerRunning(false);
    setIsEvaluated(false);
  };

  // Booklet Series rotated questions (keeps Question Paper & OMR Answer Key synced)
  const seriesQuestions = useMemo(() => {
    if (!activeExam || !activeExam.questions || activeExam.questions.length === 0) return [];
    const qs = activeExam.questions;
    const offset = (SERIES_OFFSET[bookletSeries] || 0) % qs.length;
    return qs.map((_, i) => ({
      qNum: i + 1,
      ...qs[(i + offset) % qs.length],
    }));
  }, [activeExam, bookletSeries]);

  const activeTotalBubbles = useMemo(() => {
    if (!activeExam) return 100;
    return sheetMode === 'FULL_OMR'
      ? activeExam.total_questions || 100
      : seriesQuestions.length;
  }, [activeExam, sheetMode, seriesQuestions]);

  // Build 25-question OMR blocks dynamically (supports 8, 10, 100, 120, 125, 140, 150, 160, 180 Qs)
  const omrBlocks = useMemo(() => {
    const blocks = [];
    const blockSize = 25;
    for (let start = 1; start <= activeTotalBubbles; start += blockSize) {
      const end = Math.min(start + blockSize - 1, activeTotalBubbles);
      blocks.push({ label: `Q ${start}–${end}`, start, end });
    }
    return blocks;
  }, [activeTotalBubbles]);

  const handleRollInput = (val) => {
    const digitsOnly = val.replace(/\D/g, '').slice(0, 10);
    setRollNumber(digitsOnly);
  };

  const handleRollBubbleClick = (colIndex, digit) => {
    if (isEvaluated) return;
    const padded = rollNumber.padEnd(10, ' ').split('');
    padded[colIndex] = String(digit);
    const cleaned = padded.join('').replace(/\s+$/g, '').replace(/\s/g, '0');
    setRollNumber(cleaned);
  };

  const handleBubbleClick = (qNum, opt) => {
    if (isEvaluated) return;

    const fullSec = (activeExam?.duration_minutes || 120) * 60;
    if (!timerRunning && timeLeft === fullSec) {
      setTimerRunning(true);
    }

    if (strictMode && lockedQuestions[qNum]) {
      return;
    }

    if (strictMode) {
      setAnswers((prev) => ({ ...prev, [qNum]: opt }));
      setLockedQuestions((prev) => ({ ...prev, [qNum]: true }));
    } else {
      setAnswers((prev) => {
        if (prev[qNum] === opt) {
          const next = { ...prev };
          delete next[qNum];
          return next;
        }
        return { ...prev, [qNum]: opt };
      });
    }
  };

  const handleEvaluateOMR = () => {
    const markedCount = Object.keys(answers).length;
    if (sheetMode === 'FULL_OMR') {
      const ok = window.confirm(
        `Finish Full Blank OMR Sheet practice? You darkened ${markedCount} out of ${activeTotalBubbles} bubbles.`
      );
      if (ok) {
        setIsEvaluated(true);
        setTimerRunning(false);
      }
      return;
    }
    const ok = window.confirm(
      `Evaluate ${activeExam.exam_code} OMR Sheet now? You darkened ${markedCount} out of ${seriesQuestions.length} bubbles.`
    );
    if (ok) {
      setIsEvaluated(true);
      setTimerRunning(false);
    }
  };

  const handleResetOMR = () => {
    const ok = window.confirm('Reset OMR bubbles and restart timer?');
    if (!ok) return;
    setAnswers({});
    setLockedQuestions({});
    setTimeLeft((activeExam?.duration_minutes || 120) * 60);
    setTimerRunning(false);
    setIsEvaluated(false);
  };

  const evaluation = useMemo(() => {
    if (!activeExam || sheetMode === 'FULL_OMR') return null;
    let correct = 0;
    let wrong = 0;
    let unattempted = 0;
    const pos = Number(activeExam.positive_marks ?? 1);
    const neg = Number(activeExam.negative_marks ?? 0);
    const hasFifthNotAttempted =
      (activeExam.options || []).includes('E') && activeExam.id === 'rpsc-ras-pre-omr';

    seriesQuestions.forEach((item) => {
      const marked = answers[item.qNum];
      if (!marked || (hasFifthNotAttempted && marked === 'E')) {
        unattempted++;
      } else if (marked === item.a) {
        correct++;
      } else {
        wrong++;
      }
    });

    const negativeDeducted = Number((wrong * neg).toFixed(2));
    const finalScore = Number((correct * pos - negativeDeducted).toFixed(2));
    const maxScore = Number((seriesQuestions.length * pos).toFixed(2));
    const attempted = correct + wrong;
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;

    return {
      correct,
      wrong,
      unattempted,
      attempted,
      negativeDeducted,
      finalScore,
      maxScore,
      accuracy,
    };
  }, [activeExam, sheetMode, seriesQuestions, answers]);

  const filteredOmrExams = useMemo(() => {
    return omrExams.filter((e) => {
      if (selectedCategory !== 'ALL' && e.category !== selectedCategory) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const hay = `${e.title} ${e.exam_code} ${e.category} ${e.guidelines}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [omrExams, selectedCategory, searchQuery]);

  // =========================================================================
  // VIEW 1: OMR EXAMS CATALOG (UPSC OMR, UP EXAMS, OTHER & STATE PSC)
  // =========================================================================
  if (!activeExam) {
    return (
      <div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111827] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-black tracking-tight text-[#111827] sm:text-3xl">
                Virtual <span className="text-[#DC2626]">OMR Exams</span>
              </h2>
              <span className="-rotate-2 rounded border-2 border-[#DC2626] bg-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#DC2626]">
                Pen-and-Paper OMR Portal
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold text-[#111827]/75">
              UPSC OMR (7), Uttar Pradesh Exams (7), NEET, CTET, CLAT &amp; State PSCs (7) — Realistic OMR bubbles with Pen-Lock mode.
            </p>
          </div>

          {onOpenCBTMocks && (
            <button
              type="button"
              onClick={onOpenCBTMocks}
              className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3.5 py-2 text-xs font-black text-[#1D4ED8] shadow-[3px_3px_0px_#111827] transition hover:bg-[#1D4ED8] hover:text-white"
            >
              CBT Exams (SSC, RRB, IBPS, SBI) →
            </button>
          )}
        </div>

        {/* Category Filter Tabs & Search */}
        <div className="mb-6 rounded-xl border-2 border-[#111827] bg-white/95 p-3.5 shadow-[4px_4px_0px_#111827]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {OMR_CATEGORIES.map((cat) => {
                const count =
                  cat === 'ALL'
                    ? omrExams.length
                    : omrExams.filter((e) => e.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-lg border-2 border-[#111827] px-3 py-1.5 text-xs font-black transition ${
                      selectedCategory === cat
                        ? 'bg-[#DC2626] text-white'
                        : 'bg-[#FDFBF2] text-[#111827] hover:bg-[#DC2626]/10'
                    }`}
                  >
                    {cat === 'ALL' ? `All OMR (${count})` : `${cat} (${count})`}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search UPSC, NDA, PET, PCS, NEET, Police..."
              className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-1.5 text-xs font-bold text-[#111827] placeholder-[#111827]/45 focus:border-[#1D4ED8] focus:outline-none sm:w-64"
            />
          </div>
        </div>

        {loadingExams ? (
          <div className="py-12 text-center text-sm font-black text-[#1D4ED8]">
            Loading OMR exam sheets...
          </div>
        ) : filteredOmrExams.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-[#111827] bg-white p-8 text-center text-sm font-black text-[#111827]">
            No OMR exam matched your search.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredOmrExams.map((exam) => (
              <article
                key={exam.id}
                className="relative flex flex-col justify-between rounded-xl border-2 border-[#111827] bg-white p-4 pt-5 shadow-[5px_5px_0px_#111827] transition hover:-translate-y-0.5"
              >
                <div>
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1.5">
                    <span className="rounded border-2 border-[#111827] bg-[#FDFBF2] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#111827]">
                      {exam.exam_code}
                    </span>
                    <span className="-rotate-2 rounded border-2 border-[#DC2626] bg-white px-2 py-0.5 text-[10px] font-black uppercase text-[#DC2626]">
                      OMR • {(exam.options || ['A', 'B', 'C', 'D']).length} Opts
                    </span>
                  </div>

                  <p className="text-[10px] font-black uppercase tracking-wider text-[#1D4ED8]">
                    {exam.category}
                  </p>
                  <h3 className="mt-0.5 text-base font-black leading-snug text-[#111827]">
                    {exam.title}
                  </h3>
                  <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#111827]/75">
                    {exam.guidelines}
                  </p>

                  <div className="mt-3.5 grid grid-cols-3 gap-1.5 rounded-lg border-2 border-[#111827] bg-[#FDFBF2] p-2 text-center">
                    <div>
                      <p className="text-[9px] font-extrabold uppercase text-[#111827]/65">
                        Total Qs
                      </p>
                      <p className="text-xs font-black text-[#111827]">
                        {exam.total_questions} Qs
                      </p>
                    </div>
                    <div className="border-x border-[#111827]/20">
                      <p className="text-[9px] font-extrabold uppercase text-[#111827]/65">
                        Time
                      </p>
                      <p className="text-xs font-black text-[#1D4ED8]">
                        {exam.duration_minutes}m
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] font-extrabold uppercase text-[#111827]/65">
                        Negative
                      </p>
                      <p className="text-xs font-black text-[#DC2626]">
                        {exam.negative_marks > 0 ? `-${exam.negative_marks}` : '0'}
                      </p>
                    </div>
                  </div>

                  <p className="mt-2 text-[11px] font-bold text-[#111827]/80">
                    {exam.marking_summary}
                  </p>
                </div>

                <div className="mt-3.5 border-t border-[#111827]/15 pt-3">
                  <button
                    type="button"
                    onClick={() => openOmrExam(exam)}
                    className="w-full rounded-lg border-2 border-[#111827] bg-[#DC2626] px-4 py-2 text-xs font-black text-white shadow-[3px_3px_0px_#111827] transition hover:bg-[#B91C1C] active:translate-y-0.5 active:shadow-none"
                  >
                    Open Virtual OMR Mock ({exam.questions.length} Qs) →
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: PHYSICAL VIRTUAL OMR SHEET FOR SELECTED EXAM
  // =========================================================================
  const optionLetters = activeExam.options || ['A', 'B', 'C', 'D'];
  const activePaperObj = seriesQuestions[activePaperQ - 1] || seriesQuestions[0];
  const safeBlockIdx = Math.min(activeBlock, Math.max(0, omrBlocks.length - 1));

  const renderOMRBlock = (start, end) => {
    const rows = [];
    for (let qNum = start; qNum <= end; qNum++) {
      const qObj = sheetMode === 'MOCK' ? seriesQuestions[qNum - 1] : null;
      const selected = answers[qNum];
      const isLocked = strictMode && Boolean(lockedQuestions[qNum]);
      const isActiveInPaper = sheetMode === 'MOCK' && splitView && activePaperQ === qNum;

      rows.push(
        <div
          key={qNum}
          onClick={() => sheetMode === 'MOCK' && splitView && setActivePaperQ(qNum)}
          className={`flex items-center justify-between gap-1.5 border-b border-[#111827]/15 px-2 py-1.5 transition ${
            isActiveInPaper ? 'bg-[#1D4ED8]/10' : 'hover:bg-[#FDFBF2]'
          }`}
        >
          <span className="w-7 shrink-0 font-mono text-xs font-black text-[#111827]">
            {String(qNum).padStart(2, '0')}
          </span>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {optionLetters.map((opt) => {
              const isMarked = selected === opt;
              const isCorrectAns = qObj ? qObj.a === opt : false;

              let evalStyle = null;
              let evalClasses = '';
              if (isEvaluated && qObj) {
                if (isMarked && isCorrectAns) {
                  evalClasses =
                    'border-[#16A34A] bg-[#16A34A] text-white ring-2 ring-[#16A34A]/40';
                } else if (isMarked && !isCorrectAns) {
                  evalClasses =
                    'border-[#DC2626] bg-[#DC2626] text-white ring-2 ring-[#DC2626]/40';
                } else if (!isMarked && isCorrectAns) {
                  evalClasses =
                    'border-2 border-[#16A34A] bg-[#DCFCE7] text-[#15803D] font-black';
                } else {
                  evalClasses = 'border-[#111827]/35 bg-white text-[#111827]/45';
                }
              } else if (isMarked) {
                evalStyle = BALLPOINT_INK_STYLE;
                evalClasses = 'border-[#111827] text-white/95 scale-95';
              } else {
                evalClasses =
                  'border-[#DC2626]/80 bg-white text-[#DC2626] hover:border-[#1D4ED8] hover:bg-[#1D4ED8]/10';
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isEvaluated || (isLocked && !isMarked)}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleBubbleClick(qNum, opt);
                  }}
                  style={evalStyle || undefined}
                  title={
                    isLocked
                      ? 'Pen-Lock active: Darkened OMR bubble cannot be erased'
                      : `Q.${qNum} Option ${opt}`
                  }
                  className={`flex h-7 w-7 items-center justify-center rounded-full border-[1.8px] text-[11px] font-extrabold transition select-none ${evalClasses} ${
                    isLocked ? 'cursor-not-allowed' : 'cursor-pointer'
                  }`}
                >
                  {isEvaluated && qObj && isMarked && isCorrectAns
                    ? '✓'
                    : isEvaluated && qObj && isMarked && !isCorrectAns
                    ? '✕'
                    : opt}
                </button>
              );
            })}
          </div>

          <span className="w-4 shrink-0 text-right text-[10px]">
            {isLocked && !isEvaluated ? '🔒' : ''}
          </span>
        </div>
      );
    }

    return (
      <div className="overflow-hidden rounded-xl border-2 border-[#111827] bg-white shadow-[3px_3px_0px_#111827]">
        <div className="flex items-center justify-between border-b-2 border-[#111827] bg-[#FDFBF2] px-2.5 py-1.5 text-[11px] font-black uppercase tracking-wider text-[#111827]">
          <span>Q.{start}–{end}</span>
          <span className="font-mono tracking-widest text-[#DC2626]">
            {optionLetters.join(' ')}
          </span>
        </div>
        <div>{rows}</div>
      </div>
    );
  };

  return (
    <div>
      {/* Top Exam Control & Timer Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111827] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={exitToOmrCatalog}
              className="rounded-lg border-2 border-[#111827] bg-white px-2.5 py-1 text-xs font-black text-[#111827] hover:bg-[#111827] hover:text-white"
            >
              ← All OMR Exams
            </button>
            <span className="-rotate-2 rounded border-2 border-[#1D4ED8] bg-white px-2 py-0.5 text-[10px] font-black uppercase text-[#1D4ED8]">
              {activeExam.marking_summary}
            </span>
          </div>
          <h2 className="mt-1.5 text-xl font-black tracking-tight text-[#111827] sm:text-2xl">
            {activeExam.title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`rounded-lg border-2 px-3 py-1.5 font-mono text-xs font-black sm:text-sm ${
              timeLeft <= 600
                ? 'border-[#DC2626] bg-[#DC2626] text-white'
                : 'border-[#111827] bg-white text-[#111827]'
            }`}
          >
            ⏱ {formatTimerHMS(timeLeft)}
          </div>

          {!isEvaluated && (
            <button
              type="button"
              onClick={() => setTimerRunning((p) => !p)}
              className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-1.5 text-xs font-black text-[#111827] hover:bg-[#111827] hover:text-white"
            >
              {timerRunning ? 'Pause' : 'Start Timer'}
            </button>
          )}

          {!isEvaluated ? (
            <button
              type="button"
              onClick={handleEvaluateOMR}
              className="rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-black text-white shadow-[3px_3px_0px_#111827] hover:bg-[#1E40AF]"
            >
              Evaluate OMR Sheet
            </button>
          ) : (
            <button
              type="button"
              onClick={handleResetOMR}
              className="rounded-lg border-2 border-[#111827] bg-[#DC2626] px-3.5 py-1.5 text-xs font-black text-white shadow-[3px_3px_0px_#111827]"
            >
              ↻ Retake OMR
            </button>
          )}
        </div>
      </div>

      {/* Mode Controls: Practice vs Pen-Lock | Mock Test vs Full Blank OMR Grid */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#111827] bg-white p-3 shadow-[4px_4px_0px_#111827]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-black uppercase text-[#111827]">Mode:</span>
          <button
            type="button"
            disabled={isEvaluated}
            onClick={() => setStrictMode(false)}
            className={`rounded-lg border-2 border-[#111827] px-2.5 py-1 text-xs font-black transition ${
              !strictMode ? 'bg-[#1D4ED8] text-white' : 'bg-[#FDFBF2] text-[#111827]'
            }`}
          >
            Practice
          </button>
          <button
            type="button"
            disabled={isEvaluated}
            onClick={() => setStrictMode(true)}
            className={`rounded-lg border-2 border-[#111827] px-2.5 py-1 text-xs font-black transition ${
              strictMode ? 'bg-[#DC2626] text-white' : 'bg-[#FDFBF2] text-[#DC2626]'
            }`}
          >
            🔒 Pen-Lock
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={isEvaluated}
            onClick={() => {
              setSheetMode('MOCK');
              setActiveBlock(0);
              setActivePaperQ(1);
            }}
            className={`rounded-lg border-2 border-[#111827] px-2.5 py-1 text-xs font-black transition ${
              sheetMode === 'MOCK' ? 'bg-[#111827] text-white' : 'bg-white text-[#111827]'
            }`}
          >
            Mock Paper ({seriesQuestions.length} Qs)
          </button>
          <button
            type="button"
            disabled={isEvaluated}
            onClick={() => {
              setSheetMode('FULL_OMR');
              setActiveBlock(0);
            }}
            className={`rounded-lg border-2 border-[#111827] px-2.5 py-1 text-xs font-black transition ${
              sheetMode === 'FULL_OMR' ? 'bg-[#111827] text-white' : 'bg-white text-[#111827]'
            }`}
          >
            Full Blank OMR ({activeExam.total_questions} Qs)
          </button>

          {sheetMode === 'MOCK' && (
            <button
              type="button"
              onClick={() => setSplitView((p) => !p)}
              className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-2.5 py-1 text-xs font-black text-[#1D4ED8]"
            >
              {splitView ? 'Hide Paper' : 'Show Paper'}
            </button>
          )}

          <span className="rounded border border-[#111827]/30 bg-[#FDFBF2] px-2 py-1 text-xs font-black text-[#111827]">
            Marked: <span className="text-[#1D4ED8]">{Object.keys(answers).length}/{activeTotalBubbles}</span>
          </span>
        </div>
      </div>

      {/* Evaluated Scorecard Banner */}
      {isEvaluated && (
        <div className="mb-6 rounded-xl border-2 border-[#111827] bg-white p-4 shadow-[6px_6px_0px_#111827] sm:p-5">
          {sheetMode === 'FULL_OMR' ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-[#111827]">
                  Full Blank OMR Sheet Completed
                </h3>
                <p className="text-xs font-semibold text-[#111827]/75">
                  Candidate: <strong>{candidateName || 'Not Entered'}</strong> • Roll No:{' '}
                  <strong>{rollNumber || 'N/A'}</strong> • Series:{' '}
                  <strong className="text-[#DC2626]">{bookletSeries}</strong> • Darkened:{' '}
                  <strong className="text-[#1D4ED8]">
                    {Object.keys(answers).length} / {activeTotalBubbles}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetOMR}
                className="rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-4 py-2 text-xs font-black text-white"
              >
                Start Fresh Sheet
              </button>
            </div>
          ) : (
            evaluation && (
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111827] pb-2">
                  <div>
                    <h3 className="text-lg font-black text-[#111827]">
                      {activeExam.exam_code} OMR <span className="text-[#1D4ED8]">Evaluation Result</span>
                    </h3>
                    <p className="text-xs font-semibold text-[#111827]/75">
                      Candidate: <strong>{candidateName || 'Not Entered'}</strong> • Roll No:{' '}
                      <strong>{rollNumber || 'N/A'}</strong> • Booklet Series:{' '}
                      <strong className="text-[#DC2626]">{bookletSeries}</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-black">
                    <span className="rounded border border-[#16A34A] bg-[#DCFCE7] px-2 py-0.5 text-[#15803D]">
                      ● Green = Correct (+{activeExam.positive_marks})
                    </span>
                    <span className="rounded border border-[#DC2626] bg-[#FEE2E2] px-2 py-0.5 text-[#DC2626]">
                      ● Red = Wrong (-{activeExam.negative_marks})
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                  <div className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] p-2.5 text-center">
                    <p className="text-[10px] font-black uppercase text-[#111827]/65">Score</p>
                    <p className="text-xl font-black text-[#1D4ED8]">
                      {evaluation.finalScore}
                      <span className="text-xs text-[#111827]/60"> / {evaluation.maxScore}</span>
                    </p>
                  </div>
                  <div className="rounded-lg border-2 border-[#16A34A] bg-[#DCFCE7]/40 p-2.5 text-center">
                    <p className="text-[10px] font-black uppercase text-[#15803D]">Correct</p>
                    <p className="text-xl font-black text-[#15803D]">{evaluation.correct}</p>
                  </div>
                  <div className="rounded-lg border-2 border-[#DC2626] bg-[#FEE2E2]/40 p-2.5 text-center">
                    <p className="text-[10px] font-black uppercase text-[#DC2626]">
                      Wrong (-{evaluation.negativeDeducted})
                    </p>
                    <p className="text-xl font-black text-[#DC2626]">{evaluation.wrong}</p>
                  </div>
                  <div className="rounded-lg border-2 border-[#111827] bg-white p-2.5 text-center">
                    <p className="text-[10px] font-black uppercase text-[#111827]/65">Skipped</p>
                    <p className="text-xl font-black text-[#111827]">{evaluation.unattempted}</p>
                  </div>
                  <div className="col-span-2 rounded-lg border-2 border-[#111827] bg-white p-2.5 text-center sm:col-span-1">
                    <p className="text-[10px] font-black uppercase text-[#111827]/65">Accuracy</p>
                    <p className="text-xl font-black text-[#111827]">{evaluation.accuracy}%</p>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* PHYSICAL OMR SHEET CONTAINER */}
      <div className="relative rounded-2xl border-2 border-[#111827] bg-[#FDFBF2] p-3 shadow-[6px_6px_0px_#111827] sm:p-5">
        {/* Optical Scanner Timing Marks */}
        <div aria-hidden="true" className="mb-3 flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-6 bg-[#111827]" />
            <span className="h-2.5 w-2.5 bg-[#111827]" />
          </div>
          <span className="text-center text-[10px] font-black uppercase tracking-[0.16em] text-[#DC2626]">
            {activeExam.exam_code} • OMR ANSWER SHEET (SERIES {bookletSeries})
          </span>
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 bg-[#111827]" />
            <span className="h-2.5 w-6 bg-[#111827]" />
          </div>
        </div>

        {/* CANDIDATE PARTICULARS HEADER */}
        <div className="mb-5 rounded-xl border-2 border-[#DC2626] bg-white p-3.5 sm:p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#DC2626]/50 pb-2">
            <span className="text-xs font-black uppercase tracking-wider text-[#DC2626]">
              Candidate Particulars (Use Black / Blue Ballpoint Pen)
            </span>
            <span className="text-[11px] font-bold text-[#111827]/75">
              {strictMode ? '🔒 Pen-Lock ON (Real Exam Rules)' : '✏️ Practice Mode (Editable)'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-[10px] font-black uppercase text-[#111827]">
                Candidate Name
              </label>
              <input
                type="text"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder="FULL NAME IN BLOCK LETTERS"
                className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-2.5 py-1.5 text-xs font-extrabold uppercase text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[10px] font-black uppercase text-[#111827]">
                  Roll Number (10 Digits)
                </label>
                <button
                  type="button"
                  onClick={() => setShowRollBubbles((p) => !p)}
                  className="text-[10px] font-black text-[#1D4ED8] underline"
                >
                  {showRollBubbles ? 'Hide Grid' : 'Bubble Grid'}
                </button>
              </div>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={rollNumber}
                onChange={(e) => handleRollInput(e.target.value)}
                placeholder="e.g. 2604051029"
                className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-2.5 py-1.5 font-mono text-xs font-black tracking-widest text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-black uppercase text-[#111827]">
                Exam Date
              </label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-2.5 py-1.5 text-xs font-extrabold text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-black uppercase text-[#111827]">
                Booklet Series
              </label>
              <div className="flex items-center gap-2 pt-0.5">
                {BOOKLET_SERIES.map((series) => {
                  const active = bookletSeries === series;
                  return (
                    <button
                      key={series}
                      type="button"
                      disabled={isEvaluated}
                      onClick={() => setBookletSeries(series)}
                      style={active ? BALLPOINT_INK_STYLE : undefined}
                      className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-black transition ${
                        active
                          ? 'border-[#111827] text-white'
                          : 'border-[#DC2626] bg-white text-[#DC2626] hover:bg-[#DC2626]/10'
                      }`}
                    >
                      {series}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {showRollBubbles && (
            <div className="mt-4 overflow-x-auto rounded-lg border-2 border-[#111827] bg-[#FDFBF2] p-3">
              <p className="mb-2 text-[10px] font-black uppercase text-[#1D4ED8]">
                Roll Number OMR Bubble Grid (Tap digits 0–9 for each column)
              </p>
              <div className="inline-grid min-w-[320px] grid-cols-10 gap-1.5">
                {Array.from({ length: 10 }).map((_, colIdx) => {
                  const colVal = rollNumber[colIdx] || '';
                  return (
                    <div key={colIdx} className="flex flex-col items-center gap-1">
                      <div className="flex h-6 w-6 items-center justify-center rounded border-2 border-[#111827] bg-white font-mono text-xs font-black text-[#1D4ED8]">
                        {colVal || '-'}
                      </div>
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
                        const filled = colVal === String(d);
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => handleRollBubbleClick(colIdx, d)}
                            style={filled ? BALLPOINT_INK_STYLE : undefined}
                            className={`flex h-5 w-5 items-center justify-center rounded-full border text-[9px] font-black ${
                              filled
                                ? 'border-[#111827] text-white'
                                : 'border-[#DC2626]/70 bg-white text-[#DC2626]'
                            }`}
                          >
                            {d}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-dashed border-[#111827]/25 pt-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[10px] font-black uppercase text-[#111827]">
                Candidate Running Hand Signature (Type to preview)
              </label>
              <input
                type="text"
                value={signatureText}
                onChange={(e) => setSignatureText(e.target.value)}
                placeholder={candidateName || 'Type your signature here...'}
                className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-bold text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="flex flex-col justify-between rounded-lg border-2 border-[#111827] bg-white px-3 py-1.5">
              <span className="text-[9px] font-black uppercase tracking-wider text-[#111827]/60">
                Live Cursive Signature Box (Candidate)
              </span>
              <div
                className="flex min-h-[34px] items-center justify-center border-b border-[#111827]/35 px-2 text-2xl text-[#1D4ED8]"
                style={{
                  fontFamily: "'Brush Script MT', 'Segoe Script', 'Apple Chancery', cursive",
                }}
              >
                {signatureText || candidateName || 'Signature Preview'}
              </div>
            </div>
          </div>
        </div>

        {/* MOCK SPLIT VIEW vs FULL BLANK OMR SHEET VIEW */}
        {sheetMode === 'MOCK' && splitView && activePaperObj ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Exam Question Paper Pane */}
            <div className="lg:col-span-7">
              <div className="rounded-xl border-2 border-[#111827] bg-white p-4 shadow-[4px_4px_0px_#111827]">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111827] pb-2">
                  <div>
                    <span className="rounded border border-[#1D4ED8] bg-[#FDFBF2] px-2 py-0.5 text-[10px] font-black uppercase text-[#1D4ED8]">
                      Series {bookletSeries} • {activePaperObj.sec}
                    </span>
                    <h4 className="mt-1 text-sm font-black text-[#111827]">
                      {activeExam.exam_code} Question Paper (Mock #1)
                    </h4>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={activePaperQ <= 1}
                      onClick={() => {
                        const prevQ = Math.max(1, activePaperQ - 1);
                        setActivePaperQ(prevQ);
                        setActiveBlock(Math.floor((prevQ - 1) / 25));
                      }}
                      className="rounded border-2 border-[#111827] bg-[#FDFBF2] px-2.5 py-1 text-xs font-black disabled:opacity-40"
                    >
                      ← Prev
                    </button>
                    <button
                      type="button"
                      disabled={activePaperQ >= seriesQuestions.length}
                      onClick={() => {
                        const nextQ = Math.min(seriesQuestions.length, activePaperQ + 1);
                        setActivePaperQ(nextQ);
                        setActiveBlock(Math.floor((nextQ - 1) / 25));
                      }}
                      className="rounded border-2 border-[#111827] bg-[#1D4ED8] px-2.5 py-1 text-xs font-black text-white disabled:opacity-40"
                    >
                      Next →
                    </button>
                  </div>
                </div>

                <div className="mb-3 rounded-lg border-2 border-[#111827] bg-[#FDFBF2] p-3.5">
                  <p className="mb-2 text-xs font-black text-[#DC2626]">
                    Question {activePaperObj.qNum} of {seriesQuestions.length}
                  </p>
                  <p className="text-sm font-extrabold leading-relaxed text-[#111827]">
                    {activePaperObj.q}
                  </p>

                  <div className="mt-3 space-y-1.5">
                    {optionLetters.map((opt, i) => {
                      const isMarked = answers[activePaperObj.qNum] === opt;
                      const isRight = isEvaluated && activePaperObj.a === opt;
                      const isWrongPick = isEvaluated && isMarked && !isRight;
                      return (
                        <div
                          key={opt}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                            isRight
                              ? 'border-[#16A34A] bg-[#DCFCE7] text-[#15803D]'
                              : isWrongPick
                              ? 'border-[#DC2626] bg-[#FEE2E2] text-[#DC2626]'
                              : isMarked
                              ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8]'
                              : 'border-[#111827]/20 bg-white text-[#111827]'
                          }`}
                        >
                          <span className="mr-1.5 font-black">({opt})</span>
                          {activePaperObj.o[i]}
                          {isRight && <span className="ml-2 font-black">✓ Correct</span>}
                          {isWrongPick && <span className="ml-2 font-black">✕ Wrong</span>}
                        </div>
                      );
                    })}
                  </div>

                  {isEvaluated && activePaperObj.exp && (
                    <p className="mt-3 rounded-lg border border-dashed border-[#111827]/40 bg-white px-3 py-2 text-xs font-semibold text-[#111827]">
                      <strong className="text-[#1D4ED8]">Explanation:</strong> {activePaperObj.exp}
                    </p>
                  )}
                </div>

                {/* Quick Question Paper List */}
                <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
                  {seriesQuestions.map((item) => {
                    const isCurrent = item.qNum === activePaperQ;
                    const marked = answers[item.qNum];
                    return (
                      <button
                        key={item.qNum}
                        type="button"
                        onClick={() => setActivePaperQ(item.qNum)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs font-bold transition ${
                          isCurrent
                            ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                            : 'border-[#111827]/20 bg-[#FDFBF2] text-[#111827] hover:border-[#111827]'
                        }`}
                      >
                        <span className="truncate">
                          <strong>{item.qNum}.</strong> {item.q}
                        </span>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-black ${
                            marked
                              ? isCurrent
                                ? 'bg-white text-[#1D4ED8]'
                                : 'bg-[#111827] text-white'
                              : 'opacity-50'
                          }`}
                        >
                          {marked || '—'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Matching Virtual OMR Bubbles Pane */}
            <div className="lg:col-span-5">
              {omrBlocks.length > 1 && (
                <div className="mb-3 grid grid-cols-4 gap-1.5">
                  {omrBlocks.map((blk, idx) => (
                    <button
                      key={blk.label}
                      type="button"
                      onClick={() => {
                        setActiveBlock(idx);
                        setActivePaperQ(blk.start);
                      }}
                      className={`rounded-lg border-2 border-[#111827] py-1.5 text-[11px] font-black transition ${
                        safeBlockIdx === idx
                          ? 'bg-[#DC2626] text-white shadow-[2px_2px_0px_#111827]'
                          : 'bg-white text-[#111827]'
                      }`}
                    >
                      {blk.label}
                    </button>
                  ))}
                </div>
              )}

              {renderOMRBlock(
                omrBlocks[safeBlockIdx].start,
                omrBlocks[safeBlockIdx].end
              )}
            </div>
          </div>
        ) : (
          /* FULL OMR MULTI-COLUMN VIEW (Works smoothly for 100 / 120 / 150 / 160 / 180 Qs) */
          <div>
            {sheetMode === 'FULL_OMR' && (
              <div className="mb-3 rounded-lg border-2 border-dashed border-[#1D4ED8] bg-white px-3 py-2 text-xs font-bold text-[#1D4ED8]">
                Full Official Blank OMR Mode ({activeExam.total_questions} Questions) — Apne kisi bhi PDF ya printed {activeExam.exam_code} question paper ke saath real OMR practice karein!
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {omrBlocks.map((blk) => (
                <div key={blk.label}>{renderOMRBlock(blk.start, blk.end)}</div>
              ))}
            </div>
          </div>
        )}

        {/* Bottom OMR Timing Marks */}
        <div aria-hidden="true" className="mt-4 flex items-center justify-between">
          <span className="h-2 w-8 bg-[#111827]" />
          <span className="text-center text-[10px] font-bold uppercase tracking-widest text-[#111827]/60">
            DO NOT FOLD OR TEAR THIS VIRTUAL OMR SHEET
          </span>
          <span className="h-2 w-8 bg-[#111827]" />
        </div>
      </div>
    </div>
  );
}
