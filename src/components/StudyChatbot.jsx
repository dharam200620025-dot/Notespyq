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
          text: 'Network ya API key issue ki wajah se abhi reply nahi aa paya. Thodi der baad dubara poochein.'
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        zIndex: 9999,
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}
    >
      {/* Chat Window */}
      {isOpen && (
        <div
          style={{
            marginBottom: '12px',
            width: 'min(92vw, 370px)',
            height: '460px',
            borderRadius: '12px',
            boxShadow: '0 12px 30px rgba(0, 0, 0, 0.22)',
            border: '2px solid #CBD5E1',
            borderLeft: '5px solid #DC2626',
            backgroundColor: '#FDFBF7',
            backgroundImage: 'repeating-linear-gradient(transparent, transparent 27px, #DBEAFE 28px)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}
        >
          {/* Header */}
          <div
            style={{
              backgroundColor: '#1D4ED8',
              color: '#FFFFFF',
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div>
              <div style={{ fontWeight: 'bold', fontSize: '14px' }}>NotesPYQ AI Sahayak</div>
              <div style={{ fontSize: '11px', color: '#DBEAFE' }}>24/7 Doubt Solver & Exam Guide</div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#FFFFFF',
                fontSize: '18px',
                fontWeight: 'bold',
                cursor: 'pointer',
                padding: '0 6px'
              }}
              aria-label="Close Chat"
            >
              ✕
            </button>
          </div>

          {/* Messages Area */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              fontSize: '14px'
            }}
          >
            {messages.map((msg, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start'
                }}
              >
                <div
                  style={{
                    maxWidth: '84%',
                    padding: '10px 13px',
                    borderRadius: '10px',
                    lineHeight: '1.45',
                    whiteSpace: 'pre-wrap',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                    backgroundColor: msg.role === 'user' ? '#1D4ED8' : '#FFFFFF',
                    color: msg.role === 'user' ? '#FFFFFF' : '#1E293B',
                    border: msg.role === 'user' ? 'none' : '1px solid #CBD5E1'
                  }}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {isLoading && (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    color: '#475569',
                    fontSize: '12px',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    fontStyle: 'italic'
                  }}
                >
                  Soch raha hoon...
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Suggestion Chips */}
          {messages.length === 1 && (
            <div
              style={{
                padding: '0 12px 8px 12px',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px'
              }}
            >
              {QUICK_PROMPTS.map((q, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(q)}
                  style={{
                    fontSize: '11px',
                    backgroundColor: '#FFFFFF',
                    color: '#1E40AF',
                    border: '1px solid #93C5FD',
                    padding: '4px 10px',
                    borderRadius: '9999px',
                    cursor: 'pointer'
                  }}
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
            style={{
              padding: '10px',
              backgroundColor: '#FFFFFF',
              borderTop: '1px solid #CBD5E1',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Apna doubt ya sawal likhein..."
              style={{
                flex: 1,
                minWidth: 0,
                fontSize: '14px',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FDFBF7',
                color: '#0F172A',
                outline: 'none'
              }}
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              style={{
                backgroundColor: '#1D4ED8',
                color: '#FFFFFF',
                fontWeight: 'bold',
                fontSize: '13px',
                padding: '9px 14px',
                borderRadius: '8px',
                border: 'none',
                cursor: isLoading || !input.trim() ? 'not-allowed' : 'pointer',
                opacity: isLoading || !input.trim() ? 0.5 : 1
              }}
            >
              Send
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          marginLeft: 'auto',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: '#1D4ED8',
          color: '#FFFFFF',
          fontWeight: 'bold',
          fontSize: '14px',
          padding: '12px 20px',
          borderRadius: '9999px',
          border: '2px solid #FFFFFF',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.25)',
          cursor: 'pointer'
        }}
      >
        <span>{isOpen ? '✕ Close AI' : '💬 Ask AI Sahayak'}</span>
      </button>
    </div>
  );
                           }
            
