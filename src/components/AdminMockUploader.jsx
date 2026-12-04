import React, { useState, useRef } from 'react';

const EXAM_PRESETS = [
  { code: 'SSC CGL', duration: 60, pos: 2, neg: 0.5, defaultFocus: 'Full Tier-1 Mixed Paper (Reasoning, General Awareness, Quant, English)' },
  { code: 'SSC CHSL', duration: 60, pos: 2, neg: 0.5, defaultFocus: 'Full Tier-1 Mixed Paper (Reasoning, GK, Quant, English)' },
  { code: 'SSC MTS', duration: 90, pos: 3, neg: 1, defaultFocus: 'Numerical & Mathematical Ability, Reasoning, General Awareness, English' },
  { code: 'SSC GD', duration: 60, pos: 2, neg: 0.25, defaultFocus: 'General Intelligence, GK & Current Affairs, Elementary Maths, English/Hindi' },
  { code: 'RRB NTPC', duration: 90, pos: 1, neg: 0.33, defaultFocus: 'General Awareness, Mathematics, General Intelligence & Reasoning' },
  { code: 'RRB Group D', duration: 90, pos: 1, neg: 0.33, defaultFocus: 'General Science, Mathematics, Reasoning, General Awareness & Current Affairs' },
  { code: 'UPSSSC PET', duration: 120, pos: 1, neg: 0.25, defaultFocus: 'Indian History, Geography, Economy, Constitution, General Science, Arithmetic, Hindi, GK' },
  { code: 'UPPSC PCS', duration: 120, pos: 1.33, neg: 0.44, defaultFocus: 'General Studies Paper-I (Polity, History, Geography, Economy, Environment, Current Affairs)' },
  { code: 'UP Police Constable', duration: 120, pos: 2, neg: 0.5, defaultFocus: 'General Knowledge, General Hindi, Numerical & Mental Ability, Reasoning' },
  { code: 'IBPS PO/Clerk', duration: 60, pos: 1, neg: 0.25, defaultFocus: 'English Language, Quantitative Aptitude, Reasoning Ability' },
  { code: 'BPSC', duration: 120, pos: 1, neg: 0.33, defaultFocus: 'General Studies, Bihar Special GK, History, Science, Polity, Current Affairs' },
  { code: 'UPSC CSE', duration: 120, pos: 2, neg: 0.66, defaultFocus: 'General Studies Prelims (Polity, Economy, Modern History, Geography, Environment, Sci-Tech)' }
];

const SAMPLE_QUESTIONS = [
  {
    id: 'q1',
    type: 'MCQ',
    section: 'Quantitative Aptitude',
    en: {
      question: 'If $x + \\frac{1}{x} = 3$, what is the value of $x^2 + \\frac{1}{x^2}$?',
      options: [
        { id: 'A', text: '$7$' },
        { id: 'B', text: '$9$' },
        { id: 'C', text: '$11$' },
        { id: 'D', text: '$5$' }
      ],
      solution: 'Squaring both sides: $(x + 1/x)^2 = 3^2 \\Rightarrow x^2 + 1/x^2 + 2 = 9 \\Rightarrow x^2 + 1/x^2 = 7$.'
    },
    hi: {
      question: 'यदि $x + \\frac{1}{x} = 3$ है, तो $x^2 + \\frac{1}{x^2}$ का मान क्या होगा?',
      options: [
        { id: 'A', text: '$7$' },
        { id: 'B', text: '$9$' },
        { id: 'C', text: '$11$' },
        { id: 'D', text: '$5$' }
      ],
      solution: 'दोनों पक्षों का वर्ग करने पर: $x^2 + 1/x^2 + 2 = 9 \\Rightarrow x^2 + 1/x^2 = 7$।'
    },
    correctOptionId: 'A'
  },
  {
    id: 'q2',
    type: 'MCQ',
    section: 'General Awareness',
    en: {
      question: 'Which Article of the Indian Constitution deals with the abolition of untouchability?',
      options: [
        { id: 'A', text: 'Article 15' },
        { id: 'B', text: 'Article 16' },
        { id: 'C', text: 'Article 17' },
        { id: 'D', text: 'Article 18' }
      ],
      solution: 'Article 17 of the Indian Constitution abolishes untouchability and forbids its practice in any form.'
    },
    hi: {
      question: 'भारतीय संविधान का कौन-सा अनुच्छेद अस्पृश्यता के उन्मूलन से संबंधित है?',
      options: [
        { id: 'A', text: 'अनुच्छेद 15' },
        { id: 'B', text: 'अनुच्छेद 16' },
        { id: 'C', text: 'अनुच्छेद 17' },
        { id: 'D', text: 'अनुच्छेद 18' }
      ],
      solution: 'भारतीय संविधान का अनुच्छेद 17 अस्पृश्यता को समाप्त करता है और किसी भी रूप में इसके आचरण को निषिद्ध करता है।'
    },
    correctOptionId: 'C'
  }
];

