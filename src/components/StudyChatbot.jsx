import React, { useState, useEffect, useMemo, useRef } from 'react';

const NP_INK_PRESETS = {
  cobalt: {
    lightPrimary: '#1D4B8F',
    lightHover: '#163A70',
    lightWash: '#EDF2F9',
    darkPrimary: '#3B6CB7',
    darkHover: '#2E589A',
    darkAccentText: '#8CB6F5',
    darkWash: 'rgba(59, 108, 183, 0.16)',
  },
  forest: {
    lightPrimary: '#206A4E',
    lightHover: '#18523C',
    lightWash: '#EBF4F0',
    darkPrimary: '#2E8A67',
    darkHover: '#247053',
    darkAccentText: '#72CFA9',
    darkWash: 'rgba(46, 138, 103, 0.16)',
  },
  burgundy: {
    lightPrimary: '#7A283B',
    lightHover: '#5E1E2D',
    lightWash: '#F7EEF0',
    darkPrimary: '#A34258',
    darkHover: '#8A3548',
    darkAccentText: '#E796A8',
    darkWash: 'rgba(163, 66, 88, 0.18)',
  },
};

function buildStationeryTokens(propTokens) {
  if (propTokens && typeof propTokens === 'object' && propTokens.primary) {
    return propTokens;
  }

  let savedInk = 'cobalt';
  let savedMode = 'light';
  try {
    const rawInk = window.localStorage.getItem('notespyq_stationery_ink');
    if (rawInk && NP_INK_PRESETS[rawInk]) savedInk = rawInk;
    const rawMode = window.localStorage.getItem('notespyq_stationery_mode');
    if (rawMode === 'dark' || rawMode === 'light') savedMode = rawMode;
  } catch (_) {
    // Ignore restricted storage
  }

  let rootMode = '';
  const readVar = (name, fallback) => {
    try {
      const val = window.getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return val || fallback;
    } catch (_) {
      return fallback;
    }
  };

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    rootMode = readVar('--np-mode', '');
    if (rootMode === 'dark' || rootMode === 'light') {
      savedMode = rootMode;
    } else {
      const rootBg = readVar('--np-bg', '').toLowerCase();
      if (rootBg === '#171613' || rootBg === '#060e24' || rootBg.startsWith('#1') || rootBg.startsWith('#0')) {
        savedMode = 'dark';
      }
    }
  }

  const isDark = savedMode === 'dark';
  const preset = NP_INK_PRESETS[savedInk] || NP_INK_PRESETS.cobalt;

  const base = {
    key: savedInk,
    isDark,
    mode: isDark ? 'dark' : 'light',
    bg: isDark ? '#171613' : '#F8F6F1',
    sheet: isDark ? '#1F1E1A' : '#FFFFFF',
    stone: isDark ? '#272520' : '#EFECE4',
    border: isDark ? '#35322B' : '#E2DDD2',
    borderStrong: isDark ? '#4B473E' : '#CBC4B6',
    text: isDark ? '#F2EFE8' : '#1A1916',
    muted: isDark ? '#BDB7AA' : '#5A564E',
    faint: isDark ? '#8E887B' : '#7E7970',
    primary: isDark ? preset.darkPrimary : preset.lightPrimary,
    primaryHover: isDark ? preset.darkHover : preset.lightHover,
    primaryText: '#FFFFFF',
    primaryInk: isDark ? preset.darkAccentText : preset.lightPrimary,
    primaryWash: isDark ? preset.darkWash : preset.lightWash,
    danger: isDark ? '#E37369' : '#B83227',
    dangerSolid: '#B83227',
    dangerWash: isDark ? 'rgba(184, 50, 39, 0.16)' : '#FAEEEC',
    success: isDark ? '#69C29D' : '#206A4E',
    successSolid: '#206A4E',
    successWash: isDark ? 'rgba(32, 106, 78, 0.18)' : '#EBF4F0',
    amber: isDark ? '#E5B65C' : '#9A6700',
    amberWash: isDark ? 'rgba(154, 103, 0, 0.18)' : '#FAF2DE',
    inputBg: isDark ? '#161512' : '#FFFFFF',
    navBg: isDark ? 'rgba(23, 22, 19, 0.96)' : 'rgba(248, 246, 241, 0.96)',
    shadow: isDark ? '0 14px 36px rgba(0, 0, 0, 0.42)' : '0 12px 32px rgba(26, 25, 22, 0.10)',
  };

  if (typeof window === 'undefined' || typeof document === 'undefined') return base;

  // Prefer live CSS custom properties when NotesPYQ.jsx exposes them on :root
  return {
    ...base,
    bg: readVar('--np-bg', base.bg),
    sheet: readVar('--np-sheet', readVar('--np-surface', base.sheet)),
    stone: readVar('--np-stone', readVar('--np-surface-subtle', base.stone)),
    border: readVar('--np-border', base.border),
    borderStrong: readVar('--np-border-strong', base.borderStrong),
    text: readVar('--np-text', base.text),
    muted: readVar('--np-muted', base.muted),
    faint: readVar('--np-faint', readVar('--np-subtle-text', base.faint)),
    primary: readVar('--np-primary', base.primary),
    primaryHover: readVar('--np-primary-hover', base.primaryHover),
    primaryText: readVar('--np-primary-text', base.primaryText),
    primaryInk: readVar('--np-primary-ink', readVar('--np-accent', base.primaryInk)),
    primaryWash: readVar('--np-primary-wash', base.primaryWash),
    inputBg: readVar('--np-input-bg', base.inputBg),
    navBg: readVar('--np-nav-bg', base.navBg),
    shadow: readVar('--np-shadow', base.shadow),
  };
}

