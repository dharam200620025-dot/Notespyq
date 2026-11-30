import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({
      error: 'Vercel par SUPABASE_URL ya SUPABASE_SERVICE_ROLE_KEY missing hai.'
    });
  }

  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { action } = body;

    // 1. ADMIN: DIRECT JSON SE NAYA MOCK TEST BANANA
    if (action === 'create') {
      const { adminKey, title, exam_name, mode, duration_minutes, positive_marks, negative_marks, questions } = body;

      const expectedAdmin = (process.env.VITE_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || 'admin123').trim();
      if (String(adminKey || '').trim() !== expectedAdmin) {
        return res.status(401).json({ error: 'Galat Admin Password!' });
      }

      if (!title || !exam_name || !Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({ error: 'Title, Exam Name aur valid Questions JSON zaroori hai.' });
      }

      const { data: testRow, error: testErr } = await supabase
        .from('mock_tests')
        .insert([
          {
            title: title.trim(),
            exam_name: exam_name.trim(),
            mode: mode === 'OMR' ? 'OMR' : 'CBT',
            duration_minutes: Number(duration_minutes) || 60,
            positive_marks: Number(positive_marks) || 1,
            negative_marks: Number(negative_marks) || 0,
            total_questions: questions.length
          }
        ])
        .select()
        .single();

      if (testErr) throw new Error(testErr.message);

      const { error: paperErr } = await supabase.from('mock_test_papers').insert([
        {
          test_id: testRow.id,
          questions: questions
        }
      ]);

      if (paperErr) throw new Error(paperErr.message);

      return res.status(200).json({ success: true, test: testRow });
    }

    // 2. STUDENT: TEST START & DATA SANITIZATION (Answers Stripped)
    if (action === 'start') {
      const { testId, studentName } = body;

      const { data: test, error: tErr } = await supabase
        .from('mock_tests')
        .select('*')
        .eq('id', testId)
        .single();

      if (tErr || !test) return res.status(404).json({ error: 'Mock test nahi mila.' });

      const { data: paper, error: pErr } = await supabase
        .from('mock_test_papers')
        .select('questions')
        .eq('test_id', testId)
        .single();

      if (pErr || !paper) return res.status(404).json({ error: 'Test paper missing hai.' });

      // Security: Browser ko bhejne se pehle correctOptionId aur solution hata dein
      const sanitizedQuestions = paper.questions.map((q, idx) => ({
        id: q.id || `q_${idx + 1}`,
        type: q.type || 'MCQ',
        section: q.section || 'General',
        en: q.en,
        hi: q.hi || q.en
      }));

      const { data: attempt, error: aErr } = await supabase
        .from('mock_attempts')
        .insert([
          {
            test_id: testId,
            student_name: studentName || 'Aspirant',
            time_left: test.duration_minutes * 60
          }
        ])
        .select()
        .single();

      if (aErr) throw new Error(aErr.message);

      return res.status(200).json({
        test,
        questions: sanitizedQuestions,
        attemptId: attempt.id
      });
    }

    // 3. REAL-TIME AUTO-SAVE (Save & Next par background call)
    if (action === 'save') {
      const { attemptId, answers, statuses, timeLeft } = body;
      if (!attemptId) return res.status(400).json({ error: 'Attempt ID missing' });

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

    // 4. SERVER-SIDE EVALUATION & SOLUTION UNLOCK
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

      if (!test || !paper) return res.status(404).json({ error: 'Evaluation data nahi mila.' });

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

      // Ab test submit ho chuka hai, isliye solutions aur correctOptionId unlock karein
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

    return res.status(400).json({ error: 'Invalid action' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
