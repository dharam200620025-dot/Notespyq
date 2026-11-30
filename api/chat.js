export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(500).json({ error: 'Vercel par GEMINI_API_KEY set nahi hai.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const messages = Array.isArray(body.messages) ? body.messages : [];

    const contents = messages.slice(-8).map(function (msg) {
      return {
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: String(msg.text || '') }]
      };
    });

    const url =
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' +
      encodeURIComponent(apiKey);

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [
            {
              text: 'Tum NotesPYQ AI Sahayak ho. Indian competitive exams (SSC, UPSC Pre, UPPCS, UPSSSC PET, RRB, DSSSB, BTEUP) ke students ki Hindi, Hinglish, ya English mein short tricks aur point-wise jawab se madad karo.'
            }
          ]
        },
        contents: contents,
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 700
        }
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: (data.error && data.error.message) || 'Gemini API error'
      });
    }

    const reply =
      (data.candidates &&
        data.candidates[0] &&
        data.candidates[0].content &&
        data.candidates[0].content.parts &&
        data.candidates[0].content.parts[0] &&
        data.candidates[0].content.parts[0].text) ||
      'Jawab generate nahi ho paya, dubara try karein.';

    return res.status(200).json({ reply: reply });
  } catch (error) {
    return res.status(500).json({ error: 'Server crash: ' + error.message });
  }
        }
          
