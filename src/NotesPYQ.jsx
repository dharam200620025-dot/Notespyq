import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { supabase, purgeStoredAuthTokens } from './supabaseClient';
import LiveMocksSection from './components/LiveMocksSection';
import AdminMockUploader from './components/AdminMockUploader';
import MockTestSection from './MockTestSection';
import VirtualOMRSheet from './VirtualOMRSheet';
import OfficialLinksStrip from './OfficialLinksStrip';
import StudyChatbot from './components/StudyChatbot';

// ============================================================================
// APPLICATION SECURITY, UPLOAD & STORAGE CONFIGURATION
// ============================================================================
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB PDF upload cap
const COOLDOWN_SECONDS = 60;
const COOLDOWN_STORAGE_KEY = 'notespyq_last_upload_ts';
const ADMIN_IDLE_TIMEOUT_SEC = 10 * 60; // 10 minutes idle auto-lock
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCKOUT_SEC = 120;

const THEME_INK_STORAGE_KEY = 'notespyq_stationery_ink';
const THEME_MODE_STORAGE_KEY = 'notespyq_stationery_mode';
const SAVED_DOCS_STORAGE_KEY = 'notespyq_saved_docs';
const FONT_LINK_ID = 'notespyq-stationery-fonts';

const DOC_TYPES = ['Notes', 'PYQ', 'Syllabus'];
const BRANCHES = ['CSE', 'ECE', 'ME', 'Civil', 'EE', 'IT', 'Other'];
const SEMESTERS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const YEARS = ['2026', '2025', '2024', '2023', '2022', '2021', '2020', '2019', '2018'];

const ALLOWED_ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || '').trim().toLowerCase();
const SUPABASE_URL_PREFIX = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');

const EXAM_SHORTCUTS = [
  { name: 'BTEUP & University', status: 'Notes & Syllabus', tab: 'Library', docType: 'Syllabus', tone: 'faint' },
  { name: 'SSC CGL / CHSL', status: 'CBT Mocks', tab: 'Mocks', tone: 'primary' },
  { name: 'RRB NTPC / ALP', status: 'CBT Practice', tab: 'Mocks', tone: 'success' },
  { name: 'UPSSSC PET & UPSC', status: 'OMR Desk', tab: 'OMR', tone: 'danger' },
];

const MOCK_EXAM_CODES = [
  'SSC CGL', 'SSC CHSL', 'SSC MTS', 'SSC GD',
  'RRB NTPC', 'RRB Group D', 'RRB ALP',
  'IBPS PO/Clerk', 'SBI PO/Clerk', 'DSSSB',
  'UPSC CSE', 'NDA & NA', 'UPSC CDS', 'CAPF AC', 'UPSC IFoS', 'UPSC ESE', 'Geo-Scientist',
  'UPSSSC PET', 'UPPSC PCS', 'UPPSC RO/ARO', 'UP Police Constable', 'UP Police SI', 'UPSSSC Lekhpal', 'UPSSSC VDO',
  'NEET UG', 'CTET', 'CLAT UG', 'BPSC', 'MPPSC', 'RPSC RAS', 'UKPSC',
];

// ============================================================================
// CALM ARCHIVAL STATIONERY DESIGN TOKENS
// Restrained fountain-pen ink accents + Paper (Light) & Reading Lamp (Dark)
// ============================================================================
const INK_PRESETS = {
  cobalt: {
    label: 'Cobalt Pen',
    lightPrimary: '#1D4B8F',
    lightHover: '#163A70',
    lightWash: '#EDF2F9',
    darkPrimary: '#3B6CB7',
    darkHover: '#2E589A',
    darkAccentText: '#8CB6F5',
    darkWash: 'rgba(59, 108, 183, 0.16)',
  },
  forest: {
    label: 'Archive Green',
    lightPrimary: '#206A4E',
    lightHover: '#18523C',
    lightWash: '#EBF4F0',
    darkPrimary: '#2E8A67',
    darkHover: '#247053',
    darkAccentText: '#72CFA9',
    darkWash: 'rgba(46, 138, 103, 0.16)',
  },
  burgundy: {
    label: 'Oxblood Ink',
    lightPrimary: '#7A283B',
    lightHover: '#5E1E2D',
    lightWash: '#F7EEF0',
    darkPrimary: '#A34258',
    darkHover: '#8A3548',
    darkAccentText: '#E796A8',
    darkWash: 'rgba(163, 66, 88, 0.18)',
  },
};

const INK_KEYS = Object.keys(INK_PRESETS);

const getThemeTokens = (inkKey, mode) => {
  const safeKey = INK_PRESETS[inkKey] ? inkKey : 'cobalt';
  const preset = INK_PRESETS[safeKey];
  const isDark = mode === 'dark';

  const bg = isDark ? '#171613' : '#F8F6F1';
  const sheet = isDark ? '#1F1E1A' : '#FFFFFF';
  const stone = isDark ? '#272520' : '#EFECE4';
  const border = isDark ? '#35322B' : '#E2DDD2';
  const borderStrong = isDark ? '#4B473E' : '#CBC4B6';
  const text = isDark ? '#F2EFE8' : '#1A1916';
  const muted = isDark ? '#BDB7AA' : '#5A564E';
  const faint = isDark ? '#8E887B' : '#7E7970';

  const primary = isDark ? preset.darkPrimary : preset.lightPrimary;
  const primaryHover = isDark ? preset.darkHover : preset.lightHover;
  const primaryInk = isDark ? preset.darkAccentText : preset.lightPrimary;
  const primaryWash = isDark ? preset.darkWash : preset.lightWash;

  return {
    key: safeKey,
    label: preset.label,
    isDark,
    mode: isDark ? 'dark' : 'light',
    bg,
    bgGradient: bg,
    sheet,
    stone,
    border,
    borderStrong,
    text,
    muted,
    faint,
    subtleText: faint,
    primary,
    primaryHover,
    primaryText: '#FFFFFF',
    primaryInk,
    primaryWash,
    danger: isDark ? '#E37369' : '#B83227',
    dangerSolid: '#B83227',
    dangerWash: isDark ? 'rgba(184, 50, 39, 0.16)' : '#FAEEEC',
    success: isDark ? '#69C29D' : '#206A4E',
    successSolid: '#206A4E',
    successWash: isDark ? 'rgba(32, 106, 78, 0.18)' : '#EBF4F0',
    amber: isDark ? '#E5B65C' : '#9A6700',
    amberWash: isDark ? 'rgba(154, 103, 0, 0.18)' : '#FAF2DE',
    accent: primaryInk,
    accentHover: primaryHover,
    accentText: isDark ? '#141310' : '#FFFFFF',
    surface: sheet,
    surfaceSolid: sheet,
    surfaceSubtle: stone,
    inputBg: isDark ? '#161512' : '#FFFFFF',
    navBg: isDark ? 'rgba(23, 22, 19, 0.96)' : 'rgba(248, 246, 241, 0.96)',
    shadow: isDark ? '0 14px 36px rgba(0, 0, 0, 0.42)' : '0 12px 32px rgba(26, 25, 22, 0.10)',
  };
};

// ============================================================================
// UTILITY HELPERS (Formatting, Sanitization, URL Safety & Downloads)
// ============================================================================
const formatBytes = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  const kb = bytes / 1024;
  return `${Math.round(kb)} KB`;
};

