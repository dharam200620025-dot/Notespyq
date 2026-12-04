import { createClient } from '@supabase/supabase-js';

const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-2.5-flash-lite'
];

function verifyAdmin(adminKey) {
  const expected = (
    process.env.VITE_ADMIN_PASSWORD ||
    process.env.ADMIN_PASSWORD ||
    'admin123'
  ).trim();
  return String(adminKey || '').trim() === expected;
}

function extractJsonArray(rawText) {
  let cleaned = String(rawText || '').trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  const startIdx = cleaned.indexOf('[');
  const endIdx = cleaned.lastIndexOf(']');
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    throw new Error('AI response did not contain a valid JSON array.');
  }
  const slice = cleaned.slice(startIdx, endIdx + 1);
  return JSON.parse(slice);
}

function normalizeQuestionItem(q, index, fallbackSection = 'General') {
  const qNum = index + 1;
  const enObj = typeof q.en === 'object' && q.en !== null ? q.en : {};
  const hiObj = typeof q.hi === 'object' && q.hi !== null ? q.hi : {};

  const enQuestion = String(enObj.question || q.question || `Question ${qNum}`).trim();
  const hiQuestion = String(hiObj.question || enQuestion).trim();

  const normalizeOpts = (opts, backupOpts) => {
    const letters = ['A', 'B', 'C', 'D'];
    const source = Array.isArray(opts) && opts.length === 4 ? opts : backupOpts;
    return letters.map((letter, i) => {
      const item = Array.isArray(source) ? source[i] : null;
      if (typeof item === 'string') {
        return { id: letter, text: item.trim() };
      }
      return {
        id: letter,
        text: String(item?.text || `Option ${letter}`).trim()
      };
    });
  };

  const enOptions = normalizeOpts(enObj.options, [
    q.option_a,
    q.option_b,
    q.option_c,
    q.option_d
  ]);
  const hiOptions = normalizeOpts(hiObj.options, enOptions);

  const rawCorrect = String(q.correctOptionId || q.correct_option || 'A')
    .trim()
    .toUpperCase();
  const correctOptionId = ['A', 'B', 'C', 'D'].includes(rawCorrect) ? rawCorrect : 'A';

  return {
    id: String(q.id || `q${qNum}`),
    type: 'MCQ',
    section: String(q.section || fallbackSection).trim() || 'General',
    en: {
      question: enQuestion,
      options: enOptions,
      solution: String(enObj.solution || q.explanation || '').trim()
    },
    hi: {
      question: hiQuestion,
      options: hiOptions,
      solution: String(hiObj.solution || enObj.solution || q.explanation || '').trim()
    },
    correctOptionId
  };
}

