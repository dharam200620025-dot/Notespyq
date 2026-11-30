import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from './supabaseClient';
import { CBT_EXAMS, CBT_CATEGORIES } from './examData';
import TcsMockPlayer from './components/TcsMockPlayer';

const formatCountdown = (seconds) => {
  const safe = Math.max(0, seconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export default function MockTestSection({ onOpenVirtualOMR }) {
  const [exams, setExams] = useState(CBT_EXAMS);
  const [loadingExams, setLoadingExams] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Active CBT test states
  const [activeExam, setActiveExam] = useState(null);
  const [showInstructions, setShowInstructions] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [responses, setResponses] = useState({});
  const [markedReview, setMarkedReview] = useState({});
  const [visited, setVisited] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const [reviewFilter, setReviewFilter] = useState('ALL');

  // Sync additional CBT-only mock tests from Supabase if available
  useEffect(() => {
    const fetchSupabaseCbtTests = async () => {
      setLoadingExams(true);
      try {
        const { data: testRows, error: testErr } = await supabase
          .from('mock_tests')
          .select('*')
          .eq('is_active', true)
          .in('mode', ['CBT', 'OMR']) 
          
          .order('created_at', { ascending: false });

        if (!testErr && testRows && testRows.length > 0) {
          const { data: qRows } = await supabase
            .from('mock_questions')
            .select('*')
            .order('question_order', { ascending: true });

          const questionsByTest = {};
          (qRows || []).forEach((q) => {
            if (!questionsByTest[q.test_id]) questionsByTest[q.test_id] = [];
            questionsByTest[q.test_id].push(q);
          });

          const dbExams = testRows
            .map((t) => {
              const code = (t.exam_code || 'CBT').toUpperCase();
              let cat = 'Other CBT';
              if (code.includes('SSC')) cat = 'SSC';
              else if (code.includes('RRB') || code.includes('RAIL')) cat = 'Railways';
              else if (code.includes('IBPS') || code.includes('SBI')) cat = 'Banking';

              return {
                id: t.id,
                category: cat,
                exam_code: t.exam_code || 'CBT',
                title: t.title,
                mode: t.mode || 'CBT',
              
                total_questions: t.total_questions || (questionsByTest[t.id]?.length || 0),
                duration_minutes: t.duration_minutes || 60,
                positive_marks: Number(t.positive_marks ?? 1),
                negative_marks: Number(t.negative_marks ?? 0.25),
                negative_rule_label:
                  t.negative_rule_label || `-${t.negative_marks ?? 0.25} per wrong`,
                marking_summary: `+${t.positive_marks ?? 1} Correct • -${t.negative_marks ?? 0.25} Wrong`,
                guidelines:
                  t.guidelines || 'Computer Based Test (CBT). Follow official marking rules and submit before timeout.',
                isFromSupabase: true,
                questions: questionsByTest[t.id] || [],
              };
            })
            .filter((t) => t.questions.length > 0);

          if (dbExams.length > 0) {
            setExams([...dbExams, ...CBT_EXAMS]);
          }
        }
      } catch {
        // Fallback smoothly to CBT_EXAMS
      }
      setLoadingExams(false);
    };

    fetchSupabaseCbtTests();
  }, []);

  // Countdown timer with auto-submit on timeout
  useEffect(() => {
    if (!activeExam || showInstructions || isSubmitted) return;
    if (timeLeft <= 0) {
      setIsSubmitted(true);
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setIsSubmitted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeExam, showInstructions, isSubmitted, timeLeft]);

  const openExamInstructions = (exam) => {
    setActiveExam(exam);
    setShowInstructions(true);
    setIsSubmitted(false);
    setCurrentIdx(0);
    setResponses({});
    setMarkedReview({});
    setVisited({ 0: true });
    setTimeLeft((exam.duration_minutes || 60) * 60);
    setMobilePaletteOpen(false);
    setReviewFilter('ALL');
  };

  const beginExamNow = () => {
    setShowInstructions(false);
    setVisited({ 0: true });
  };

  const exitToCatalog = () => {
    setActiveExam(null);
    setShowInstructions(false);
    setIsSubmitted(false);
    setMobilePaletteOpen(false);
  };

  const goToQuestion = (idx) => {
    setCurrentIdx(idx);
    setVisited((prev) => ({ ...prev, [idx]: true }));
    setMobilePaletteOpen(false);
  };

  const selectOption = (opt) => {
    if (isSubmitted) return;
    setResponses((prev) => ({ ...prev, [currentIdx]: opt }));
  };

  const handleClearResponse = () => {
    setResponses((prev) => {
      const next = { ...prev };
      delete next[currentIdx];
      return next;
    });
  };

  const handleSaveAndNext = () => {
    if (!activeExam) return;
    setMarkedReview((prev) => {
      const next = { ...prev };
      delete next[currentIdx];
      return next;
    });
    if (currentIdx < activeExam.questions.length - 1) {
      goToQuestion(currentIdx + 1);
    }
  };

  const handleMarkForReview = () => {
    if (!activeExam) return;
    setMarkedReview((prev) => ({ ...prev, [currentIdx]: true }));
    if (currentIdx < activeExam.questions.length - 1) {
      goToQuestion(currentIdx + 1);
    }
  };

  const handleManualSubmit = () => {
    const answeredCount = Object.keys(responses).length;
    const total = activeExam?.questions?.length || 0;
    const ok = window.confirm(
      `Submit CBT Mock Test now? You have answered ${answeredCount} out of ${total} questions.`
    );
    if (ok) {
      setIsSubmitted(true);
    }
  };

  const getQuestionStatus = (idx) => {
    if (markedReview[idx]) return 'REVIEW';
    if (responses[idx]) return 'ANSWERED';
    if (visited[idx]) return 'NOT_ANSWERED';
    return 'NOT_VISITED';
  };

  const paletteCounts = useMemo(() => {
    if (!activeExam) return { answered: 0, notAnswered: 0, review: 0, notVisited: 0 };
    let answered = 0;
    let notAnswered = 0;
    let review = 0;
    let notVisited = 0;
    activeExam.questions.forEach((_, idx) => {
      const st = getQuestionStatus(idx);
      if (st === 'ANSWERED') answered++;
      else if (st === 'REVIEW') review++;
      else if (st === 'NOT_ANSWERED') notAnswered++;
      else notVisited++;
    });
    return { answered, notAnswered, review, notVisited };
  }, [activeExam, responses, markedReview, visited]);

  const scorecard = useMemo(() => {
    if (!activeExam || !isSubmitted) return null;
    let correct = 0;
    let wrong = 0;
    let unattempted = 0;
    const pos = Number(activeExam.positive_marks || 1);
    const neg = Number(activeExam.negative_marks || 0);

    activeExam.questions.forEach((q, idx) => {
      const ans = responses[idx];
      if (!ans) {
        unattempted++;
      } else if (ans === q.correct_option) {
        correct++;
      } else {
        wrong++;
      }
    });

    const attempted = correct + wrong;
    const totalScore = Number((correct * pos - wrong * neg).toFixed(2));
    const maxScore = Number((activeExam.questions.length * pos).toFixed(2));
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;

    return {
      correct,
      wrong,
      unattempted,
      attempted,
      totalScore,
      maxScore,
      accuracy,
    };
  }, [activeExam, isSubmitted, responses]);

  const filteredExams = useMemo(() => {
    return exams.filter((e) => {
      if (selectedCategory !== 'ALL' && e.category !== selectedCategory) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const hay = `${e.title} ${e.exam_code} ${e.category} ${e.guidelines}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [exams, selectedCategory, searchQuery]);
  if (activeExam && !showInstructions && activeExam.isFromSupabase) {
  return <TcsMockPlayer testId={activeExam.id} onExit={exitToCatalog} />;
  }
  // 1. CBT EXAM CATALOG VIEW
  if (!activeExam) {
    return (
      <div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111827] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-black tracking-tight text-[#111827] sm:text-3xl">
                CBT <span className="text-[#1D4ED8]">Mock Tests</span>
              </h2>
              <span className="-rotate-2 rounded border-2 border-[#1D4ED8] bg-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#1D4ED8]">
                Computer Based Exams Only
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold text-[#111827]/75">
              SSC (CGL, CHSL, MTS, GD), Railways (NTPC, Group D, ALP), Banking (IBPS, SBI) &amp; DSSSB CBT Tests.
            </p>
          </div>

          {onOpenVirtualOMR && (
            <button
              type="button"
              onClick={onOpenVirtualOMR}
              className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3.5 py-2 text-xs font-black text-[#DC2626] shadow-[3px_3px_0px_#111827] transition hover:bg-[#DC2626] hover:text-white"
            >
              OMR Exams (UPSC, UPPSC, PET, NEET) →
            </button>
          )}
        </div>

        {/* Category Filters & Search */}
        <div className="mb-6 rounded-xl border-2 border-[#111827] bg-white/95 p-3.5 shadow-[4px_4px_0px_#111827]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {CBT_CATEGORIES.map((cat) => {
                const count =
                  cat === 'ALL'
                    ? exams.length
                    : exams.filter((e) => e.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-lg border-2 border-[#111827] px-3 py-1.5 text-xs font-black transition ${
                      selectedCategory === cat
                        ? 'bg-[#111827] text-white'
                        : 'bg-[#FDFBF2] text-[#111827] hover:bg-[#1D4ED8]/10'
                    }`}
                  >
                    {cat === 'ALL' ? `All CBT (${count})` : `${cat} (${count})`}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search SSC, NTPC, ALP, IBPS, SBI..."
              className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-1.5 text-xs font-bold text-[#111827] placeholder-[#111827]/45 focus:border-[#1D4ED8] focus:outline-none sm:w-60"
            />
          </div>
        </div>

        {loadingExams ? (
          <div className="py-12 text-center text-sm font-black text-[#1D4ED8]">
            Loading CBT mock tests...
          </div>
        ) : filteredExams.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-[#111827] bg-white p-8 text-center text-sm font-black text-[#111827]">
            No CBT mock test matched your search.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {filteredExams.map((exam) => (
              <article
                key={exam.id}
                className="relative flex flex-col justify-between rounded-xl border-2 border-[#111827] bg-white p-4 pt-5 shadow-[5px_5px_0px_#111827] transition hover:-translate-y-0.5 sm:p-5"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded border-2 border-[#111827] bg-[#FDFBF2] px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-[#111827]">
                      {exam.exam_code}
                    </span>
                    <span className="rounded border border-[#111827]/30 bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#111827]/75">
                      {exam.category}
                    </span>
                  </div>
                  <span className="-rotate-2 rounded border-2 border-[#1D4ED8] bg-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#1D4ED8]">
                    CBT MODE
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-black leading-snug text-[#1D4ED8] sm:text-xl">
                    {exam.title}
                  </h3>
                  <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#111827]/80">
                    {exam.guidelines}
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border-2 border-[#111827] bg-[#FDFBF2] p-2.5 text-center">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase text-[#111827]/65">
                        Total Qs
                      </p>
                      <p className="text-sm font-black text-[#111827]">
                        {exam.total_questions} Qs
                      </p>
                    </div>
                    <div className="border-x border-[#111827]/20">
                      <p className="text-[10px] font-extrabold uppercase text-[#111827]/65">
                        Duration
                      </p>
                      <p className="text-sm font-black text-[#1D4ED8]">
                        {exam.duration_minutes} Mins
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-extrabold uppercase text-[#111827]/65">
                        Negative
                      </p>
                      <p className="text-sm font-black text-[#DC2626]">
                        {exam.negative_marks > 0 ? `-${exam.negative_marks}` : 'None'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#111827]">
                    <span>{exam.marking_summary}</span>
                    <span className="text-[#1D4ED8]">
                      Mock #1 ({exam.questions.length} Qs Ready)
                    </span>
                  </div>
                </div>

                <div className="mt-4 border-t border-[#111827]/15 pt-3">
                  <button
                    type="button"
                    onClick={() => openExamInstructions(exam)}
                    className="w-full rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-4 py-2 text-xs font-black text-white shadow-[3px_3px_0px_#111827] transition hover:bg-[#1E40AF] active:translate-y-0.5 active:shadow-none sm:text-sm"
                  >
                    Start CBT Mock Test →
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 2. PRE-TEST INSTRUCTIONS SCREEN
  if (showInstructions) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-xl border-2 border-[#111827] bg-white p-5 shadow-[6px_6px_0px_#111827] sm:p-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111827] pb-3">
            <div>
              <span className="rounded border border-[#1D4ED8] px-2 py-0.5 text-[10px] font-black uppercase text-[#1D4ED8]">
                Official CBT Instructions • {activeExam.exam_code}
              </span>
              <h2 className="mt-1.5 text-xl font-black text-[#1D4ED8] sm:text-2xl">
                {activeExam.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={exitToCatalog}
              className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-1.5 text-xs font-black text-[#111827] hover:bg-[#111827] hover:text-white"
            >
              ← Back
            </button>
          </div>

          <ul className="space-y-2.5 text-xs font-semibold text-[#111827] sm:text-sm">
            <li className="flex items-start gap-2">
              <span className="font-black text-[#1D4ED8]">1.</span>
              <span>
                <strong>Exam Pattern:</strong> Full exam consists of {activeExam.total_questions} questions ({activeExam.duration_minutes} mins). This Mock Test #1 contains <strong>{activeExam.questions.length} exam-accurate questions</strong>.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-black text-[#1D4ED8]">2.</span>
              <span>
                <strong>Marking Scheme:</strong> <span className="text-[#1D4ED8]">+{activeExam.positive_marks} marks</span> for each correct answer and <span className="text-[#DC2626]">-{activeExam.negative_marks} marks</span> per wrong answer ({activeExam.negative_rule_label}).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-black text-[#1D4ED8]">3.</span>
              <span>
                <strong>Live Timer &amp; Auto-Submit:</strong> Countdown timer runs continuously at the top and submits automatically when time reaches 00:00.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-black text-[#1D4ED8]">4.</span>
              <span>
                <strong>Question Status Palette:</strong> Royal Blue = Answered, Crimson Red = Marked for Review, Ink Black = Not Answered, Cream = Not Visited.
              </span>
            </li>
          </ul>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#111827] pt-4">
            <button
              type="button"
              onClick={exitToCatalog}
              className="rounded-lg border-2 border-[#111827] bg-white px-4 py-2.5 text-xs font-black text-[#111827] hover:bg-[#111827]/5"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={beginExamNow}
              className="rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-6 py-2.5 text-sm font-black text-white shadow-[4px_4px_0px_#111827] hover:bg-[#1E40AF]"
            >
              I am Ready — Begin CBT Test →
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. INSTANT RESULT & SCORECARD SCREEN
  if (isSubmitted && scorecard) {
    const reviewList = activeExam.questions
      .map((q, idx) => ({
        q,
        idx,
        userAns: responses[idx] || null,
        isCorrect: responses[idx] === q.correct_option,
      }))
      .filter((entry) => {
        if (reviewFilter === 'WRONG') return entry.userAns && !entry.isCorrect;
        if (reviewFilter === 'UNATTEMPTED') return !entry.userAns;
        return true;
      });

    return (
      <div>
        <div className="mb-6 rounded-xl border-2 border-[#111827] bg-white p-5 shadow-[6px_6px_0px_#111827] sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111827] pb-3">
            <div>
              <span className="-rotate-2 inline-block rounded border-2 border-[#1D4ED8] bg-[#FDFBF2] px-2.5 py-0.5 text-[10px] font-black uppercase text-[#1D4ED8]">
                CBT Evaluated Scorecard
              </span>
              <h2 className="mt-1 text-xl font-black text-[#111827] sm:text-2xl">
                {activeExam.title} — <span className="text-[#1D4ED8]">Result</span>
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openExamInstructions(activeExam)}
                className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3.5 py-2 text-xs font-black text-[#111827] hover:bg-[#111827] hover:text-white"
              >
                ↻ Retake Test
              </button>
              <button
                type="button"
                onClick={exitToCatalog}
                className="rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-3.5 py-2 text-xs font-black text-white shadow-[2px_2px_0px_#111827] hover:bg-[#1E40AF]"
              >
                All CBT Exams
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-xl border-2 border-[#111827] bg-[#FDFBF2] p-3 text-center">
              <p className="text-[10px] font-black uppercase text-[#111827]/70">Total Score</p>
              <p className="mt-1 text-xl font-black text-[#1D4ED8]">
                {scorecard.totalScore}
                <span className="text-xs text-[#111827]/60"> / {scorecard.maxScore}</span>
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#111827] bg-[#FDFBF2] p-3 text-center">
              <p className="text-[10px] font-black uppercase text-[#111827]/70">Accuracy</p>
              <p className="mt-1 text-xl font-black text-[#111827]">{scorecard.accuracy}%</p>
            </div>
            <div className="rounded-xl border-2 border-[#1D4ED8] bg-white p-3 text-center">
              <p className="text-[10px] font-black uppercase text-[#1D4ED8]">Correct</p>
              <p className="mt-1 text-xl font-black text-[#1D4ED8]">{scorecard.correct}</p>
            </div>
            <div className="rounded-xl border-2 border-[#DC2626] bg-white p-3 text-center">
              <p className="text-[10px] font-black uppercase text-[#DC2626]">Wrong</p>
              <p className="mt-1 text-xl font-black text-[#DC2626]">{scorecard.wrong}</p>
            </div>
            <div className="col-span-2 rounded-xl border-2 border-[#111827] bg-white p-3 text-center sm:col-span-1">
              <p className="text-[10px] font-black uppercase text-[#111827]/70">Unattempted</p>
              <p className="mt-1 text-xl font-black text-[#111827]">{scorecard.unattempted}</p>
            </div>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-black text-[#111827]">Answer Key &amp; Detailed Review</h3>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'ALL', label: `All (${activeExam.questions.length})` },
              { id: 'WRONG', label: `Wrong (${scorecard.wrong})` },
              { id: 'UNATTEMPTED', label: `Skipped (${scorecard.unattempted})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReviewFilter(tab.id)}
                className={`rounded-lg border-2 border-[#111827] px-3 py-1 text-xs font-black ${
                  reviewFilter === tab.id
                    ? 'bg-[#111827] text-white'
                    : 'bg-white text-[#111827]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {reviewList.map(({ q, idx, userAns, isCorrect }) => (
            <div
              key={q.id || idx}
              className="rounded-xl border-2 border-[#111827] bg-white p-4 shadow-[4px_4px_0px_#111827]"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-[#1D4ED8]">
                  Q.{idx + 1} • {q.section || 'General'}
                </span>
                <span
                  className={`rounded border-2 px-2 py-0.5 text-[10px] font-black uppercase ${
                    !userAns
                      ? 'border-[#111827] bg-[#FDFBF2] text-[#111827]'
                      : isCorrect
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : 'border-[#DC2626] bg-[#DC2626] text-white'
                  }`}
                >
                  {!userAns
                    ? 'UNATTEMPTED (0)'
                    : isCorrect
                    ? `CORRECT (+${activeExam.positive_marks})`
                    : `WRONG (-${activeExam.negative_marks})`}
                </span>
              </div>

              <p className="text-sm font-extrabold text-[#111827]">{q.question_text}</p>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {['A', 'B', 'C', 'D'].map((opt) => {
                  const text = q[`option_${opt.toLowerCase()}`];
                  const isRightOpt = q.correct_option === opt;
                  const isWrongPicked = userAns === opt && !isRightOpt;
                  return (
                    <div
                      key={opt}
                      className={`rounded-lg border-2 px-3 py-2 text-xs font-bold ${
                        isRightOpt
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8]'
                          : isWrongPicked
                          ? 'border-[#DC2626] bg-[#DC2626]/10 text-[#DC2626]'
                          : 'border-[#111827]/20 bg-[#FDFBF2] text-[#111827]'
                      }`}
                    >
                      <span className="mr-1.5 font-black">({opt})</span>
                      {text}
                      {isRightOpt && <span className="ml-2 font-black">✓ Correct</span>}
                      {isWrongPicked && <span className="ml-2 font-black">✕ Your Choice</span>}
                    </div>
                  );
                })}
              </div>

              {q.explanation && (
                <p className="mt-3 rounded-lg border border-dashed border-[#111827]/40 bg-[#FDFBF2] px-3 py-2 text-xs font-semibold text-[#111827]">
                  <strong className="text-[#1D4ED8]">Explanation:</strong> {q.explanation}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 4. INTERACTIVE CBT TEST INTERFACE
  const currentQuestion = activeExam.questions[currentIdx];
  const currentSelected = responses[currentIdx] || '';
  const isLowTime = timeLeft <= 300;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#111827] bg-white p-3 shadow-[4px_4px_0px_#111827] sm:p-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-[#111827] bg-[#FDFBF2] px-2 py-0.5 text-[10px] font-black uppercase text-[#111827]">
              {activeExam.exam_code} • CBT
            </span>
            <h3 className="truncate text-sm font-black text-[#1D4ED8] sm:text-base">
              {activeExam.title}
            </h3>
          </div>
          <p className="mt-0.5 text-[11px] font-bold text-[#111827]/75">
            +{activeExam.positive_marks} / -{activeExam.negative_marks} • Q {currentIdx + 1} of{' '}
            {activeExam.questions.length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`rounded-lg border-2 px-3 py-1.5 font-mono text-xs font-black sm:text-sm ${
              isLowTime
                ? 'border-[#DC2626] bg-[#DC2626] text-white'
                : 'border-[#111827] bg-[#FDFBF2] text-[#111827]'
            }`}
          >
            ⏱ {formatCountdown(timeLeft)}
          </div>

          <button
            type="button"
            onClick={() => setMobilePaletteOpen((prev) => !prev)}
            className="rounded-lg border-2 border-[#111827] bg-white px-3 py-1.5 text-xs font-black text-[#111827] lg:hidden"
          >
            Palette ({paletteCounts.answered}/{activeExam.questions.length})
          </button>

          <button
            type="button"
            onClick={handleManualSubmit}
            className="rounded-lg border-2 border-[#111827] bg-[#DC2626] px-3.5 py-1.5 text-xs font-black text-white shadow-[2px_2px_0px_#111827] hover:bg-[#B91C1C]"
          >
            Submit Test
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="rounded-xl border-2 border-[#111827] bg-white p-4 shadow-[5px_5px_0px_#111827] sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111827]/15 pb-3">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-[#111827] px-2.5 py-1 text-xs font-black text-white">
                  Q.{currentIdx + 1}
                </span>
                <span className="text-xs font-extrabold text-[#1D4ED8]">
                  {currentQuestion.section || 'General Section'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-black">
                <span className="rounded border border-[#1D4ED8] px-1.5 py-0.5 text-[#1D4ED8]">
                  +{activeExam.positive_marks}
                </span>
                <span className="rounded border border-[#DC2626] px-1.5 py-0.5 text-[#DC2626]">
                  -{activeExam.negative_marks}
                </span>
              </div>
            </div>

            <p className="mb-5 text-sm font-extrabold leading-relaxed text-[#111827] sm:text-base">
              {currentQuestion.question_text}
            </p>

            <div className="space-y-2.5">
              {['A', 'B', 'C', 'D'].map((opt) => {
                const optText = currentQuestion[`option_${opt.toLowerCase()}`];
                const isSelected = currentSelected === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => selectOption(opt)}
                    className={`flex w-full items-center gap-3 rounded-xl border-2 px-3.5 py-3 text-left text-xs font-bold transition sm:text-sm ${
                      isSelected
                        ? 'border-[#111827] bg-[#1D4ED8] text-white shadow-[3px_3px_0px_#111827]'
                        : 'border-[#111827] bg-[#FDFBF2] text-[#111827] hover:bg-[#1D4ED8]/10'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-black ${
                        isSelected
                          ? 'border-white bg-white text-[#1D4ED8]'
                          : 'border-[#111827] bg-white text-[#111827]'
                      }`}
                    >
                      {opt}
                    </span>
                    <span className="break-words">{optText}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t-2 border-[#111827]/15 pt-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => goToQuestion(currentIdx - 1)}
                  className="rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-xs font-black text-[#111827] disabled:opacity-40"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  onClick={handleClearResponse}
                  className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-black text-[#111827] hover:bg-[#111827] hover:text-white"
                >
                  Clear Response
                </button>
                <button
                  type="button"
                  onClick={handleMarkForReview}
                  className="rounded-lg border-2 border-[#DC2626] bg-white px-3 py-2 text-xs font-black text-[#DC2626] hover:bg-[#DC2626] hover:text-white"
                >
                  Mark for Review
                </button>
              </div>

              <button
                type="button"
                onClick={handleSaveAndNext}
                className="rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-5 py-2 text-xs font-black text-white shadow-[3px_3px_0px_#111827] hover:bg-[#1E40AF] sm:text-sm"
              >
                {currentIdx === activeExam.questions.length - 1
                  ? 'Save Answer'
                  : 'Save & Next →'}
              </button>
            </div>
          </div>
        </div>

        <aside className={`${mobilePaletteOpen ? 'block' : 'hidden'} lg:col-span-4 lg:block`}>
          <div className="rounded-xl border-2 border-[#111827] bg-white p-4 shadow-[5px_5px_0px_#111827]">
            <h4 className="mb-3 border-b-2 border-[#111827] pb-2 text-sm font-black text-[#111827]">
              Question Status Palette
            </h4>

            <div className="mb-4 grid grid-cols-2 gap-2 text-[11px] font-bold">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#111827] bg-[#1D4ED8] text-[10px] font-black text-white">
                  {paletteCounts.answered}
                </span>
                <span>Answered</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#111827] bg-[#111827] text-[10px] font-black text-white">
                  {paletteCounts.notAnswered}
                </span>
                <span>Not Answered</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#DC2626] bg-[#DC2626] text-[10px] font-black text-white">
                  {paletteCounts.review}
                </span>
                <span>Marked Review</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#111827] bg-[#FDFBF2] text-[10px] font-black text-[#111827]">
                  {paletteCounts.notVisited}
                </span>
                <span>Not Visited</span>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {activeExam.questions.map((q, idx) => {
                const st = getQuestionStatus(idx);
                const isCurrent = idx === currentIdx;
                let cls = 'border-[#111827] bg-[#FDFBF2] text-[#111827]';
                if (st === 'ANSWERED') cls = 'border-[#111827] bg-[#1D4ED8] text-white';
                else if (st === 'REVIEW') cls = 'border-[#111827] bg-[#DC2626] text-white';
                else if (st === 'NOT_ANSWERED') cls = 'border-[#111827] bg-[#111827] text-white';

                return (
                  <button
                    key={q.id || idx}
                    type="button"
                    onClick={() => goToQuestion(idx)}
                    className={`h-9 rounded-lg border-2 text-xs font-black transition ${cls} ${
                      isCurrent ? 'ring-2 ring-[#1D4ED8] ring-offset-2' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleManualSubmit}
              className="mt-5 w-full rounded-lg border-2 border-[#111827] bg-[#DC2626] py-2.5 text-xs font-black text-white shadow-[3px_3px_0px_#111827] hover:bg-[#B91C1C]"
            >
              Finish &amp; Submit Exam
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