function useStationeryTokens(propTokens) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (propTokens && typeof propTokens === 'object' && propTokens.primary) return undefined;
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    const bump = () => setTick((t) => t + 1);

    let observer = null;
    if (typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(bump);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['style', 'class', 'data-theme'],
      });
    }

    const onStorage = (e) => {
      if (!e.key || e.key.includes('notespyq_stationery')) bump();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('notespyq-theme-change', bump);

    // Light safety poll only if parent toggles localStorage without mutating :root style
    const interval = setInterval(bump, 800);

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('notespyq-theme-change', bump);
      clearInterval(interval);
    };
  }, [propTokens]);

  return useMemo(() => buildStationeryTokens(propTokens), [propTokens, tick]);
}

// StrictMode-safe singleton registry so the floating button never renders twice
// even if <StudyChatbot /> is mounted in both App.jsx and NotesPYQ.jsx.
let mountedChatbotIds = [];
const chatbotListeners = new Set();

function notifyChatbotListeners() {
  chatbotListeners.forEach((fn) => {
    try {
      fn();
    } catch (_) {
      // Ignore unmounted listener
    }
  });
}

function ChatBubbleIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

const QUICK_PROMPTS = [
  'UPSSSC PET ki taiyari kaise karein?',
  'Article 14 se 32 ki short trick',
  'SSC Maths speed tips',
];

function getBotReply(query) {
  const lower = query.toLowerCase();

  if (lower.includes('pet') || lower.includes('omr')) {
    return 'UPSSSC PET ke liye roz 1 OMR Practice Set lagayein (100 Qs, -0.25 negative). GK, DI/Graphs aur Hindi par sabse zyada focus rakhein. Aap OMR Desk tab se turant practice shuru kar sakte hain.';
  }
  if (lower.includes('article') || lower.includes('14') || lower.includes('32') || lower.includes('polity')) {
    return 'Fundamental Rights Trick (Art 14-32): "E-F-E-R-C-C" — Equality (14-18), Freedom (19-22), Exploitation (23-24), Religion (25-28), Culture/Education (29-30), Constitutional Remedies (32).';
  }
  if (lower.includes('math') || lower.includes('ssc') || lower.includes('quant')) {
    return 'SSC Maths speed badhane ke liye: 1-30 squares, 1-20 cubes, aur percentage-to-fraction values yaad rakhein. Roz 1 timed CBT Mock lagayein aur unit-digit elimination use karein.';
  }
  if (lower.includes('rrb') || lower.includes('ntpc') || lower.includes('rail')) {
    return 'RRB NTPC & ALP ke liye General Science (NCERT 9th-10th), Static GK, aur speed Arithmetic regular practice karein. Mock Tests tab me live mock papers available hain.';
  }
  if (lower.includes('upload') || lower.includes('donate') || lower.includes('pdf')) {
    return 'Koi bhi student bina login kiye "Contribute" / "Upload PDF" par jaakar Notes, PYQ ya Syllabus PDF (max 10 MB) share kar sakta hai — verify hone ke baad yeh turant Library me dikhta hai.';
  }
  return 'Aap Library me jaakar subject-wise Notes, PYQs aur Syllabus PDFs download kar sakte hain, Mock Tests tab me timed CBT mocks de sakte hain, ya OMR Desk par bubble practice kar sakte hain.';
}

