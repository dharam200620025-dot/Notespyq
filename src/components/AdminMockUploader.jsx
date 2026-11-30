import React, { useState } from 'react';

const EXAM_OPTIONS = [
  'UPSSSC PET',
  'SSC CGL',
  'SSC CHSL',
  'SSC MTS',
  'RRB NTPC',
  'RRB ALP / Group D',
  'UPSC CSE Prelims',
  'UPPCS Prelims',
  'DSSSB',
  'BTEUP Polytechnic'
];

const SAMPLE_JSON = [
  {
    id: 'q1',
    type: 'MCQ',
    section: 'Mathematics',
    en: {
      question: 'What is the value of $\\int_{0}^{2} 3x^2 \\, dx$?',
      options: [
        { id: 'A', text: '$6$' },
        { id: 'B', text: '$8$' },
        { id: 'C', text: '$12$' },
        { id: 'D', text: '$4$' }
      ],
      solution: 'Integration of $3x^2$ is $x^3$. Applying limits $0$ to $2$: $2^3 - 0^3 = 8$.'
    },
    hi: {
      question: '$\\int_{0}^{2} 3x^2 \\, dx$ ka maan kya hoga?',
      options: [
        { id: 'A', text: '$6$' },
        { id: 'B', text: '$8$' },
        { id: 'C', text: '$12$' },
        { id: 'D', text: '$4$' }
      ],
      solution: '$3x^2$ ka samakalan $x^3$ hota hai. Seema $0$ se $2$ lagane par: $2^3 - 0^3 = 8$.'
    },
    correctOptionId: 'B'
  },
  {
    id: 'q2',
    type: 'MCQ',
    section: 'General Science',
    en: {
      question: 'Which chemical formula represents Sulphuric Acid (King of Chemicals)?',
      options: [
        { id: 'A', text: '$HCl$' },
        { id: 'B', text: '$HNO_3$' },
        { id: 'C', text: '$H_2SO_4$' },
        { id: 'D', text: '$NaOH$' }
      ],
      solution: '$H_2SO_4$ is Sulphuric Acid, widely used in lead-acid batteries and fertilizers.'
    },
    hi: {
      question: 'Sulphuric Acid (Rasayanon ka Raja) ka rasayanik sutra kya hai?',
      options: [
        { id: 'A', text: '$HCl$' },
        { id: 'B', text: '$HNO_3$' },
        { id: 'C', text: '$H_2SO_4$' },
        { id: 'D', text: '$NaOH$' }
      ],
      solution: '$H_2SO_4$ Sulphuric Acid hai, jiska upyog battery aur urvarak mein hota hai.'
    },
    correctOptionId: 'C'
  }
];

