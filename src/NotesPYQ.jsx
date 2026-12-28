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

const EXAM_CALENDAR = [
  { name: 'BTEUP Odd Sem', status: 'Jan 2027', tone: 'faint' },
  { name: 'SSC CGL Tier-I', status: 'Mock #01 Live', tone: 'faint' },
  { name: 'RRB NTPC UG', status: '100 Qs Ready', tone: 'success' },
  { name: 'UPSSSC PET', status: 'OMR Sheet', tone: 'danger' },
];

const OFFICIAL_PORTALS = [
  { label: 'BTEUP', href: 'https://bteup.ac.in' },
  { label: 'SSC Portal', href: 'https://ssc.gov.in' },
  { label: 'DBRAU Agra', href: 'https://dbrau.ac.in' },
  { label: 'UPMSP Board', href: 'https://upmsp.edu.in' },
  { label: 'RRB Board', href: 'https://www.rrbcdg.gov.in' },
  { label: 'UP Scholarship', href: 'https://scholarship.up.gov.in' },
];

// ============================================================================
// CALM ARCHIVAL STATIONERY DESIGN TOKENS
// Restrained fountain-pen ink accents + Paper (Light) & Reading Lamp (Dark)
// Also exposes legacy token keys (accent, surfaceSolid, etc.) so
// LiveMocksSection.jsx remains 100% compatible without extra changes.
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
    // Primary stationery palette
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
    // Semantic print inks
    danger: isDark ? '#E37369' : '#B83227',
    dangerSolid: '#B83227',
    dangerWash: isDark ? 'rgba(184, 50, 39, 0.16)' : '#FAEEEC',
    success: isDark ? '#69C29D' : '#206A4E',
    successSolid: '#206A4E',
    successWash: isDark ? 'rgba(32, 106, 78, 0.18)' : '#EBF4F0',
    amber: isDark ? '#E5B65C' : '#9A6700',
    amberWash: isDark ? 'rgba(154, 103, 0, 0.18)' : '#FAF2DE',
    // Compatibility keys expected by LiveMocksSection.jsx
    accent: primaryInk,
    accentHover: primaryHover,
    accentText: isDark ? '#141310' : '#FFFFFF',
    surface: sheet,
    surfaceSolid: sheet,
    surfaceSubtle: stone,
    inputBg: isDark ? '#161512' : '#FFFFFF',
    navBg: isDark ? 'rgba(23, 22, 19, 0.94)' : 'rgba(248, 246, 241, 0.94)',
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