const formatTimer = (sec) => {
  const safeSec = Math.max(0, Number(sec) || 0);
  const m = Math.floor(safeSec / 60);
  const s = safeSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const formatTodayDateline = () => {
  try {
    return new Date().toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return 'Student Exam Archive';
  }
};

const formatShortDate = (isoString) => {
  if (!isoString) return '';
  try {
    const dt = new Date(isoString);
    const diffMs = Date.now() - dt.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  } catch {
    return '';
  }
};

const sanitizeText = (str, maxLen = 120) =>
  String(str || '')
    .replace(/[<>{}`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);

const sanitizeFileName = (name) =>
  String(name || 'document.pdf')
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/-+/g, '-');

const isSafeStorageUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  if (!url.startsWith('https://')) return false;
  if (
    SUPABASE_URL_PREFIX &&
    url.startsWith(`${SUPABASE_URL_PREFIX}/storage/v1/object/public/study-pdfs/`)
  ) {
    return true;
  }
  return /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/study-pdfs\//i.test(
    url
  );
};

const buildPdfFileName = (title, docType = 'PDF', year = '') => {
  const cleaned = String(title || '')
    .replace(/\.pdf$/i, '')
    .replace(/[^a-zA-Z0-9 _-]+/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 80);

  if (cleaned) return `${cleaned}.pdf`;
  const fallbackParts = ['NotesPYQ', docType, year].filter(Boolean);
  return `${fallbackParts.join('-')}.pdf`;
};

const getSupabaseDownloadUrl = (url, fileName) => {
  try {
    const parsed = new URL(url);
    if (!parsed.searchParams.has('download')) {
      parsed.searchParams.set('download', fileName);
    }
    return parsed.toString();
  } catch {
    return url;
  }
};

const copyTextSafely = async (text) => {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to textarea selection
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
};

const forceDownloadPdf = async (fileUrl, title, docType = 'PDF', year = '', onNotify = null) => {
  if (!isSafeStorageUrl(fileUrl)) {
    if (onNotify) onNotify('Security warning: Blocked untrusted file URL.', 'error');
    return false;
  }

  const fileName = buildPdfFileName(title, docType, year);
  const downloadUrl = getSupabaseDownloadUrl(fileUrl, fileName);

  try {
    const response = await fetch(fileUrl, { mode: 'cors' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rawBlob = await response.blob();
    if (!rawBlob || rawBlob.size === 0 || (rawBlob.type && rawBlob.type.includes('text/html'))) {
      throw new Error('Invalid PDF response');
    }

    const pdfBlob =
      rawBlob.type === 'application/pdf'
        ? rawBlob
        : new Blob([rawBlob], { type: 'application/pdf' });

    const blobUrl = window.URL.createObjectURL(pdfBlob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1500);
    if (onNotify) onNotify(`Downloading "${fileName}"`);
    return true;
  } catch {
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = fileName;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (onNotify) onNotify(`Opening download for "${fileName}"`);
    return true;
  }
};

const getDocTypeInk = (docType, tokens) => {
  if (docType === 'PYQ') return tokens.danger;
  if (docType === 'Syllabus') return tokens.muted;
  return tokens.primaryInk;
};

const readSavedDocIds = () => {
  try {
    const raw = localStorage.getItem(SAVED_DOCS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};

// ============================================================================
// MINIMAL EDITORIAL SVG ICONS
// ============================================================================
const NotebookMark = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M4 5.5A2 2 0 016 3.5h5.5a2 2 0 012 2V20a1.5 1.5 0 00-1.5-1.5H6A2 2 0 014 16.5v-11z" />
    <path d="M20 5.5A2 2 0 0018 3.5h-4.5v15H18a2 2 0 012 2v-15z" />
    <path d="M7.5 8h3M7.5 11.5h3" strokeLinecap="round" />
  </svg>
);

const SearchIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
  </svg>
);

const BookmarkIcon = ({ filled = false }) => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
  </svg>
);

const DownloadIcon = () => (
  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v11m0 0l-4-4m4 4l4-4M4 19h16" />
  </svg>
);

const SunIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
);

const MoonIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

const UploadIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0l-4 4m4-4l4 4M4 17v1a2 2 0 002 2h12a2 2 0 002-2v-1" />
  </svg>
);

const MenuIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <line x1="4" y1="7" x2="20" y2="7" />
    <line x1="4" y1="12" x2="20" y2="12" />
    <line x1="4" y1="17" x2="20" y2="17" />
  </svg>
);

const CloseIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

// ============================================================================
// 0. QUIET STATIONERY READING CONTROLS (3 Pen Inks + Paper / Lamp Mode)
// ============================================================================
function StationeryThemeMenu({ inkColor, themeMode, onChangeInk, onToggleMode, tokens }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div ref={menuRef} className="relative flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Choose pen ink color"
        title="Pen ink & reading mode"
        className="flex h-8 w-8 items-center justify-center rounded-[4px] border transition-colors"
        style={{
          borderColor: tokens.border,
          backgroundColor: tokens.sheet,
          color: tokens.muted,
        }}
      >
        <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: tokens.primary }} />
      </button>

      <button
        type="button"
        onClick={onToggleMode}
        aria-label={themeMode === 'dark' ? 'Switch to daylight paper mode' : 'Switch to warm lamp dark mode'}
        title={themeMode === 'dark' ? 'Paper mode (Light)' : 'Warm lamp mode (Dark)'}
        className="flex h-8 w-8 items-center justify-center rounded-[4px] border transition-colors"
        style={{
          borderColor: tokens.border,
          backgroundColor: tokens.sheet,
          color: tokens.muted,
        }}
      >
        {themeMode === 'dark' ? <SunIcon /> : <MoonIcon />}
      </button>

      {open && (
        <div
          className="absolute right-0 top-10 z-50 w-48 rounded-[5px] border p-2.5"
          style={{
            backgroundColor: tokens.sheet,
            borderColor: tokens.borderStrong,
            boxShadow: tokens.shadow,
          }}
        >
          <p className="np-mono mb-2 px-1 text-[10px] uppercase tracking-wider" style={{ color: tokens.faint }}>
            Ink accent
          </p>
          <div className="space-y-1">
            {INK_KEYS.map((key) => {
              const p = INK_PRESETS[key];
              const active = inkColor === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    onChangeInk(key);
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-[3px] px-2 py-1.5 text-left text-[12.5px] font-medium transition-colors"
                  style={{
                    backgroundColor: active ? tokens.stone : 'transparent',
                    color: tokens.text,
                  }}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: tokens.isDark ? p.darkPrimary : p.lightPrimary }}
                    />
                    <span>{p.label}</span>
                  </span>
                  {active && (
                    <span className="np-mono text-[10px] uppercase" style={{ color: tokens.primaryInk }}>
                      On
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="mt-2 border-t pt-2" style={{ borderColor: tokens.border }}>
            <button
              type="button"
              onClick={onToggleMode}
              className="flex w-full items-center justify-center gap-1.5 rounded-[3px] border px-2 py-1.5 text-[12px] font-medium"
              style={{
                borderColor: tokens.border,
                backgroundColor: tokens.stone,
                color: tokens.text,
              }}
            >
              {themeMode === 'dark' ? <SunIcon /> : <MoonIcon />}
              <span>{themeMode === 'dark' ? 'Paper (Light)' : 'Lamp (Dark)'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 1. QUIET ARCHIVAL PROMO STRIP
// ============================================================================
function PromoBannerCard({ item, compact = false, tokens }) {
  return (
    <div
      className={`rounded-[5px] border ${compact ? 'p-3.5 sm:p-4' : 'p-5'}`}
      style={{
        backgroundColor: tokens.stone,
        borderColor: tokens.border,
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="flex h-6 w-6 items-center justify-center rounded-[3px]"
            style={{ backgroundColor: tokens.text, color: tokens.bg }}
          >
            <NotebookMark />
          </span>
          <span className="np-serif text-[20px] font-semibold leading-none" style={{ color: tokens.text }}>
            Notes<em className="italic" style={{ color: tokens.danger }}>PYQ</em>
          </span>
          <span className="np-mono hidden text-[10px] uppercase tracking-wider sm:inline" style={{ color: tokens.faint }}>
            &middot; Student Archive
          </span>
        </div>
        <span className="np-mono text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.success }}>
          Free &amp; open
        </span>
      </div>

      {item && (
        <div
          className="mt-3 rounded-[4px] border px-3 py-2"
          style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
        >
          <p className="truncate text-[13px] font-medium" style={{ color: tokens.text }}>
            {item.title}
          </p>
          <p className="np-mono mt-0.5 text-[11px]" style={{ color: tokens.faint }}>
            {item.branch} &middot; {item.semester} Sem &middot; {item.doc_type} &middot; {item.year}
          </p>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between text-[11.5px]" style={{ color: tokens.muted }}>
        <span>Notes, PYQs, CBT mocks &amp; Virtual OMR</span>
        <span className="np-mono" style={{ color: tokens.primaryInk }}>
          notespyq.vercel.app
        </span>
      </div>
    </div>
  );
}

// ============================================================================
// 2. SHARE MATERIAL MODAL
// ============================================================================
function ShareMaterialModal({ item, onClose, onNotify, tokens }) {
  const [copied, setCopied] = useState(false);

  if (!item) return null;

  const baseUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://notespyq.vercel.app';
  const shareUrl = `${baseUrl}/?doc=${encodeURIComponent(item.id)}`;

  const promoMessage =
    `NotesPYQ — Student Archive (Free)\n\n` +
    `${item.title}\n` +
    `Branch: ${item.branch} | Sem: ${item.semester} | Type: ${item.doc_type}\n\n` +
    `Direct PDF link:\n${shareUrl}\n\n` +
    `Free Notes, PYQs, CBT Mock Tests & OMR: ${baseUrl}`;

  const handleCopy = async () => {
    const ok = await copyTextSafely(promoMessage);
    if (ok) {
      setCopied(true);
      if (onNotify) onNotify('Share link & message copied.');
      setTimeout(() => setCopied(false), 2200);
    } else if (onNotify) {
      onNotify('Could not copy automatically. Please select the URL above.', 'error');
    }
  };

  const handleWhatsAppShare = () => {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(promoMessage)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      style={{ backgroundColor: 'rgba(26, 25, 22, 0.5)', backdropFilter: 'blur(2px)' }}
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[6px] border p-5 sm:p-6"
        style={{
          backgroundColor: tokens.sheet,
          borderColor: tokens.borderStrong,
          boxShadow: tokens.shadow,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="mb-4 flex items-start justify-between gap-4 border-b pb-3"
          style={{ borderColor: tokens.border }}
        >
          <div>
            <h3 className="np-serif text-[21px] font-medium" style={{ color: tokens.text }}>
              Share document
            </h3>
            <p className="text-[12.5px]" style={{ color: tokens.muted }}>
              Send a direct link that opens straight to this PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[3px] border px-2.5 py-1 text-[12px] font-medium"
            style={{ borderColor: tokens.border, color: tokens.muted }}
          >
            Close
          </button>
        </div>

        <PromoBannerCard item={item} tokens={tokens} />

        <div className="mt-4">
          <label className="np-mono mb-1.5 block text-[10px] uppercase tracking-wider" style={{ color: tokens.faint }}>
            Shareable URL
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              onClick={(e) => e.target.select()}
              className="np-mono min-w-0 flex-1 rounded-[4px] border px-3 py-2 text-[12px] focus:outline-none"
              style={{
                backgroundColor: tokens.inputBg,
                borderColor: tokens.borderStrong,
                color: tokens.text,
              }}
            />
            <button
              type="button"
              onClick={handleCopy}
              className="shrink-0 rounded-[4px] px-3.5 py-2 text-[12.5px] font-medium transition-colors"
              style={{ backgroundColor: tokens.text, color: tokens.bg }}
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="min-h-[40px] rounded-[4px] border px-4 py-2 text-[13px] font-medium transition-colors"
            style={{
              backgroundColor: tokens.successSolid,
              borderColor: tokens.successSolid,
              color: '#FFFFFF',
            }}
          >
            Share on WhatsApp
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[40px] rounded-[4px] px-4 py-2 text-[13px] font-medium transition-colors"
            style={{
              backgroundColor: tokens.primary,
              color: tokens.primaryText,
            }}
          >
            Copy Share Message
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. PDF PREVIEW MODAL (Calm Archival Reader — Real Supabase PDFs)
// ============================================================================
function PdfPreviewModal({ item, isSaved, onToggleSave, onClose, onShare, onNotify, tokens }) {
  const [downloading, setDownloading] = useState(false);

  if (!item) return null;

  const safeUrl = isSafeStorageUrl(item.file_url);
  const typeColor = getDocTypeInk(item.doc_type, tokens);

  const handleModalDownload = async () => {
    if (!safeUrl || downloading) return;
    setDownloading(true);
    try {
      await forceDownloadPdf(item.file_url, item.title, item.doc_type, item.year, onNotify);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6"
      style={{ backgroundColor: 'rgba(26, 25, 22, 0.52)', backdropFilter: 'blur(2px)' }}
      onClick={onClose}
    >
      <div
        className="flex h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[6px] border"
        style={{
          backgroundColor: tokens.sheet,
          borderColor: tokens.borderStrong,
          boxShadow: tokens.shadow,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3.5 sm:px-5"
          style={{ borderColor: tokens.border, backgroundColor: tokens.bg }}
        >
          <div className="min-w-0 flex-1 pr-2">
            <div className="np-mono np-tnum flex flex-wrap items-center gap-1.5 text-[10.5px]">
              <span className="font-semibold uppercase tracking-wider" style={{ color: typeColor }}>
                {item.doc_type}
              </span>
              <span style={{ color: tokens.borderStrong }}>&middot;</span>
              <span style={{ color: tokens.faint }}>
                {item.branch} &middot; {item.semester} Sem &middot; {item.year}
              </span>
            </div>
            <h3 className="np-serif mt-0.5 truncate text-[19px] font-medium sm:text-[21px]" style={{ color: tokens.text }}>
              {item.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-[4px] border px-3 py-1.5 text-[12.5px] font-medium"
            style={{
              backgroundColor: tokens.sheet,
              borderColor: tokens.borderStrong,
              color: tokens.muted,
            }}
          >
            Close
          </button>
        </div>

        <div className="relative flex-1 overflow-hidden" style={{ backgroundColor: tokens.stone }}>
          {safeUrl ? (
            <iframe
              src={`https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(item.file_url)}`}
              title={item.title}
              className="h-full w-full border-0 bg-white"
            />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center text-[13.5px] font-medium" style={{ color: tokens.danger }}>
              Security warning: Blocked untrusted file URL.
            </div>
          )}
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 sm:px-5"
          style={{ borderColor: tokens.border, backgroundColor: tokens.sheet }}
        >
          <div className="flex items-center gap-2">
            {onToggleSave && (
              <button
                type="button"
                onClick={() => onToggleSave(item)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-[12.5px] font-medium transition-colors"
                style={{
                  borderColor: isSaved ? tokens.primary : tokens.borderStrong,
                  backgroundColor: isSaved ? tokens.primaryWash : tokens.sheet,
                  color: isSaved ? tokens.primaryInk : tokens.text,
                }}
              >
                <BookmarkIcon filled={isSaved} />
                <span>{isSaved ? 'Saved on desk' : 'Save for revision'}</span>
              </button>
            )}
            {onShare && (
              <button
                type="button"
                onClick={() => onShare(item)}
                className="min-h-[38px] rounded-[4px] border px-3 py-1.5 text-[12.5px] font-medium transition-colors"
                style={{
                  borderColor: tokens.borderStrong,
                  backgroundColor: tokens.sheet,
                  color: tokens.muted,
                }}
              >
                Share link
              </button>
            )}
          </div>

          {safeUrl && (
            <button
              type="button"
              disabled={downloading}
              onClick={handleModalDownload}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[4px] px-4 py-1.5 text-[13px] font-medium transition-colors disabled:opacity-60"
              style={{
                backgroundColor: tokens.primary,
                color: tokens.primaryText,
              }}
            >
              <DownloadIcon />
              <span>{downloading ? 'Downloading...' : 'Download PDF'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. CONTRIBUTE / ZERO-LOGIN PDF DONATION PAGE
// ============================================================================
function UploadMaterialPage({ onUploadSuccess, onGoLibrary, onNotify, tokens }) {
  const [docType, setDocType] = useState('Notes');
  const [branch, setBranch] = useState('CSE');
  const [semester, setSemester] = useState('4th');
  const [subject, setSubject] = useState('');
  const [year, setYear] = useState('2026');
  const [uploaderName, setUploaderName] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [pdfFile, setPdfFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [captchaVerified, setCaptchaVerified] = useState(false);
  const [cooldownLeft, setCooldownLeft] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitError, setSubmitError] = useState('');
  const [uploadSuccessBanner, setUploadSuccessBanner] = useState(false);

  const fileInputRef = useRef(null);

  useEffect(() => {
    const updateCooldown = () => {
      try {
        const lastTs = Number(localStorage.getItem(COOLDOWN_STORAGE_KEY) || 0);
        if (!lastTs) {
          setCooldownLeft(0);
          return;
        }
        const elapsed = Math.floor((Date.now() - lastTs) / 1000);
        setCooldownLeft(Math.max(0, COOLDOWN_SECONDS - elapsed));
      } catch {
        setCooldownLeft(0);
      }
    };
    updateCooldown();
    const timer = setInterval(updateCooldown, 1000);
    return () => clearInterval(timer);
  }, []);

  const validateAndSetPdf = async (file) => {
    setFileError('');
    setUploadSuccessBanner(false);
    if (!file) return;

    const hasPdfExt = file.name.toLowerCase().endsWith('.pdf');
    const hasPdfMime = file.type === 'application/pdf' || file.type === '';

    if (!hasPdfExt || !hasPdfMime) {
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFileError('Invalid file format. Only genuine .pdf files are accepted.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFileError(`File is too large (${formatBytes(file.size)}). Maximum allowed size is 10 MB.`);
      return;
    }

    if (file.size < 100) {
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFileError('Selected PDF file appears empty or corrupted.');
      return;
    }

    try {
      const headerBuffer = await file.slice(0, 5).arrayBuffer();
      const headerSignature = new TextDecoder().decode(headerBuffer);
      if (headerSignature !== '%PDF-') {
        setPdfFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        setFileError('Security check failed: file does not start with a valid %PDF- header.');
        return;
      }
    } catch {
      setPdfFile(null);
      setFileError('Could not read PDF file. Please select it again.');
      return;
    }

    setPdfFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (isSubmitting) return;
    validateAndSetPdf(e.dataTransfer.files?.[0]);
  };

  const handleRemoveFile = () => {
    setPdfFile(null);
    setFileError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const cleanSubjectPreview = sanitizeText(subject, 120);
  const isFormValid =
    DOC_TYPES.includes(docType) &&
    BRANCHES.includes(branch) &&
    SEMESTERS.includes(semester) &&
    cleanSubjectPreview.length >= 2 &&
    YEARS.includes(year) &&
    pdfFile !== null &&
    !fileError &&
    captchaVerified &&
    cooldownLeft === 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setUploadSuccessBanner(false);

    if (honeypot.trim() !== '') return;
    if (!isFormValid || isSubmitting) return;

    setIsSubmitting(true);
    setUploadProgress(20);

    const progressTimer = setInterval(() => {
      setUploadProgress((prev) => (prev < 85 ? prev + 15 : prev));
    }, 250);

    try {
      const cleanSubject = sanitizeText(subject, 120);
      const cleanUploader = sanitizeText(uploaderName, 60) || 'Anonymous';
      const generatedTitle = `${cleanSubject} (${docType} · ${year})`;
      const uniquePath = `${docType.toLowerCase()}/${Date.now()}_${sanitizeFileName(pdfFile.name)}`;

      const { error: storageError } = await supabase.storage
        .from('study-pdfs')
        .upload(uniquePath, pdfFile, {
          contentType: 'application/pdf',
          cacheControl: '3600',
          upsert: false,
        });

      if (storageError) throw new Error(`Storage upload failed: ${storageError.message}`);

      setUploadProgress(90);

      const { data: publicUrlData } = supabase.storage
        .from('study-pdfs')
        .getPublicUrl(uniquePath);

      const publicUrl = publicUrlData?.publicUrl;
      if (!isSafeStorageUrl(publicUrl)) {
        await supabase.storage.from('study-pdfs').remove([uniquePath]);
        throw new Error('Security validation failed on generated file URL.');
      }

      const { error: dbError } = await supabase.from('materials').insert([
        {
          title: generatedTitle,
          doc_type: docType,
          branch,
          semester,
          subject: cleanSubject,
          year: parseInt(year, 10),
          uploader_name: cleanUploader,
          file_url: publicUrl,
          file_path: uniquePath,
          file_size: formatBytes(pdfFile.size),
          status: 'APPROVED',
        },
      ]);

      if (dbError) {
        await supabase.storage.from('study-pdfs').remove([uniquePath]);
        throw new Error(`Database error: ${dbError.message}`);
      }

      clearInterval(progressTimer);
      setUploadProgress(100);

      try {
        localStorage.setItem(COOLDOWN_STORAGE_KEY, String(Date.now()));
      } catch {
        // Ignore storage restrictions
      }
      setCooldownLeft(COOLDOWN_SECONDS);

      setSubject('');
      setUploaderName('');
      setPdfFile(null);
      setCaptchaVerified(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setUploadSuccessBanner(true);

      if (onNotify) onNotify(`Published "${generatedTitle}" to the live library.`);
      if (onUploadSuccess) onUploadSuccess();
    } catch (err) {
      clearInterval(progressTimer);
      setSubmitError(err?.message || 'Failed to upload PDF. Please check your Supabase connection.');
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setUploadProgress(0), 600);
    }
  };

  const inputStyle = {
    backgroundColor: tokens.bg,
    borderColor: tokens.borderStrong,
    color: tokens.text,
  };

  const previewTitle = `${cleanSubjectPreview || 'Operating Systems'} (${docType} · ${year || '2026'})`;
  const previewAuthor = sanitizeText(uploaderName, 60) || 'Anonymous';

  return (
    <div className="np-view-enter space-y-6">
      <div className="space-y-1 border-b pb-4" style={{ borderColor: tokens.text }}>
        <p className="np-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: tokens.success }}>
          Zero-login community archive
        </p>
        <h1 className="np-serif text-[30px] font-medium leading-tight sm:text-[34px]" style={{ color: tokens.text }}>
          Donate study material (No login needed)
        </h1>
        <p className="text-[14px]" style={{ color: tokens.muted }}>
          Share clean notes, PYQs, or syllabus PDFs without creating an account. Verified files publish directly to the live archive.
        </p>
      </div>

      {uploadSuccessBanner && (
        <div
          className="flex flex-col items-start justify-between gap-3 rounded-[5px] border p-4 sm:flex-row sm:items-center"
          style={{
            backgroundColor: tokens.successWash,
            borderColor: tokens.success,
          }}
        >
          <div>
            <p className="text-[13.5px] font-semibold" style={{ color: tokens.success }}>
              Uploaded &amp; live now
            </p>
            <p className="mt-0.5 text-[12.5px]" style={{ color: tokens.muted }}>
              Your PDF is immediately searchable in the student library.
            </p>
          </div>
          {onGoLibrary && (
            <button
              type="button"
              onClick={onGoLibrary}
              className="shrink-0 rounded-[4px] px-4 py-2 text-[12.5px] font-medium"
              style={{ backgroundColor: tokens.text, color: tokens.bg }}
            >
              View in archive &rarr;
            </button>
          )}
        </div>
      )}

      {submitError && (
        <div
          className="rounded-[5px] border p-4 text-[13px] font-medium"
          style={{
            backgroundColor: tokens.dangerWash,
            borderColor: tokens.danger,
            color: tokens.danger,
          }}
        >
          {submitError}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5 rounded-[5px] border p-5 sm:p-6 lg:col-span-7"
          style={{
            backgroundColor: tokens.sheet,
            borderColor: tokens.border,
          }}
        >
          <div className="hidden" aria-hidden="true">
            <label htmlFor="website_url">Website URL</label>
            <input
              id="website_url"
              name="website_url"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <span className="np-mono block text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
              1. Document type
            </span>
            <div
              className="grid grid-cols-3 rounded-[4px] border p-0.5"
              style={{ borderColor: tokens.borderStrong, backgroundColor: tokens.bg }}
            >
              {DOC_TYPES.map((type) => {
                const active = docType === type;
                return (
                  <label
                    key={type}
                    className={`flex cursor-pointer items-center justify-center rounded-[3px] py-2 text-[13px] font-medium transition-colors ${
                      isSubmitting ? 'pointer-events-none opacity-60' : ''
                    }`}
                    style={{
                      backgroundColor: active ? tokens.sheet : 'transparent',
                      color: active ? tokens.text : tokens.muted,
                      border: active ? `1px solid ${tokens.border}` : '1px solid transparent',
                    }}
                  >
                    <input
                      type="radio"
                      name="docType"
                      value={type}
                      checked={active}
                      disabled={isSubmitting}
                      onChange={() => setDocType(type)}
                      className="sr-only"
                    />
                    <span>{type}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="up-branch" className="np-mono block text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
                2. Branch / stream
              </label>
              <select
                id="up-branch"
                required
                disabled={isSubmitting}
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full rounded-[4px] border px-3 py-2.5 text-[13.5px] focus:outline-none disabled:opacity-60"
                style={inputStyle}
              >
                {BRANCHES.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="up-semester" className="np-mono block text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
                3. Semester
              </label>
              <select
                id="up-semester"
                required
                disabled={isSubmitting}
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full rounded-[4px] border px-3 py-2.5 text-[13.5px] focus:outline-none disabled:opacity-60"
                style={inputStyle}
              >
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>{s} Semester</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="up-subject" className="np-mono block text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
                4. Subject or title
              </label>
              <input
                id="up-subject"
                type="text"
                maxLength={120}
                required
                disabled={isSubmitting}
                placeholder="e.g., Operating Systems Unit 1–5"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-[4px] border px-3 py-2.5 text-[13.5px] focus:outline-none disabled:opacity-60"
                style={inputStyle}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="up-year" className="np-mono block text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
                5. Year
              </label>
              <select
                id="up-year"
                required
                disabled={isSubmitting}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full rounded-[4px] border px-3 py-2.5 text-[13.5px] focus:outline-none disabled:opacity-60"
                style={inputStyle}
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="up-uploader" className="np-mono block text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
              6. Credit name <span className="normal-case opacity-75">(optional — leave blank for Anonymous)</span>
            </label>
            <input
              id="up-uploader"
              type="text"
              maxLength={60}
              disabled={isSubmitting}
              placeholder="e.g., Ananya Verma"
              value={uploaderName}
              onChange={(e) => setUploaderName(e.target.value)}
              className="w-full rounded-[4px] border px-3 py-2.5 text-[13.5px] focus:outline-none disabled:opacity-60"
              style={inputStyle}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="np-mono font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
                7. Attach PDF
              </span>
              <span className="np-mono" style={{ color: tokens.primaryInk }}>
                Max 10 MB &middot; %PDF verified
              </span>
            </div>

            {!pdfFile ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!isSubmitting) setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => !isSubmitting && fileInputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-[5px] border border-dashed px-4 py-7 text-center transition-colors ${
                  isSubmitting ? 'pointer-events-none opacity-60' : ''
                }`}
                style={{
                  borderColor: isDragging ? tokens.primary : tokens.borderStrong,
                  backgroundColor: isDragging ? tokens.primaryWash : tokens.bg,
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={isSubmitting}
                  onChange={(e) => validateAndSetPdf(e.target.files?.[0])}
                  className="hidden"
                />
                <span className="mb-1.5" style={{ color: tokens.muted }}>
                  <UploadIcon />
                </span>
                <span className="text-[13px] font-medium" style={{ color: tokens.text }}>
                  Select or drop a PDF from your device
                </span>
                <span className="mt-0.5 text-[11.5px]" style={{ color: tokens.faint }}>
                  Genuine PDF signature checked before upload
                </span>
              </div>
            ) : (
              <div
                className="flex items-center justify-between gap-3 rounded-[5px] border p-3.5"
                style={{ borderColor: tokens.borderStrong, backgroundColor: tokens.bg }}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="np-mono flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] text-[10.5px] font-semibold text-white"
                    style={{ backgroundColor: tokens.dangerSolid }}
                  >
                    PDF
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium" style={{ color: tokens.text }}>
                      {pdfFile.name}
                    </p>
                    <p className="np-mono np-tnum text-[11px]" style={{ color: tokens.success }}>
                      {formatBytes(pdfFile.size)} &middot; Valid %PDF header
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleRemoveFile}
                  className="shrink-0 rounded-[4px] border px-2.5 py-1 text-[12px] font-medium"
                  style={{
                    borderColor: tokens.danger,
                    color: tokens.danger,
                    backgroundColor: tokens.sheet,
                  }}
                >
                  Remove
                </button>
              </div>
            )}

            {fileError && (
              <p
                className="rounded-[4px] border px-3 py-2 text-[12px] font-medium"
                style={{
                  borderColor: tokens.danger,
                  backgroundColor: tokens.dangerWash,
                  color: tokens.danger,
                }}
              >
                {fileError}
              </p>
            )}
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-[12.5px]" style={{ color: tokens.muted }}>
            <input
              type="checkbox"
              checked={captchaVerified}
              disabled={isSubmitting}
              onChange={() => !isSubmitting && setCaptchaVerified((prev) => !prev)}
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ accentColor: tokens.primary }}
            />
            <span>I confirm this PDF is clear, relevant to the syllabus, and free from spam or ads.</span>
          </label>

          {isSubmitting && (
            <div className="space-y-1.5 rounded-[4px] border p-3" style={{ borderColor: tokens.border, backgroundColor: tokens.bg }}>
              <div className="np-mono np-tnum flex justify-between text-[11.5px]" style={{ color: tokens.primaryInk }}>
                <span>Publishing to archive...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: tokens.stone }}>
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%`, backgroundColor: tokens.primary }}
                />
              </div>
            </div>
          )}

          {cooldownLeft > 0 && (
            <div
              className="rounded-[4px] border px-3.5 py-2.5 text-[12.5px] font-medium"
              style={{
                borderColor: tokens.amber,
                backgroundColor: tokens.amberWash,
                color: tokens.amber,
              }}
            >
              Anti-spam cooldown active. Please wait {cooldownLeft}s before uploading again.
            </div>
          )}

          <button
            type="submit"
            disabled={!isFormValid || isSubmitting}
            className="min-h-[42px] w-full rounded-[4px] px-6 py-2.5 text-[13.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
            style={{
              backgroundColor: tokens.primary,
              color: tokens.primaryText,
            }}
          >
            {isSubmitting ? 'Publishing...' : 'Publish to live archive'}
          </button>
        </form>

        <aside className="space-y-5 lg:col-span-5">
          <div
            className="space-y-3 rounded-[5px] border p-5"
            style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
          >
            <p className="np-mono text-[10.5px] uppercase tracking-wider" style={{ color: tokens.faint }}>
              Live listing preview
            </p>
            <div className="flex items-start justify-between gap-3 border-t pt-3" style={{ borderColor: tokens.border }}>
              <div className="min-w-0 space-y-1">
                <span
                  className="np-mono inline-block text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: getDocTypeInk(docType, tokens) }}
                >
                  {docType}
                </span>
                <h3 className="np-serif truncate text-[18px] font-medium leading-snug" style={{ color: tokens.text }}>
                  {previewTitle}
                </h3>
                <p className="np-mono np-tnum text-[12px]" style={{ color: tokens.muted }}>
                  {branch} &middot; {semester} Sem &middot; {year}
                </p>
                <p className="text-[12px]" style={{ color: tokens.faint }}>
                  Filed by {previewAuthor}
                </p>
              </div>
              <span className="np-mono mt-1 shrink-0 text-[11px]" style={{ color: tokens.faint }}>
                {pdfFile ? formatBytes(pdfFile.size) : 'PDF'}
              </span>
            </div>
          </div>

          <div
            className="space-y-2.5 rounded-[5px] border p-5 text-[13px]"
            style={{
              backgroundColor: tokens.stone,
              borderColor: tokens.border,
              color: tokens.muted,
            }}
          >
            <h3 className="np-serif text-[17px] font-medium" style={{ color: tokens.text }}>
              Quality checklist
            </h3>
            <ul className="space-y-1.5 leading-relaxed">
              <li>&bull; Keep scanned pages upright, bright, and neatly cropped.</li>
              <li>&bull; Write the full subject name instead of abbreviations like &ldquo;OS3&rdquo;.</li>
              <li>&bull; Combine multi-unit notes into a single PDF under 10 MB.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

// ============================================================================
// 5. ADMIN MODERATION DESK (Real Supabase + /api/mock-engine + Inline Controls)
// ============================================================================
function AdminDashboardSection({
  session,
  idleSecondsLeft,
  onForceLogout,
  onMaterialsChanged,
  onNotify,
  tokens,
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState(0);
  const [lockoutLeft, setLockoutLeft] = useState(0);

  const [adminSubTab, setAdminSubTab] = useState('PDFS');
  const [allMaterials, setAllMaterials] = useState([]);
  const [loadingTable, setLoadingTable] = useState(false);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [modError, setModError] = useState('');
  const [previewItem, setPreviewItem] = useState(null);

  const [mockTestsList, setMockTestsList] = useState([]);
  const [loadingMocks, setLoadingMocks] = useState(false);
  const [mockApiError, setMockApiError] = useState('');
  const [mockActionId, setMockActionId] = useState(null);
  const [confirmMockDeleteId, setConfirmMockDeleteId] = useState(null);

  const [mtCode, setMtCode] = useState('SSC CGL');
  const [mtTitle, setMtTitle] = useState('');
  const [mtMode, setMtMode] = useState('CBT');
  const [mtTotalQs, setMtTotalQs] = useState(100);
  const [mtDuration, setMtDuration] = useState(60);
  const [mtPosMarks, setMtPosMarks] = useState(2);
  const [mtNegMarks, setMtNegMarks] = useState(0.5);
  const [mtStatusMsg, setMtStatusMsg] = useState('');
  const [mtStatusType, setMtStatusType] = useState('info');

  const [selectedTestId, setSelectedTestId] = useState('');
  const [qSection, setQSection] = useState('General Awareness');
  const [qText, setQText] = useState('');
  const [qA, setQA] = useState('');
  const [qB, setQB] = useState('');
  const [qC, setQC] = useState('');
  const [qD, setQD] = useState('');
  const [qCorrect, setQCorrect] = useState('A');
  const [qExp, setQExp] = useState('');

  useEffect(() => {
    if (!lockoutUntil) {
      setLockoutLeft(0);
      return undefined;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((lockoutUntil - Date.now()) / 1000));
      setLockoutLeft(rem);
      if (rem === 0) {
        setLockoutUntil(0);
        setFailedAttempts(0);
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [lockoutUntil]);

  const fetchAdminMaterials = useCallback(async () => {
    if (!session) return;
    setLoadingTable(true);
    setModError('');
    try {
      const { data, error } = await supabase
        .from('materials')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) setModError(error.message);
      else if (data) setAllMaterials(data);
    } catch (err) {
      setModError(err?.message || 'Could not load materials.');
    }
    setLoadingTable(false);
  }, [session]);

  const loadAllMockTests = useCallback(async () => {
    setLoadingMocks(true);
    setMockApiError('');
    try {
      const res = await fetch('/api/mock-engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'list-tests' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data?.tests)) {
        setMockTestsList(data.tests);
        if (data.tests.length > 0) {
          setSelectedTestId((prev) => prev || data.tests[0].id);
        }
        setLoadingMocks(false);
        return;
      }
      // Fallback read directly from Supabase table if /api/mock-engine returns non-OK
      const { data: sbTests, error: sbErr } = await supabase
        .from('mock_tests')
        .select('*')
        .order('created_at', { ascending: false });
      if (!sbErr && Array.isArray(sbTests)) {
        setMockTestsList(sbTests);
        if (sbTests.length > 0) {
          setSelectedTestId((prev) => prev || sbTests[0].id);
        }
        setMockApiError(
          `Mock Engine API error (HTTP ${res.status}): ${data?.error || 'Could not reach API — showing Supabase rows.'}`
        );
      } else {
        setMockApiError(
          `Mock Engine API error (HTTP ${res.status}): ${data?.error || sbErr?.message || 'Could not load tests.'}`
        );
      }
    } catch (err) {
      setMockApiError(`Mock Engine API unreachable: ${err?.message || 'Network error'}`);
    } finally {
      setLoadingMocks(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      fetchAdminMaterials();
      loadAllMockTests();
    } else {
      setAllMaterials([]);
      setMockTestsList([]);
      setMockApiError('');
      setConfirmDeleteId(null);
      setConfirmMockDeleteId(null);
      setModError('');
      setPreviewItem(null);
    }
  }, [session, fetchAdminMaterials, loadAllMockTests]);

  useEffect(() => {
    if (session && adminSubTab === 'MOCKS') {
      loadAllMockTests();
    }
  }, [session, adminSubTab, loadAllMockTests]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    if (lockoutLeft > 0) return;

    setAuthError('');
    const trimmedEmail = email.trim().toLowerCase();

    if (ALLOWED_ADMIN_EMAIL && trimmedEmail !== ALLOWED_ADMIN_EMAIL) {
      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);
      if (nextFails >= MAX_LOGIN_ATTEMPTS) {
        setLockoutUntil(Date.now() + LOGIN_LOCKOUT_SEC * 1000);
      }
      setAuthError('Access denied: this email is not on the authorized admin list.');
      return;
    }

    setAuthLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        const nextFails = failedAttempts + 1;
        setFailedAttempts(nextFails);
        if (nextFails >= MAX_LOGIN_ATTEMPTS) {
          setLockoutUntil(Date.now() + LOGIN_LOCKOUT_SEC * 1000);
          setAuthError(`Too many failed attempts. Login locked for ${LOGIN_LOCKOUT_SEC}s.`);
        } else {
          setAuthError(`${error.message} (${MAX_LOGIN_ATTEMPTS - nextFails} attempts remaining)`);
        }
      } else if (
        ALLOWED_ADMIN_EMAIL &&
        data?.user?.email?.toLowerCase() !== ALLOWED_ADMIN_EMAIL
      ) {
        await onForceLogout();
        setAuthError('Unauthorized email detected. Session terminated.');
      } else {
        setFailedAttempts(0);
        setPassword('');
      }
    } catch (err) {
      setAuthError(err?.message || 'Unable to verify credentials.');
    }
    setAuthLoading(false);
  };

  const handleConfirmDelete = async (item) => {
    if (!session) return;
    setModError('');
    setActionLoadingId(item.id);
    try {
      if (item.file_path) {
        await supabase.storage.from('study-pdfs').remove([item.file_path]);
      }
      const { error } = await supabase.from('materials').delete().eq('id', item.id);
      if (error) {
        setModError(`Delete failed: ${error.message}`);
        if (onNotify) onNotify(`Delete failed: ${error.message}`, 'error');
      } else {
        setConfirmDeleteId(null);
        await fetchAdminMaterials();
        if (onMaterialsChanged) onMaterialsChanged();
        if (onNotify) onNotify(`Removed "${item.title}" from archive.`);
      }
    } catch (err) {
      setModError(`Delete failed: ${err?.message || 'Unexpected error'}`);
    }
    setActionLoadingId(null);
  };

  const handleCreateMockTest = async (e) => {
    e.preventDefault();
    setMtStatusMsg('');
    if (!mtTitle.trim()) return;
    try {
      const { data, error } = await supabase
        .from('mock_tests')
        .insert([
          {
            exam_code: sanitizeText(mtCode, 20),
            title: sanitizeText(mtTitle, 120),
            mode: mtMode,
            total_questions: Number(mtTotalQs) || 100,
            duration_minutes: Number(mtDuration) || 60,
            positive_marks: Number(mtPosMarks) || 1,
            negative_marks: Number(mtNegMarks) || 0.25,
            negative_rule_label: `-${mtNegMarks} per wrong`,
            is_active: true,
          },
        ])
        .select()
        .single();

      if (error) {
        setMtStatusType('error');
        setMtStatusMsg(`Error: ${error.message} (Check if mock_tests table exists in Supabase)`);
      } else {
        setMtTitle('');
        setMtStatusType('success');
        setMtStatusMsg(`Created "${data.title}". Add questions below.`);
        await loadAllMockTests();
        setSelectedTestId(data.id);
      }
    } catch (err) {
      setMtStatusType('error');
      setMtStatusMsg(`Error: ${err?.message || 'Could not create mock test.'}`);
    }
  };

  const handleAddMockQuestion = async (e) => {
    e.preventDefault();
    setMtStatusMsg('');
    if (!selectedTestId || !qText.trim() || !qA.trim() || !qB.trim() || !qC.trim() || !qD.trim()) {
      setMtStatusType('error');
      setMtStatusMsg('Select a mock test and complete the question plus all four options.');
      return;
    }

    try {
      const res = await fetch('/api/mock-engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add-question',
          testId: selectedTestId,
          question: {
            section: sanitizeText(qSection, 60) || 'General',
            en: {
              question: sanitizeText(qText, 800),
              options: [
                { id: 'A', text: sanitizeText(qA, 300) },
                { id: 'B', text: sanitizeText(qB, 300) },
                { id: 'C', text: sanitizeText(qC, 300) },
                { id: 'D', text: sanitizeText(qD, 300) },
              ],
              solution: sanitizeText(qExp, 500),
            },
            correctOptionId: qCorrect,
          },
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMtStatusType('error');
        setMtStatusMsg(`Error: ${data?.error || `Failed to add question (HTTP ${res.status}).`}`);
        return;
      }

      setQText('');
      setQA('');
      setQB('');
      setQC('');
      setQD('');
      setQExp('');
      await loadAllMockTests();
      setMtStatusType('success');
      setMtStatusMsg(
        `Question added successfully. Total questions in this test: ${data.totalQuestions ?? 'updated'}`
      );
      if (onNotify) onNotify('Question added to mock test.');
    } catch (err) {
      setMtStatusType('error');
      setMtStatusMsg(`Network error: ${err?.message || 'Could not reach /api/mock-engine'}`);
    }
  };

  const handleToggleMockActive = async (testRow) => {
    setMtStatusMsg('');
    setMockActionId(testRow.id);
    const nextActive = testRow.is_active === false;
    try {
      const { error } = await supabase
        .from('mock_tests')
        .update({ is_active: nextActive })
        .eq('id', testRow.id);
      if (error) {
        setMtStatusType('error');
        setMtStatusMsg(`Could not update visibility: ${error.message}`);
      } else {
        await loadAllMockTests();
        setMtStatusType('success');
        setMtStatusMsg(
          nextActive
            ? `Test "${testRow.title}" is now visible in Mock Tests.`
            : `Test "${testRow.title}" is now hidden from students.`
        );
      }
    } catch (err) {
      setMtStatusType('error');
      setMtStatusMsg(`Update error: ${err?.message || 'Unexpected error'}`);
    } finally {
      setMockActionId(null);
    }
  };

  const handleDeleteMockTest = async (testRow) => {
    setMtStatusMsg('');
    setMockActionId(testRow.id);
    try {
      const { error } = await supabase
        .from('mock_tests')
        .delete()
        .eq('id', testRow.id);
      if (error) {
        setMtStatusType('error');
        setMtStatusMsg(
          `Delete failed: ${error.message} (Tip: use Hide instead if questions are linked in another table.)`
        );
      } else {
        setConfirmMockDeleteId(null);
        if (String(selectedTestId) === String(testRow.id)) {
          setSelectedTestId('');
        }
        await loadAllMockTests();
        setMtStatusType('success');
        setMtStatusMsg(`Deleted mock test "${testRow.title}".`);
        if (onNotify) onNotify(`Deleted mock test "${testRow.title}".`);
      }
    } catch (err) {
      setMtStatusType('error');
      setMtStatusMsg(`Delete error: ${err?.message || 'Unexpected error'}`);
    } finally {
      setMockActionId(null);
    }
  };

  const inputStyle = {
    backgroundColor: tokens.bg,
    borderColor: tokens.borderStrong,
    color: tokens.text,
  };

  if (!session) {
    return (
      <div className="np-view-enter mx-auto max-w-md py-8">
        <div
          className="space-y-5 rounded-[5px] border p-6 sm:p-7"
          style={{
            backgroundColor: tokens.sheet,
            borderColor: tokens.borderStrong,
            boxShadow: tokens.shadow,
          }}
        >
          <div className="space-y-1 border-b pb-4" style={{ borderColor: tokens.border }}>
            <div className="np-mono flex items-center justify-between text-[10px] uppercase tracking-wider">
              <span style={{ color: tokens.danger }}>RAM-only session</span>
              <span style={{ color: tokens.faint }}>Auto-logout active</span>
            </div>
            <h2 className="np-serif text-[26px] font-medium" style={{ color: tokens.text }}>
              Admin sign in
            </h2>
            <p className="text-[12.5px]" style={{ color: tokens.muted }}>
              For security, sessions clear automatically when the tab is refreshed or closed.
            </p>
          </div>

          {authError && (
            <div
              className="rounded-[4px] border p-3 text-[12.5px] font-medium"
              style={{
                borderColor: tokens.danger,
                backgroundColor: tokens.dangerWash,
                color: tokens.danger,
              }}
            >
              {authError}
            </div>
          )}

          {lockoutLeft > 0 && (
            <div
              className="rounded-[4px] border p-3 text-[12.5px] font-medium"
              style={{
                borderColor: tokens.amber,
                backgroundColor: tokens.amberWash,
                color: tokens.amber,
              }}
            >
              Security lockout active. Try again in {lockoutLeft}s.
            </div>
          )}

          <form onSubmit={handleAdminLogin} autoComplete="off" className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="np-mono block text-[10.5px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                Admin email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="off"
                disabled={lockoutLeft > 0}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@notespyq.edu"
                className="w-full rounded-[4px] border px-3 py-2.5 text-[13.5px] focus:outline-none disabled:opacity-50"
                style={inputStyle}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-pass" className="np-mono block text-[10.5px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                Password
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                autoComplete="new-password"
                disabled={lockoutLeft > 0}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-[4px] border px-3 py-2.5 text-[13.5px] focus:outline-none disabled:opacity-50"
                style={inputStyle}
              />
            </div>

            <button
              type="submit"
              disabled={authLoading || lockoutLeft > 0}
              className="min-h-[42px] w-full rounded-[4px] px-4 py-2.5 text-[13.5px] font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: tokens.text, color: tokens.bg }}
            >
              {authLoading ? 'Verifying...' : 'Unlock moderation desk →'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const displayedRows = allMaterials.filter((m) =>
    typeFilter === 'ALL' ? true : m.doc_type === typeFilter
  );
  const notesCount = allMaterials.filter((m) => m.doc_type === 'Notes').length;
  const pyqCount = allMaterials.filter((m) => m.doc_type === 'PYQ').length;
  const syllabusCount = allMaterials.filter((m) => m.doc_type === 'Syllabus').length;

  return (
    <div className="np-view-enter space-y-6">
      <div
        className="space-y-4 rounded-[5px] border p-5"
        style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-4 border-b pb-4"
          style={{ borderColor: tokens.border }}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="np-serif text-[26px] font-medium" style={{ color: tokens.text }}>
                Moderation desk
              </h2>
              <span
                className="np-mono np-tnum rounded-[3px] border px-2 py-0.5 text-[10.5px]"
                style={{
                  borderColor: tokens.borderStrong,
                  backgroundColor: tokens.stone,
                  color: tokens.muted,
                }}
              >
                Auto-lock {formatTimer(idleSecondsLeft)}
              </span>
            </div>
            <p className="mt-0.5 text-[12.5px]" style={{ color: tokens.muted }}>
              RAM-only session active &middot; Refresh or close the tab to lock immediately.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAdminSubTab('PDFS')}
              className="rounded-[4px] border px-3 py-1.5 text-[12.5px] font-medium"
              style={{
                backgroundColor: adminSubTab === 'PDFS' ? tokens.text : tokens.sheet,
                borderColor: adminSubTab === 'PDFS' ? tokens.text : tokens.borderStrong,
                color: adminSubTab === 'PDFS' ? tokens.bg : tokens.text,
              }}
            >
              Moderate PDFs ({allMaterials.length})
            </button>
            <button
              type="button"
              onClick={() => setAdminSubTab('MOCKS')}
              className="rounded-[4px] border px-3 py-1.5 text-[12.5px] font-medium"
              style={{
                backgroundColor: adminSubTab === 'MOCKS' ? tokens.text : tokens.sheet,
                borderColor: adminSubTab === 'MOCKS' ? tokens.text : tokens.borderStrong,
                color: adminSubTab === 'MOCKS' ? tokens.bg : tokens.text,
              }}
            >
              + Mock Tests ({mockTestsList.length})
            </button>
            <button
              type="button"
              onClick={onForceLogout}
              className="rounded-[4px] px-3.5 py-1.5 text-[12.5px] font-medium text-white"
              style={{ backgroundColor: tokens.dangerSolid }}
            >
              Lock &amp; logout
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Total PDFs', value: allMaterials.length },
            { label: 'Notes', value: notesCount },
            { label: 'PYQs', value: pyqCount },
            { label: 'Syllabus / Mocks', value: `${syllabusCount} / ${mockTestsList.length}` },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-[4px] border px-4 py-3"
              style={{ backgroundColor: tokens.bg, borderColor: tokens.border }}
            >
              <div className="np-mono text-[10px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                {stat.label}
              </div>
              <div className="np-serif np-tnum mt-0.5 text-[24px] font-semibold" style={{ color: tokens.text }}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {adminSubTab === 'MOCKS' ? (
        <div className="space-y-5">
          {mockApiError && (
            <div
              className="rounded-[4px] border p-3 text-[12.5px] font-medium"
              style={{
                borderColor: tokens.danger,
                backgroundColor: tokens.dangerWash,
                color: tokens.danger,
              }}
            >
              {mockApiError}
            </div>
          )}

          {mtStatusMsg && (
            <div
              className="rounded-[4px] border p-3 text-[12.5px] font-medium"
              style={{
                borderColor: mtStatusType === 'error' ? tokens.danger : tokens.success,
                backgroundColor: mtStatusType === 'error' ? tokens.dangerWash : tokens.successWash,
                color: mtStatusType === 'error' ? tokens.danger : tokens.success,
              }}
            >
              {mtStatusMsg}
            </div>
          )}

          <div
            className={`rounded-[5px] border p-3 sm:p-5 ${tokens.isDark ? 'bg-[#FFFFFF] text-[#1A1916]' : ''}`}
            style={{
              backgroundColor: tokens.isDark ? undefined : tokens.sheet,
              borderColor: tokens.border,
            }}
          >
            <AdminMockUploader onTestCreated={loadAllMockTests} />
          </div>

          <form
            onSubmit={handleCreateMockTest}
            className="space-y-3 rounded-[5px] border p-5"
            style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
          >
            <h3 className="np-serif text-[20px] font-medium" style={{ color: tokens.text }}>
              1. Create new exam mock test
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={mtCode}
                onChange={(e) => setMtCode(e.target.value)}
                className="rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                style={inputStyle}
              >
                {MOCK_EXAM_CODES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Test title (e.g., SSC CGL Tier-I Full Mock #1)"
                value={mtTitle}
                onChange={(e) => setMtTitle(e.target.value)}
                className="rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none sm:col-span-2"
                style={inputStyle}
              />
              <select
                value={mtMode}
                onChange={(e) => setMtMode(e.target.value)}
                className="rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                style={inputStyle}
              >
                <option value="CBT">CBT</option>
                <option value="OMR">OMR BASED</option>
              </select>
              <input
                type="number"
                value={mtTotalQs}
                onChange={(e) => setMtTotalQs(e.target.value)}
                placeholder="Total Qs"
                className="rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                style={inputStyle}
              />
              <input
                type="number"
                value={mtDuration}
                onChange={(e) => setMtDuration(e.target.value)}
                placeholder="Duration (mins)"
                className="rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                style={inputStyle}
              />
              <input
                type="number"
                step="0.01"
                value={mtPosMarks}
                onChange={(e) => setMtPosMarks(e.target.value)}
                placeholder="+Marks"
                className="rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                style={inputStyle}
              />
              <input
                type="number"
                step="0.01"
                value={mtNegMarks}
                onChange={(e) => setMtNegMarks(e.target.value)}
                placeholder="-Negative"
                className="rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                style={inputStyle}
              />
              <button
                type="submit"
                className="rounded-[4px] px-4 py-2 text-[13px] font-medium"
                style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
              >
                + Save mock test
              </button>
            </div>
          </form>

          <form
            onSubmit={handleAddMockQuestion}
            className="space-y-3 rounded-[5px] border p-5"
            style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
          >
            <h3 className="np-serif text-[20px] font-medium" style={{ color: tokens.text }}>
              2. Add question to mock test
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select
                value={selectedTestId}
                onChange={(e) => setSelectedTestId(e.target.value)}
                className="rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                style={inputStyle}
              >
                <option value="">Select created mock test...</option>
                {mockTestsList.map((t) => (
                  <option key={t.id} value={t.id}>
                    [{t.exam_code || t.exam_name || 'EXAM'}] {t.title} ({t.total_questions ?? 0} Qs)
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={qSection}
                onChange={(e) => setQSection(e.target.value)}
                placeholder="Section (e.g., Polity / Quant / Reasoning)"
                className="rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                style={inputStyle}
              />
              <textarea
                rows={2}
                required
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                placeholder="Enter question text..."
                className="rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none sm:col-span-2"
                style={inputStyle}
              />
              <input
                type="text"
                required
                value={qA}
                onChange={(e) => setQA(e.target.value)}
                placeholder="Option A"
                className="rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                style={inputStyle}
              />
              <input
                type="text"
                required
                value={qB}
                onChange={(e) => setQB(e.target.value)}
                placeholder="Option B"
                className="rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                style={inputStyle}
              />
              <input
                type="text"
                required
                value={qC}
                onChange={(e) => setQC(e.target.value)}
                placeholder="Option C"
                className="rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                style={inputStyle}
              />
              <input
                type="text"
                required
                value={qD}
                onChange={(e) => setQD(e.target.value)}
                placeholder="Option D"
                className="rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                style={inputStyle}
              />
              <select
                value={qCorrect}
                onChange={(e) => setQCorrect(e.target.value)}
                className="rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                style={inputStyle}
              >
                <option value="A">Correct Answer: A</option>
                <option value="B">Correct Answer: B</option>
                <option value="C">Correct Answer: C</option>
                <option value="D">Correct Answer: D</option>
              </select>
              <input
                type="text"
                value={qExp}
                onChange={(e) => setQExp(e.target.value)}
                placeholder="Short explanation (optional)"
                className="rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                style={inputStyle}
              />
            </div>
            <button
              type="submit"
              className="rounded-[4px] px-5 py-2 text-[13px] font-medium"
              style={{ backgroundColor: tokens.text, color: tokens.bg }}
            >
              + Add question to test
            </button>
          </form>

          {/* Manage Published Mock Tests (Hide / Show / Delete duplicate tests) */}
          <div
            className="space-y-3 rounded-[5px] border p-5"
            style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="np-serif text-[20px] font-medium" style={{ color: tokens.text }}>
                3. Manage published mock tests
              </h3>
              <button
                type="button"
                onClick={loadAllMockTests}
                disabled={loadingMocks}
                className="rounded-[4px] border px-3 py-1 text-[12px] font-medium disabled:opacity-60"
                style={{ borderColor: tokens.borderStrong, color: tokens.text, backgroundColor: tokens.bg }}
              >
                {loadingMocks ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>

            <div className="overflow-x-auto rounded-[4px] border" style={{ borderColor: tokens.border }}>
              <table className="w-full min-w-[660px] border-collapse text-left text-[13px]">
                <thead>
                  <tr
                    className="np-mono border-b text-[10px] uppercase tracking-wider"
                    style={{
                      borderColor: tokens.border,
                      backgroundColor: tokens.stone,
                      color: tokens.faint,
                    }}
                  >
                    <th className="px-3.5 py-2.5">Title &amp; Exam</th>
                    <th className="px-3 py-2.5">Mode</th>
                    <th className="px-3 py-2.5">Questions</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3.5 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {mockTestsList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-[13px]" style={{ color: tokens.faint }}>
                        No mock tests returned yet.
                      </td>
                    </tr>
                  ) : (
                    mockTestsList.map((t) => {
                      const busy = mockActionId === t.id;
                      const confirming = confirmMockDeleteId === t.id;
                      const isVisible = t.is_active !== false;
                      return (
                        <tr key={t.id} className="border-t" style={{ borderColor: tokens.border }}>
                          <td className="px-3.5 py-3">
                            <p className="font-medium" style={{ color: tokens.text }}>{t.title}</p>
                            <p className="np-mono text-[11px]" style={{ color: tokens.faint }}>
                              {t.exam_code || t.exam_name || 'EXAM'} &middot; {t.duration_minutes || 60} mins
                            </p>
                          </td>
                          <td className="np-mono px-3 py-3 text-[11.5px]" style={{ color: tokens.muted }}>
                            {t.mode || 'CBT'}
                          </td>
                          <td className="np-mono np-tnum px-3 py-3 text-[12px]" style={{ color: tokens.text }}>
                            {t.total_questions ?? 0} Qs
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className="np-mono text-[10.5px] font-semibold uppercase"
                              style={{ color: isVisible ? tokens.success : tokens.faint }}
                            >
                              {isVisible ? 'Live' : 'Hidden'}
                            </span>
                          </td>
                          <td className="px-3.5 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleToggleMockActive(t)}
                                className="rounded-[3px] border px-2.5 py-1 text-[11.5px] font-medium disabled:opacity-50"
                                style={{ borderColor: tokens.borderStrong, color: tokens.text, backgroundColor: tokens.bg }}
                              >
                                {isVisible ? 'Hide' : 'Show'}
                              </button>
                              {confirming ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => handleDeleteMockTest(t)}
                                    className="rounded-[3px] px-2.5 py-1 text-[11.5px] font-medium text-white disabled:opacity-50"
                                    style={{ backgroundColor: tokens.dangerSolid }}
                                  >
                                    {busy ? 'Deleting...' : 'Confirm'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => setConfirmMockDeleteId(null)}
                                    className="rounded-[3px] border px-2 py-1 text-[11.5px]"
                                    style={{ borderColor: tokens.border, color: tokens.muted }}
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => setConfirmMockDeleteId(t.id)}
                                  className="rounded-[3px] border px-2.5 py-1 text-[11.5px] font-medium disabled:opacity-50"
                                  style={{ borderColor: tokens.danger, color: tokens.danger }}
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="space-y-4 rounded-[5px] border p-5"
          style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
        >
          <div className="flex flex-wrap gap-1.5">
            {['ALL', ...DOC_TYPES].map((t) => {
              const active = typeFilter === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className="rounded-[4px] border px-3 py-1 text-[12px] font-medium"
                  style={{
                    backgroundColor: active ? tokens.text : tokens.bg,
                    borderColor: active ? tokens.text : tokens.borderStrong,
                    color: active ? tokens.bg : tokens.muted,
                  }}
                >
                  {t === 'ALL' ? `All (${allMaterials.length})` : t}
                </button>
              );
            })}
          </div>

          {modError && (
            <div
              className="rounded-[4px] border p-3 text-[12.5px] font-medium"
              style={{
                borderColor: tokens.danger,
                backgroundColor: tokens.dangerWash,
                color: tokens.danger,
              }}
            >
              {modError}
            </div>
          )}

          <div className="overflow-x-auto rounded-[4px] border" style={{ borderColor: tokens.border }}>
            <table className="w-full min-w-[700px] border-collapse text-left text-[13px]">
              <thead>
                <tr
                  className="np-mono border-b text-[10px] uppercase tracking-wider"
                  style={{
                    borderColor: tokens.border,
                    backgroundColor: tokens.stone,
                    color: tokens.faint,
                  }}
                >
                  <th className="px-4 py-2.5">Title &amp; uploader</th>
                  <th className="px-3 py-2.5">Type</th>
                  <th className="px-3 py-2.5">Branch</th>
                  <th className="px-3 py-2.5">Sem</th>
                  <th className="px-3 py-2.5">Year</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loadingTable ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[13px]" style={{ color: tokens.faint }}>
                      Loading live archive...
                    </td>
                  </tr>
                ) : displayedRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[13px]" style={{ color: tokens.faint }}>
                      No uploads found in this filter.
                    </td>
                  </tr>
                ) : (
                  displayedRows.map((row) => {
                    const busy = actionLoadingId === row.id;
                    const confirming = confirmDeleteId === row.id;
                    return (
                      <tr key={row.id} className="border-t" style={{ borderColor: tokens.border }}>
                        <td className="px-4 py-3">
                          <p className="font-medium" style={{ color: tokens.text }}>{row.title}</p>
                          <p className="text-[11.5px]" style={{ color: tokens.faint }}>
                            By {row.uploader_name || 'Anonymous'} &middot; {row.file_size || 'PDF'}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className="np-mono text-[10.5px] font-semibold uppercase"
                            style={{ color: getDocTypeInk(row.doc_type, tokens) }}
                          >
                            {row.doc_type}
                          </span>
                        </td>
                        <td className="px-3 py-3" style={{ color: tokens.muted }}>{row.branch}</td>
                        <td className="px-3 py-3" style={{ color: tokens.muted }}>{row.semester}</td>
                        <td className="np-mono np-tnum px-3 py-3" style={{ color: tokens.muted }}>{row.year}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewItem(row)}
                              className="rounded-[3px] border px-2.5 py-1 text-[11.5px] font-medium"
                              style={{
                                borderColor: tokens.borderStrong,
                                backgroundColor: tokens.bg,
                                color: tokens.text,
                              }}
                            >
                              Preview
                            </button>
                            {confirming ? (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleConfirmDelete(row)}
                                  className="rounded-[3px] px-2.5 py-1 text-[11.5px] font-medium text-white disabled:opacity-50"
                                  style={{ backgroundColor: tokens.dangerSolid }}
                                >
                                  {busy ? 'Deleting...' : 'Confirm'}
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="rounded-[3px] border px-2 py-1 text-[11.5px]"
                                  style={{ borderColor: tokens.border, color: tokens.muted }}
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setConfirmDeleteId(row.id)}
                                className="rounded-[3px] border px-2.5 py-1 text-[11.5px] font-medium disabled:opacity-50"
                                style={{ borderColor: tokens.danger, color: tokens.danger }}
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <PdfPreviewModal
        item={previewItem}
        isSaved={false}
        onClose={() => setPreviewItem(null)}
        onNotify={onNotify}
        tokens={tokens}
      />
    </div>
  );
}

// ============================================================================
// 6. MAIN APPLICATION SHELL (Calm Archival Stationery UI)
// ============================================================================
export default function NotesPYQ() {
  const initialDocParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('doc')
      : null;

  const [inkColor, setInkColor] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_INK_STORAGE_KEY);
      return saved && INK_PRESETS[saved] ? saved : 'burgundy';
    } catch {
      return 'burgundy';
    }
  });

  const [themeMode, setThemeMode] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_MODE_STORAGE_KEY);
      return saved === 'dark' || saved === 'light' ? saved : 'light';
    } catch {
      return 'light';
    }
  });

  const tokens = useMemo(() => getThemeTokens(inkColor, themeMode), [inkColor, themeMode]);

  useEffect(() => {
    if (typeof document !== 'undefined' && !document.getElementById(FONT_LINK_ID)) {
      const link = document.createElement('link');
      link.id = FONT_LINK_ID;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,500&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_INK_STORAGE_KEY, inkColor);
    } catch {
      // Ignore storage errors
    }
  }, [inkColor]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_MODE_STORAGE_KEY, themeMode);
    } catch {
      // Ignore storage errors
    }
  }, [themeMode]);

  // Expose full Stationery theme variables on :root & broadcast live event for child modules
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.style.setProperty('--np-mode', tokens.mode);
    root.style.setProperty('--np-bg', tokens.bg);
    root.style.setProperty('--np-sheet', tokens.sheet);
    root.style.setProperty('--np-surface', tokens.sheet);
    root.style.setProperty('--np-stone', tokens.stone);
    root.style.setProperty('--np-surface-subtle', tokens.stone);
    root.style.setProperty('--np-border', tokens.border);
    root.style.setProperty('--np-border-strong', tokens.borderStrong);
    root.style.setProperty('--np-text', tokens.text);
    root.style.setProperty('--np-muted', tokens.muted);
    root.style.setProperty('--np-faint', tokens.faint);
    root.style.setProperty('--np-subtle-text', tokens.faint);
    root.style.setProperty('--np-primary', tokens.primary);
    root.style.setProperty('--np-primary-hover', tokens.primaryHover);
    root.style.setProperty('--np-primary-text', tokens.primaryText);
    root.style.setProperty('--np-primary-ink', tokens.primaryInk);
    root.style.setProperty('--np-accent', tokens.primaryInk);
    root.style.setProperty('--np-primary-wash', tokens.primaryWash);
    root.style.setProperty('--np-input-bg', tokens.inputBg);
    root.style.setProperty('--np-nav-bg', tokens.navBg);
    root.style.setProperty('--np-shadow', tokens.shadow);
    root.setAttribute('data-theme', tokens.mode);

    try {
      window.dispatchEvent(new Event('notespyq-theme-change'));
    } catch {
      // Ignore custom event errors
    }
  }, [tokens]);

  const [activeTab, setActiveTab] = useState('Home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showSharedBanner, setShowSharedBanner] = useState(Boolean(initialDocParam));

  const [materials, setMaterials] = useState([]);
  const [loadingMaterials, setLoadingMaterials] = useState(true);
  const [fetchError, setFetchError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState('ALL');
  const [branchFilter, setBranchFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  const [savedIds, setSavedIds] = useState(() => readSavedDocIds());
  const [selectedPdf, setSelectedPdf] = useState(null);
  const [shareItem, setShareItem] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [toast, setToast] = useState(null);

  const [adminSession, setAdminSession] = useState(null);
  const [idleSecondsLeft, setIdleSecondsLeft] = useState(ADMIN_IDLE_TIMEOUT_SEC);

  const toastTimerRef = useRef(null);

  const notify = useCallback((message, tone = 'info') => {
    setToast({ message, tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_DOCS_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage errors
    }
  }, [savedIds]);

  const toggleSaveDoc = useCallback(
    (item) => {
      const idStr = String(item.id);
      setSavedIds((prev) => {
        const exists = prev.includes(idStr);
        const next = exists ? prev.filter((id) => id !== idStr) : [idStr, ...prev];
        notify(exists ? 'Removed from saved desk.' : 'Saved for quick revision.');
        return next;
      });
    },
    [notify]
  );

  const handleCardDownload = async (item) => {
    if (downloadingId === item.id) return;
    setDownloadingId(item.id);
    try {
      await forceDownloadPdf(item.file_url, item.title, item.doc_type, item.year, notify);
    } finally {
      setDownloadingId(null);
    }
  };

  const forceLogoutAdmin = useCallback(async () => {
    purgeStoredAuthTokens();
    setAdminSession(null);
    setIdleSecondsLeft(ADMIN_IDLE_TIMEOUT_SEC);
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // Ignore signOut network errors
    }
  }, []);

  const fetchLiveMaterials = useCallback(async () => {
    setLoadingMaterials(true);
    setFetchError('');
    try {
      const { data, error } = await supabase
        .from('materials')
        .select('*')
        .eq('status', 'APPROVED')
        .order('created_at', { ascending: false });

      if (error) {
        setFetchError(error.message);
      } else {
        const list = (data || []).filter((item) => isSafeStorageUrl(item.file_url));
        setMaterials(list);

        if (initialDocParam) {
          const matched = list.find((m) => String(m.id) === String(initialDocParam));
          if (matched) setSelectedPdf(matched);
        }
      }
    } catch (err) {
      setFetchError(err?.message || 'Unable to connect to Supabase.');
    }
    setLoadingMaterials(false);
  }, [initialDocParam]);

  useEffect(() => {
    purgeStoredAuthTokens();
    supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    setAdminSession(null);

    fetchLiveMaterials();

    const { data: authData } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        const userEmail = (session.user?.email || '').toLowerCase();
        if (ALLOWED_ADMIN_EMAIL && userEmail !== ALLOWED_ADMIN_EMAIL) {
          forceLogoutAdmin();
          return;
        }
        setAdminSession(session);
        setIdleSecondsLeft(ADMIN_IDLE_TIMEOUT_SEC);
      } else if (event === 'SIGNED_OUT') {
        purgeStoredAuthTokens();
        setAdminSession(null);
      }
    });

    const handlePageExit = () => {
      purgeStoredAuthTokens();
      supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    };

    window.addEventListener('beforeunload', handlePageExit);
    window.addEventListener('pagehide', handlePageExit);

    return () => {
      authData?.subscription?.unsubscribe();
      window.removeEventListener('beforeunload', handlePageExit);
      window.removeEventListener('pagehide', handlePageExit);
    };
  }, [fetchLiveMaterials, forceLogoutAdmin]);

  useEffect(() => {
    if (!adminSession) return undefined;

    const resetIdleTimer = () => setIdleSecondsLeft(ADMIN_IDLE_TIMEOUT_SEC);
    const activityEvents = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    activityEvents.forEach((evt) =>
      window.addEventListener(evt, resetIdleTimer, { passive: true })
    );

    const interval = setInterval(() => {
      setIdleSecondsLeft((prev) => {
        if (prev <= 1) {
          forceLogoutAdmin();
          return ADMIN_IDLE_TIMEOUT_SEC;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      activityEvents.forEach((evt) => window.removeEventListener(evt, resetIdleTimer));
      clearInterval(interval);
    };
  }, [adminSession, forceLogoutAdmin]);

  const availableSubjects = useMemo(() => {
    const set = new Set(materials.map((m) => m.subject).filter(Boolean));
    return Array.from(set).sort();
  }, [materials]);

  const stats = useMemo(() => {
    let notes = 0;
    let pyqs = 0;
    let syllabus = 0;
    materials.forEach((m) => {
      if (m.doc_type === 'Notes') notes += 1;
      else if (m.doc_type === 'PYQ') pyqs += 1;
      else if (m.doc_type === 'Syllabus') syllabus += 1;
    });
    return { total: materials.length, notes, pyqs, syllabus };
  }, [materials]);

  const savedCount = useMemo(
    () => savedIds.filter((id) => materials.some((m) => String(m.id) === String(id))).length,
    [savedIds, materials]
  );

  const filteredMaterials = useMemo(() => {
    return materials.filter((item) => {
      if (docTypeFilter !== 'ALL' && item.doc_type !== docTypeFilter) return false;
      if (branchFilter && item.branch !== branchFilter) return false;
      if (semesterFilter && item.semester !== semesterFilter) return false;
      if (subjectFilter && item.subject !== subjectFilter) return false;
      if (yearFilter && String(item.year) !== yearFilter) return false;
      if (bookmarkedOnly && !savedIds.includes(String(item.id))) return false;

      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const hay = `${item.title} ${item.doc_type} ${item.subject} ${item.branch} ${item.semester} ${item.year} ${item.uploader_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    materials,
    docTypeFilter,
    branchFilter,
    semesterFilter,
    subjectFilter,
    yearFilter,
    bookmarkedOnly,
    savedIds,
    searchQuery,
  ]);

  const hasActiveFilters = Boolean(
    searchQuery ||
      docTypeFilter !== 'ALL' ||
      branchFilter ||
      semesterFilter ||
      subjectFilter ||
      yearFilter ||
      bookmarkedOnly
  );

  const resetFilters = () => {
    setSearchQuery('');
    setDocTypeFilter('ALL');
    setBranchFilter('');
    setSemesterFilter('');
    setSubjectFilter('');
    setYearFilter('');
    setBookmarkedOnly(false);
  };

  const navigateTab = (tab, opts = {}) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    if (opts.docType) setDocTypeFilter(opts.docType);
    if (typeof opts.bookmarkedOnly === 'boolean') setBookmarkedOnly(opts.bookmarkedOnly);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openSavedDesk = () => {
    setActiveTab('Library');
    setDocTypeFilter('ALL');
    setBranchFilter('');
    setSemesterFilter('');
    setSubjectFilter('');
    setYearFilter('');
    setBookmarkedOnly(true);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const NAV_ITEMS = [
    { id: 'Home', label: 'Home' },
    { id: 'Library', label: 'Library' },
    { id: 'Mocks', label: 'Mock Tests' },
    { id: 'OMR', label: 'OMR Desk' },
    { id: 'Upload', label: 'Contribute' },
  ];

  const selectStyle = {
    backgroundColor: tokens.inputBg,
    borderColor: tokens.borderStrong,
    color: tokens.text,
  };

  const renderArchiveRow = (item) => {
    const isSaved = savedIds.includes(String(item.id));
    const isDownloading = downloadingId === item.id;
    const typeColor = getDocTypeInk(item.doc_type, tokens);

    return (
      <article
        key={item.id}
        className="flex flex-col justify-between gap-3 rounded-[5px] border p-4 transition-colors sm:flex-row sm:items-center"
        style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="np-mono np-tnum flex flex-wrap items-center gap-1.5 text-[10.5px]">
            <span className="font-semibold uppercase tracking-wider" style={{ color: typeColor }}>
              {item.doc_type}
            </span>
            <span style={{ color: tokens.borderStrong }}>&middot;</span>
            <span style={{ color: tokens.faint }}>
              {item.branch} &middot; {item.semester} Sem &middot; {item.year}
            </span>
            {item.created_at && (
              <>
                <span style={{ color: tokens.borderStrong }}>&middot;</span>
                <span style={{ color: tokens.faint }}>{formatShortDate(item.created_at)}</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSelectedPdf(item)}
            className="block max-w-full text-left"
          >
            <h3
              className="np-serif truncate text-[19px] font-medium leading-snug hover:underline"
              style={{ color: tokens.text }}
            >
              {item.title}
            </h3>
          </button>

          <p className="text-[12px]" style={{ color: tokens.faint }}>
            {item.subject} &middot; Filed by {item.uploader_name || 'Anonymous'} &middot;{' '}
            <span className="np-mono np-tnum">{item.file_size || 'PDF'}</span>
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:justify-end">
          <button
            type="button"
            onClick={() => setSelectedPdf(item)}
            className="rounded-[4px] border px-3 py-1.5 text-[12px] font-medium transition-colors"
            style={{
              backgroundColor: tokens.bg,
              borderColor: tokens.borderStrong,
              color: tokens.text,
            }}
          >
            Preview
          </button>
          <button
            type="button"
            disabled={isDownloading}
            onClick={() => handleCardDownload(item)}
            className="inline-flex items-center gap-1 rounded-[4px] px-3 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-90 disabled:opacity-60"
            style={{
              backgroundColor: tokens.primary,
              color: tokens.primaryText,
            }}
          >
            <DownloadIcon />
            <span>{isDownloading ? 'Saving...' : 'PDF'}</span>
          </button>
          <button
            type="button"
            onClick={() => toggleSaveDoc(item)}
            aria-label={isSaved ? 'Remove bookmark' : 'Save bookmark'}
            title={isSaved ? 'Remove from saved desk' : 'Save for revision'}
            className="flex h-[32px] w-[32px] items-center justify-center rounded-[4px] border transition-colors"
            style={{
              borderColor: isSaved ? tokens.primary : tokens.borderStrong,
              backgroundColor: isSaved ? tokens.primaryWash : tokens.sheet,
              color: isSaved ? tokens.primaryInk : tokens.muted,
            }}
          >
            <BookmarkIcon filled={isSaved} />
          </button>
          <button
            type="button"
            onClick={() => setShareItem(item)}
            className="rounded-[4px] border px-2.5 py-1.5 text-[12px] font-medium"
            style={{
              borderColor: tokens.border,
              backgroundColor: tokens.sheet,
              color: tokens.muted,
            }}
          >
            Share
          </button>
        </div>
      </article>
    );
  };

  return (
    <div
      className="np-stationery-scope min-h-screen antialiased transition-colors duration-200"
      style={{
        backgroundColor: tokens.bg,
        color: tokens.text,
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
      }}
    >
      <style>{`
        .np-serif { font-family: 'Newsreader', Georgia, 'Times New Roman', serif; }
        .np-mono { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }
        .np-tnum { font-variant-numeric: tabular-nums; }
        .np-view-enter { animation: npFadeIn 0.2s ease-out; }
        @keyframes npFadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .np-stationery-scope input::placeholder,
        .np-stationery-scope textarea::placeholder {
          color: var(--np-faint, #7E7970);
          opacity: 1;
        }
        .np-stationery-scope option {
          color: #1A1916;
          background-color: #FFFFFF;
        }
      `}</style>

      {/* Top Archival Navigation Bar */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          backgroundColor: tokens.navBg,
          borderColor: tokens.border,
        }}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => navigateTab('Home')}
            className="flex shrink-0 items-center gap-2.5 text-left"
          >
            <span
              className="flex h-7 w-7 items-center justify-center rounded-[4px]"
              style={{ backgroundColor: tokens.text, color: tokens.bg }}
            >
              <NotebookMark />
            </span>
            <span className="np-serif text-[22px] font-semibold tracking-tight leading-none" style={{ color: tokens.text }}>
              Notes<em className="italic" style={{ color: tokens.danger }}>PYQ</em>
            </span>
            <span
              className="np-mono hidden text-[10px] tracking-[0.14em] uppercase xl:inline"
              style={{ color: tokens.faint }}
            >
              STUDENT ARCHIVE
            </span>
          </button>

          {/* Center Tabs */}
          <nav className="hidden h-full items-center gap-5 lg:flex">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className="relative flex h-full items-center text-[13.5px] font-medium transition-colors"
                  style={{ color: active ? tokens.text : tokens.muted }}
                >
                  <span>{item.label}</span>
                  {active && (
                    <span
                      className="absolute inset-x-0 bottom-0 h-[2px]"
                      style={{ backgroundColor: tokens.primary }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openSavedDesk}
              className="hidden items-center gap-1.5 rounded-[4px] border px-2.5 py-1.5 text-[12px] font-medium transition-colors sm:inline-flex"
              style={{
                borderColor: bookmarkedOnly && activeTab === 'Library' ? tokens.primary : tokens.border,
                backgroundColor: bookmarkedOnly && activeTab === 'Library' ? tokens.primaryWash : tokens.sheet,
                color: bookmarkedOnly && activeTab === 'Library' ? tokens.primaryInk : tokens.muted,
              }}
            >
              <BookmarkIcon filled={savedCount > 0} />
              <span className="np-tnum">Saved ({savedCount})</span>
            </button>

            <StationeryThemeMenu
              inkColor={inkColor}
              themeMode={themeMode}
              onChangeInk={setInkColor}
              onToggleMode={() => setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              tokens={tokens}
            />

            <button
              type="button"
              onClick={() => navigateTab('Admin')}
              className="hidden items-center gap-1.5 px-2 py-1.5 text-[13px] font-medium transition-colors sm:inline-flex"
              style={{ color: activeTab === 'Admin' ? tokens.primaryInk : tokens.muted }}
            >
              {adminSession && (
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tokens.success }} />
              )}
              <span>Admin</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTab('Upload')}
              className="hidden rounded-[4px] px-3.5 py-1.5 text-[13px] font-medium transition-opacity hover:opacity-90 sm:inline-flex"
              style={{
                backgroundColor: tokens.primary,
                color: tokens.primaryText,
              }}
            >
              Upload PDF
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="flex h-8 w-8 items-center justify-center rounded-[4px] border lg:hidden"
              style={{
                borderColor: tokens.border,
                backgroundColor: tokens.sheet,
                color: tokens.text,
              }}
            >
              <MenuIcon />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside
            className="absolute inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col justify-between border-l p-5"
            style={{
              backgroundColor: tokens.sheet,
              borderColor: tokens.borderStrong,
              boxShadow: tokens.shadow,
            }}
          >
            <div>
              <div
                className="mb-5 flex items-center justify-between border-b pb-3.5"
                style={{ borderColor: tokens.border }}
              >
                <span className="np-serif text-[21px] font-semibold" style={{ color: tokens.text }}>
                  Notes<em className="italic" style={{ color: tokens.danger }}>PYQ</em>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="flex h-8 w-8 items-center justify-center rounded-[4px] border"
                  style={{ borderColor: tokens.border, color: tokens.muted }}
                >
                  <CloseIcon />
                </button>
              </div>

              <div className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTab(item.id)}
                      className="flex w-full items-center justify-between rounded-[4px] px-3 py-2.5 text-left text-[14px] font-medium"
                      style={{
                        backgroundColor: active ? tokens.stone : 'transparent',
                        color: active ? tokens.text : tokens.muted,
                      }}
                    >
                      <span>{item.label}</span>
                      {active && (
                        <span className="np-mono text-[10px] uppercase" style={{ color: tokens.primaryInk }}>
                          Open
                        </span>
                      )}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={openSavedDesk}
                  className="flex w-full items-center justify-between rounded-[4px] px-3 py-2.5 text-left text-[14px] font-medium"
                  style={{ color: tokens.muted }}
                >
                  <span>Saved desk</span>
                  <span className="np-mono np-tnum text-[11px]" style={{ color: tokens.faint }}>
                    {savedCount}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateTab('Admin')}
                  className="flex w-full items-center justify-between rounded-[4px] px-3 py-2.5 text-left text-[14px] font-medium"
                  style={{
                    backgroundColor: activeTab === 'Admin' ? tokens.stone : 'transparent',
                    color: activeTab === 'Admin' ? tokens.text : tokens.muted,
                  }}
                >
                  <span>Admin desk</span>
                  {adminSession && (
                    <span className="np-mono text-[10px] uppercase" style={{ color: tokens.success }}>
                      Live
                    </span>
                  )}
                </button>
              </div>

              <div className="mt-6 border-t pt-4" style={{ borderColor: tokens.border }}>
                <p className="np-mono mb-2.5 text-[10px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                  Ink accent
                </p>
                <div className="flex flex-wrap gap-2">
                  {INK_KEYS.map((key) => {
                    const p = INK_PRESETS[key];
                    const active = inkColor === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setInkColor(key)}
                        title={p.label}
                        className="flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1.5 text-[12px] font-medium"
                        style={{
                          borderColor: active ? tokens.primary : tokens.border,
                          backgroundColor: active ? tokens.primaryWash : tokens.bg,
                          color: tokens.text,
                        }}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: tokens.isDark ? p.darkPrimary : p.lightPrimary }}
                        />
                        <span>{p.label.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigateTab('Upload')}
              className="min-h-[42px] w-full rounded-[4px] px-4 py-2 text-[13.5px] font-medium"
              style={{
                backgroundColor: tokens.primary,
                color: tokens.primaryText,
              }}
            >
              Upload PDF
            </button>
          </aside>
        </div>
      )}

      {/* Main Content Container */}
      <main className="mx-auto max-w-6xl space-y-8 px-4 py-7 sm:px-6 sm:py-9">
        {showSharedBanner && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowSharedBanner(false)}
              aria-label="Close shared banner"
              className="absolute right-3 top-3 rounded-[3px] border px-2 py-0.5 text-[11px] font-medium"
              style={{
                backgroundColor: tokens.sheet,
                borderColor: tokens.borderStrong,
                color: tokens.muted,
              }}
            >
              Dismiss
            </button>
            <PromoBannerCard compact tokens={tokens} />
          </div>
        )}

        {activeTab === 'Home' ? (
          <div className="np-view-enter space-y-9">
            {/* Editorial Hero */}
            <section
              className="grid grid-cols-1 gap-8 border-b pb-9 lg:grid-cols-12"
              style={{ borderColor: tokens.border }}
            >
              <div className="space-y-5 lg:col-span-8">
                <p className="np-mono text-[11px] uppercase tracking-[0.14em]" style={{ color: tokens.faint }}>
                  {formatTodayDateline()} &middot; Free Open Archive
                </p>

                <h1
                  className="np-serif text-[36px] font-medium leading-[1.12] tracking-tight sm:text-[46px]"
                  style={{ color: tokens.text }}
                >
                  A calm, student-maintained archive for notes, PYQs &amp; mock exams.
                </h1>

                <p className="max-w-2xl text-[15px] leading-relaxed" style={{ color: tokens.muted }}>
                  Download verified branch- and semester-wise PDFs, practise bilingual CBT mock tests with printable scorecards, or fill virtual OMR sheets without creating an account.
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    navigateTab('Library');
                  }}
                  className="flex max-w-xl items-center gap-2 rounded-[5px] border p-1.5"
                  style={{ backgroundColor: tokens.sheet, borderColor: tokens.borderStrong }}
                >
                  <span className="pl-2" style={{ color: tokens.faint }}>
                    <SearchIcon />
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search subject, branch, exam, or year..."
                    className="min-w-0 flex-1 bg-transparent py-1.5 text-[14px] focus:outline-none"
                    style={{ color: tokens.text }}
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-[4px] px-4 py-2 text-[13px] font-medium"
                    style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
                  >
                    Search
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => navigateTab('Library', { docType: 'ALL', bookmarkedOnly: false })}
                    className="rounded-[4px] border px-4 py-2 text-[13px] font-medium"
                    style={{
                      backgroundColor: tokens.text,
                      borderColor: tokens.text,
                      color: tokens.bg,
                    }}
                  >
                    Browse library
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTab('Mocks')}
                    className="rounded-[4px] border px-4 py-2 text-[13px] font-medium"
                    style={{
                      backgroundColor: tokens.sheet,
                      borderColor: tokens.borderStrong,
                      color: tokens.text,
                    }}
                  >
                    Open mock tests
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTab('OMR')}
                    className="rounded-[4px] border px-4 py-2 text-[13px] font-medium"
                    style={{
                      backgroundColor: tokens.sheet,
                      borderColor: tokens.borderStrong,
                      color: tokens.text,
                    }}
                  >
                    OMR desk
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTab('Upload')}
                    className="rounded-[4px] border px-3.5 py-2 text-[13px] font-medium"
                    style={{
                      backgroundColor: tokens.primaryWash,
                      borderColor: tokens.primary,
                      color: tokens.primaryInk,
                    }}
                  >
                    + Donate PDF
                  </button>
                </div>
              </div>

              {/* Right Quick Desk Panel */}
              <aside className="space-y-4 lg:col-span-4">
                <div
                  className="rounded-[5px] border p-4 sm:p-5"
                  style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
                >
                  <div className="mb-3 flex items-center justify-between border-b pb-2.5" style={{ borderColor: tokens.border }}>
                    <span className="np-mono text-[10.5px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                      Exam desk directory
                    </span>
                    <span className="np-mono text-[10.5px]" style={{ color: tokens.success }}>
                      Free access
                    </span>
                  </div>
                  <div className="divide-y" style={{ borderColor: tokens.border }}>
                    {EXAM_SHORTCUTS.map((row) => (
                      <button
                        key={row.name}
                        type="button"
                        onClick={() =>
                          navigateTab(row.tab, row.docType ? { docType: row.docType } : {})
                        }
                        className="flex w-full items-center justify-between py-2.5 text-left transition-opacity hover:opacity-75"
                      >
                        <span className="text-[13.5px] font-medium" style={{ color: tokens.text }}>
                          {row.name}
                        </span>
                        <span
                          className="np-mono text-[10.5px]"
                          style={{
                            color:
                              row.tone === 'danger'
                                ? tokens.danger
                                : row.tone === 'success'
                                ? tokens.success
                                : row.tone === 'primary'
                                ? tokens.primaryInk
                                : tokens.faint,
                          }}
                        >
                          {row.status} &rarr;
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Counts */}
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { label: 'Total PDFs', val: loadingMaterials ? '—' : stats.total },
                    { label: 'Notes', val: loadingMaterials ? '—' : stats.notes },
                    { label: 'PYQ Papers', val: loadingMaterials ? '—' : stats.pyqs },
                    { label: 'Saved on desk', val: savedCount },
                  ].map((tile) => (
                    <div
                      key={tile.label}
                      className="rounded-[5px] border px-3.5 py-2.5"
                      style={{ backgroundColor: tokens.stone, borderColor: tokens.border }}
                    >
                      <div className="np-serif np-tnum text-[24px] font-semibold leading-none" style={{ color: tokens.text }}>
                        {tile.val}
                      </div>
                      <div className="np-mono mt-1 text-[10px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                        {tile.label}
                      </div>
                    </div>
                  ))}
                </div>
              </aside>
            </section>

            {/* Recent Additions */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="np-serif text-[26px] font-medium" style={{ color: tokens.text }}>
                    Recently filed in the archive
                  </h2>
                  <p className="text-[13px]" style={{ color: tokens.muted }}>
                    Latest community-contributed Notes, PYQs, and Syllabus PDFs
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTab('Library', { docType: 'ALL', bookmarkedOnly: false })}
                  className="np-mono text-[11.5px] font-medium underline"
                  style={{ color: tokens.primaryInk }}
                >
                  View all ({stats.total}) &rarr;
                </button>
              </div>

              {fetchError && (
                <div
                  className="rounded-[4px] border p-3.5 text-[13px] font-medium"
                  style={{
                    borderColor: tokens.danger,
                    backgroundColor: tokens.dangerWash,
                    color: tokens.danger,
                  }}
                >
                  Could not fetch materials from Supabase: {fetchError}
                </div>
              )}

              {loadingMaterials ? (
                <div
                  className="rounded-[5px] border border-dashed p-8 text-center text-[13px]"
                  style={{ borderColor: tokens.borderStrong, color: tokens.faint, backgroundColor: tokens.sheet }}
                >
                  Loading archive documents...
                </div>
              ) : materials.length === 0 ? (
                <div
                  className="rounded-[5px] border border-dashed p-8 text-center"
                  style={{ borderColor: tokens.borderStrong, backgroundColor: tokens.sheet }}
                >
                  <p className="text-[14px] font-medium" style={{ color: tokens.text }}>
                    No documents uploaded yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateTab('Upload')}
                    className="mt-3 rounded-[4px] px-4 py-2 text-[13px] font-medium"
                    style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
                  >
                    + Contribute the first PDF
                  </button>
                </div>
              ) : (
                <div className="space-y-3">{materials.slice(0, 5).map(renderArchiveRow)}</div>
              )}
            </section>
          </div>
        ) : activeTab === 'Library' ? (
          <div className="np-view-enter space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-4" style={{ borderColor: tokens.text }}>
              <div>
                <p className="np-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: tokens.faint }}>
                  Searchable study repository
                </p>
                <h1 className="np-serif text-[30px] font-medium leading-tight sm:text-[34px]" style={{ color: tokens.text }}>
                  {bookmarkedOnly ? 'Saved Revision Desk' : 'Study Library'}{' '}
                  <span className="np-mono np-tnum text-[15px]" style={{ color: tokens.faint }}>
                    ({filteredMaterials.length})
                  </span>
                </h1>
              </div>

              <div
                className="flex flex-wrap rounded-[4px] border p-0.5"
                style={{ borderColor: tokens.borderStrong, backgroundColor: tokens.sheet }}
              >
                {['ALL', ...DOC_TYPES].map((t) => {
                  const active = docTypeFilter === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setDocTypeFilter(t)}
                      className="rounded-[3px] px-3 py-1.5 text-[12.5px] font-medium transition-colors"
                      style={{
                        backgroundColor: active ? tokens.text : 'transparent',
                        color: active ? tokens.bg : tokens.muted,
                      }}
                    >
                      {t === 'ALL' ? 'All' : t}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              {/* Left Filter Panel */}
              <aside
                className="space-y-4 rounded-[5px] border p-4 lg:col-span-3"
                style={{ backgroundColor: tokens.stone, borderColor: tokens.border }}
              >
                <div className="space-y-1.5">
                  <label htmlFor="lib-search" className="np-mono block text-[10px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                    Search
                  </label>
                  <input
                    id="lib-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Title or subject..."
                    className="w-full rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                    style={selectStyle}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="lib-branch" className="np-mono block text-[10px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                    Branch
                  </label>
                  <select
                    id="lib-branch"
                    value={branchFilter}
                    onChange={(e) => setBranchFilter(e.target.value)}
                    className="w-full rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                    style={selectStyle}
                  >
                    <option value="">All branches</option>
                    {BRANCHES.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="lib-sem" className="np-mono block text-[10px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                    Semester
                  </label>
                  <select
                    id="lib-sem"
                    value={semesterFilter}
                    onChange={(e) => setSemesterFilter(e.target.value)}
                    className="w-full rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                    style={selectStyle}
                  >
                    <option value="">All semesters</option>
                    {SEMESTERS.map((s) => (
                      <option key={s} value={s}>{s} Sem</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="lib-subject" className="np-mono block text-[10px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                    Subject
                  </label>
                  <select
                    id="lib-subject"
                    value={subjectFilter}
                    onChange={(e) => setSubjectFilter(e.target.value)}
                    className="w-full rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                    style={selectStyle}
                  >
                    <option value="">All subjects</option>
                    {availableSubjects.map((sub) => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="lib-year" className="np-mono block text-[10px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                    Year
                  </label>
                  <select
                    id="lib-year"
                    value={yearFilter}
                    onChange={(e) => setYearFilter(e.target.value)}
                    className="w-full rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                    style={selectStyle}
                  >
                    <option value="">Any year</option>
                    {YEARS.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>

                <label className="flex cursor-pointer items-center gap-2 pt-1 text-[13px] font-medium" style={{ color: tokens.text }}>
                  <input
                    type="checkbox"
                    checked={bookmarkedOnly}
                    onChange={(e) => setBookmarkedOnly(e.target.checked)}
                    className="h-4 w-4"
                    style={{ accentColor: tokens.primary }}
                  />
                  <span>Bookmarked only</span>
                </label>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="w-full rounded-[4px] border px-3 py-1.5 text-[12px] font-medium"
                    style={{
                      borderColor: tokens.danger,
                      color: tokens.danger,
                      backgroundColor: tokens.sheet,
                    }}
                  >
                    Clear filters
                  </button>
                )}
              </aside>

              {/* Right Results List */}
              <div className="space-y-3 lg:col-span-9">
                {fetchError && (
                  <div
                    className="rounded-[4px] border p-3.5 text-[13px] font-medium"
                    style={{
                      borderColor: tokens.danger,
                      backgroundColor: tokens.dangerWash,
                      color: tokens.danger,
                    }}
                  >
                    Could not fetch materials from Supabase: {fetchError}
                  </div>
                )}

                {loadingMaterials ? (
                  <div
                    className="rounded-[5px] border border-dashed p-10 text-center text-[13px]"
                    style={{ borderColor: tokens.borderStrong, color: tokens.faint, backgroundColor: tokens.sheet }}
                  >
                    Loading study materials...
                  </div>
                ) : filteredMaterials.length === 0 ? (
                  <div
                    className="rounded-[5px] border border-dashed p-8 text-center sm:p-10"
                    style={{ borderColor: tokens.borderStrong, backgroundColor: tokens.sheet }}
                  >
                    <p className="np-serif text-[21px] font-medium" style={{ color: tokens.text }}>
                      {bookmarkedOnly
                        ? 'No bookmarked documents yet'
                        : 'No documents match your filters'}
                    </p>
                    <p className="mt-1 text-[13px]" style={{ color: tokens.muted }}>
                      {bookmarkedOnly
                        ? 'Click the bookmark icon on any Note, PYQ, or Syllabus to save it here for quick revision.'
                        : 'Try clearing a filter or upload a fresh PDF directly to the library.'}
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="rounded-[4px] border px-4 py-2 text-[12.5px] font-medium"
                          style={{
                            borderColor: tokens.borderStrong,
                            backgroundColor: tokens.bg,
                            color: tokens.text,
                          }}
                        >
                          Show all documents
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => navigateTab('Upload')}
                        className="rounded-[4px] px-4 py-2 text-[12.5px] font-medium"
                        style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
                      >
                        + Upload PDF
                      </button>
                    </div>
                  </div>
                ) : (
                  filteredMaterials.map(renderArchiveRow)
                )}
              </div>
            </div>
          </div>
        ) : activeTab === 'Mocks' ? (
          <div className="np-view-enter space-y-7 pb-12">
            <div className="space-y-1 border-b pb-4" style={{ borderColor: tokens.text }}>
              <p className="np-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: tokens.primaryInk }}>
                CBT examination desk
              </p>
              <h1 className="np-serif text-[30px] font-medium leading-tight sm:text-[34px]" style={{ color: tokens.text }}>
                Mock Tests
              </h1>
              <p className="text-[14px]" style={{ color: tokens.muted }}>
                Attempt live uploaded bilingual tests with printable PDF scorecards, or practise demo exam sets below.
              </p>
            </div>

            <LiveMocksSection tokens={tokens} />

            <section className="space-y-3 pt-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="np-serif text-[22px] font-medium" style={{ color: tokens.text }}>
                  Practice demo question papers
                </h2>
                <button
                  type="button"
                  onClick={() => navigateTab('OMR')}
                  className="np-mono text-[11.5px] font-medium underline"
                  style={{ color: tokens.primaryInk }}
                >
                  Open OMR desk &rarr;
                </button>
              </div>
              <div
                className={tokens.isDark ? 'rounded-[5px] border bg-[#FFFFFF] p-3 text-[#1A1916] sm:p-5' : ''}
                style={{ borderColor: tokens.isDark ? tokens.border : 'transparent' }}
              >
                <MockTestSection onOpenVirtualOMR={() => navigateTab('OMR')} />
              </div>
            </section>
          </div>
        ) : activeTab === 'OMR' ? (
          <div className="np-view-enter space-y-6 pb-12">
            <div className="space-y-1 border-b pb-4" style={{ borderColor: tokens.text }}>
              <p className="np-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: tokens.danger }}>
                Offline-style bubble sheet
              </p>
              <h1 className="np-serif text-[30px] font-medium leading-tight sm:text-[34px]" style={{ color: tokens.text }}>
                Virtual OMR Desk
              </h1>
              <p className="text-[14px]" style={{ color: tokens.muted }}>
                Practise OMR bubbling and strict pen-lock rules for UPSSSC PET, UPSC, NEET, and state exams.
              </p>
            </div>

            <div
              className={tokens.isDark ? 'rounded-[5px] border bg-[#FFFFFF] p-3 text-[#1A1916] sm:p-5' : ''}
              style={{ borderColor: tokens.isDark ? tokens.border : 'transparent' }}
            >
              <VirtualOMRSheet onOpenCBTMocks={() => navigateTab('Mocks')} />
            </div>
          </div>
        ) : activeTab === 'Upload' ? (
          <UploadMaterialPage
            onUploadSuccess={fetchLiveMaterials}
            onGoLibrary={() => navigateTab('Library', { docType: 'ALL', bookmarkedOnly: false })}
            onNotify={notify}
            tokens={tokens}
          />
        ) : (
          <AdminDashboardSection
            session={adminSession}
            idleSecondsLeft={idleSecondsLeft}
            onForceLogout={forceLogoutAdmin}
            onMaterialsChanged={fetchLiveMaterials}
            onNotify={notify}
            tokens={tokens}
          />
        )}

        {/* Official Portals Strip — clean direct mount without double borders or thick black rule */}
        <div className="pt-2">
          <OfficialLinksStrip tokens={tokens} />
        </div>
      </main>

      {/* Clean Editorial Footer with extra bottom/right breathing room for floating AI Sahayak button */}
      <footer
        className="mt-6 border-t"
        style={{ backgroundColor: tokens.stone, borderColor: tokens.border }}
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 pb-20 pt-7 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:pb-8 sm:pr-44">
          <div className="space-y-1">
            <div className="np-serif text-[20px] font-semibold leading-none" style={{ color: tokens.text }}>
              Notes<em className="italic" style={{ color: tokens.danger }}>PYQ</em>
            </div>
            <p className="text-[12.5px]" style={{ color: tokens.muted }}>
              Free, student-maintained notes, PYQs, CBT mocks &amp; OMR practice for Indian exams.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[12.5px] font-medium" style={{ color: tokens.muted }}>
            <button type="button" onClick={() => navigateTab('Library')} className="hover:underline">
              Library
            </button>
            <button type="button" onClick={() => navigateTab('Mocks')} className="hover:underline">
              Mock Tests
            </button>
            <button type="button" onClick={() => navigateTab('OMR')} className="hover:underline">
              OMR Desk
            </button>
            <button type="button" onClick={() => navigateTab('Upload')} className="hover:underline">
              Contribute
            </button>
            <button type="button" onClick={() => navigateTab('Admin')} className="hover:underline">
              Admin
            </button>
          </div>
        </div>
      </footer>

      {/* Non-intrusive Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 z-50 max-w-sm rounded-[4px] border px-4 py-2.5 text-[12.5px] font-medium sm:bottom-5 sm:left-5"
          style={{
            backgroundColor: toast.tone === 'error' ? tokens.dangerSolid : tokens.text,
            borderColor: toast.tone === 'error' ? tokens.dangerSolid : tokens.text,
            color: toast.tone === 'error' ? '#FFFFFF' : tokens.bg,
            boxShadow: tokens.shadow,
          }}
        >
          {toast.message}
        </div>
      )}

      <PdfPreviewModal
        item={selectedPdf}
        isSaved={selectedPdf ? savedIds.includes(String(selectedPdf.id)) : false}
        onToggleSave={toggleSaveDoc}
        onClose={() => setSelectedPdf(null)}
        onShare={(item) => setShareItem(item)}
        onNotify={notify}
        tokens={tokens}
      />
      <ShareMaterialModal
        item={shareItem}
        onClose={() => setShareItem(null)}
        onNotify={notify}
        tokens={tokens}
      />
      <StudyChatbot onNavigate={(t) => navigateTab(t)} tokens={tokens} />
    </div>
  );
}
