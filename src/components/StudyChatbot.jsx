import React, { useState, useRef, useEffect } from 'react';

const QUICK_PROMPTS = [
  'UPSSSC PET ki taiyari kaise karein?',
  'Article 14 se 32 ki short trick batao',
  'SSC Maths speed badhane ke tips'
];

export default function StudyChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'model',
      text: 'Namaste! Main NotesPYQ AI Sahayak hoon. Kisi bhi PYQ question, GK trick, ya exam doubt ke baare mein poochein!'
    }
  ]);

  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const sendMessage = async (customText) => {
    const query = (customText || input).trim();
    if (!query || isLoading) return;

    const updatedMessages = [...messages, { role: 'user', text: query }];
    setMessages(updatedMessages);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: updatedMessages })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');

      setMessages((prev) => [...prev, { role: 'model', text: data.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text: 'Network ya quota issue ki wajah se abhi reply nahi aa paya. Thodi der baad dubara poochein.'
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 font-sans">
      {/* Chat Window */}
      {isOpen && (
        <div
          className="mb-3 w-[92vw] sm:w-96 h-[470px] rounded-xl shadow-2xl border-2 border-slate-300 flex flex-col overflow-hidden"
          style={{
            backgroundColor: '#FDFBF7',
            backgroundImage: 'repeating-linear-gradient(transparent, transparent 27px, #DBEAFE 28px)',
            borderLeft: '5px solid #DC2626'
          }}
        >
          {/* Header */}
          <div className="bg-blue-700 text-white px-4 py-3 flex items-center justify-between shadow-sm">
            <div>
              <h3 className="font-bold text-sm tracking-wide">NotesPYQ AI Sahayak</h3>
              <p className="text-[11px] text-blue-100">24/7 Doubt Solver & Exam Guide</p>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white/90 hover:text-white text-lg font-bold px-2"
              aria-label="Close Chat"
            >
              ✕
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-sm">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[84%] px-3.5 py-2.5 rounded-lg leading-relaxed whitespace-pre-wrap shadow-sm ${
                    msg.role === 'user'
                      ? 'bg-blue-700 text-white rounded-br-none'
                      : 'bg-white text-slate-800 border border-slate-300 rounded-bl-none'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-300 text-slate-600 text-xs px-3 py-2 rounded-lg italic">
                  Soch raha hoon...
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Suggestion Chips */}
          {messages.length === 1 && (
            <div className="px-3 pb-2 flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(q)}
                  className="text-[11px] bg-white hover:bg-blue-50 text-blue-800 border border-blue-300 px-2.5 py-1 rounded-full transition"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-2.5 bg-white border-t border-slate-300 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Apna doubt ya sawal likhein..."
              className="flex-1 text-sm px-3 py-2 rounded-lg border border-slate-300 bg-[#FDFBF7] text-slate-900 focus:outline-none focus:border-blue-700"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold text-xs px-4 py-2.5 rounded-lg transition"
            >
              Send
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="ml-auto flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white font-bold text-sm px-4 py-3 rounded-full shadow-lg border-2 border-white transition"
      >
        <span>{isOpen ? 'Close AI' : 'Ask AI Sahayak'}</span>
      </button>
    </div>
  );
          }
        