async function generateQuestionsWithGemini({
  apiKey,
  examName,
  topicFocus,
  batchCount,
  startNumber
}) {
  const prompt = `You are an expert Indian competitive examination paper setter.
Generate exactly ${batchCount} high-quality, authentic, exam-standard multiple-choice questions (numbered q${startNumber} to q${startNumber + batchCount - 1}) for the "${examName}" examination.
Paper / Section Focus: "${topicFocus}".

STRICT REQUIREMENTS:
1. Return ONLY a raw valid JSON array [ ... ]. Do NOT include markdown fences, comments, or extra text outside the JSON array.
2. Every question MUST be bilingual with complete, accurate English ("en") and natural Hindi Devanagari ("hi") translations.
3. For mathematics, reasoning, or science formulas, use inline LaTeX wrapped in single dollar signs ($...$) and escape backslashes properly for JSON (e.g., "\\frac{1}{2}", "\\sqrt{16}").
4. Match the exact difficulty level, syllabus, and question style of recent ${examName} papers (including current affairs up to 2026 where relevant).
5. Each item must strictly follow this JSON structure:
[
  {
    "id": "q${startNumber}",
    "type": "MCQ",
    "section": "Relevant Exam Section Name",
    "en": {
      "question": "Clear English question text",
      "options": [
        { "id": "A", "text": "Option A" },
        { "id": "B", "text": "Option B" },
        { "id": "C", "text": "Option C" },
        { "id": "D", "text": "Option D" }
      ],
      "solution": "Concise step-by-step English explanation"
    },
    "hi": {
      "question": "स्पष्ट हिंदी प्रश्न",
      "options": [
        { "id": "A", "text": "विकल्प A" },
        { "id": "B", "text": "विकल्प B" },
        { "id": "C", "text": "विकल्प C" },
        { "id": "D", "text": "विकल्प D" }
      ],
      "solution": "संक्षिप्त हिंदी व्याख्या"
    },
    "correctOptionId": "A"
  }
]`;

  let lastError = 'Unable to connect to Gemini API.';

  for (const model of GEMINI_MODELS) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.65,
            maxOutputTokens: 8192,
            responseMimeType: 'application/json'
          }
        })
      });

      const data = await response.json();
      if (!response.ok) {
        lastError = data?.error?.message || `HTTP ${response.status} from ${model}`;
        continue;
      }

      const rawText =
        data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
      const parsed = extractJsonArray(rawText);

      if (!Array.isArray(parsed) || parsed.length === 0) {
        lastError = `Model ${model} returned an empty question array.`;
        continue;
      }

      return parsed.map((item, idx) =>
        normalizeQuestionItem(item, startNumber - 1 + idx, topicFocus)
      );
    } catch (err) {
      lastError = err.message || `Failed on model ${model}`;
    }
  }

  throw new Error(lastError);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({
      error: 'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in Vercel environment variables.'
    });
  }

  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const { action } = body;

    // 1. ADMIN: LIST ALL EXISTING MOCK TESTS (Bypasses RLS for Admin Dropdown)
    if (action === 'list-tests') {
      const { data: tests, error } = await supabase
        .from('mock_tests')
        .select('id, exam_code, title, mode, total_questions, duration_minutes, is_active, created_at')
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message);
      return res.status(200).json({ tests: tests || [] });
    }

    // 2. ADMIN: GENERATE A BATCH OF EXAM-PATTERN QUESTIONS VIA AI
    if (action === 'generate-batch') {
      const { adminKey, exam_code, exam_name, topicFocus, batchCount, startNumber } = body;

      if (!verifyAdmin(adminKey)) {
        return res.status(401).json({ error: 'Invalid Admin Password.' });
      }

      const geminiApiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
      if (!geminiApiKey) {
        return res.status(500).json({
          error: 'Missing GEMINI_API_KEY in Vercel environment variables.'
        });
      }

      const resolvedExam = String(exam_code || exam_name || 'SSC CGL').trim();
      const resolvedFocus = String(topicFocus || 'Full Exam Pattern Mixed Paper').trim();
      const count = Math.min(Math.max(Number(batchCount) || 10, 1), 25);
      const start = Math.max(Number(startNumber) || 1, 1);

      const questions = await generateQuestionsWithGemini({
        apiKey: geminiApiKey,
        examName: resolvedExam,
        topicFocus: resolvedFocus,
        batchCount: count,
        startNumber: start
      });

      return res.status(200).json({ success: true, questions });
    }

    // 3. ADMIN: CREATE & PUBLISH MOCK TEST (From Uploaded .json File or AI Generator)
    if (action === 'create') {
      const {
        adminKey,
        title,
        exam_name,
        exam_code,
        mode,
        duration_minutes,
        positive_marks,
        negative_marks,
        questions
      } = body;

      if (!verifyAdmin(adminKey)) {
        return res.status(401).json({ error: 'Invalid Admin Password.' });
      }

      const resolvedExamCode = String(exam_code || exam_name || '').trim();
      if (!title || !resolvedExamCode || !Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({
          error: 'Test Title, Exam Name, and at least one valid question are required.'
        });
      }

      const normalizedQuestions = questions.map((q, idx) =>
        normalizeQuestionItem(q, idx, resolvedExamCode)
      );

      const negVal = Number(negative_marks) || 0;
      const posVal = Number(positive_marks) || 1;
      const durVal = Number(duration_minutes) || 60;

      const { data: testRow, error: testErr } = await supabase
        .from('mock_tests')
        .insert([
          {
            exam_code: resolvedExamCode,
            title: title.trim(),
            mode: mode === 'OMR' ? 'OMR' : 'CBT',
            total_questions: normalizedQuestions.length,
            duration_minutes: durVal,
            positive_marks: posVal,
            negative_marks: negVal,
            negative_rule_label: `-${negVal} per wrong`,
            is_active: true
          }
        ])
        .select()
        .single();

      if (testErr) throw new Error(testErr.message);

      const { error: paperErr } = await supabase.from('mock_test_papers').insert([
        {
          test_id: testRow.id,
          questions: normalizedQuestions
        }
      ]);

      if (paperErr) throw new Error(paperErr.message);

      return res.status(200).json({
        success: true,
        test: { ...testRow, exam_name: testRow.exam_code }
      });
    }

    // 4. ADMIN: ADD SINGLE QUESTION TO EXISTING MOCK TEST (Appends to mock_test_papers)
    if (action === 'add-question') {
      const { testId, question } = body;

      if (!testId || !question) {
        return res.status(400).json({ error: 'Please select a mock test and fill in all required fields.' });
      }

      const { data: existingPaper } = await supabase
        .from('mock_test_papers')
        .select('id, questions')
        .eq('test_id', testId)
        .maybeSingle();

      const currentQuestions = Array.isArray(existingPaper?.questions)
        ? existingPaper.questions
        : [];

      const formattedNewQ = normalizeQuestionItem(
        question,
        currentQuestions.length,
        question.section || 'General'
      );

      const updatedQuestions = [...currentQuestions, formattedNewQ];

      if (existingPaper?.id) {
        const { error: upErr } = await supabase
          .from('mock_test_papers')
          .update({ questions: updatedQuestions })
          .eq('id', existingPaper.id);
        if (upErr) throw new Error(upErr.message);
      } else {
        const { error: insErr } = await supabase
          .from('mock_test_papers')
          .insert([{ test_id: testId, questions: updatedQuestions }]);
        if (insErr) throw new Error(insErr.message);
      }

      await supabase
        .from('mock_tests')
        .update({ total_questions: updatedQuestions.length })
        .eq('id', testId);

      return res.status(200).json({
        success: true,
        totalQuestions: updatedQuestions.length
      });
    }

    // 5. STUDENT: START TEST & STRIP ANSWERS FOR SECURITY
    if (action === 'start') {
      const { testId, studentName } = body;

      const { data: test, error: tErr } = await supabase
        .from('mock_tests')
        .select('*')
        .eq('id', testId)
        .single();

      if (tErr || !test) {
        return res.status(404).json({ error: 'Mock test not found.' });
      }

      const { data: paper, error: pErr } = await supabase
        .from('mock_test_papers')
        .select('questions')
        .eq('test_id', testId)
        .single();

      if (pErr || !paper || !Array.isArray(paper.questions) || paper.questions.length === 0) {
        return res.status(404).json({
          error: 'No questions found for this mock test. Please add questions in the Admin Desk.'
        });
      }

      const sanitizedQuestions = paper.questions.map((q, idx) => ({
        id: q.id || `q_${idx + 1}`,
        type: q.type || 'MCQ',
        section: q.section || 'General',
        en: {
          question: q.en?.question || '',
          options: q.en?.options || []
        },
        hi: {
          question: q.hi?.question || q.en?.question || '',
          options: q.hi?.options || q.en?.options || []
        }
      }));

      const { data: attempt, error: aErr } = await supabase
        .from('mock_attempts')
        .insert([
          {
            test_id: testId,
            student_name: studentName || 'Aspirant',
            time_left: (Number(test.duration_minutes) || 60) * 60
          }
        ])
        .select()
        .single();

      if (aErr) throw new Error(aErr.message);

      return res.status(200).json({
        test: { ...test, exam_name: test.exam_name || test.exam_code || 'EXAM' },
        questions: sanitizedQuestions,
        attemptId: attempt.id
      });
    }

    // 6. STUDENT: REAL-TIME AUTO-SAVE
    if (action === 'save') {
      const { attemptId, answers, statuses, timeLeft } = body;
      if (!attemptId) return res.status(400).json({ error: 'Attempt ID is missing.' });

      await supabase
        .from('mock_attempts')
        .update({
          answers: answers || {},
          statuses: statuses || {},
          time_left: Number(timeLeft) || 0,
          updated_at: new Date().toISOString()
        })
        .eq('id', attemptId)
        .eq('is_submitted', false);

      return res.status(200).json({ saved: true });
    }

    // 7. STUDENT: SERVER-SIDE EVALUATION & SOLUTION UNLOCK
    if (action === 'submit') {
      const { attemptId, testId, answers } = body;

      const { data: test } = await supabase
        .from('mock_tests')
        .select('*')
        .eq('id', testId)
        .single();

      const { data: paper } = await supabase
        .from('mock_test_papers')
        .select('questions')
        .eq('test_id', testId)
        .single();

      if (!test || !paper) {
        return res.status(404).json({ error: 'Evaluation data not found.' });
      }

      const userAnswers = answers || {};
      let correct = 0;
      let wrong = 0;
      let unattempted = 0;

      paper.questions.forEach((q, idx) => {
        const qKey = q.id || `q_${idx + 1}`;
        const chosen = userAnswers[qKey];

        if (!chosen) {
          unattempted++;
        } else if (chosen === q.correctOptionId) {
          correct++;
        } else {
          wrong++;
        }
      });

      const pos = Number(test.positive_marks) || 1;
      const neg = Number(test.negative_marks) || 0;
      const finalScore = Number((correct * pos - wrong * neg).toFixed(2));
      const maxScore = Number((paper.questions.length * pos).toFixed(2));

      if (attemptId) {
        await supabase
          .from('mock_attempts')
          .update({
            answers: userAnswers,
            is_submitted: true,
            score: finalScore,
            updated_at: new Date().toISOString()
          })
          .eq('id', attemptId);
      }

      return res.status(200).json({
        result: {
          score: finalScore,
          maxScore,
          correct,
          wrong,
          unattempted,
          total: paper.questions.length
        },
        unlockedQuestions: paper.questions
      });
    }

    return res.status(400).json({ error: 'Invalid API action.' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Internal server error.' });
  }
}
