// api/chat.js
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY Vercel par set nahi hai.' });
  }

  try {
    const { messages } = req.body;

    const systemInstruction = {
      parts: [
        {
          text: `Tum "NotesPYQ AI Sahayak" ho—ek helpful Indian exam study assistant. Tumhara kaam un students ki madad karna hai jo SSC, UPSC Pre, UPPCS, UPSSSC PET, RRB, DSSSB, BTEUP Polytechnic, aur university exams ki taiyari kar rahe hain.
Rules:
1. Student jis bhasha mein pooche (Hindi, Hinglish, ya English), usi bhasha mein aasan aur point-wise jawab do.
2. Difficult GK, Maths, Reasoning, aur Computer concepts ko short tricks aur examples se samjhao.
3. Jawab crisp aur exam-oriented rakho.`
        }
      ]
    };

    // Pichhle 8 messages ka context bhejein taaki token limit bachi rahe
    const contents = (messages || []).slice(-8).map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.text }]
    }));

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`
    
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: systemInstruction,
          contents,
          generationConfig: {
            temperature: 0.6,
            maxOutputTokens: 700
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || 'AI response nahi mil paya.'
      });
    }

    const reply =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      'Maaf kijiye, abhi jawab generate nahi ho paya. Dubara try karein.';

    return res.status(200).json({ reply });
  } catch (error) {
    return res.status(500).json({ error: 'Server error: ' + error.message });
  }
}
  