function validateParsedQuestions(parsed) {
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('The JSON file must contain a non-empty array [ ... ] of questions.');
  }

  parsed.forEach((item, index) => {
    const qNo = index + 1;
    if (!item?.en?.question || !Array.isArray(item?.en?.options) || item.en.options.length !== 4) {
      throw new Error(`Question ${qNo} is missing "en.question" or 4 options (A, B, C, D).`);
    }
    const ans = String(item.correctOptionId || item.correct_option || '').trim().toUpperCase();
    if (!['A', 'B', 'C', 'D'].includes(ans)) {
      throw new Error(`Question ${qNo} must specify "correctOptionId" as A, B, C, or D.`);
    }
  });

  return parsed;
}

export default function AdminMockUploader({ onTestCreated }) {
  const [creationSource, setCreationSource] = useState('AI'); // 'AI' | 'FILE'
  const [mode, setMode] = useState('CBT'); // 'CBT' | 'OMR'
  const [examCode, setExamCode] = useState('SSC CGL');
  const [title, setTitle] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [positiveMarks, setPositiveMarks] = useState(2);
  const [negativeMarks, setNegativeMarks] = useState(0.5);
  const [adminKey, setAdminKey] = useState('');

  // AI Auto-Generator State
  const [topicFocus, setTopicFocus] = useState(EXAM_PRESETS[0].defaultFocus);
  const [aiQuestionCount, setAiQuestionCount] = useState(20);

  // File Upload State
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [parsedQuestions, setParsedQuestions] = useState([]);
  const [rawJsonPreview, setRawJsonPreview] = useState('');
  const [showRawEditor, setShowRawEditor] = useState(false);
  const fileInputRef = useRef(null);

  // Submission & Feedback State
  const [submitting, setSubmitting] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleExamSelect = (selectedCode) => {
    setExamCode(selectedCode);
    const preset = EXAM_PRESETS.find((p) => p.code === selectedCode);
    if (preset) {
      setDurationMinutes(preset.duration);
      setPositiveMarks(preset.pos);
      setNegativeMarks(preset.neg);
      setTopicFocus(preset.defaultFocus);
    }
  };

  const processJsonContent = (textContent, sourceLabel) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const parsed = JSON.parse(textContent);
      const validList = validateParsedQuestions(parsed);
      setParsedQuestions(validList);
      setUploadedFileName(sourceLabel);
      setRawJsonPreview(JSON.stringify(validList, null, 2));
      setStatusMessage(`Loaded "${sourceLabel}" successfully (${validList.length} bilingual questions ready).`);
    } catch (err) {
      setParsedQuestions([]);
      setUploadedFileName('');
      setErrorMessage(err.message || 'Invalid JSON file format.');
    }
  };

  const handleJsonFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      processJsonContent(String(event.target?.result || ''), file.name);
    };
    reader.onerror = () => {
      setErrorMessage('Unable to read the selected file. Please try again.');
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleDownloadSampleJson = () => {
    const blob = new Blob([JSON.stringify(SAMPLE_QUESTIONS, null, 2)], {
      type: 'application/json;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'notespyq_sample_mock.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePublishTest = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    setProgressText('');

    if (!adminKey.trim()) {
      setErrorMessage('Please enter the Admin Password.');
      return;
    }

    const finalTitle =
      title.trim() || `${examCode} ${mode} Practice Mock (${creationSource === 'AI' ? `${aiQuestionCount} Qs` : `${parsedQuestions.length} Qs`})`;

    setSubmitting(true);

    try {
      let finalQuestions = [];

      if (creationSource === 'FILE') {
        if (parsedQuestions.length === 0) {
          throw new Error('Please upload a valid .json question file first.');
        }
        finalQuestions = parsedQuestions;
        setProgressText(`Publishing ${finalQuestions.length} questions to live portal...`);
      } else {
        // AI Auto-Generation in safe 15-question batches to avoid serverless timeouts
        const totalTarget = Number(aiQuestionCount) || 20;
        const batchSize = 15;
        const totalBatches = Math.ceil(totalTarget / batchSize);

        for (let b = 0; b < totalBatches; b++) {
          const remaining = totalTarget - finalQuestions.length;
          const currentBatchCount = Math.min(batchSize, remaining);
          const startNumber = finalQuestions.length + 1;

          setProgressText(
            `Generating AI Batch ${b + 1} of ${totalBatches} (${finalQuestions.length}/${totalTarget} bilingual questions)...`
          );

          const genRes = await fetch('/api/mock-engine', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'generate-batch',
              adminKey: adminKey.trim(),
              exam_code: examCode,
              topicFocus: topicFocus.trim(),
              batchCount: currentBatchCount,
              startNumber
            })
          });

          const genData = await genRes.json();
          if (!genRes.ok) {
            throw new Error(genData.error || `Failed to generate batch ${b + 1}.`);
          }

          if (Array.isArray(genData.questions)) {
            finalQuestions = [...finalQuestions, ...genData.questions];
          }
        }

        if (finalQuestions.length === 0) {
          throw new Error('AI could not generate questions. Please try again.');
        }

        setProgressText(`Saving and publishing ${finalQuestions.length} generated questions...`);
      }

      const saveRes = await fetch('/api/mock-engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          adminKey: adminKey.trim(),
          exam_code: examCode,
          title: finalTitle,
          mode,
          duration_minutes: Number(durationMinutes) || 60,
          positive_marks: Number(positiveMarks) || 1,
          negative_marks: Number(negativeMarks) || 0,
          questions: finalQuestions
        })
      });

      const saveData = await saveRes.json();
      if (!saveRes.ok) {
        throw new Error(saveData.error || 'Failed to publish mock test.');
      }

      setProgressText('');
      setStatusMessage(
        `Published "${finalTitle}" (${finalQuestions.length} questions, ${mode} mode) live to the student portal!`
      );
      setTitle('');
      if (creationSource === 'FILE') {
        setParsedQuestions([]);
        setUploadedFileName('');
        setRawJsonPreview('');
        if (fileInputRef.current) fileInputRef.current.value = '';
      }

      if (typeof onTestCreated === 'function') {
        await onTestCreated();
      }
    } catch (err) {
      setProgressText('');
      setErrorMessage(err.message || 'An unexpected error occurred while publishing the test.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-xl border-2 border-[#111827] bg-white p-4 sm:p-5 shadow-[4px_4px_0px_#111827]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111827]/15 pb-3">
        <div>
          <span className="inline-block rounded border border-[#111827] bg-[#FEF08A] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#111827]">
            Bilingual CBT &amp; OMR Engine
          </span>
          <h3 className="mt-1 text-lg font-black text-[#111827]">
            Create &amp; Publish Mock Test (AI Auto-Builder or .JSON Upload)
          </h3>
        </div>

        {/* Source Switcher: AI Auto-Generate vs .JSON File Upload */}
        <div className="flex rounded-lg border-2 border-[#111827] bg-[#FDFBF2] p-1">
          <button
            type="button"
            onClick={() => {
              setCreationSource('AI');
              setErrorMessage('');
              setStatusMessage('');
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-black transition ${
              creationSource === 'AI'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-[#111827] hover:bg-[#111827]/10'
            }`}
          >
            Auto-Generate via AI
          </button>
          <button
            type="button"
            onClick={() => {
              setCreationSource('FILE');
              setErrorMessage('');
              setStatusMessage('');
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-black transition ${
              creationSource === 'FILE'
                ? 'bg-[#111827] text-white'
                : 'text-[#111827] hover:bg-[#111827]/10'
            }`}
          >
            Upload .JSON File
          </button>
        </div>
      </div>

      <form onSubmit={handlePublishTest} className="space-y-4">
        {/* Step 1: Test Mode Selection */}
        <div>
          <label className="mb-1.5 block text-xs font-black uppercase tracking-wide text-[#111827]">
            1. Select Test Mode
          </label>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode('CBT')}
              className={`rounded-lg border-2 border-[#111827] px-4 py-2.5 text-xs font-black transition ${
                mode === 'CBT'
                  ? 'bg-[#1D4ED8] text-white shadow-[3px_3px_0px_#111827]'
                  : 'bg-[#FDFBF2] text-[#111827] hover:bg-[#1D4ED8]/10'
              }`}
            >
              CBT Mode (TCS iON Computer-Based Interface)
            </button>
            <button
              type="button"
              onClick={() => setMode('OMR')}
              className={`rounded-lg border-2 border-[#111827] px-4 py-2.5 text-xs font-black transition ${
                mode === 'OMR'
                  ? 'bg-[#111827] text-white shadow-[3px_3px_0px_#1D4ED8]'
                  : 'bg-[#FDFBF2] text-[#111827] hover:bg-[#111827]/10'
              }`}
            >
              OMR Sheet Mode (Question Booklet + Bubble Sheet)
            </button>
          </div>
        </div>

        {/* Step 2 & 3: Exam Category & Mock Test Title */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wide text-[#111827]">
              2. Select Target Exam
            </label>
            <select
              value={examCode}
              onChange={(e) => handleExamSelect(e.target.value)}
              className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-extrabold text-[#111827]"
            >
              {EXAM_PRESETS.map((preset) => (
                <option key={preset.code} value={preset.code}>
                  {preset.code}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wide text-[#111827]">
              3. Mock Test Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`e.g., ${examCode} Full Mock Test - 01`}
              className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-bold text-[#111827]"
            />
          </div>
        </div>

        {/* Step 4: Duration, Marks & Admin Key */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] font-black text-[#111827]">
              Duration (Minutes)
            </label>
            <input
              type="number"
              min="1"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-extrabold text-[#111827]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-black text-[#15803D]">
              + Positive Marks
            </label>
            <input
              type="number"
              step="0.01"
              value={positiveMarks}
              onChange={(e) => setPositiveMarks(e.target.value)}
              className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-extrabold text-[#111827]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-black text-[#DC2626]">
              - Negative Marks
            </label>
            <input
              type="number"
              step="0.01"
              value={negativeMarks}
              onChange={(e) => setNegativeMarks(e.target.value)}
              className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-extrabold text-[#111827]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-black text-[#111827]">
              Admin Password
            </label>
            <input
              type="password"
              required
              value={adminKey}
              onChange={(e) => setAdminKey(e.target.value)}
              placeholder="Enter Admin Key"
              className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-extrabold text-[#111827]"
            />
          </div>
        </div>

        {/* Step 5: Either AI Auto-Generator OR .JSON File Uploader */}
        {creationSource === 'AI' ? (
          <div className="rounded-xl border-2 border-[#1D4ED8] bg-[#EFF6FF] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black uppercase tracking-wide text-[#1D4ED8]">
                4. Automatic Exam Paper Generator (Bilingual English + Hindi)
              </span>
              <span className="rounded bg-[#1D4ED8] px-2 py-0.5 text-[10px] font-bold text-white">
                Zero Manual Upload Required
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-black text-[#111827]">
                  Paper Pattern / Syllabus Focus
                </label>
                <input
                  type="text"
                  required
                  value={topicFocus}
                  onChange={(e) => setTopicFocus(e.target.value)}
                  placeholder="e.g., Full Tier-1 Mixed Paper or General Awareness & Current Affairs 2026"
                  className="w-full rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-xs font-bold text-[#111827]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-black text-[#111827]">
                  Number of Questions
                </label>
                <select
                  value={aiQuestionCount}
                  onChange={(e) => setAiQuestionCount(Number(e.target.value))}
                  className="w-full rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-xs font-extrabold text-[#111827]"
                >
                  <option value={10}>10 Questions (Quick Mini Mock)</option>
                  <option value={20}>20 Questions (Sectional Mock)</option>
                  <option value={25}>25 Questions (Standard Section)</option>
                  <option value={50}>50 Questions (Half-Length Paper)</option>
                  <option value={100}>100 Questions (Full-Length Paper)</option>
                </select>
              </div>
            </div>

            <p className="text-[11px] font-semibold text-[#1E3A8A]">
              AI automatically creates exam-authentic bilingual questions (English + Hindi), 4 options, LaTeX math formatting, and step-by-step solutions, then publishes the test live.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border-2 border-dashed border-[#111827] bg-[#FDFBF2] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-black uppercase tracking-wide text-[#111827]">
                4. Upload Bilingual Question Paper (.JSON File)
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadSampleJson}
                  className="rounded-lg border-2 border-[#111827] bg-white px-2.5 py-1 text-[11px] font-black text-[#111827] hover:bg-[#FEF08A]"
                >
                  Download Sample .json
                </button>
                {rawJsonPreview && (
                  <button
                    type="button"
                    onClick={() => setShowRawEditor((prev) => !prev)}
                    className="rounded-lg border-2 border-[#111827] bg-white px-2.5 py-1 text-[11px] font-black text-[#1D4ED8]"
                  >
                    {showRawEditor ? 'Hide JSON Preview' : 'Inspect JSON'}
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-lg border-2 border-[#111827] bg-white p-4 text-center">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleJsonFileChange}
                className="block w-full max-w-sm cursor-pointer text-xs font-bold text-[#111827] file:mr-3 file:cursor-pointer file:rounded-lg file:border-2 file:border-[#111827] file:bg-[#1D4ED8] file:px-3 file:py-1.5 file:text-xs file:font-black file:text-white hover:file:bg-[#1E40AF]"
              />
              <p className="mt-2 text-[11px] font-semibold text-[#111827]/70">
                Select a valid <code className="font-mono font-bold">.json</code> file containing an array of bilingual MCQ items.
              </p>
              {uploadedFileName && parsedQuestions.length > 0 && (
                <div className="mt-2 inline-block rounded-lg border border-[#15803D] bg-[#DCFCE7] px-3 py-1 text-xs font-black text-[#15803D]">
                  File Ready: {uploadedFileName} ({parsedQuestions.length} Questions Verified)
                </div>
              )}
            </div>

            {showRawEditor && rawJsonPreview && (
              <textarea
                rows={7}
                value={rawJsonPreview}
                onChange={(e) => {
                  setRawJsonPreview(e.target.value);
                  processJsonContent(e.target.value, uploadedFileName || 'Edited JSON');
                }}
                className="w-full rounded-lg border-2 border-[#111827] bg-[#111827] p-3 font-mono text-[11px] text-[#86EFAC]"
              />
            )}
          </div>
        )}

        {/* Progress / Error / Success Messages */}
        {progressText && (
          <div className="rounded-lg border-2 border-[#1D4ED8] bg-[#EFF6FF] p-3 text-xs font-black text-[#1D4ED8]">
            {progressText}
          </div>
        )}

        {errorMessage && (
          <div className="rounded-lg border-2 border-[#DC2626] bg-[#FEF2F2] p-3 text-xs font-black text-[#DC2626]">
            Error: {errorMessage}
          </div>
        )}

        {statusMessage && (
          <div className="rounded-lg border-2 border-[#15803D] bg-[#DCFCE7] p-3 text-xs font-black text-[#15803D]">
            {statusMessage}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl border-2 border-[#111827] bg-[#1D4ED8] py-3 text-sm font-black text-white shadow-[4px_4px_0px_#111827] transition hover:bg-[#1E40AF] disabled:opacity-60"
        >
          {submitting
            ? 'Working... Please do not close this tab'
            : creationSource === 'AI'
            ? `Generate & Publish Live ${mode} Mock Test (${aiQuestionCount} Questions)`
            : `Upload & Publish Live ${mode} Mock Test`}
        </button>
      </form>
    </div>
  );
}
