export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const key = (process.env.GEMINI_API_KEY || '').trim();
  if (!key) {
    return res.status(500).json({ error: 'API key missing' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const list = (body && body.messages) || [];
    const contents = list.slice(-6).map(function (m) {
      return {
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: String(m.text || '') }]
      };
    });

    const payload = {
      system_instruction: {
        parts: [{ text: 'Tum NotesPYQ AI Sahayak ho. Indian exams (SSC, UPSC, UPPCS, UPSSSC PET, RRB, BTEUP) ke students ko Hindi ya Hinglish mein short, clear jawab do.' }]
      },
      contents: contents
    };

    const models = [ 'gemini-3.8-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.8-flash'];
    let lastError = 'Server busy, thodi der baad try karein.';

    for (let i = 0; i < models.length; i++) {
      const endpoint =
        'https://generativelanguage.googleapis.com/v1beta/models/' +
        models[i] +
        ':generateContent?key=' +
        key;

      const r = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await r.json();

      if (r.ok && data.candidates && data.candidates[0]) {
        const reply = data.candidates[0].content.parts[0].text;
        return res.status(200).json({ reply: reply });
      }

      lastError = (data.error && data.error.message) || lastError;
    }

    return res.status(503).json({ error: lastError });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
         }
          