// Safely copy text in both modern contexts and restricted iframes
const copyTextSafely = async (text) => {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea selection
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

// Download genuine PDF via CORS blob first, falling back to signed download param
const forceDownloadPdf = async (fileUrl, title, docType = 'PDF', year = '', onNotify = null) => {
  if (!isSafeStorageUrl(fileUrl)) {
    if (onNotify) onNotify('Security warning: Blocked untrusted file URL.', 'error');
    return false;
  }

  const fileName = buildPdfFileName(title, docType, year);
  const downloadUrl = getSupabaseDownloadUrl(fileUrl, fileName);

  try {
    const response = await fetch(fileUrl, { mode: 'cors' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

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
    if (onNotify) onNotify(`Downloading “${fileName}”`);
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
    if (onNotify) onNotify(`Opening download for “${fileName}”`);
    return true;
  }
};

// Restrained typographic color map for document type labels (zero rainbow badges)
const getDocTypeInk = (docType, tokens) => {
  if (docType === 'PYQ') return tokens.danger;
  if (docType === 'Syllabus') return tokens.muted;
  return tokens.primaryInk;
};

// ============================================================================
// MINIMAL EDITORIAL SVG ICONS (Consistent 1.8px stationery stroke weight)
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
        <span
          className="h-3.5 w-3.5 rounded-full"
          style={{ backgroundColor: tokens.primary }}
        />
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
// 1. QUIET ARCHIVAL PROMO STRIP (Shown only on ?doc= shared links or Share modal)
// ============================================================================
function PromoBannerCard({ item, compact = false, tokens }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed && !compact) {
    return (
      <div
        className="overflow-hidden rounded-[5px] border"
        style={{ borderColor: tokens.border, backgroundColor: tokens.sheet }}
      >
        <img
          src="/banner.png"
          alt="NotesPYQ — Student Archive"
          onError={() => setImgFailed(true)}
          className="h-auto w-full object-cover"
        />
      </div>
    );
  }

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
        <span className="np-mono" style={{ color: tokens.primaryInk }}>notespyq.vercel.app</span>
      </div>
    </div>
  );
}

// ============================================================================
// 2. SHARE MATERIAL MODAL
// ============================================================================
function ShareMaterialModal({ item, onClose, onNotify, tokens }) {
  const [copied, setCopied] = useState(false);
  const [sharingNative, setSharingNative] = useState(false);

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

  const handleNativeShare = async () => {
    if (!navigator?.share) {
      handleWhatsAppShare();
      return;
    }
    setSharingNative(true);
    try {
      const res = await fetch('/banner.png');
      if (res.ok) {
        const blob = await res.blob();
        const file = new File([blob], 'NotesPYQ-Banner.png', { type: blob.type || 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: `${item.title} — NotesPYQ`, text: promoMessage, files: [file] });
          setSharingNative(false);
          return;
        }
      }
      await navigator.share({ title: `${item.title} — NotesPYQ`, text: promoMessage, url: shareUrl });
    } catch {
      // User dismissed share sheet
    }
    setSharingNative(false);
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
            disabled={sharingNative}
            onClick={handleNativeShare}
            className="min-h-[40px] rounded-[4px] px-4 py-2 text-[13px] font-medium transition-colors disabled:opacity-60"
            style={{
              backgroundColor: tokens.primary,
              color: tokens.primaryText,
            }}
          >
            {sharingNative ? 'Preparing...' : 'Share banner + link'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. PDF PREVIEW MODAL (Calm Archival Reader)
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
        {/* Top Reader Header */}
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

        {/* Distraction-free PDF Frame */}
        <div className="relative flex-1" style={{ backgroundColor: tokens.stone }}>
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

        {/* Bottom Action Bar */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 sm:px-5"
          style={{ borderColor: tokens.border, backgroundColor: tokens.sheet }}
        >
          <div className="flex items-center gap-2">
            {onToggleSave && (
              <button
                type="button"
                onClick={() => onToggleSave(item)}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-[12.5px] font-medium transition-colors"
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
                Copy link
              </button>
            )}
          </div>

          {safeUrl && (
            <button
              type="button"
              disabled={downloading}
              onClick={handleModalDownload}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-[4px] px-4 py-1.5 text-[13px] font-medium transition-colors disabled:opacity-60"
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
// 4. CONTRIBUTE / UPLOAD PAGE (7 / 5 Asymmetrical Form + Live Listing Preview)
// ============================================================================
function UploadMaterialPage({ onUploadSuccess, onGoHome, onNotify, tokens }) {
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

  // Strict PDF validation: extension, MIME type, 10 MB limit, and %PDF- magic bytes
  const validateAndSetPdf = async (file) => {
    setFileError('');
    setUploadSuccessBanner(false);
    if (!file) return;

    const hasPdfExt = file.name.toLowerCase().endsWith('.pdf');
    const hasPdfMime = file.type === 'application/pdf';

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
    setUploadProgress(15);

    const progressTimer = setInterval(() => {
      setUploadProgress((prev) => (prev < 85 ? prev + 10 : prev));
    }, 300);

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

      if (storageError) {
        throw new Error(`Storage upload failed: ${storageError.message}`);
      }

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

      if (onNotify) onNotify(`Published “${generatedTitle}” to the live library.`);
      if (onUploadSuccess) onUploadSuccess();
    } catch (err) {
      clearInterval(progressTimer);
      setSubmitError(err?.message || 'Failed to upload PDF. Please check your connection.');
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
          Community archive
        </p>
        <h1 className="np-serif text-[30px] font-medium leading-tight sm:text-[34px]" style={{ color: tokens.text }}>
          Contribute study material
        </h1>
        <p className="text-[14px]" style={{ color: tokens.muted }}>
          Share clean PDFs. Verified documents publish directly to the live student archive.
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
              Your PDF is immediately searchable for classmates across the portal.
            </p>
          </div>
          {onGoHome && (
            <button
              type="button"
              onClick={onGoHome}
              className="shrink-0 rounded-[4px] px-4 py-2 text-[12.5px] font-medium"
              style={{ backgroundColor: tokens.text, color: tokens.bg }}
            >
              View in archive →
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
        {/* Left Form (7 Cols) */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5 rounded-[5px] border p-5 sm:p-6 lg:col-span-7"
          style={{
            backgroundColor: tokens.sheet,
            borderColor: tokens.border,
          }}
        >
          {/* Bot honeypot */}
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
              6. Credit name <span className="normal-case opacity-75">(optional)</span>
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

          {/* Dropzone */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="np-mono font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
                7. Attach PDF
              </span>
              <span className="np-mono" style={{ color: tokens.primaryInk }}>Max 10 MB &middot; %PDF verified</span>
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
                  accept="application/pdf"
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

        {/* Right: Live Listing Preview & Quality Checklist (5 Cols) */}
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
// 5. ADMIN MODERATION DESK (Inline Two-Step Remove + Mock Test Publisher)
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

  const [adminSubTab, setAdminSubTab] = useState('PDFS'); // 'PDFS' | 'MOCKS'
  const [allMaterials, setAllMaterials] = useState([]);
  const [loadingTable, setLoadingTable] = useState(false);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [modError, setModError] = useState('');
  const [previewItem, setPreviewItem] = useState(null);

  // Mock test builder state
  const [mockTestsList, setMockTestsList] = useState([]);
  const [mockApiError, setMockApiError] = useState('');
  const [mtCode, setMtCode] = useState('SSC CGL');
  const [mtTitle, setMtTitle] = useState('');
  const [mtMode, setMtMode] = useState('CBT');
  const [mtTotalQs, setMtTotalQs] = useState(100);
  const [mtDuration, setMtDuration] = useState(60);
  const [mtPosMarks, setMtPosMarks] = useState(2);
  const [mtNegMarks, setMtNegMarks] = useState(0.5);
  const [mtStatusMsg, setMtStatusMsg] = useState('');
  const [mtStatusType, setMtStatusType] = useState('info'); // 'info' | 'success' | 'error'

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
      return;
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

  const fetchAdminMaterials = async () => {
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
  };

  const loadAllMockTests = async () => {
    setMockApiError('');
    try {
      const res = await fetch('/api/mock-engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'list-tests' }),
      });
      const rawText = await res.text();
      let data = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(`Unexpected response (HTTP ${res.status}).`);
      }
      if (!res.ok) {
        setMockApiError(`Mock Engine API error (HTTP ${res.status}): ${data?.error || 'Could not load tests.'}`);
        return;
      }
      if (Array.isArray(data?.tests)) {
        setMockTestsList(data.tests);
        if (data.tests.length > 0) {
          setSelectedTestId((prev) => prev || data.tests[0].id);
        }
      }
    } catch (err) {
      // Fall back to direct Supabase read for overview stats if API is unreachable
      setMockApiError(`Mock Engine API unreachable: ${err?.message || 'Network error'}`);
      if (session) {
        const { data } = await supabase
          .from('mock_tests')
          .select('*')
          .order('created_at', { ascending: false });
        if (Array.isArray(data)) {
          setMockTestsList(data);
          if (data.length > 0) setSelectedTestId((prev) => prev || data[0].id);
        }
      }
    }
  };

  useEffect(() => {
    if (session) {
      fetchAdminMaterials();
      loadAllMockTests();
    } else {
      setAllMaterials([]);
      setMockTestsList([]);
      setMockApiError('');
      setConfirmDeleteId(null);
      setModError('');
      setPreviewItem(null);
    }
  }, [session]);

  useEffect(() => {
    if (session && adminSubTab === 'MOCKS') {
      loadAllMockTests();
    }
  }, [session, adminSubTab]);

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

  // Inline two-step removal (no window.confirm or alert!)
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
        if (onNotify) onNotify(`Removed “${item.title}” from archive.`);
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
        setMtStatusMsg(`Error: ${error.message} (Use the JSON/AI uploader above if RLS blocks direct inserts.)`);
      } else {
        setMtTitle('');
        setMtStatusType('success');
        setMtStatusMsg(`Created “${data.title}”. Add questions below.`);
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

      const rawText = await res.text();
      let data = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(`Unexpected response (HTTP ${res.status}).`);
      }

      if (!res.ok) {
        setMtStatusType('error');
        setMtStatusMsg(`Error: ${data.error || 'Failed to add question.'}`);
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
      setMtStatusMsg(`Question added. Total questions in this test: ${data.totalQuestions}`);
    } catch (err) {
      setMtStatusType('error');
      setMtStatusMsg(`Network error: ${err?.message || 'Request failed.'}`);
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
          className="rounded-[5px] border p-6 sm:p-7"
          style={{
            backgroundColor: tokens.sheet,
            borderColor: tokens.border,
          }}
        >
          <div className="mb-5 border-b pb-4" style={{ borderColor: tokens.border }}>
            <div className="np-mono flex items-center justify-between gap-2 text-[10.5px]">
              <span className="uppercase tracking-wider" style={{ color: tokens.danger }}>
                RAM-only session
              </span>
              <span style={{ color: tokens.faint }}>Auto-logout active</span>
            </div>
            <h2 className="np-serif mt-2 text-[28px] font-medium leading-tight" style={{ color: tokens.text }}>
              Admin sign in
            </h2>
            <p className="mt-1 text-[13px]" style={{ color: tokens.muted }}>
              For safety, your session clears automatically on refresh or tab close.
            </p>
          </div>

          {authError && (
            <div
              className="mb-4 rounded-[4px] border p-3 text-[12.5px] font-medium"
              style={{
                backgroundColor: tokens.dangerWash,
                borderColor: tokens.danger,
                color: tokens.danger,
              }}
            >
              {authError}
            </div>
          )}

          {lockoutLeft > 0 && (
            <div
              className="mb-4 rounded-[4px] border p-3 text-[12.5px] font-medium"
              style={{
                backgroundColor: tokens.amberWash,
                borderColor: tokens.amber,
                color: tokens.amber,
              }}
            >
              Security lockout active: retry in {lockoutLeft}s.
            </div>
          )}

          <form onSubmit={handleAdminLogin} autoComplete="off" className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="adm-email" className="np-mono block text-[10.5px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                Admin email
              </label>
              <input
                id="adm-email"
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
              <label htmlFor="adm-pass" className="np-mono block text-[10.5px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                Password
              </label>
              <input
                id="adm-pass"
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
              className="min-h-[42px] w-full rounded-[4px] py-2.5 text-[13.5px] font-medium transition-colors disabled:opacity-50"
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
      {/* Header */}
      <div
        className="flex flex-wrap items-end justify-between gap-4 border-b pb-4"
        style={{ borderColor: tokens.text }}
      >
        <div className="space-y-1">
          <p className="np-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: tokens.faint }}>
            Moderation workspace
          </p>
          <h1 className="np-serif text-[32px] font-medium leading-tight" style={{ color: tokens.text }}>
            Admin desk
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className="np-mono np-tnum inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1.5 text-[11.5px]"
            style={{ backgroundColor: tokens.stone, borderColor: tokens.border, color: tokens.muted }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tokens.success }} />
            Auto-lock {formatTimer(idleSecondsLeft)}
          </span>
          <button
            type="button"
            onClick={onForceLogout}
            className="min-h-[36px] rounded-[4px] border px-3.5 py-1.5 text-[12.5px] font-medium transition-colors"
            style={{
              backgroundColor: tokens.dangerWash,
              borderColor: tokens.danger,
              color: tokens.danger,
            }}
          >
            Lock &amp; logout
          </button>
        </div>
      </div>

      {/* Restrained 4-Column Divided Ledger Summary */}
      <div
        className="grid grid-cols-2 divide-y rounded-[5px] border sm:grid-cols-4 sm:divide-x sm:divide-y-0"
        style={{
          backgroundColor: tokens.sheet,
          borderColor: tokens.border,
          '--tw-divide-opacity': 1,
        }}
      >
        {[
          { label: 'Published PDFs', value: allMaterials.length, sub: 'Live archive' },
          { label: 'Notes', value: notesCount, sub: 'Student notes' },
          { label: 'PYQ papers', value: pyqCount, sub: 'Exam papers' },
          { label: 'Mocks / Syllabus', value: `${mockTestsList.length} / ${syllabusCount}`, sub: 'Active sets' },
        ].map((stat) => (
          <div key={stat.label} className="p-4" style={{ borderColor: tokens.border }}>
            <div className="np-mono text-[10.5px] uppercase tracking-wider" style={{ color: tokens.faint }}>
              {stat.label}
            </div>
            <div className="np-serif np-tnum mt-1 text-[26px] font-medium" style={{ color: tokens.text }}>
              {stat.value}
            </div>
            <div className="text-[12px]" style={{ color: tokens.muted }}>{stat.sub}</div>
          </div>
        ))}
      </div>

      {/* Underline Sub-Navigation */}
      <div className="flex items-center gap-6 border-b text-[13.5px]" style={{ borderColor: tokens.border }}>
        <button
          type="button"
          onClick={() => setAdminSubTab('PDFS')}
          className="border-b-2 pb-2.5 transition-colors"
          style={{
            borderColor: adminSubTab === 'PDFS' ? tokens.text : 'transparent',
            color: adminSubTab === 'PDFS' ? tokens.text : tokens.muted,
            fontWeight: adminSubTab === 'PDFS' ? 600 : 400,
          }}
        >
          Published PDFs <span className="np-mono np-tnum text-[12px]">({allMaterials.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setAdminSubTab('MOCKS')}
          className="border-b-2 pb-2.5 transition-colors"
          style={{
            borderColor: adminSubTab === 'MOCKS' ? tokens.text : 'transparent',
            color: adminSubTab === 'MOCKS' ? tokens.text : tokens.muted,
            fontWeight: adminSubTab === 'MOCKS' ? 600 : 400,
          }}
        >
          Mock paper publisher
        </button>
      </div>

      {adminSubTab === 'MOCKS' ? (
        <div className="space-y-6">
          {mockApiError && (
            <div
              className="rounded-[4px] border p-3.5 text-[12.5px] font-medium"
              style={{ backgroundColor: tokens.dangerWash, borderColor: tokens.danger, color: tokens.danger }}
            >
              {mockApiError}
            </div>
          )}

          {mtStatusMsg && (
            <div
              className="rounded-[4px] border p-3.5 text-[12.5px] font-medium"
              style={{
                backgroundColor: mtStatusType === 'error' ? tokens.dangerWash : tokens.successWash,
                borderColor: mtStatusType === 'error' ? tokens.danger : tokens.success,
                color: mtStatusType === 'error' ? tokens.danger : tokens.success,
              }}
            >
              {mtStatusMsg}
            </div>
          )}

          {/* Keep a light archival inner frame around AdminMockUploader until its own stylesheet is migrated */}
          <div
            className={`rounded-[5px] border p-3 sm:p-4 ${tokens.isDark ? 'bg-[#F8F6F1] text-[#1A1916]' : ''}`}
            style={{
              borderColor: tokens.border,
              backgroundColor: tokens.isDark ? undefined : tokens.sheet,
            }}
          >
            <AdminMockUploader onTestCreated={loadAllMockTests} />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Create Mock Test Form */}
            <form
              onSubmit={handleCreateMockTest}
              className="space-y-4 rounded-[5px] border p-5 lg:col-span-5"
              style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
            >
              <h3 className="np-serif text-[20px] font-medium" style={{ color: tokens.text }}>
                1. Create mock test
              </h3>
              <div className="space-y-3">
                <select
                  value={mtCode}
                  onChange={(e) => setMtCode(e.target.value)}
                  className="w-full rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                  style={inputStyle}
                >
                  {[
                    'SSC CGL', 'SSC CHSL', 'SSC MTS', 'SSC GD',
                    'RRB NTPC', 'RRB Group D', 'RRB ALP',
                    'IBPS PO/Clerk', 'SBI PO/Clerk', 'DSSSB',
                    'UPSC CSE', 'NDA & NA', 'UPSC CDS', 'CAPF AC', 'UPSC IFoS', 'UPSC ESE', 'Geo-Scientist',
                    'UPSSSC PET', 'UPPSC PCS', 'UPPSC RO/ARO', 'UP Police Constable', 'UP Police SI', 'UPSSSC Lekhpal', 'UPSSSC VDO',
                    'NEET UG', 'CTET', 'CLAT UG', 'BPSC', 'MPPSC', 'RPSC RAS', 'UKPSC',
                  ].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Test title (e.g., SSC CGL Tier-I Full Mock #1)"
                  value={mtTitle}
                  onChange={(e) => setMtTitle(e.target.value)}
                  className="w-full rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                  style={inputStyle}
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={mtMode}
                    onChange={(e) => setMtMode(e.target.value)}
                    className="w-full rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                    style={inputStyle}
                  >
                    <option value="CBT">CBT mode</option>
                    <option value="OMR">OMR mode</option>
                  </select>
                  <input
                    type="number"
                    value={mtTotalQs}
                    onChange={(e) => setMtTotalQs(e.target.value)}
                    placeholder="Total Qs"
                    className="np-mono w-full rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                    style={inputStyle}
                  />
                  <input
                    type="number"
                    value={mtDuration}
                    onChange={(e) => setMtDuration(e.target.value)}
                    placeholder="Minutes"
                    className="np-mono w-full rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                    style={inputStyle}
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={mtPosMarks}
                    onChange={(e) => setMtPosMarks(e.target.value)}
                    placeholder="+Marks"
                    className="np-mono w-full rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                    style={inputStyle}
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={mtNegMarks}
                    onChange={(e) => setMtNegMarks(e.target.value)}
                    placeholder="-Negative"
                    className="np-mono col-span-2 w-full rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                    style={inputStyle}
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[40px] w-full rounded-[4px] px-4 py-2 text-[13px] font-medium"
                  style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
                >
                  Save mock test
                </button>
              </div>
            </form>

            {/* Add Question Form */}
            <form
              onSubmit={handleAddMockQuestion}
              className="space-y-3 rounded-[5px] border p-5 lg:col-span-7"
              style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
            >
              <h3 className="np-serif text-[20px] font-medium" style={{ color: tokens.text }}>
                2. Add single question
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  value={selectedTestId}
                  onChange={(e) => setSelectedTestId(e.target.value)}
                  className="w-full rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                  style={inputStyle}
                >
                  <option value="">Select mock test...</option>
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
                  placeholder="Section (e.g., Quant / Polity)"
                  className="w-full rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none"
                  style={inputStyle}
                />
                <textarea
                  rows={2}
                  required
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  placeholder="Question text..."
                  className="w-full rounded-[4px] border px-3 py-2 text-[13px] focus:outline-none sm:col-span-2"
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
                  <option value="A">Correct option: A</option>
                  <option value="B">Correct option: B</option>
                  <option value="C">Correct option: C</option>
                  <option value="D">Correct option: D</option>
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
                className="min-h-[40px] rounded-[4px] px-5 py-2 text-[13px] font-medium"
                style={{ backgroundColor: tokens.text, color: tokens.bg }}
              >
                Add question to paper
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {modError && (
            <div
              className="rounded-[4px] border p-3 text-[12.5px] font-medium"
              style={{ backgroundColor: tokens.dangerWash, borderColor: tokens.danger, color: tokens.danger }}
            >
              {modError}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {['ALL', 'Notes', 'PYQ', 'Syllabus'].map((t) => {
              const active = typeFilter === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className="rounded-[4px] border px-3 py-1.5 text-[12.5px] font-medium transition-colors"
                  style={{
                    backgroundColor: active ? tokens.text : tokens.sheet,
                    borderColor: active ? tokens.text : tokens.borderStrong,
                    color: active ? tokens.bg : tokens.muted,
                  }}
                >
                  {t === 'ALL' ? `All (${allMaterials.length})` : t}
                </button>
              );
            })}
          </div>

          <div
            className="overflow-x-auto rounded-[5px] border"
            style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
          >
            <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
              <thead>
                <tr
                  className="np-mono border-b text-[10.5px] uppercase tracking-wider"
                  style={{ backgroundColor: tokens.stone, borderColor: tokens.border, color: tokens.faint }}
                >
                  <th className="px-4 py-3 font-medium">Document &amp; contributor</th>
                  <th className="px-3 py-3 font-medium">Type</th>
                  <th className="px-3 py-3 font-medium">Branch &middot; Sem</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loadingTable ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[13px]" style={{ color: tokens.muted }}>
                      Loading published documents...
                    </td>
                  </tr>
                ) : displayedRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[13px]" style={{ color: tokens.faint }}>
                      No documents found in this filter.
                    </td>
                  </tr>
                ) : (
                  displayedRows.map((row) => {
                    const busy = actionLoadingId === row.id;
                    const confirming = confirmDeleteId === row.id;
                    return (
                      <tr key={row.id} className="np-ledger-row border-t" style={{ borderColor: tokens.border }}>
                        <td className="px-4 py-3">
                          <div className="font-medium" style={{ color: tokens.text }}>{row.title}</div>
                          <div className="text-[11.5px]" style={{ color: tokens.faint }}>
                            {row.uploader_name || 'Anonymous'} &middot; {row.file_size || 'PDF'} &middot; {row.year}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className="np-mono text-[10.5px] font-semibold uppercase tracking-wider"
                            style={{ color: getDocTypeInk(row.doc_type, tokens) }}
                          >
                            {row.doc_type}
                          </span>
                        </td>
                        <td className="np-mono np-tnum px-3 py-3 text-[12px]" style={{ color: tokens.muted }}>
                          {row.branch} &middot; {row.semester}
                        </td>
                        <td className="px-3 py-3">
                          <span className="np-mono text-[10.5px] font-medium uppercase" style={{ color: tokens.success }}>
                            Live
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setPreviewItem(row)}
                            className="rounded-[3px] px-2.5 py-1 text-[12px] font-medium transition-colors"
                            style={{ color: tokens.muted }}
                          >
                            Preview
                          </button>

                          {confirming ? (
                            <span className="ml-1.5 inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleConfirmDelete(row)}
                                className="rounded-[3px] px-2.5 py-1 text-[12px] font-medium text-white disabled:opacity-50"
                                style={{ backgroundColor: tokens.dangerSolid }}
                              >
                                {busy ? 'Deleting...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-[3px] border px-2 py-1 text-[12px]"
                                style={{ borderColor: tokens.borderStrong, color: tokens.text }}
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setConfirmDeleteId(row.id)}
                              className="ml-1.5 rounded-[3px] px-2.5 py-1 text-[12px] font-medium transition-colors"
                              style={{ color: tokens.danger }}
                            >
                              Remove
                            </button>
                          )}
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
        onClose={() => setPreviewItem(null)}
        onNotify={onNotify}
        tokens={tokens}
      />
    </div>
  );
}

// ============================================================================
// 6. MAIN APPLICATION SHELL (Calm Archival Stationery Edition)
// ============================================================================
export default function NotesPYQ() {
  const initialDocParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('doc')
      : null;

  // Load Google Fonts cleanly once without requiring index.html edits
  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById(FONT_LINK_ID)) return;
    const link = document.createElement('link');
    link.id = FONT_LINK_ID;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
  }, []);

  // Persisted stationery ink & paper/lamp mode (defaults to daylight archival cotton paper)
  const [inkColor, setInkColor] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_INK_STORAGE_KEY);
      return saved && INK_PRESETS[saved] ? saved : 'cobalt';
    } catch {
      return 'cobalt';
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

  // Persisted student bookmarks for revision
  const [savedIds, setSavedIds] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVED_DOCS_STORAGE_KEY) || '[]');
      return Array.isArray(raw) ? raw.map(String) : [];
    } catch {
      return [];
    }
  });

  const tokens = useMemo(() => getThemeTokens(inkColor, themeMode), [inkColor, themeMode]);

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

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_DOCS_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage errors
    }
  }, [savedIds]);

  // Expose CSS variables on :root for child components and scoped styles
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--np-mode', tokens.mode);
    root.style.setProperty('--np-bg', tokens.bg);
    root.style.setProperty('--np-bg-gradient', tokens.bgGradient);
    root.style.setProperty('--np-surface', tokens.sheet);
    root.style.setProperty('--np-surface-glass', tokens.sheet);
    root.style.setProperty('--np-surface-subtle', tokens.stone);
    root.style.setProperty('--np-input-bg', tokens.inputBg);
    root.style.setProperty('--np-nav-bg', tokens.navBg);
    root.style.setProperty('--np-border', tokens.border);
    root.style.setProperty('--np-border-strong', tokens.borderStrong);
    root.style.setProperty('--np-text', tokens.text);
    root.style.setProperty('--np-muted', tokens.muted);
    root.style.setProperty('--np-subtle-text', tokens.faint);
    root.style.setProperty('--np-primary', tokens.primary);
    root.style.setProperty('--np-primary-hover', tokens.primaryHover);
    root.style.setProperty('--np-primary-text', tokens.primaryText);
    root.style.setProperty('--np-primary-ink', tokens.primaryInk);
    root.style.setProperty('--np-accent', tokens.accent);
    root.style.setProperty('--np-accent-text', tokens.accentText);
    root.style.setProperty('--np-shadow', tokens.shadow);
  }, [tokens]);

  const [showSharedBanner, setShowSharedBanner] = useState(Boolean(initialDocParam));
  const [activeTab, setActiveTab] = useState('Home'); // Home | Library | CBT Mocks | Virtual OMR | Upload | Admin

  // Data state
  const [materials, setMaterials] = useState([]);
  const [loadingMaterials, setLoadingMaterials] = useState(true);
  const [fetchError, setFetchError] = useState('');

  // Library filters & layout
  const [homeSearch, setHomeSearch] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [libDocType, setLibDocType] = useState('ALL'); // ALL | Notes | PYQ | Syllabus
  const [branchFilter, setBranchFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [libraryLayout, setLibraryLayout] = useState('list'); // list | grid
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Modals, Toast & Admin RAM session
  const [selectedPdf, setSelectedPdf] = useState(null);
  const [shareItem, setShareItem] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [adminSession, setAdminSession] = useState(null);
  const [idleSecondsLeft, setIdleSecondsLeft] = useState(ADMIN_IDLE_TIMEOUT_SEC);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  // Keyboard Escape closes open reader/share modals cleanly
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedPdf(null);
        setShareItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleSaveDoc = useCallback(
    (item) => {
      const idStr = String(item.id);
      setSavedIds((prev) => {
        const exists = prev.includes(idStr);
        const next = exists ? prev.filter((x) => x !== idStr) : [idStr, ...prev];
        showToast(exists ? 'Removed from saved list.' : `Saved “${item.title}” for revision.`);
        return next;
      });
    },
    [showToast]
  );

  const handleCardDownload = async (item) => {
    if (downloadingId === item.id) return;
    setDownloadingId(item.id);
    try {
      await forceDownloadPdf(item.file_url, item.title, item.doc_type, item.year, showToast);
    } finally {
      setDownloadingId(null);
    }
  };

  const forceLogoutAdmin = async () => {
    purgeStoredAuthTokens();
    setAdminSession(null);
    setIdleSecondsLeft(ADMIN_IDLE_TIMEOUT_SEC);
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // Ignore network sign-out errors
    }
  };

  const fetchLiveMaterials = async () => {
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
  };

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
  }, []);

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
  }, [adminSession]);

  // Unified tab router (supports StudyChatbot calling Notes / PYQs / Syllabus directly)
  const navigateTab = useCallback((rawTab, options = {}) => {
    if (rawTab === 'Notes') {
      setLibDocType('Notes');
      setSavedOnly(false);
      setActiveTab('Library');
    } else if (rawTab === 'PYQs' || rawTab === 'PYQ') {
      setLibDocType('PYQ');
      setSavedOnly(false);
      setActiveTab('Library');
    } else if (rawTab === 'Syllabus') {
      setLibDocType('Syllabus');
      setSavedOnly(false);
      setActiveTab('Library');
    } else if (rawTab === 'Library') {
      if (options.savedOnly !== undefined) setSavedOnly(Boolean(options.savedOnly));
      if (options.docType) setLibDocType(options.docType);
      if (typeof options.search === 'string') setSearchQuery(options.search);
      setActiveTab('Library');
    } else {
      setActiveTab(rawTab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const availableSubjects = useMemo(() => {
    const set = new Set(materials.map((m) => m.subject).filter(Boolean));
    return Array.from(set).sort();
  }, [materials]);

  const popularSubjects = useMemo(() => {
    if (availableSubjects.length >= 3) return availableSubjects.slice(0, 3);
    return ['Operating Systems', 'DBMS', 'Mathematics'];
  }, [availableSubjects]);

  const libraryCounts = useMemo(() => {
    let notes = 0;
    let pyqs = 0;
    let syllabus = 0;
    materials.forEach((m) => {
      if (m.doc_type === 'Notes') notes += 1;
      else if (m.doc_type === 'PYQ') pyqs += 1;
      else if (m.doc_type === 'Syllabus') syllabus += 1;
    });
    return { all: materials.length, notes, pyqs, syllabus };
  }, [materials]);

  const savedDocuments = useMemo(() => {
    return materials.filter((m) => savedIds.includes(String(m.id)));
  }, [materials, savedIds]);

  const filteredMaterials = useMemo(() => {
    return materials.filter((item) => {
      if (libDocType !== 'ALL' && item.doc_type !== libDocType) return false;
      if (branchFilter && item.branch !== branchFilter) return false;
      if (semesterFilter && item.semester !== semesterFilter) return false;
      if (subjectFilter && item.subject !== subjectFilter) return false;
      if (yearFilter && String(item.year) !== yearFilter) return false;
      if (savedOnly && !savedIds.includes(String(item.id))) return false;

      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const hay = `${item.title} ${item.doc_type} ${item.subject} ${item.branch} ${item.semester} ${item.year} ${item.uploader_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [materials, libDocType, branchFilter, semesterFilter, subjectFilter, yearFilter, savedOnly, savedIds, searchQuery]);

  const resetFilters = () => {
    setLibDocType('ALL');
    setSearchQuery('');
    setBranchFilter('');
    setSemesterFilter('');
    setSubjectFilter('');
    setYearFilter('');
    setSavedOnly(false);
  };

  const handleHomeSearchSubmit = (e) => {
    e.preventDefault();
    navigateTab('Library', { search: homeSearch.trim(), docType: 'ALL', savedOnly: false });
  };

  const selectStyle = {
    backgroundColor: tokens.sheet,
    borderColor: tokens.borderStrong,
    color: tokens.text,
  };

  const DESKTOP_NAV = [
    { id: 'Home', label: 'Home' },
    { id: 'Library', label: 'Library' },
    { id: 'CBT Mocks', label: 'Mock Tests' },
    { id: 'Virtual OMR', label: 'OMR Desk' },
    { id: 'Upload', label: 'Contribute' },
  ];

  return (
    <div
      className="np-sans flex min-h-screen flex-col transition-colors duration-200"
      style={{ backgroundColor: tokens.bg, color: tokens.text }}
    >
      {/* Scoped Editorial Stationery Styles */}
      <style>{`
        .np-serif { font-family: 'Newsreader', Georgia, serif; }
        .np-sans { font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif; }
        .np-mono { font-family: 'IBM Plex Mono', ui-monospace, monospace; }
        .np-tnum { font-variant-numeric: tabular-nums; }

        .np-masthead {
          background-image: radial-gradient(${tokens.isDark ? 'rgba(242,239,232,0.03)' : 'rgba(26,25,22,0.025)'} 1px, transparent 0);
          background-size: 14px 14px;
        }

        .np-nav-link {
          position: relative;
          transition: color 0.16s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .np-nav-link::after {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          bottom: -1px;
          height: 2px;
          background-color: var(--np-primary);
          transform: scaleX(0);
          transform-origin: left;
          transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .np-nav-link.is-active {
          color: var(--np-text);
          font-weight: 600;
        }
        .np-nav-link.is-active::after {
          transform: scaleX(1);
        }

        .np-ledger-row {
          transition: background-color 0.14s ease;
        }
        .np-ledger-row:hover {
          background-color: var(--np-surface-subtle);
        }

        @keyframes npViewFade {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .np-view-enter {
          animation: npViewFade 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes npPulseInk {
          0%, 100% { opacity: 0.45; }
          50% { opacity: 0.85; }
        }
        .np-skeleton {
          background-color: var(--np-border);
          animation: npPulseInk 1.35s ease-in-out infinite;
          border-radius: 3px;
        }

        .np-sans button:focus-visible,
        .np-sans a:focus-visible,
        .np-sans input:focus-visible,
        .np-sans select:focus-visible,
        .np-sans textarea:focus-visible {
          outline: 2px solid var(--np-primary);
          outline-offset: 2px;
        }

        .np-sans input::placeholder,
        .np-sans textarea::placeholder {
          color: var(--np-subtle-text);
          opacity: 1;
        }

        @media (prefers-reduced-motion: reduce) {
          .np-view-enter, .np-skeleton { animation: none !important; }
          * { transition-duration: 0.01ms !important; }
        }
      `}</style>

      {/* ==================================================================
          STICKY ARCHIVAL MASTHEAD HEADER
          ================================================================== */}
      <header
        className="np-masthead sticky top-0 z-30 border-b backdrop-blur-sm"
        style={{ backgroundColor: tokens.navBg, borderColor: tokens.border }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-3">
            {/* Brand Wordmark */}
            <button
              type="button"
              onClick={() => navigateTab('Home')}
              className="flex shrink-0 items-center gap-2.5 text-left"
              aria-label="NotesPYQ Home"
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px]"
                style={{ backgroundColor: tokens.text, color: tokens.bg }}
              >
                <NotebookMark />
              </span>
              <span className="flex items-baseline gap-1.5">
                <span className="np-serif text-[23px] font-semibold leading-none tracking-tight" style={{ color: tokens.text }}>
                  Notes<em className="italic" style={{ color: tokens.danger }}>PYQ</em>
                </span>
                <span
                  className="np-mono hidden border-l pl-2 text-[10.5px] uppercase tracking-wider lg:inline"
                  style={{ borderColor: tokens.border, color: tokens.faint }}
                >
                  Student Archive
                </span>
              </span>
            </button>

            {/* Primary Navigation (Desktop Underline Links) */}
            <nav className="hidden h-full items-center gap-6 md:flex" aria-label="Primary navigation">
              {DESKTOP_NAV.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTab(item.id)}
                    className={`np-nav-link h-full text-[13.5px] font-medium ${isActive ? 'is-active' : ''}`}
                    style={{ color: isActive ? tokens.text : tokens.muted }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Right Utility Controls */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => navigateTab('Library', { savedOnly: true, docType: 'ALL' })}
                className="hidden items-center gap-1.5 rounded-[4px] px-2 py-1.5 text-[12.5px] font-medium transition-colors sm:inline-flex"
                style={{ color: tokens.muted }}
                title="View bookmarked study papers"
              >
                <BookmarkIcon filled={savedIds.length > 0} />
                <span>Saved</span>
                <span className="np-mono np-tnum text-[11px]" style={{ color: tokens.faint }}>
                  ({savedIds.length})
                </span>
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
                className="rounded-[4px] px-2 py-1.5 text-[12.5px] font-medium transition-colors"
                style={{ color: activeTab === 'Admin' ? tokens.text : tokens.muted }}
              >
                {adminSession ? 'Admin •' : 'Admin'}
              </button>

              <button
                type="button"
                onClick={() => navigateTab('Upload')}
                className="hidden min-h-[36px] items-center rounded-[4px] px-3.5 py-1.5 text-[13px] font-medium transition-colors sm:inline-flex"
                style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
              >
                Upload PDF
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ==================================================================
          MAIN WORKSPACE (Generous bottom clearance for mobile bottom bar)
          ================================================================== */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-28 pt-7 sm:px-6 sm:pt-10 md:pb-16 lg:px-8">
        {showSharedBanner && (
          <div className="relative mb-6">
            <button
              type="button"
              onClick={() => setShowSharedBanner(false)}
              aria-label="Dismiss banner"
              className="absolute right-3 top-3 z-10 rounded-[3px] border px-2 py-0.5 text-[11px] font-medium"
              style={{ backgroundColor: tokens.sheet, borderColor: tokens.border, color: tokens.muted }}
            >
              Dismiss
            </button>
            <PromoBannerCard compact tokens={tokens} />
          </div>
        )}

        {/* ----------------------------------------------------------------
            VIEW: HOME — ASYMMETRICAL 8 / 4 EDITORIAL FRONT PAGE
            ---------------------------------------------------------------- */}
        {activeTab === 'Home' && (
          <div className="np-view-enter space-y-12">
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
              {/* Left Column (8 Cols): Opening + Search + Recent Archive Ledger */}
              <div className="space-y-6 lg:col-span-8">
                <div className="max-w-2xl space-y-3">
                  <p className="np-mono text-[11.5px] uppercase tracking-[0.12em]" style={{ color: tokens.faint }}>
                    {formatTodayDateline()} &nbsp;&middot;&nbsp; UP &amp; All-India Exam Archive
                  </p>
                  <h1
                    className="np-serif text-[32px] font-medium leading-[1.14] tracking-[-0.02em] sm:text-[42px]"
                    style={{ color: tokens.text }}
                  >
                    Clean notes, previous year papers, and{' '}
                    <em className="font-normal italic" style={{ color: tokens.primaryInk }}>
                      real exam practice
                    </em>{' '}
                    without the clutter.
                  </h1>
                  <p className="max-w-[60ch] text-[15px] leading-relaxed" style={{ color: tokens.muted }}>
                    Built for diploma, university, and government-exam aspirants who want fast PDFs, authentic bilingual CBT tests, and calm revision tools — free and ad-free.
                  </p>
                </div>

                {/* Single-Row Grounded Search Bar */}
                <form onSubmit={handleHomeSearchSubmit} className="max-w-2xl">
                  <label htmlFor="home-archive-search" className="sr-only">
                    Search notes, PYQs, syllabus or mock tests
                  </label>
                  <div
                    className="flex items-stretch rounded-[5px] border transition-colors"
                    style={{ backgroundColor: tokens.sheet, borderColor: tokens.borderStrong }}
                  >
                    <div className="flex items-center pl-3.5 pr-2" style={{ color: tokens.faint }}>
                      <SearchIcon />
                    </div>
                    <input
                      id="home-archive-search"
                      type="text"
                      value={homeSearch}
                      onChange={(e) => setHomeSearch(e.target.value)}
                      placeholder="Search subject, branch, exam or year (e.g., Operating Systems, DBMS)..."
                      className="min-w-0 flex-1 bg-transparent py-3 pr-3 text-[14px] focus:outline-none"
                      style={{ color: tokens.text }}
                    />
                    <button
                      type="submit"
                      className="shrink-0 rounded-r-[4px] px-4 text-[13px] font-medium transition-colors sm:px-5"
                      style={{ backgroundColor: tokens.text, color: tokens.bg }}
                    >
                      Search
                    </button>
                  </div>

                  {/* Quiet Text Quick-Search Links */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px]" style={{ color: tokens.muted }}>
                    <span className="np-mono text-[10.5px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                      Popular:
                    </span>
                    {popularSubjects.map((subj) => (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => navigateTab('Library', { search: subj, docType: 'ALL', savedOnly: false })}
                        className="underline decoration-1 underline-offset-4 transition-colors"
                        style={{ textDecorationColor: tokens.borderStrong }}
                      >
                        {subj}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => navigateTab('CBT Mocks')}
                      className="underline decoration-1 underline-offset-4 transition-colors"
                      style={{ color: tokens.danger, textDecorationColor: tokens.danger }}
                    >
                      CBT Mock Tests
                    </button>
                  </div>
                </form>

                {/* Recently Filed Papers Ledger */}
                <div className="pt-3">
                  <div
                    className="mb-1 flex items-end justify-between gap-3 border-b pb-2.5"
                    style={{ borderColor: tokens.text }}
                  >
                    <div>
                      <h2 className="np-serif text-[22px] font-medium" style={{ color: tokens.text }}>
                        Recently filed papers
                      </h2>
                      <p className="text-[12.5px]" style={{ color: tokens.muted }}>
                        Verified student uploads &amp; previous-year question sets
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTab('Library', { docType: 'ALL', savedOnly: false, search: '' })}
                      className="shrink-0 text-[13px] font-medium"
                      style={{ color: tokens.primaryInk }}
                    >
                      Browse all{' '}
                      <span className="np-mono np-tnum">{loadingMaterials ? '—' : materials.length}</span> →
                    </button>
                  </div>

                  {fetchError && (
                    <div
                      className="my-3 rounded-[4px] border p-3.5 text-[12.5px] font-medium"
                      style={{ backgroundColor: tokens.dangerWash, borderColor: tokens.danger, color: tokens.danger }}
                    >
                      Could not load materials: {fetchError}
                    </div>
                  )}

                  {loadingMaterials ? (
                    <div
                      className="divide-y rounded-b-[5px] border-x border-b"
                      style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
                    >
                      {Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="flex items-center justify-between gap-4 px-4 py-3.5" style={{ borderColor: tokens.border }}>
                          <div className="flex-1 space-y-2">
                            <div className="np-skeleton h-2.5 w-32" />
                            <div className="np-skeleton h-4 w-3/4" />
                          </div>
                          <div className="np-skeleton h-6 w-14" />
                        </div>
                      ))}
                    </div>
                  ) : materials.length === 0 ? (
                    <div
                      className="rounded-b-[5px] border-x border-b px-6 py-10 text-center"
                      style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
                    >
                      <p className="np-serif text-[20px] font-medium" style={{ color: tokens.text }}>
                        No papers filed yet.
                      </p>
                      <p className="mt-1 text-[13px]" style={{ color: tokens.muted }}>
                        Upload the first clean PDF note or question paper to get the archive started.
                      </p>
                      <button
                        type="button"
                        onClick={() => navigateTab('Upload')}
                        className="mt-4 min-h-[38px] rounded-[4px] px-4 py-2 text-[13px] font-medium"
                        style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
                      >
                        Upload PDF
                      </button>
                    </div>
                  ) : (
                    <div
                      className="divide-y rounded-b-[5px] border-x border-b"
                      style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
                    >
                      {materials.slice(0, 6).map((item) => {
                        const isSaved = savedIds.includes(String(item.id));
                        return (
                          <div
                            key={item.id}
                            className="np-ledger-row flex items-center justify-between gap-3 px-4 py-3.5"
                            style={{ borderColor: tokens.border }}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedPdf(item)}
                              className="min-w-0 flex-1 text-left"
                            >
                              <div className="np-mono np-tnum mb-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                                <span
                                  className="font-semibold uppercase tracking-wider"
                                  style={{ color: getDocTypeInk(item.doc_type, tokens) }}
                                >
                                  {item.doc_type}
                                </span>
                                <span style={{ color: tokens.borderStrong }}>&middot;</span>
                                <span style={{ color: tokens.faint }}>
                                  {item.branch} &middot; {item.semester} Sem &middot; {item.year}
                                </span>
                              </div>
                              <div className="truncate text-[14px] font-medium" style={{ color: tokens.text }}>
                                {item.title}
                              </div>
                            </button>

                            <div className="flex shrink-0 items-center gap-1.5">
                              <span className="np-mono np-tnum hidden text-[11px] sm:inline" style={{ color: tokens.faint }}>
                                {item.file_size || 'PDF'}
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleSaveDoc(item)}
                                aria-label={isSaved ? 'Remove bookmark' : 'Save for revision'}
                                className="rounded-[4px] p-2 transition-colors"
                                style={{ color: isSaved ? tokens.primaryInk : tokens.faint }}
                              >
                                <BookmarkIcon filled={isSaved} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column (4 Cols): Study Desk Sidebar */}
              <aside
                className="space-y-6 lg:col-span-4 lg:border-l lg:pl-8"
                style={{ borderColor: tokens.border }}
              >
                {/* On Your Desk Summary Box */}
                <div
                  className="space-y-4 rounded-[5px] border p-5"
                  style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
                >
                  <div className="np-mono flex items-center justify-between text-[10.5px] uppercase tracking-wider">
                    <span className="font-medium" style={{ color: tokens.primaryInk }}>On your desk</span>
                    <span style={{ color: tokens.faint }}>Live archive</span>
                  </div>

                  <div>
                    <h3 className="np-serif text-[19px] font-medium leading-snug" style={{ color: tokens.text }}>
                      Ready for focused exam practice
                    </h3>
                    <p className="mt-1 text-[12.5px]" style={{ color: tokens.muted }}>
                      Jump directly into uploaded bilingual CBT mocks or simulate offline bubbling.
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 border-y py-3 text-center" style={{ borderColor: tokens.border }}>
                    <div>
                      <div className="np-serif np-tnum text-[19px] font-medium" style={{ color: tokens.text }}>
                        {loadingMaterials ? '—' : libraryCounts.notes}
                      </div>
                      <div className="np-mono text-[10px] uppercase" style={{ color: tokens.faint }}>Notes</div>
                    </div>
                    <div className="border-x" style={{ borderColor: tokens.border }}>
                      <div className="np-serif np-tnum text-[19px] font-medium" style={{ color: tokens.text }}>
                        {loadingMaterials ? '—' : libraryCounts.pyqs}
                      </div>
                      <div className="np-mono text-[10px] uppercase" style={{ color: tokens.faint }}>PYQs</div>
                    </div>
                    <div>
                      <div className="np-serif np-tnum text-[19px] font-medium" style={{ color: tokens.text }}>
                        {loadingMaterials ? '—' : libraryCounts.syllabus}
                      </div>
                      <div className="np-mono text-[10px] uppercase" style={{ color: tokens.faint }}>Syllabus</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigateTab('CBT Mocks')}
                      className="min-h-[40px] flex-1 rounded-[4px] px-3 py-2 text-[13px] font-medium transition-colors"
                      style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
                    >
                      Start practice →
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTab('Virtual OMR')}
                      className="min-h-[40px] rounded-[4px] border px-3.5 py-2 text-[12.5px] font-medium transition-colors"
                      style={{ backgroundColor: tokens.bg, borderColor: tokens.borderStrong, color: tokens.text }}
                    >
                      OMR
                    </button>
                  </div>
                </div>

                {/* Exam Calendar Reference */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: tokens.border }}>
                    <h3 className="np-serif text-[17px] font-medium" style={{ color: tokens.text }}>Exam calendar</h3>
                    <span className="np-mono text-[10.5px] uppercase tracking-wider" style={{ color: tokens.faint }}>2026–27</span>
                  </div>
                  <ul className="space-y-2.5 text-[13px]">
                    {EXAM_CALENDAR.map((ex) => (
                      <li key={ex.name} className="flex items-baseline justify-between gap-3">
                        <span className="font-medium" style={{ color: tokens.text }}>{ex.name}</span>
                        <span
                          className="np-mono np-tnum shrink-0 text-[11.5px]"
                          style={{
                            color:
                              ex.tone === 'success'
                                ? tokens.success
                                : ex.tone === 'danger'
                                ? tokens.danger
                                : tokens.faint,
                          }}
                        >
                          {ex.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Saved for Revision */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: tokens.border }}>
                    <h3 className="np-serif text-[17px] font-medium" style={{ color: tokens.text }}>Saved for revision</h3>
                    <button
                      type="button"
                      onClick={() => navigateTab('Library', { savedOnly: true, docType: 'ALL' })}
                      className="text-[12px] font-medium"
                      style={{ color: tokens.primaryInk }}
                    >
                      View all
                    </button>
                  </div>
                  {savedDocuments.length === 0 ? (
                    <p className="text-[12.5px] leading-relaxed" style={{ color: tokens.faint }}>
                      Bookmark any PDF from the archive to pin it here for quick revision.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {savedDocuments.slice(0, 4).map((doc) => (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => setSelectedPdf(doc)}
                          className="flex w-full items-baseline justify-between gap-2 py-1 text-left transition-colors"
                        >
                          <span className="truncate text-[13px] font-medium" style={{ color: tokens.text }}>
                            {doc.title}
                          </span>
                          <span className="np-mono np-tnum shrink-0 text-[10.5px]" style={{ color: tokens.faint }}>
                            {doc.year}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Official Portals Directory */}
                <div className="space-y-2.5">
                  <div className="border-b pb-2" style={{ borderColor: tokens.border }}>
                    <h3 className="np-serif text-[17px] font-medium" style={{ color: tokens.text }}>Official portals</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12.5px]">
                    {OFFICIAL_PORTALS.map((link) => (
                      <a
                        key={link.label}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between py-0.5 transition-colors"
                        style={{ color: tokens.muted }}
                      >
                        <span>{link.label}</span>
                        <span className="text-[11px]" style={{ color: tokens.faint }}>↗</span>
                      </a>
                    ))}
                  </div>
                </div>
              </aside>
            </div>

            {/* Asymmetrical 5 / 7 Practice Tools Band */}
            <section className="border-t pt-10" style={{ borderColor: tokens.border }}>
              <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
                <div className="space-y-2.5 lg:col-span-5">
                  <span className="np-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: tokens.danger }}>
                    Practice tools
                  </span>
                  <h2 className="np-serif text-[28px] font-medium leading-tight sm:text-[31px]" style={{ color: tokens.text }}>
                    Switch smoothly between reading and timed recall.
                  </h2>
                  <p className="text-[14px] leading-relaxed" style={{ color: tokens.muted }}>
                    Every tool mirrors real exam conditions — without popups, coin-gating, or distracting sidebars.
                  </p>
                </div>

                <div className="divide-y border-y lg:col-span-7" style={{ borderColor: tokens.border }}>
                  {[
                    {
                      num: '01',
                      title: 'Computer-Based Mock Tests (CBT)',
                      desc: 'Bilingual English/Hindi interface, section tabs, LaTeX math, live timer, and downloadable scorecard sheets.',
                      tone: tokens.primaryInk,
                      tab: 'CBT Mocks',
                    },
                    {
                      num: '02',
                      title: 'Virtual OMR Bubble Sheet',
                      desc: 'Practice offline bubbling side-by-side with a question booklet. Toggle Strict Pen-Lock mode to prevent careless slips.',
                      tone: tokens.danger,
                      tab: 'Virtual OMR',
                    },
                    {
                      num: '03',
                      title: 'Contribute Clean PDFs',
                      desc: 'Share semester notes, lab files, or question papers. Magic-byte verification keeps the archive safe for classmates.',
                      tone: tokens.success,
                      tab: 'Upload',
                    },
                  ].map((tool) => (
                    <button
                      key={tool.num}
                      type="button"
                      onClick={() => navigateTab(tool.tab)}
                      className="np-ledger-row flex w-full items-start justify-between gap-4 px-2 py-5 text-left"
                      style={{ borderColor: tokens.border }}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span className="np-mono text-[11px] font-medium" style={{ color: tool.tone }}>
                            {tool.num}
                          </span>
                          <h3 className="np-serif text-[20px] font-medium" style={{ color: tokens.text }}>
                            {tool.title}
                          </h3>
                        </div>
                        <p className="pl-6 text-[13.5px] leading-relaxed" style={{ color: tokens.muted }}>
                          {tool.desc}
                        </p>
                      </div>
                      <span className="mt-1 shrink-0" style={{ color: tokens.faint }}>→</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Quiet Contribution Strip */}
            <section
              className="flex flex-col justify-between gap-5 rounded-[5px] border p-6 sm:flex-row sm:items-center sm:p-8"
              style={{ backgroundColor: tokens.stone, borderColor: tokens.border }}
            >
              <div className="max-w-xl space-y-1">
                <h3 className="np-serif text-[22px] font-medium" style={{ color: tokens.text }}>
                  Have clean semester notes or a recent exam paper?
                </h3>
                <p className="text-[13.5px]" style={{ color: tokens.muted }}>
                  Students across UP boards and universities keep this archive updated. Verified PDFs go live right away.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTab('Upload')}
                className="min-h-[42px] shrink-0 rounded-[4px] px-5 py-2.5 text-[13px] font-medium transition-colors"
                style={{ backgroundColor: tokens.text, color: tokens.bg }}
              >
                Contribute a PDF
              </button>
            </section>
          </div>
        )}

        {/* ----------------------------------------------------------------
            VIEW: LIBRARY — 3 / 9 FILTER RAIL + INDEX / CARDS TOGGLE
            ---------------------------------------------------------------- */}
        {activeTab === 'Library' && (
          <div className="np-view-enter space-y-6">
            <div
              className="flex flex-wrap items-end justify-between gap-4 border-b pb-4"
              style={{ borderColor: tokens.text }}
            >
              <div className="space-y-1">
                <p className="np-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: tokens.faint }}>
                  Study archive
                </p>
                <h1 className="np-serif text-[30px] font-medium leading-tight sm:text-[34px]" style={{ color: tokens.text }}>
                  {libDocType === 'PYQ'
                    ? 'Previous Year Papers'
                    : libDocType === 'Notes'
                    ? 'Semester Notes'
                    : libDocType === 'Syllabus'
                    ? 'Syllabus Archive'
                    : 'Notes, PYQs & Syllabus'}
                </h1>
              </div>

              <div
                className="inline-flex rounded-[4px] border p-0.5"
                style={{ backgroundColor: tokens.sheet, borderColor: tokens.borderStrong }}
              >
                <button
                  type="button"
                  onClick={() => setLibraryLayout('list')}
                  className="rounded-[3px] px-3 py-1 text-[12px] font-medium transition-colors"
                  style={{
                    backgroundColor: libraryLayout === 'list' ? tokens.text : 'transparent',
                    color: libraryLayout === 'list' ? tokens.bg : tokens.muted,
                  }}
                >
                  Index
                </button>
                <button
                  type="button"
                  onClick={() => setLibraryLayout('grid')}
                  className="rounded-[3px] px-3 py-1 text-[12px] font-medium transition-colors"
                  style={{
                    backgroundColor: libraryLayout === 'grid' ? tokens.text : 'transparent',
                    color: libraryLayout === 'grid' ? tokens.bg : tokens.muted,
                  }}
                >
                  Cards
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
              {/* Left Filter Rail (Desktop open, mobile collapsible) */}
              <aside className="space-y-4 lg:col-span-3">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((prev) => !prev)}
                  className="flex min-h-[42px] w-full items-center justify-between rounded-[4px] border px-3.5 py-2 text-[13px] font-medium lg:hidden"
                  style={{ backgroundColor: tokens.sheet, borderColor: tokens.borderStrong, color: tokens.text }}
                >
                  <span>Filter archive</span>
                  <span className="np-mono" style={{ color: tokens.faint }}>
                    {mobileFiltersOpen ? '−' : '+'}
                  </span>
                </button>

                <div
                  className={`${mobileFiltersOpen ? 'block' : 'hidden'} space-y-5 rounded-[5px] border p-4 lg:block`}
                  style={{ backgroundColor: tokens.stone, borderColor: tokens.border }}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="np-mono text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
                        Document type
                      </span>
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="text-[11px] font-medium hover:underline"
                        style={{ color: tokens.primaryInk }}
                      >
                        Reset
                      </button>
                    </div>

                    <div className="space-y-1 text-[13px]">
                      {[
                        { key: 'ALL', label: 'All documents', count: libraryCounts.all },
                        { key: 'Notes', label: 'Notes', count: libraryCounts.notes },
                        { key: 'PYQ', label: 'PYQ papers', count: libraryCounts.pyqs },
                        { key: 'Syllabus', label: 'Syllabus', count: libraryCounts.syllabus },
                      ].map((row) => {
                        const active = libDocType === row.key;
                        return (
                          <button
                            key={row.key}
                            type="button"
                            onClick={() => setLibDocType(row.key)}
                            className="flex w-full items-center justify-between rounded-[3px] px-2 py-1.5 text-left transition-colors"
                            style={{
                              backgroundColor: active ? tokens.sheet : 'transparent',
                              border: active ? `1px solid ${tokens.border}` : '1px solid transparent',
                              color: active ? tokens.text : tokens.muted,
                              fontWeight: active ? 600 : 400,
                            }}
                          >
                            <span>{row.label}</span>
                            <span className="np-mono np-tnum text-[11px]" style={{ color: tokens.faint }}>
                              {row.count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <hr style={{ borderColor: tokens.border }} />

                  <div className="space-y-1.5">
                    <label htmlFor="lib-branch" className="np-mono block text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
                      Branch
                    </label>
                    <select
                      id="lib-branch"
                      value={branchFilter}
                      onChange={(e) => setBranchFilter(e.target.value)}
                      className="w-full rounded-[4px] border px-2.5 py-2 text-[13px] focus:outline-none"
                      style={selectStyle}
                    >
                      <option value="">All branches</option>
                      {BRANCHES.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="lib-sem" className="np-mono block text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
                      Semester
                    </label>
                    <select
                      id="lib-sem"
                      value={semesterFilter}
                      onChange={(e) => setSemesterFilter(e.target.value)}
                      className="w-full rounded-[4px] border px-2.5 py-2 text-[13px] focus:outline-none"
                      style={selectStyle}
                    >
                      <option value="">All semesters</option>
                      {SEMESTERS.map((s) => (
                        <option key={s} value={s}>{s} Semester</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="lib-subject" className="np-mono block text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
                      Subject
                    </label>
                    <select
                      id="lib-subject"
                      value={subjectFilter}
                      onChange={(e) => setSubjectFilter(e.target.value)}
                      className="w-full rounded-[4px] border px-2.5 py-2 text-[13px] focus:outline-none"
                      style={selectStyle}
                    >
                      <option value="">All subjects</option>
                      {availableSubjects.map((sub) => (
                        <option key={sub} value={sub}>{sub}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="lib-year" className="np-mono block text-[10.5px] font-medium uppercase tracking-wider" style={{ color: tokens.faint }}>
                      Year
                    </label>
                    <select
                      id="lib-year"
                      value={yearFilter}
                      onChange={(e) => setYearFilter(e.target.value)}
                      className="w-full rounded-[4px] border px-2.5 py-2 text-[13px] focus:outline-none"
                      style={selectStyle}
                    >
                      <option value="">Any year</option>
                      {YEARS.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-[13px]" style={{ color: tokens.text }}>
                    <input
                      type="checkbox"
                      checked={savedOnly}
                      onChange={(e) => setSavedOnly(e.target.checked)}
                      className="h-4 w-4"
                      style={{ accentColor: tokens.primary }}
                    />
                    <span>Bookmarked only</span>
                  </label>
                </div>
              </aside>

              {/* Right Search + Results */}
              <div className="space-y-4 lg:col-span-9">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter by subject, title, or contributor..."
                      className="w-full rounded-[4px] border py-2.5 pl-9 pr-3 text-[13.5px] focus:outline-none"
                      style={selectStyle}
                    />
                    <span className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: tokens.faint }}>
                      <SearchIcon />
                    </span>
                  </div>
                  <div className="np-mono np-tnum shrink-0 text-[12px]" style={{ color: tokens.muted }}>
                    Showing {filteredMaterials.length} of {materials.length}
                  </div>
                </div>

                {fetchError && (
                  <div
                    className="rounded-[4px] border p-4 text-[13px] font-medium"
                    style={{ backgroundColor: tokens.dangerWash, borderColor: tokens.danger, color: tokens.danger }}
                  >
                    Could not fetch materials from Supabase: {fetchError}
                  </div>
                )}

                {loadingMaterials ? (
                  <div
                    className="divide-y rounded-[5px] border"
                    style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
                  >
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="flex items-center justify-between gap-4 p-4" style={{ borderColor: tokens.border }}>
                        <div className="flex-1 space-y-2">
                          <div className="np-skeleton h-3 w-28" />
                          <div className="np-skeleton h-4 w-3/4" />
                        </div>
                        <div className="np-skeleton h-8 w-20" />
                      </div>
                    ))}
                  </div>
                ) : filteredMaterials.length === 0 ? (
                  <div
                    className="space-y-3 rounded-[5px] border border-dashed px-6 py-12 text-center"
                    style={{ backgroundColor: tokens.sheet, borderColor: tokens.borderStrong }}
                  >
                    <p className="np-serif text-[21px] font-medium" style={{ color: tokens.text }}>
                      No papers match these filters.
                    </p>
                    <p className="mx-auto max-w-md text-[13.5px]" style={{ color: tokens.muted }}>
                      Try clearing a filter or broadening your search. If you have this PDF, upload it to help other students.
                    </p>
                    <div className="flex items-center justify-center gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="min-h-[38px] rounded-[4px] border px-4 py-1.5 text-[13px] font-medium"
                        style={{ borderColor: tokens.borderStrong, backgroundColor: tokens.sheet, color: tokens.text }}
                      >
                        Clear filters
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTab('Upload')}
                        className="min-h-[38px] rounded-[4px] px-4 py-1.5 text-[13px] font-medium"
                        style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
                      >
                        Upload PDF
                      </button>
                    </div>
                  </div>
                ) : libraryLayout === 'list' ? (
                  <div
                    className="overflow-x-auto rounded-[5px] border"
                    style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
                  >
                    <table className="w-full min-w-[640px] border-collapse text-left">
                      <thead>
                        <tr
                          className="np-mono border-b text-[10.5px] uppercase tracking-wider"
                          style={{ backgroundColor: tokens.stone, borderColor: tokens.border, color: tokens.faint }}
                        >
                          <th className="px-4 py-2.5 font-medium">Document title</th>
                          <th className="px-3 py-2.5 font-medium">Type</th>
                          <th className="px-3 py-2.5 font-medium">Details</th>
                          <th className="px-3 py-2.5 font-medium">Size</th>
                          <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="text-[13px]">
                        {filteredMaterials.map((item) => {
                          const isSaved = savedIds.includes(String(item.id));
                          const busyDl = downloadingId === item.id;
                          return (
                            <tr key={item.id} className="np-ledger-row border-t" style={{ borderColor: tokens.border }}>
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => setSelectedPdf(item)}
                                  className="text-left font-medium transition-colors hover:underline"
                                  style={{ color: tokens.text }}
                                >
                                  {item.title}
                                </button>
                                <div className="mt-0.5 text-[11.5px]" style={{ color: tokens.faint }}>
                                  {item.uploader_name || 'Anonymous'}
                                  {item.created_at ? ` · ${formatShortDate(item.created_at)}` : ''}
                                </div>
                              </td>
                              <td className="px-3 py-3">
                                <span
                                  className="np-mono text-[10.5px] font-semibold uppercase tracking-wider"
                                  style={{ color: getDocTypeInk(item.doc_type, tokens) }}
                                >
                                  {item.doc_type}
                                </span>
                              </td>
                              <td className="np-mono np-tnum px-3 py-3 text-[11.5px]" style={{ color: tokens.muted }}>
                                {item.branch} &middot; {item.semester} &middot; {item.year}
                              </td>
                              <td className="np-mono np-tnum px-3 py-3 text-[11.5px]" style={{ color: tokens.faint }}>
                                {item.file_size || 'PDF'}
                              </td>
                              <td className="whitespace-nowrap px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => toggleSaveDoc(item)}
                                  aria-label={isSaved ? 'Remove bookmark' : 'Save paper'}
                                  className="rounded-[3px] p-1.5 transition-colors"
                                  style={{ color: isSaved ? tokens.primaryInk : tokens.faint }}
                                >
                                  <BookmarkIcon filled={isSaved} />
                                </button>
                                <button
                                  type="button"
                                  disabled={busyDl}
                                  onClick={() => handleCardDownload(item)}
                                  aria-label="Download PDF"
                                  className="ml-0.5 rounded-[3px] p-1.5 transition-colors disabled:opacity-50"
                                  style={{ color: tokens.muted }}
                                >
                                  <DownloadIcon />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setShareItem(item)}
                                  className="ml-0.5 rounded-[3px] px-2 py-1 text-[12px] font-medium"
                                  style={{ color: tokens.muted }}
                                >
                                  Share
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedPdf(item)}
                                  className="ml-1 rounded-[3px] border px-2.5 py-1 text-[12px] font-medium transition-colors"
                                  style={{ borderColor: tokens.borderStrong, color: tokens.text }}
                                >
                                  Open
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  /* Asymmetrical 2-column Binder Grid */
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {filteredMaterials.map((item) => {
                      const isSaved = savedIds.includes(String(item.id));
                      const busyDl = downloadingId === item.id;
                      return (
                        <article
                          key={item.id}
                          className="flex flex-col justify-between gap-4 rounded-[5px] border p-4 transition-colors"
                          style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
                        >
                          <div className="space-y-1.5">
                            <div className="np-mono np-tnum flex items-center justify-between text-[11px]">
                              <span
                                className="font-semibold uppercase tracking-wider"
                                style={{ color: getDocTypeInk(item.doc_type, tokens) }}
                              >
                                {item.doc_type}
                              </span>
                              <span style={{ color: tokens.faint }}>
                                {item.file_size || 'PDF'} &middot; {item.year}
                              </span>
                            </div>
                            <h3 className="np-serif text-[18px] font-medium leading-snug" style={{ color: tokens.text }}>
                              {item.title}
                            </h3>
                            <p className="np-mono np-tnum text-[11.5px]" style={{ color: tokens.muted }}>
                              {item.branch} &middot; {item.semester} Sem &middot; {item.uploader_name || 'Anonymous'}
                            </p>
                          </div>

                          <div
                            className="flex items-center justify-between border-t pt-3"
                            style={{ borderColor: tokens.border }}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedPdf(item)}
                              className="text-[12.5px] font-medium"
                              style={{ color: tokens.primaryInk }}
                            >
                              Preview paper →
                            </button>
                            <div className="flex items-center gap-3 text-[12px]">
                              <button
                                type="button"
                                disabled={busyDl}
                                onClick={() => handleCardDownload(item)}
                                className="font-medium disabled:opacity-50"
                                style={{ color: tokens.muted }}
                              >
                                {busyDl ? 'Saving...' : 'Download'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setShareItem(item)}
                                className="font-medium"
                                style={{ color: tokens.muted }}
                              >
                                Share
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleSaveDoc(item)}
                                className="font-medium"
                                style={{ color: isSaved ? tokens.primaryInk : tokens.faint }}
                              >
                                {isSaved ? 'Saved' : 'Save'}
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ----------------------------------------------------------------
            VIEW: MOCK TESTS (Live Uploaded Tests + Demo Sets)
            ---------------------------------------------------------------- */}
        {activeTab === 'CBT Mocks' && (
          <div className="np-view-enter space-y-6">
            <div
              className="flex flex-wrap items-end justify-between gap-4 border-b pb-4"
              style={{ borderColor: tokens.text }}
            >
              <div className="space-y-1">
                <p className="np-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: tokens.primaryInk }}>
                  Computer-Based Testing
                </p>
                <h1 className="np-serif text-[32px] font-medium leading-tight" style={{ color: tokens.text }}>
                  Mock test desk
                </h1>
              </div>
              <button
                type="button"
                onClick={() => navigateTab('Virtual OMR')}
                className="text-[13px] font-medium"
                style={{ color: tokens.danger }}
              >
                Prefer bubble sheets? Open OMR Desk →
              </button>
            </div>

            <LiveMocksSection initialMode="ALL" tokens={tokens} />

            <div
              className="rounded-[5px] border p-3 sm:p-5"
              style={{ backgroundColor: tokens.sheet, borderColor: tokens.border }}
            >
              <div className="mb-3 space-y-0.5 px-1">
                <p className="np-mono text-[10.5px] uppercase tracking-wider" style={{ color: tokens.faint }}>
                  Built-in sets
                </p>
                <h2 className="np-serif text-[20px] font-medium" style={{ color: tokens.text }}>
                  Practice demo question papers
                </h2>
              </div>
              <div
                className={`rounded-[4px] p-2 sm:p-4 ${tokens.isDark ? 'border bg-[#F8F6F1] text-[#1A1916]' : ''}`}
                style={{ borderColor: tokens.isDark ? tokens.border : 'transparent' }}
              >
                <MockTestSection onOpenVirtualOMR={() => navigateTab('Virtual OMR')} />
              </div>
            </div>
          </div>
        )}

        {/* ----------------------------------------------------------------
            VIEW: VIRTUAL OMR DESK
            ---------------------------------------------------------------- */}
        {activeTab === 'Virtual OMR' && (
          <div className="np-view-enter space-y-6">
            <div
              className="flex flex-wrap items-end justify-between gap-4 border-b pb-4"
              style={{ borderColor: tokens.text }}
            >
              <div className="space-y-1">
                <p className="np-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: tokens.danger }}>
                  Offline simulation
                </p>
                <h1 className="np-serif text-[32px] font-medium leading-tight" style={{ color: tokens.text }}>
                  Virtual OMR desk
                </h1>
              </div>
              <button
                type="button"
                onClick={() => navigateTab('CBT Mocks')}
                className="text-[13px] font-medium"
                style={{ color: tokens.primaryInk }}
              >
                Switch to CBT Mock Tests →
              </button>
            </div>

            <div
              className={`rounded-[5px] border p-3 sm:p-5 ${tokens.isDark ? 'bg-[#F8F6F1] text-[#1A1916]' : ''}`}
              style={{
                borderColor: tokens.border,
                backgroundColor: tokens.isDark ? undefined : tokens.sheet,
              }}
            >
              <VirtualOMRSheet onOpenCBTMocks={() => navigateTab('CBT Mocks')} />
            </div>
          </div>
        )}

        {/* ----------------------------------------------------------------
            VIEW: CONTRIBUTE / UPLOAD
            ---------------------------------------------------------------- */}
        {activeTab === 'Upload' && (
          <UploadMaterialPage
            onUploadSuccess={fetchLiveMaterials}
            onGoHome={() => navigateTab('Library', { docType: 'ALL', savedOnly: false })}
            onNotify={showToast}
            tokens={tokens}
          />
        )}

        {/* ----------------------------------------------------------------
            VIEW: ADMIN MODERATION DESK
            ---------------------------------------------------------------- */}
        {activeTab === 'Admin' && (
          <AdminDashboardSection
            session={adminSession}
            idleSecondsLeft={idleSecondsLeft}
            onForceLogout={forceLogoutAdmin}
            onMaterialsChanged={fetchLiveMaterials}
            onNotify={showToast}
            tokens={tokens}
          />
        )}

        {/* Official Portals Strip (Retained cleanly inside archival frame) */}
        <div
          className={`mt-12 rounded-[5px] border p-3 sm:p-4 ${tokens.isDark ? 'bg-[#F8F6F1] text-[#1A1916]' : ''}`}
          style={{
            borderColor: tokens.border,
            backgroundColor: tokens.isDark ? undefined : tokens.sheet,
          }}
        >
          <OfficialLinksStrip />
        </div>
      </main>

      {/* ==================================================================
          GROUNDED EDITORIAL FOOTER
          ================================================================== */}
      <footer
        className="border-t pb-20 text-[12.5px] md:pb-0"
        style={{
          backgroundColor: tokens.stone,
          borderColor: tokens.border,
          color: tokens.muted,
        }}
      >
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="space-y-1">
            <div className="np-serif text-[18px] font-semibold" style={{ color: tokens.text }}>
              Notes<em className="italic" style={{ color: tokens.danger }}>PYQ</em>
            </div>
            <p className="text-[12px]" style={{ color: tokens.faint }}>
              Free, student-maintained notes, PYQs, CBT mocks &amp; OMR practice for Indian exams.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button type="button" onClick={() => navigateTab('Library', { docType: 'ALL', savedOnly: false })}>
              Library
            </button>
            <button type="button" onClick={() => navigateTab('CBT Mocks')}>Mock Tests</button>
            <button type="button" onClick={() => navigateTab('Virtual OMR')}>OMR Desk</button>
            <button type="button" onClick={() => navigateTab('Upload')}>Contribute</button>
            <button type="button" onClick={() => navigateTab('Admin')}>Admin</button>
          </div>
        </div>
      </footer>

      {/* ==================================================================
          MOBILE BOTTOM THUMB-ZONE NAVIGATION
          ================================================================== */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-stretch justify-around border-t px-1 backdrop-blur-sm md:hidden"
        style={{
          backgroundColor: tokens.navBg,
          borderColor: tokens.border,
        }}
      >
        {[
          { id: 'Home', label: 'Home', icon: 'M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5.5v-6.5h-5V21H4a1 1 0 01-1-1v-9.5z' },
          { id: 'Library', label: 'Library', icon: 'M4 19.5A2.5 2.5 0 016.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z' },
          { id: 'CBT Mocks', label: 'Mocks', icon: 'M4 5h16a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1zm4 15h8m-4-3v3' },
          { id: 'Virtual OMR', label: 'OMR', icon: 'M9 9a2 2 0 11-4 0 2 2 0 014 0zm10 0a2 2 0 11-4 0 2 2 0 014 0zM9 17a2 2 0 11-4 0 2 2 0 014 0zm10 0a2 2 0 11-4 0 2 2 0 014 0z' },
          { id: 'Upload', label: 'Upload', icon: 'M12 16V4m0 0l-4 4m4-4l4 4M4 17v1a2 2 0 002 2h12a2 2 0 002-2v-1' },
        ].map((nav) => {
          const active = activeTab === nav.id;
          return (
            <button
              key={nav.id}
              type="button"
              onClick={() => navigateTab(nav.id)}
              className="flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors"
              style={{ color: active ? tokens.primaryInk : tokens.muted }}
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d={nav.icon} />
              </svg>
              <span>{nav.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals & Non-Blocking Toast */}
      <PdfPreviewModal
        item={selectedPdf}
        isSaved={selectedPdf ? savedIds.includes(String(selectedPdf.id)) : false}
        onToggleSave={toggleSaveDoc}
        onClose={() => setSelectedPdf(null)}
        onShare={(item) => setShareItem(item)}
        onNotify={showToast}
        tokens={tokens}
      />

      <ShareMaterialModal
        item={shareItem}
        onClose={() => setShareItem(null)}
        onNotify={showToast}
        tokens={tokens}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-20 left-1/2 z-[70] max-w-[92vw] -translate-x-1/2 rounded-[4px] border px-4 py-2.5 text-[13px] font-medium md:bottom-6"
          style={{
            backgroundColor: toast.type === 'error' ? tokens.dangerSolid : tokens.text,
            borderColor: toast.type === 'error' ? tokens.dangerSolid : tokens.text,
            color: toast.type === 'error' ? '#FFFFFF' : tokens.bg,
            boxShadow: tokens.shadow,
          }}
        >
          {toast.message}
        </div>
      )}

      {/* Pass both navigation props so either version of StudyChatbot.jsx stays wired */}
      <StudyChatbot onNavigate={navigateTab} onNavigateTab={navigateTab} />
    </div>
  );
}