export default function StudyChatbot({ onNavigate, tokens: propTokens }) {
  const tokens = useStationeryTokens(propTokens);
  const instanceIdRef = useRef(Symbol('notespyq-chatbot'));
  const [isPrimary, setIsPrimary] = useState(true);

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Namaste! Main NotesPYQ AI Sahayak hoon. Kisi bhi PYQ, GK trick, ya exam doubt ke baare mein poochein.',
    },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    const id = instanceIdRef.current;
    const syncRole = () => {
      setIsPrimary(mountedChatbotIds[0] === id);
    };
    if (!mountedChatbotIds.includes(id)) {
      mountedChatbotIds = [...mountedChatbotIds, id];
    }
    chatbotListeners.add(syncRole);
    notifyChatbotListeners();

    return () => {
      chatbotListeners.delete(syncRole);
      mountedChatbotIds = mountedChatbotIds.filter((item) => item !== id);
      notifyChatbotListeners();
    };
  }, []);

  useEffect(() => {
    if (open && endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, open]);

  if (!isPrimary) return null;

  const sendPrompt = (text) => {
    const q = String(text || '').trim();
    if (!q) return;
    const reply = getBotReply(q);
    setMessages((prev) => [...prev, { role: 'user', text: q }, { role: 'bot', text: reply }]);
    setInput('');
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 sm:bottom-5 sm:right-5">
      {open && (
        <div
          className="mb-2.5 flex h-[420px] w-[320px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[6px] border"
          style={{
            backgroundColor: tokens.sheet,
            borderColor: tokens.borderStrong,
            borderLeft: `3px solid ${tokens.primary}`,
            boxShadow: tokens.shadow,
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between border-b px-4 py-3"
            style={{
              backgroundColor: tokens.primary,
              borderColor: tokens.primary,
              color: tokens.primaryText,
            }}
          >
            <div>
              <div className="text-[13.5px] font-semibold leading-tight">
                NotesPYQ AI Sahayak
              </div>
              <div className="text-[10.5px] opacity-85">
                Quick Doubt Solver &amp; Exam Guide
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI Sahayak"
              className="rounded-[3px] px-2 py-1 text-[13px] font-semibold transition-opacity hover:opacity-80"
            >
              &#10005;
            </button>
          </div>

          {/* Conversation */}
          <div
            className="flex-1 space-y-2.5 overflow-y-auto p-3.5 text-[12.5px]"
            style={{ backgroundColor: tokens.bg }}
          >
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[90%] rounded-[5px] border px-3 py-2 leading-relaxed ${
                  m.role === 'user' ? 'ml-auto' : 'mr-auto'
                }`}
                style={{
                  backgroundColor: m.role === 'user' ? tokens.primary : tokens.sheet,
                  borderColor: m.role === 'user' ? tokens.primary : tokens.border,
                  color: m.role === 'user' ? tokens.primaryText : tokens.text,
                }}
              >
                {m.text}
              </div>
            ))}
            <div ref={endRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div
            className="flex flex-wrap gap-1.5 border-t px-3 py-2"
            style={{ borderColor: tokens.border, backgroundColor: tokens.sheet }}
          >
            {QUICK_PROMPTS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendPrompt(chip)}
                className="rounded-full border px-2.5 py-1 text-[11px] font-medium transition-opacity hover:opacity-80"
                style={{
                  borderColor: tokens.borderStrong,
                  backgroundColor: tokens.primaryWash,
                  color: tokens.primaryInk,
                }}
              >
                {chip}
              </button>
            ))}
            {onNavigate && (
              <button
                type="button"
                onClick={() => {
                  onNavigate('Upload');
                  setOpen(false);
                }}
                className="rounded-full border px-2.5 py-1 text-[11px] font-medium transition-opacity hover:opacity-80"
                style={{
                  borderColor: tokens.success,
                  backgroundColor: tokens.successWash,
                  color: tokens.success,
                }}
              >
                + Donate PDF
              </button>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="flex items-center gap-2 border-t p-2.5"
            style={{ borderColor: tokens.border, backgroundColor: tokens.sheet }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Apna doubt ya sawal likhein..."
              className="min-w-0 flex-1 rounded-[4px] border px-3 py-1.5 text-[12.5px] focus:outline-none"
              style={{
                backgroundColor: tokens.inputBg,
                borderColor: tokens.borderStrong,
                color: tokens.text,
              }}
            />
            <button
              type="submit"
              className="shrink-0 rounded-[4px] px-3 py-1.5 text-[12.5px] font-medium transition-opacity hover:opacity-90"
              style={{
                backgroundColor: tokens.primary,
                color: tokens.primaryText,
              }}
            >
              Send
            </button>
          </form>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12.5px] font-medium transition-opacity hover:opacity-90"
          style={{
            backgroundColor: open ? tokens.sheet : tokens.primary,
            borderColor: open ? tokens.borderStrong : tokens.primary,
            color: open ? tokens.text : tokens.primaryText,
            boxShadow: tokens.shadow,
          }}
        >
          {open ? (
            <span>&#10005; Close AI</span>
          ) : (
            <>
              <ChatBubbleIcon />
              <span>Ask AI Sahayak</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
