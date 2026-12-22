// src/utils/exportMockToPdf.js
const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const normalizeQuestion = (q) => {
  const enObj = q?.en || {};
  const hiObj = q?.hi || {};

  const questionText =
    enObj.question || q?.question || q?.question_text || hiObj.question || '';
  const questionHi =
    hiObj.question && hiObj.question !== questionText ? hiObj.question : '';

  const rawOptions = Array.isArray(enObj.options)
    ? enObj.options
    : Array.isArray(q?.options)
    ? q.options
    : [
        { id: 'A', text: q?.option_a || '' },
        { id: 'B', text: q?.option_b || '' },
        { id: 'C', text: q?.option_c || '' },
        { id: 'D', text: q?.option_d || '' },
      ];

  const options = rawOptions
    .map((opt, idx) => {
      if (typeof opt === 'string') {
        return { id: String.fromCharCode(65 + idx), text: opt };
      }
      return {
        id: String(opt?.id || String.fromCharCode(65 + idx)),
        text: String(opt?.text ?? ''),
      };
    })
    .filter((opt) => opt.text !== '');

  return {
    section: q?.section || 'General',
    question: questionText,
    questionHi,
    options,
    correct: String(q?.correctOptionId || q?.correct_option || '').toUpperCase(),
    solution: enObj.solution || q?.solution || q?.explanation || hiObj.solution || '',
  };
};

export function exportMockToPdf(mockTest, options = {}) {
  const { includeAnswerKey = true } = options;
  const title = mockTest?.title || 'NotesPYQ Live Mock Test';
  const examCode = mockTest?.exam_code || mockTest?.examCode || 'MOCK TEST';
  const duration = mockTest?.duration_minutes || mockTest?.durationMinutes || '';
  const posMarks = mockTest?.positive_marks ?? mockTest?.positiveMarks ?? '';
  const negMarks = mockTest?.negative_marks ?? mockTest?.negativeMarks ?? '';

  const rawQuestions = Array.isArray(mockTest?.questions) ? mockTest.questions : [];
  if (rawQuestions.length === 0) {
    alert('Is mock test me abhi koi questions nahi hain.');
    return false;
  }

  const questions = rawQuestions.map(normalizeQuestion);

  const questionsHtml = questions
    .map(
      (q, i) => `
      <div class="q-card">
        <div class="q-meta">Q${i + 1}. <span>${escapeHtml(q.section)}</span></div>
        <p class="q-text">${escapeHtml(q.question)}</p>
        ${q.questionHi ? `<p class="q-text-hi">${escapeHtml(q.questionHi)}</p>` : ''}
        <div class="opts">
          ${q.options
            .map(
              (o) =>
                `<div class="opt"><strong>(${escapeHtml(o.id)})</strong> ${escapeHtml(o.text)}</div>`
            )
            .join('')}
        </div>
      </div>`
    )
    .join('');

  const answerKeyHtml = includeAnswerKey
    ? `
      <div class="page-break">
        <h2 class="ak-heading">Answer Key &amp; Solutions</h2>
        <div class="ak-grid">
          ${questions
            .map(
              (q, i) =>
                `<div class="ak-cell">Q${i + 1}: <strong>${escapeHtml(q.correct || '-')}</strong></div>`
            )
            .join('')}
        </div>
        ${questions
          .filter((q) => q.solution)
          .map(
            (q, i) => `
            <div class="sol-item">
              <strong>Q${i + 1} (${escapeHtml(q.correct || '-')}):</strong> ${escapeHtml(q.solution)}
            </div>`
          )
          .join('')}
      </div>`
    : '';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)} — NotesPYQ PDF</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Noto Sans", "Noto Sans Devanagari", system-ui, Arial, sans-serif;
      color: #111827;
      margin: 0;
      padding: 0;
      line-height: 1.45;
      font-size: 12px;
    }
    .header {
      border: 2px solid #111827;
      padding: 12px 16px;
      background: #FDFBF2;
      margin-bottom: 16px;
    }
    .brand {
      font-size: 20px;
      font-weight: 900;
      font-style: italic;
    }
    .badge {
      display: inline-block;
      background: #DC2626;
      color: #fff;
      padding: 1px 7px;
      border-radius: 4px;
      margin-left: 3px;
    }
    .title {
      font-size: 16px;
      font-weight: 800;
      color: #1D4ED8;
      margin: 6px 0 4px;
    }
    .meta {
      font-size: 11px;
      font-weight: 700;
      color: #374151;
    }
    .q-card {
      border-bottom: 1px dashed #9CA3AF;
      padding: 9px 0;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .q-meta {
      font-weight: 800;
      font-size: 11px;
      color: #1D4ED8;
      margin-bottom: 3px;
    }
    .q-meta span {
      background: #EFF6FF;
      border: 1px solid #BFDBFE;
      padding: 1px 6px;
      border-radius: 4px;
      margin-left: 6px;
      color: #111827;
    }
    .q-text, .q-text-hi { margin: 2px 0 6px; font-weight: 600; }
    .q-text-hi { color: #374151; }
    .opts {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px 12px;
      font-size: 11.5px;
    }
    .page-break { page-break-before: always; break-before: page; }
    .ak-heading {
      font-size: 15px;
      font-weight: 900;
      border-bottom: 2px solid #111827;
      padding-bottom: 4px;
      margin-top: 0;
    }
    .ak-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 6px;
      margin-bottom: 14px;
    }
    .ak-cell {
      border: 1px solid #111827;
      padding: 4px 6px;
      text-align: center;
      font-size: 11px;
      background: #FDFBF2;
    }
    .sol-item {
      margin-bottom: 6px;
      font-size: 11px;
      break-inside: avoid;
    }
    .footer {
      margin-top: 18px;
      text-align: center;
      font-size: 10px;
      font-weight: 700;
      color: #6B7280;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">Notes<span class="badge">PYQ</span></div>
    <div class="title">${escapeHtml(title)}</div>
    <div class="meta">
      ${escapeHtml(examCode)} • Total Qs: ${questions.length}
      ${duration ? ` • Time: ${escapeHtml(duration)} mins` : ''}
      ${posMarks !== '' ? ` • +${escapeHtml(posMarks)}` : ''}
      ${negMarks !== '' ? ` / -${escapeHtml(negMarks)}` : ''}
    </div>
  </div>
  ${questionsHtml}
  ${answerKeyHtml}
  <div class="footer">notespyq.vercel.app • Free Notes, PYQs, Live Mocks &amp; Virtual OMR</div>
  <script>
    window.addEventListener('load', function () {
      setTimeout(function () { window.print(); }, 250);
    });
  </script>
</body>
</html>`;

  const printWin = window.open('', '_blank', 'width=900,height=700');
  if (printWin) {
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
    return true;
  }

  // Popup blocker fallback: hidden iframe
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  iframe.srcdoc = html;
  iframe.onload = () => {
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => iframe.remove(), 2000);
    }, 250);
  };
  return true;
}