export default function AdminMockUploader({ onTestCreated }) {
  const [mode, setMode] = useState('CBT');
  const [examName, setExamName] = useState('UPSSSC PET');
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState(120);
  const [positiveMarks, setPositiveMarks] = useState(1);
  const [negativeMarks, setNegativeMarks] = useState(0.25);
  const [adminKey, setAdminKey] = useState('');
  const [jsonText, setJsonText] = useState('');
  const [status, setStatus] = useState({ type: '', msg: '' });
  const [loading, setLoading] = useState(false);

  const handleLoadSample = () => {
    setJsonText(JSON.stringify(SAMPLE_JSON, null, 2));
    if (!title) setTitle(`${examName} Full Mock Test - 01`);
    setStatus({ type: 'info', msg: 'Sample bilingual JSON load ho gaya hai. Aap ise edit ya seedha Save kar sakte hain.' });
  };

  const handleSaveTest = async (e) => {
    e.preventDefault();
    setStatus({ type: '', msg: '' });

    let parsedQuestions;
    try {
      parsedQuestions = JSON.parse(jsonText);
      if (!Array.isArray(parsedQuestions) || parsedQuestions.length === 0) {
        throw new Error('JSON ek non-empty Array [ ... ] hona chahiye.');
      }
      parsedQuestions.forEach((q, i) => {
        if (!q.en || !q.en.question || !Array.isArray(q.en.options) || !q.correctOptionId) {
          throw new Error(`Question #${i + 1} mein en.question, options, ya correctOptionId missing hai.`);
        }
      });
    } catch (err) {
      setStatus({ type: 'error', msg: `JSON Error: ${err.message}` });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/mock-engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          adminKey,
          title,
          exam_name: examName,
          mode,
          duration_minutes: duration,
          positive_marks: positiveMarks,
          negative_marks: negativeMarks,
          questions: parsedQuestions
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save fail ho gaya');

      setStatus({
        type: 'success',
        msg: `Badhai ho! "${data.test.title}" (${data.test.mode} Mode, ${data.test.total_questions} Qs) live ho gaya hai!`
      });
      setJsonText('');
      setTitle('');
      if (onTestCreated) onTestCreated(data.test);
    } catch (err) {
      setStatus({ type: 'error', msg: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border-2 border-[#111827] bg-[#FDFBF7] p-5 shadow-md">
      <div className="mb-4 border-b-2 border-[#111827] pb-3">
        <span className="rounded bg-[#DC2626] px-2 py-0.5 text-xs font-bold text-white">ADMIN DESK</span>
        <h2 className="mt-1 text-xl font-extrabold text-[#1D4ED8]">
          JSON Se Instant CBT / OMR Mock Test Banayein
        </h2>
      </div>

      <form onSubmit={handleSaveTest} className="space-y-4">
        {/* Step A: CBT ya OMR Mode Chunein */}
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-[#111827]">
            1. Test Mode Chunein
          </label>
          <div className="grid grid-cols-2 gap-3">
            {['CBT', 'OMR'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-lg border-2 border-[#111827] py-2.5 text-sm font-extrabold transition ${
                  mode === m
                    ? 'bg-[#1D4ED8] text-white shadow-[3px_3px_0px_#111827]'
                    : 'bg-white text-[#111827]'
                }`}
              >
                {m === 'CBT' ? 'CBT (TCS iON Style)' : 'OMR Sheet Mode'}
              </button>
            ))}
          </div>
        </div>

        {/* Step B: Exam Name aur Test Title */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-[#111827]">
              2. Exam Ka Naam
            </label>
            <select
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              className="w-full rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-sm font-semibold"
            >
              {EXAM_OPTIONS.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-[#111827]">
              3. Mock Test Title
            </label>
            <input
              type="text"
              required
              placeholder="e.g., UPSSSC PET Shift-1 Mock"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Step C: Time, Positive/Negative Marks aur Admin Password */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#111827]">Time (Min)</label>
            <input
              type="number"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-sm font-bold"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-green-700">+ Correct</label>
            <input
              type="number"
              step="0.25"
              value={positiveMarks}
              onChange={(e) => setPositiveMarks(e.target.value)}
              className="w-full rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-sm font-bold"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#DC2626]">- Negative</label>
            <input
              type="number"
              step="0.05"
              value={negativeMarks}
              onChange={(e) => setNegativeMarks(e.target.value)}
              className="w-full rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-sm font-bold"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#111827]">Admin Password</label>
            <input
              type="password"
              required
              placeholder="Admin key"
              value={adminKey}
              onChange={(e) => setAdminKey(e.target.value)}
              className="w-full rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Step D: Direct JSON Paste Area */}
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-bold uppercase text-[#111827]">
              4. Bilingual Questions JSON Paste Karein
            </label>
            <button
              type="button"
              onClick={handleLoadSample}
              className="rounded border border-[#1D4ED8] bg-blue-50 px-2.5 py-1 text-xs font-bold text-[#1D4ED8] hover:bg-blue-100"
            >
              + Sample JSON Load Karein
            </button>
          </div>
          <textarea
            rows={9}
            required
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            placeholder='[ { "id": "q1", "en": { "question": "...", "options": [...] }, "hi": { ... }, "correctOptionId": "B" } ]'
            className="w-full rounded-lg border-2 border-[#111827] bg-[#111827] p-3 font-mono text-xs text-green-300"
          />
        </div>

        {status.msg && (
          <div
            className={`rounded-lg border-2 p-3 text-xs font-bold ${
              status.type === 'error'
                ? 'border-[#DC2626] bg-red-50 text-[#DC2626]'
                : status.type === 'success'
                ? 'border-green-700 bg-green-50 text-green-800'
                : 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
            }`}
          >
            {status.msg}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg border-2 border-[#111827] bg-[#1D4ED8] py-3 text-sm font-extrabold text-white shadow-[4px_4px_0px_#111827] active:translate-y-0.5 disabled:opacity-50"
        >
          {loading ? 'Saving & Publishing...' : `Save & Publish ${mode} Mock Test`}
        </button>
      </form>
    </div>
  );
}
