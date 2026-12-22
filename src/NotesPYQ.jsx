import LiveMocksSection from './components/LiveMocksSection';
import AdminMockUploader from './components/AdminMockUploader';
import TcsMockPlayer from './components/TcsMockPlayer';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { supabase, purgeStoredAuthTokens } from './supabaseClient';
import MockTestSection from './MockTestSection';
import VirtualOMRSheet from './VirtualOMRSheet';
import OfficialLinksStrip from './OfficialLinksStrip';
import StudyChatbot from './components/StudyChatbot';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const COOLDOWN_SECONDS = 60;
const COOLDOWN_STORAGE_KEY = 'notespyq_last_upload_ts';
const ADMIN_IDLE_TIMEOUT_SEC = 10 * 60;
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCKOUT_SEC = 120;

const THEME_COLOR_STORAGE_KEY = 'notespyq_theme_color';
const THEME_MODE_STORAGE_KEY = 'notespyq_theme_mode';

const DOC_TYPES = ['Notes', 'PYQ', 'Syllabus'];
const BRANCHES = ['CSE', 'ECE', 'ME', 'Civil', 'EE', 'IT', 'Other'];
const SEMESTERS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const YEARS = ['2026', '2025', '2024', '2023', '2022', '2021', '2020', '2019', '2018'];

const ALLOWED_ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || '').trim().toLowerCase();
const SUPABASE_URL_PREFIX = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');

// THEME PRESETS (CSS-variable safe — avoids Tailwind JIT purging dynamic hex classes)
const THEME_PRESETS = {
  navy: {
    label: 'Midnight Blue',
    swatch: '#FACC15',
    primary: '#2563EB',
    primaryHover: '#1D4ED8',
    primaryText: '#FFFFFF',
    accent: '#FACC15',
    accentHover: '#EAB308',
    accentText: '#0F172A',
    darkBg: '#060E24',
    darkBgAlt: '#0E1F4D',
    darkSurface: 'rgba(15, 29, 68, 0.80)',
    darkSurfaceSolid: '#0F1D44',
    darkBorder: 'rgba(148, 163, 184, 0.24)',
    darkGlow: 'rgba(37, 99, 235, 0.34)',
    darkGlowAlt: 'rgba(250, 204, 21, 0.14)',
    lightBg: '#EEF2FF',
    lightTint: 'rgba(37, 99, 235, 0.10)',
  },
  royal: {
    label: 'Classic Blue',
    swatch: '#38BDF8',
    primary: '#1D4ED8',
    primaryHover: '#1E40AF',
    primaryText: '#FFFFFF',
    accent: '#38BDF8',
    accentHover: '#0EA5E9',
    accentText: '#0F172A',
    darkBg: '#061229',
    darkBgAlt: '#0D2554',
    darkSurface: 'rgba(12, 30, 68, 0.82)',
    darkSurfaceSolid: '#0C1E44',
    darkBorder: 'rgba(125, 211, 252, 0.24)',
    darkGlow: 'rgba(56, 189, 248, 0.26)',
    darkGlowAlt: 'rgba(29, 78, 216, 0.26)',
    lightBg: '#EFF6FF',
    lightTint: 'rgba(29, 78, 216, 0.10)',
  },
  teal: {
    label: 'Teal Fresh',
    swatch: '#2DD4BF',
    primary: '#0F766E',
    primaryHover: '#115E59',
    primaryText: '#FFFFFF',
    accent: '#2DD4BF',
    accentHover: '#14B8A6',
    accentText: '#042F2E',
    darkBg: '#041A1C',
    darkBgAlt: '#083236',
    darkSurface: 'rgba(9, 41, 44, 0.82)',
    darkSurfaceSolid: '#09292C',
    darkBorder: 'rgba(45, 212, 191, 0.24)',
    darkGlow: 'rgba(20, 184, 166, 0.30)',
    darkGlowAlt: 'rgba(56, 189, 248, 0.14)',
    lightBg: '#F0FDFA',
    lightTint: 'rgba(15, 118, 110, 0.10)',
  },
  coral: {
    label: 'Coral Pulse',
    swatch: '#FB7185',
    primary: '#E11D48',
    primaryHover: '#BE123C',
    primaryText: '#FFFFFF',
    accent: '#FB923C',
    accentHover: '#F97316',
    accentText: '#0F172A',
    darkBg: '#190A16',
    darkBgAlt: '#331229',
    darkSurface: 'rgba(42, 18, 36, 0.82)',
    darkSurfaceSolid: '#2A1224',
    darkBorder: 'rgba(251, 113, 133, 0.25)',
    darkGlow: 'rgba(225, 29, 72, 0.28)',
    darkGlowAlt: 'rgba(251, 146, 60, 0.16)',
    lightBg: '#FFF1F2',
    lightTint: 'rgba(225, 29, 72, 0.09)',
  },
  amber: {
    label: 'Amber Glow',
    swatch: '#FBBF24',
    primary: '#B45309',
    primaryHover: '#92400E',
    primaryText: '#FFFFFF',
    accent: '#FBBF24',
    accentHover: '#F59E0B',
    accentText: '#1C1917',
    darkBg: '#181106',
    darkBgAlt: '#33220B',
    darkSurface: 'rgba(41, 29, 12, 0.84)',
    darkSurfaceSolid: '#291D0C',
    darkBorder: 'rgba(251, 191, 36, 0.25)',
    darkGlow: 'rgba(245, 158, 11, 0.28)',
    darkGlowAlt: 'rgba(180, 83, 9, 0.22)',
    lightBg: '#FFFBEB',
    lightTint: 'rgba(217, 119, 6, 0.10)',
  },
};

const THEME_KEYS = Object.keys(THEME_PRESETS);

const getThemeTokens = (colorKey, mode) => {
  const preset = THEME_PRESETS[colorKey] || THEME_PRESETS.navy;
  const isDark = mode !== 'light';

  return {
    key: THEME_PRESETS[colorKey] ? colorKey : 'navy',
    label: preset.label,
    isDark,
    mode: isDark ? 'dark' : 'light',
    primary: preset.primary,
    primaryHover: preset.primaryHover,
    primaryText: preset.primaryText,
    accent: preset.accent,
    accentHover: preset.accentHover,
    accentText: preset.accentText,
    bg: isDark ? preset.darkBg : preset.lightBg,
    bgGradient: isDark
      ? `radial-gradient(circle at 12% 10%, ${preset.darkGlow} 0%, transparent 42%), radial-gradient(circle at 88% 12%, ${preset.darkGlowAlt} 0%, transparent 38%), linear-gradient(160deg, ${preset.darkBgAlt} 0%, ${preset.darkBg} 58%, #040814 100%)`
      : `radial-gradient(circle at 10% 8%, ${preset.lightTint} 0%, transparent 40%), linear-gradient(180deg, ${preset.lightBg} 0%, #F8FAFC 100%)`,
    surface: isDark ? preset.darkSurface : 'rgba(255, 255, 255, 0.96)',
    surfaceSolid: isDark ? preset.darkSurfaceSolid : '#FFFFFF',
    surfaceSubtle: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9',
    inputBg: isDark ? 'rgba(6, 14, 36, 0.72)' : '#FFFFFF',
    navBg: isDark ? 'rgba(10, 20, 48, 0.78)' : 'rgba(255, 255, 255, 0.92)',
    border: isDark ? preset.darkBorder : '#CBD5E1',
    text: isDark ? '#F8FAFC' : '#0F172A',
    muted: isDark ? '#CBD5E1' : '#475569',
    subtleText: isDark ? '#94A3B8' : '#64748B',
    shadow: isDark ? '0 12px 32px rgba(2, 6, 23, 0.42)' : '0 8px 24px rgba(15, 23, 42, 0.07)',
  };
};

// UTILITY HELPERS
const formatBytes = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  const kb = bytes / 1024;
  return `${Math.round(kb)} KB`;
};

const formatTimer = (sec) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const sanitizeText = (str, maxLen = 120) =>
  String(str || '')
    .replace(/[<>{}`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);

const sanitizeFileName = (name) =>
  name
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

const forceDownloadPdf = async (fileUrl, title, docType = 'PDF', year = '') => {
  if (!isSafeStorageUrl(fileUrl)) {
    alert('Security Warning: Blocked untrusted file URL.');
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
    return true;
  }
};

const getDocMetaColors = (docType) => {
  if (docType === 'PYQ') return { bg: 'rgba(239, 68, 68, 0.16)', text: '#F87171', solid: '#DC2626', lightText: '#B91C1C' };
  if (docType === 'Syllabus') return { bg: 'rgba(20, 184, 166, 0.16)', text: '#2DD4BF', solid: '#0F766E', lightText: '#0F766E' };
  return { bg: 'rgba(250, 204, 21, 0.18)', text: '#FACC15', solid: '#D97706', lightText: '#B45309' };
};

// LIGHTWEIGHT INLINE SVG ICONS (No extra packages needed)
const CapLogoIcon = ({ color }) => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 3L2 8.5L12 14L22 8.5L12 3Z" fill={color} />
    <path d="M6 11.2V16C6 16 8.5 18.5 12 18.5C15.5 18.5 18 16 18 16V11.2L12 14.5L6 11.2Z" fill={color} fillOpacity="0.82" />
    <path d="M21 9.5V15.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <circle cx="21" cy="16.5" r="1.3" fill={color} />
  </svg>
);

const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
);

const MoonIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

const SunIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
);

const PaletteIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="13.5" cy="6.5" r="1" fill="currentColor" />
    <circle cx="17.5" cy="10.5" r="1" fill="currentColor" />
    <circle cx="8.5" cy="7.5" r="1" fill="currentColor" />
    <circle cx="6.5" cy="12.5" r="1" fill="currentColor" />
    <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7H16c3.3 0 6-2.7 6-6 0-5-4.5-8.4-10-8.4z" />
  </svg>
);

const DocFileIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="8" y1="13" x2="16" y2="13" />
    <line x1="8" y1="17" x2="13" y2="17" />
  </svg>
);

const DownloadIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const MenuIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
    <line x1="3" y1="6" x2="21" y2="6" />
    <line x1="3" y1="12" x2="21" y2="12" />
    <line x1="3" y1="18" x2="21" y2="18" />
  </svg>
);

const CloseIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

// 0. THEME SWITCHER (5 Colour Themes + Dark/Light Mode)
function ThemeSwitcher({ themeColor, themeMode, onChangeColor, onToggleMode, tokens }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div ref={wrapRef} className="relative flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Choose theme colour"
        title="Change Theme Colour"
        className="flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-bold transition hover:opacity-90"
        style={{
          backgroundColor: tokens.surfaceSubtle,
          borderColor: tokens.border,
          color: tokens.text,
        }}
      >
        <PaletteIcon />
        <span
          className="h-3 w-3 rounded-full border border-white/60"
          style={{ backgroundColor: tokens.accent }}
        />
        <span className="hidden xl:inline">Theme</span>
      </button>

      <button
        type="button"
        onClick={onToggleMode}
        aria-label={themeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        title={themeMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        className="flex h-8 w-8 items-center justify-center rounded-full border transition hover:opacity-90"
        style={{
          backgroundColor: tokens.surfaceSubtle,
          borderColor: tokens.border,
          color: themeMode === 'dark' ? tokens.accent : tokens.text,
        }}
      >
        {themeMode === 'dark' ? <SunIcon /> : <MoonIcon />}
      </button>

      {open && (
        <div
          className="absolute right-0 top-11 z-50 w-52 rounded-2xl border p-3 backdrop-blur-xl"
          style={{
            backgroundColor: tokens.surfaceSolid,
            borderColor: tokens.border,
            boxShadow: tokens.shadow,
          }}
        >
          <p
            className="mb-2 text-[10px] font-extrabold uppercase tracking-wider"
            style={{ color: tokens.subtleText }}
          >
            Select Theme Colour
          </p>
          <div className="space-y-1.5">
            {THEME_KEYS.map((key) => {
              const p = THEME_PRESETS[key];
              const isSelected = themeColor === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    onChangeColor(key);
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition"
                  style={{
                    backgroundColor: isSelected ? `${p.primary}26` : 'transparent',
                    borderColor: isSelected ? p.accent : 'transparent',
                    color: tokens.text,
                  }}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-4 w-4 rounded-full border border-white/50"
                      style={{
                        background: `linear-gradient(135deg, ${p.primary} 0%, ${p.accent} 100%)`,
                      }}
                    />
                    <span>{p.label}</span>
                  </span>
                  {isSelected && (
                    <span className="text-[11px] font-black" style={{ color: p.accent }}>
                      Active
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="mt-2.5 border-t pt-2.5" style={{ borderColor: tokens.border }}>
            <button
              type="button"
              onClick={onToggleMode}
              className="flex w-full items-center justify-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition"
              style={{
                backgroundColor: tokens.surfaceSubtle,
                borderColor: tokens.border,
                color: tokens.text,
              }}
            >
              {themeMode === 'dark' ? <SunIcon /> : <MoonIcon />}
              <span>{themeMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// 1. ADVERTISEMENT BANNER COMPONENT
function PromoBannerCard({ item, compact = false, tokens }) {
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  if (!bannerImgFailed && !compact) {
    return (
      <div
        className="overflow-hidden rounded-2xl border"
        style={{
          borderColor: tokens.border,
          backgroundColor: tokens.surfaceSolid,
          boxShadow: tokens.shadow,
        }}
      >
        <img
          src="/banner.png"
          alt="NotesPYQ — Smart Exam Platform Banner"
          onError={() => setBannerImgFailed(true)}
          className="h-auto w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border ${compact ? 'p-3.5 sm:p-4' : 'p-4 sm:p-5'}`}
      style={{
        background: `linear-gradient(135deg, ${tokens.primary}22 0%, ${tokens.surfaceSolid} 55%, ${tokens.accent}18 100%)`,
        borderColor: tokens.border,
        boxShadow: tokens.shadow,
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CapLogoIcon color={tokens.accent} />
          <span className="text-lg font-extrabold tracking-tight sm:text-xl" style={{ color: tokens.text }}>
            Notes<span style={{ color: tokens.accent }}>pyq</span>
          </span>
          <span
            className="hidden rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider sm:inline-block"
            style={{ borderColor: tokens.border, color: tokens.muted }}
          >
            Smart Exam Platform
          </span>
        </div>

        <span
          className="rounded-full px-2.5 py-0.5 text-[11px] font-black"
          style={{ backgroundColor: tokens.accent, color: tokens.accentText }}
        >
          100% Free
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] font-bold">
        <span
          className="rounded-lg px-2.5 py-0.5"
          style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
        >
          Notes &amp; Syllabus
        </span>
        <span
          className="rounded-lg px-2.5 py-0.5"
          style={{ backgroundColor: '#DC2626', color: '#FFFFFF' }}
        >
          PYQ Papers
        </span>
        <span
          className="rounded-lg border px-2.5 py-0.5"
          style={{ borderColor: tokens.border, color: tokens.text, backgroundColor: tokens.surfaceSubtle }}
        >
          CBT Mocks &amp; OMR
        </span>
      </div>

      {item && (
        <div
          className="mt-2.5 rounded-xl border px-3 py-2"
          style={{ borderColor: tokens.border, backgroundColor: tokens.inputBg }}
        >
          <p className="truncate text-xs font-extrabold" style={{ color: tokens.accent }}>
            Shared PDF: {item.title}
          </p>
          <p className="text-[11px]" style={{ color: tokens.muted }}>
            {item.branch} • {item.semester} Sem • {item.doc_type} • {item.year}
          </p>
        </div>
      )}

      <div
        className="mt-2.5 flex items-center justify-between rounded-xl border px-3 py-1.5 text-xs font-bold"
        style={{ borderColor: tokens.border, backgroundColor: tokens.inputBg, color: tokens.text }}
      >
        <span>notespyq.vercel.app</span>
        <span className="text-[10px] font-extrabold uppercase" style={{ color: tokens.accent }}>
          Free Study Hub
        </span>
      </div>
    </div>
  );
}

// 2. SHARE MATERIAL MODAL
function ShareMaterialModal({ item, onClose, tokens }) {
  const [copied, setCopied] = useState(false);
  const [sharingNative, setSharingNative] = useState(false);

  if (!item) return null;

  const baseUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://notespyq.vercel.app';
  const shareUrl = `${baseUrl}/?doc=${encodeURIComponent(item.id)}`;

  const promoMessage =
    `NotesPYQ — Smart Exam Platform (Free)\n\n` +
    `${item.title}\n` +
    `Branch: ${item.branch} | Sem: ${item.semester} | Type: ${item.doc_type}\n\n` +
    `Direct PDF Preview & Download Link:\n${shareUrl}\n\n` +
    `Free Notes, PYQs, Syllabus, Mock Tests & Virtual OMR: ${baseUrl}`;

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(promoMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = promoMessage;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleWhatsAppShare = () => {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(promoMessage)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleNativeShareWithBanner = async () => {
    if (!navigator.share) {
      handleWhatsAppShare();
      return;
    }
    setSharingNative(true);
    try {
      const res = await fetch('/banner.png');
      if (res.ok) {
        const blob = await res.blob();
        const bannerFile = new File([blob], 'NotesPYQ-Banner.png', {
          type: blob.type || 'image/png',
        });
        if (navigator.canShare && navigator.canShare({ files: [bannerFile] })) {
          await navigator.share({
            title: `${item.title} — NotesPYQ`,
            text: promoMessage,
            files: [bannerFile],
          });
          setSharingNative(false);
          return;
        }
      }
      await navigator.share({
        title: `${item.title} — NotesPYQ`,
        text: promoMessage,
        url: shareUrl,
      });
    } catch {
      // User cancelled share dialog
    }
    setSharingNative(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5">
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border p-4 sm:p-6"
        style={{
          backgroundColor: tokens.surfaceSolid,
          borderColor: tokens.border,
          boxShadow: tokens.shadow,
        }}
      >
        <div
          className="mb-4 flex items-center justify-between border-b pb-3"
          style={{ borderColor: tokens.border }}
        >
          <div>
            <h3 className="text-lg font-extrabold" style={{ color: tokens.text }}>
              Share PDF &amp; <span style={{ color: tokens.accent }}>Promo Card</span>
            </h3>
            <p className="text-xs" style={{ color: tokens.muted }}>
              Share this document with the Notespyq promotional banner
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="flex h-8 w-8 items-center justify-center rounded-full border"
            style={{
              backgroundColor: tokens.surfaceSubtle,
              borderColor: tokens.border,
              color: tokens.text,
            }}
          >
            <CloseIcon />
          </button>
        </div>

        <PromoBannerCard item={item} tokens={tokens} />

        <div className="mt-4">
          <label
            className="mb-1 block text-[11px] font-bold uppercase tracking-wider"
            style={{ color: tokens.muted }}
          >
            Direct Shareable Link
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              onClick={(e) => e.target.select()}
              className="flex-1 rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
              style={{
                backgroundColor: tokens.inputBg,
                borderColor: tokens.border,
                color: tokens.text,
              }}
            />
            <button
              type="button"
              onClick={handleCopyText}
              className="shrink-0 rounded-xl px-3.5 py-2 text-xs font-extrabold transition"
              style={{
                backgroundColor: tokens.accent,
                color: tokens.accentText,
              }}
            >
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="rounded-xl border px-4 py-2.5 text-xs font-extrabold transition hover:opacity-90"
            style={{
              backgroundColor: '#15803D',
              borderColor: '#16A34A',
              color: '#FFFFFF',
            }}
          >
            Share on WhatsApp
          </button>

          <button
            type="button"
            disabled={sharingNative}
            onClick={handleNativeShareWithBanner}
            className="rounded-xl px-4 py-2.5 text-xs font-extrabold transition hover:opacity-90 disabled:opacity-60"
            style={{
              backgroundColor: tokens.primary,
              color: tokens.primaryText,
            }}
          >
            {sharingNative ? 'Preparing...' : 'Share Banner + Link'}
          </button>
        </div>
      </div>
    </div>
  );
}

// 3. PDF PREVIEW MODAL
function PdfPreviewModal({ item, onClose, onShare, tokens }) {
  const [downloading, setDownloading] = useState(false);

  if (!item) return null;

  const safeUrl = isSafeStorageUrl(item.file_url);
  const badge = getDocMetaColors(item.doc_type);

  const handleModalDownload = async () => {
    if (!safeUrl || downloading) return;
    setDownloading(true);
    try {
      await forceDownloadPdf(item.file_url, item.title, item.doc_type, item.year);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6">
      <div
        className="flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border"
        style={{
          backgroundColor: tokens.surfaceSolid,
          borderColor: tokens.border,
          boxShadow: tokens.shadow,
        }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"
          style={{ borderColor: tokens.border }}
        >
          <div className="min-w-0 pr-2">
            <div className="flex items-center gap-2">
              <span
                className="rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase"
                style={{
                  backgroundColor: badge.bg,
                  color: tokens.isDark ? badge.text : badge.lightText,
                }}
              >
                {item.doc_type}
              </span>
              <h3 className="truncate text-base font-extrabold" style={{ color: tokens.text }}>
                {item.title}
              </h3>
            </div>
            <p className="mt-0.5 text-xs" style={{ color: tokens.muted }}>
              {item.branch} • {item.semester} Sem • {item.subject} • {item.year}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {onShare && (
              <button
                type="button"
                onClick={() => onShare(item)}
                className="rounded-xl border px-3 py-1.5 text-xs font-bold transition"
                style={{
                  backgroundColor: tokens.surfaceSubtle,
                  borderColor: tokens.border,
                  color: tokens.text,
                }}
              >
                Share
              </button>
            )}
            {safeUrl && (
              <button
                type="button"
                disabled={downloading}
                onClick={handleModalDownload}
                className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition disabled:cursor-wait disabled:opacity-60"
                style={{
                  backgroundColor: tokens.accent,
                  color: tokens.accentText,
                }}
              >
                <DownloadIcon />
                <span>{downloading ? 'Downloading...' : 'Download PDF'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border px-3 py-1.5 text-xs font-extrabold"
              style={{
                borderColor: 'rgba(239, 68, 68, 0.5)',
                color: '#F87171',
                backgroundColor: 'rgba(239, 68, 68, 0.12)',
              }}
            >
              Close
            </button>
          </div>
        </div>

        <div className="relative flex-1 bg-slate-900/10">
          {safeUrl ? (
            <iframe
              src={`https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(item.file_url)}`}
              title={item.title}
              className="h-full w-full border-0 bg-white"
            />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center text-sm font-extrabold text-red-400">
              Security Warning: Blocked untrusted file URL.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// 4. UPLOAD STUDY MATERIAL PAGE
function UploadMaterialPage({ onUploadSuccess, onGoHome, tokens }) {
  const [docType, setDocType] = useState('Notes');
  const [branch, setBranch] = useState('');
  const [semester, setSemester] = useState('');
  const [subject, setSubject] = useState('');
  const [year, setYear] = useState('');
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
      const lastTs = Number(localStorage.getItem(COOLDOWN_STORAGE_KEY) || 0);
      if (!lastTs) {
        setCooldownLeft(0);
        return;
      }
      const elapsed = Math.floor((Date.now() - lastTs) / 1000);
      const remaining = Math.max(0, COOLDOWN_SECONDS - elapsed);
      setCooldownLeft(remaining);
    };

    updateCooldown();
    const timer = setInterval(updateCooldown, 1000);
    return () => clearInterval(timer);
  }, []);

  const validateAndSetPdf = async (file) => {
    setFileError('');
    setUploadSuccessBanner(false);

    if (!file) return;

    const hasPdfExtension = file.name.toLowerCase().endsWith('.pdf');
    const hasPdfMime = file.type === 'application/pdf';

    if (!hasPdfExtension || !hasPdfMime) {
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFileError('Invalid file format. Only genuine .pdf files are allowed.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFileError(
        `File is too large (${formatBytes(file.size)}). Maximum allowed PDF size is 10 MB.`
      );
      return;
    }

    if (file.size < 100) {
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFileError('Selected PDF file is empty or corrupted.');
      return;
    }

    try {
      const headerBuffer = await file.slice(0, 5).arrayBuffer();
      const headerSignature = new TextDecoder().decode(headerBuffer);
      if (headerSignature !== '%PDF-') {
        setPdfFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        setFileError('Security Block: This file does not have a valid PDF signature (%PDF-).');
        return;
      }
    } catch {
      setPdfFile(null);
      setFileError('Could not verify PDF file. Please select it again.');
      return;
    }

    setPdfFile(file);
  };

  const handleFileChange = (e) => validateAndSetPdf(e.target.files?.[0]);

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
      const generatedTitle = `${cleanSubject} (${docType} - ${year})`;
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

      localStorage.setItem(COOLDOWN_STORAGE_KEY, String(Date.now()));
      setCooldownLeft(COOLDOWN_SECONDS);

      setDocType('Notes');
      setBranch('');
      setSemester('');
      setSubject('');
      setYear('');
      setUploaderName('');
      setPdfFile(null);
      setCaptchaVerified(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setUploadSuccessBanner(true);

      if (onUploadSuccess) onUploadSuccess();
    } catch (err) {
      clearInterval(progressTimer);
      setSubmitError(err.message || 'Failed to upload PDF. Check your Supabase connection.');
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setUploadProgress(0), 600);
    }
  };

  const fieldStyle = {
    backgroundColor: tokens.inputBg,
    borderColor: tokens.border,
    color: tokens.text,
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div
        className="rounded-2xl border p-5 backdrop-blur-xl sm:p-7"
        style={{
          backgroundColor: tokens.surface,
          borderColor: tokens.border,
          boxShadow: tokens.shadow,
        }}
      >
        <div
          className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b pb-4"
          style={{ borderColor: tokens.border }}
        >
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl" style={{ color: tokens.text }}>
              Upload <span style={{ color: tokens.accent }}>Study Material</span>
            </h2>
            <p className="mt-1 text-xs" style={{ color: tokens.muted }}>
              Contribute clean Notes, PYQs, or Syllabus PDFs — verified uploads publish immediately.
            </p>
          </div>
          <span
            className="rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider"
            style={{ backgroundColor: `${tokens.primary}26`, color: tokens.accent, border: `1px solid ${tokens.border}` }}
          >
            Instant Publish • Verified PDF
          </span>
        </div>

        {uploadSuccessBanner && (
          <div
            className="mb-6 flex flex-col items-start justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
            style={{ backgroundColor: 'rgba(21, 128, 61, 0.16)', borderColor: '#22C55E' }}
          >
            <div>
              <p className="text-sm font-extrabold text-emerald-400">Uploaded &amp; Live Now</p>
              <p className="mt-0.5 text-xs" style={{ color: tokens.muted }}>
                Your PDF is now live in the student library.
              </p>
            </div>
            {onGoHome && (
              <button
                type="button"
                onClick={onGoHome}
                className="shrink-0 rounded-xl px-3.5 py-2 text-xs font-extrabold"
                style={{ backgroundColor: tokens.accent, color: tokens.accentText }}
              >
                View Library →
              </button>
            )}
          </div>
        )}

        {submitError && (
          <div className="mb-6 rounded-xl border border-red-500/50 bg-red-500/15 p-4 text-xs font-bold text-red-400">
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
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

          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider" style={{ color: tokens.muted }}>
              1. Document Type <span className="text-red-400">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {DOC_TYPES.map((type) => {
                const active = docType === type;
                return (
                  <label
                    key={type}
                    className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-3 text-xs font-extrabold transition sm:text-sm ${
                      isSubmitting ? 'pointer-events-none opacity-60' : ''
                    }`}
                    style={{
                      backgroundColor: active ? tokens.primary : tokens.inputBg,
                      borderColor: active ? tokens.accent : tokens.border,
                      color: active ? tokens.primaryText : tokens.text,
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
            <div>
              <label htmlFor="branch" className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: tokens.muted }}>
                2. Branch <span className="text-red-400">*</span>
              </label>
              <select
                id="branch"
                required
                disabled={isSubmitting}
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold focus:outline-none disabled:opacity-60"
                style={fieldStyle}
              >
                <option value="">Select Branch...</option>
                {BRANCHES.map((b) => (
                  <option key={b} value={b} style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="semester" className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: tokens.muted }}>
                3. Semester <span className="text-red-400">*</span>
              </label>
              <select
                id="semester"
                required
                disabled={isSubmitting}
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold focus:outline-none disabled:opacity-60"
                style={fieldStyle}
              >
                <option value="">Select Semester...</option>
                {SEMESTERS.map((sem) => (
                  <option key={sem} value={sem} style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>
                    {sem} Semester
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="subject" className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: tokens.muted }}>
                4. Subject Name <span className="text-red-400">*</span>
              </label>
              <input
                id="subject"
                type="text"
                maxLength={120}
                required
                disabled={isSubmitting}
                placeholder="e.g., Operating Systems / Complete 3rd Sem Syllabus"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold focus:outline-none disabled:opacity-60"
                style={fieldStyle}
              />
            </div>

            <div>
              <label htmlFor="year" className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: tokens.muted }}>
                5. Year <span className="text-red-400">*</span>
              </label>
              <select
                id="year"
                required
                disabled={isSubmitting}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold focus:outline-none disabled:opacity-60"
                style={fieldStyle}
              >
                <option value="">Select Year...</option>
                {YEARS.map((y) => (
                  <option key={y} value={y} style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="uploaderName" className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: tokens.muted }}>
              6. Uploader Name <span className="font-normal opacity-70">(Optional)</span>
            </label>
            <input
              id="uploaderName"
              type="text"
              maxLength={60}
              disabled={isSubmitting}
              placeholder="Your name or leave blank for Anonymous"
              value={uploaderName}
              onChange={(e) => setUploaderName(e.target.value)}
              className="w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold focus:outline-none disabled:opacity-60"
              style={fieldStyle}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: tokens.muted }}>
                Attach Study PDF <span className="text-red-400">*</span>
              </span>
              <span className="text-xs font-bold" style={{ color: tokens.accent }}>
                Genuine PDF only • Max 10 MB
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
                className={`cursor-pointer rounded-2xl border-2 border-dashed p-7 text-center transition ${
                  isSubmitting ? 'pointer-events-none opacity-60' : ''
                }`}
                style={{
                  borderColor: isDragging ? tokens.accent : tokens.border,
                  backgroundColor: isDragging ? `${tokens.primary}20` : tokens.inputBg,
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf"
                  disabled={isSubmitting}
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div
                  className="mx-auto mb-2.5 flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: `${tokens.primary}26`, color: tokens.accent }}
                >
                  <DocFileIcon />
                </div>
                <p className="text-sm font-extrabold" style={{ color: tokens.text }}>
                  Drag &amp; drop your PDF here, or{' '}
                  <span className="underline" style={{ color: tokens.accent }}>
                    browse file
                  </span>
                </p>
                <p className="mt-1 text-xs" style={{ color: tokens.muted }}>
                  Only genuine PDF files allowed • Max size: 10 MB
                </p>
              </div>
            ) : (
              <div
                className="flex items-center justify-between gap-3 rounded-2xl border p-4"
                style={{ backgroundColor: tokens.inputBg, borderColor: tokens.border }}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-600 text-xs font-black text-white">
                    PDF
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold" style={{ color: tokens.text }}>
                      {pdfFile.name}
                    </p>
                    <p className="text-xs font-semibold" style={{ color: tokens.accent }}>
                      {formatBytes(pdfFile.size)} • Signature Verified (%PDF)
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleRemoveFile}
                  className="shrink-0 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-400 transition hover:bg-red-500 hover:text-white disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            )}

            {fileError && (
              <p className="mt-2 rounded-xl border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs font-bold text-red-400">
                {fileError}
              </p>
            )}
          </div>

          <div
            className="rounded-xl border p-3.5"
            style={{ backgroundColor: tokens.inputBg, borderColor: tokens.border }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={captchaVerified}
                  disabled={isSubmitting}
                  onChange={() => !isSubmitting && setCaptchaVerified((prev) => !prev)}
                  className="h-5 w-5"
                  style={{ accentColor: tokens.primary }}
                />
                <div>
                  <span className="block text-xs font-bold" style={{ color: tokens.text }}>
                    Verify you are human (Anti-Spam Check)
                  </span>
                  <span className="block text-[11px]" style={{ color: tokens.muted }}>
                    Tick to confirm genuine study material upload
                  </span>
                </div>
              </label>

              <span
                className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase"
                style={{
                  backgroundColor: captchaVerified ? 'rgba(34,197,94,0.18)' : tokens.surfaceSubtle,
                  color: captchaVerified ? '#4ADE80' : tokens.muted,
                }}
              >
                {captchaVerified ? 'Verified' : 'Pending'}
              </span>
            </div>
          </div>

          {isSubmitting && (
            <div className="rounded-xl border p-3" style={{ backgroundColor: tokens.inputBg, borderColor: tokens.border }}>
              <div className="mb-1.5 flex justify-between text-xs font-bold" style={{ color: tokens.accent }}>
                <span>Publishing PDF Live...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%`, backgroundColor: tokens.primary }}
                />
              </div>
            </div>
          )}

          {cooldownLeft > 0 && (
            <div className="rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-300">
              Anti-spam cooldown active: Please wait {cooldownLeft}s before submitting another PDF.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <button
              type="submit"
              disabled={!isFormValid || isSubmitting}
              className="rounded-xl px-6 py-3 text-sm font-extrabold transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
              style={{
                backgroundColor: tokens.accent,
                color: tokens.accentText,
              }}
            >
              {isSubmitting ? 'Publishing Live...' : 'Upload & Publish Live'}
            </button>

            <span className="text-xs font-semibold" style={{ color: tokens.muted }}>
              Auto-approved • Spam files can be removed by Admin
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}

// 5. HARDENED ADMIN DASHBOARD
function AdminDashboardSection({
  session,
  idleSecondsLeft,
  onForceLogout,
  onMaterialsChanged,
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
  const [previewItem, setPreviewItem] = useState(null);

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
    const { data, error } = await supabase
      .from('materials')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) setAllMaterials(data);
    setLoadingTable(false);
  };

  const fetchAdminMockTests = async () => {
    if (!session) return;
    const { data, error } = await supabase
      .from('mock_tests')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      setMockTestsList(data);
      if (!selectedTestId && data.length > 0) setSelectedTestId(data[0].id);
    }
  };

  const loadAllMockTests = async () => {
    setMockApiError('');
    try {
      const res = await fetch('/api/mock-engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'list-tests' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMockApiError(
          `Mock Engine API error (HTTP ${res.status}): ${data?.error || 'Could not load tests.'}`
        );
        return;
      }
      if (Array.isArray(data?.tests)) {
        setMockTestsList(data.tests);
        if (data.tests.length > 0) {
          setSelectedTestId((prev) => prev || data.tests[0].id);
        }
      }
    } catch (err) {
      setMockApiError(`Mock Engine API unreachable: ${err.message}`);
    }
  };

  useEffect(() => {
    if (session) {
      fetchAdminMaterials();
      fetchAdminMockTests();
    } else {
      setAllMaterials([]);
      setMockTestsList([]);
      setMockApiError('');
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
      setAuthError('Access Denied: This email is not on the authorized Admin list.');
      return;
    }

    setAuthLoading(true);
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
      setAuthError('Security Alert: Unauthorized email detected. Session terminated.');
    } else {
      setFailedAttempts(0);
      setPassword('');
    }
    setAuthLoading(false);
  };

  const handleRejectAndDelete = async (item) => {
    if (!session) return;
    const confirmed = window.confirm(
      `Reject and permanently delete "${item.title}" PDF from live portal & storage?`
    );
    if (!confirmed) return;

    setActionLoadingId(item.id);
    if (item.file_path) {
      await supabase.storage.from('study-pdfs').remove([item.file_path]);
    }
    const { error } = await supabase.from('materials').delete().eq('id', item.id);
    if (!error) {
      await fetchAdminMaterials();
      if (onMaterialsChanged) onMaterialsChanged();
    } else {
      alert(`Reject failed: ${error.message}`);
    }
    setActionLoadingId(null);
  };

  const handleCreateMockTest = async (e) => {
    e.preventDefault();
    setMtStatusMsg('');
    if (!mtTitle.trim()) return;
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
      setMtStatusMsg(`Error: ${error.message} (Check if mock_tests SQL table exists)`);
    } else {
      setMtTitle('');
      setMtStatusMsg(`Mock Test "${data.title}" created. Add questions below.`);
      await fetchAdminMockTests();
      setSelectedTestId(data.id);
    }
  };

  const handleAddMockQuestion = async (e) => {
    e.preventDefault();
    setMtStatusMsg('');
    if (!selectedTestId || !qText.trim() || !qA.trim() || !qB.trim() || !qC.trim() || !qD.trim()) {
      setMtStatusMsg('Please select a Mock Test and fill in the question along with all 4 options.');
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

      const data = await res.json();
      if (!res.ok) {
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
      setMtStatusMsg(`Question added successfully. Total questions in this test: ${data.totalQuestions}`);
    } catch (err) {
      setMtStatusMsg(`Network Error: ${err.message}`);
    }
  };

  const fieldStyle = {
    backgroundColor: tokens.inputBg,
    borderColor: tokens.border,
    color: tokens.text,
  };

  if (!session) {
    return (
      <div className="mx-auto max-w-md py-6">
        <div
          className="rounded-2xl border p-6 backdrop-blur-xl sm:p-7"
          style={{
            backgroundColor: tokens.surface,
            borderColor: tokens.border,
            boxShadow: tokens.shadow,
          }}
        >
          <div className="mb-5 border-b pb-4" style={{ borderColor: tokens.border }}>
            <div className="flex items-center justify-between gap-2">
              <span
                className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase"
                style={{ backgroundColor: 'rgba(239,68,68,0.16)', color: '#F87171' }}
              >
                Zero-Storage RAM Session
              </span>
              <span className="text-[11px] font-bold" style={{ color: tokens.accent }}>
                Auto-Logout Active
              </span>
            </div>
            <h2 className="mt-2.5 text-2xl font-extrabold" style={{ color: tokens.text }}>
              Admin <span style={{ color: tokens.accent }}>Sign In</span>
            </h2>
            <p className="mt-1 text-xs" style={{ color: tokens.muted }}>
              Session logs out automatically when the browser tab is refreshed or closed.
            </p>
          </div>

          {authError && (
            <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/15 p-3 text-xs font-bold text-red-400">
              {authError}
            </div>
          )}

          {lockoutLeft > 0 && (
            <div className="mb-4 rounded-xl border border-amber-400/50 bg-amber-500/15 p-3 text-xs font-bold text-amber-300">
              Security Lockout: Please try again in {lockoutLeft}s.
            </div>
          )}

          <form onSubmit={handleAdminLogin} autoComplete="off" className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: tokens.muted }}>
                Admin Email
              </label>
              <input
                type="email"
                required
                autoComplete="off"
                disabled={lockoutLeft > 0}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@notespyq.edu"
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold focus:outline-none disabled:opacity-50"
                style={fieldStyle}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: tokens.muted }}>
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="new-password"
                disabled={lockoutLeft > 0}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold focus:outline-none disabled:opacity-50"
                style={fieldStyle}
              />
            </div>

            <button
              type="submit"
              disabled={authLoading || lockoutLeft > 0}
              className="w-full rounded-xl py-3 text-sm font-extrabold transition hover:opacity-90 disabled:opacity-50"
              style={{
                backgroundColor: tokens.accent,
                color: tokens.accentText,
              }}
            >
              {authLoading ? 'Verifying...' : 'Unlock Admin Dashboard →'}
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
    <div className="space-y-5">
      {/* Admin Header & Live Metric Cards */}
      <div
        className="rounded-2xl border p-5 backdrop-blur-xl"
        style={{
          backgroundColor: tokens.surface,
          borderColor: tokens.border,
          boxShadow: tokens.shadow,
        }}
      >
        <div
          className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b pb-4"
          style={{ borderColor: tokens.border }}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-extrabold" style={{ color: tokens.text }}>
                Admin <span style={{ color: tokens.accent }}>Dashboard</span>
              </h2>
              <span
                className="rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                style={{
                  backgroundColor: tokens.surfaceSubtle,
                  borderColor: tokens.border,
                  color: tokens.muted,
                }}
              >
                Auto-Lock: {formatTimer(idleSecondsLeft)}
              </span>
            </div>
            <p className="mt-1 text-xs" style={{ color: tokens.muted }}>
              RAM-only session active • Logs out automatically on refresh or tab close
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAdminSubTab('PDFS')}
              className="rounded-xl border px-3.5 py-2 text-xs font-extrabold transition"
              style={{
                backgroundColor: adminSubTab === 'PDFS' ? tokens.primary : tokens.surfaceSubtle,
                borderColor: adminSubTab === 'PDFS' ? tokens.accent : tokens.border,
                color: adminSubTab === 'PDFS' ? tokens.primaryText : tokens.text,
              }}
            >
              Moderate PDFs ({allMaterials.length})
            </button>
            <button
              type="button"
              onClick={() => setAdminSubTab('MOCKS')}
              className="rounded-xl border px-3.5 py-2 text-xs font-extrabold transition"
              style={{
                backgroundColor: adminSubTab === 'MOCKS' ? tokens.primary : tokens.surfaceSubtle,
                borderColor: adminSubTab === 'MOCKS' ? tokens.accent : tokens.border,
                color: adminSubTab === 'MOCKS' ? tokens.primaryText : tokens.text,
              }}
            >
              + Add Mock Tests
            </button>
            <button
              type="button"
              onClick={onForceLogout}
              className="rounded-xl border border-red-500/50 bg-red-600 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-red-700"
            >
              Lock &amp; Logout
            </button>
          </div>
        </div>

        {/* Dynamic Overview Stats */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: 'Total PDFs', value: allMaterials.length, color: tokens.primary },
            { label: 'Notes Uploaded', value: notesCount, color: '#D97706' },
            { label: 'PYQ Papers', value: pyqCount, color: '#DC2626' },
            { label: 'Mock Tests / Syllabus', value: `${mockTestsList.length} / ${syllabusCount}`, color: '#0F766E' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border p-4"
              style={{
                background: `linear-gradient(135deg, ${stat.color}28 0%, ${tokens.inputBg} 90%)`,
                borderColor: tokens.border,
              }}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: tokens.muted }}>
                {stat.label}
              </p>
              <p className="mt-1 text-2xl font-black" style={{ color: tokens.text }}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {adminSubTab === 'MOCKS' ? (
        <div className="space-y-5">
          {mockApiError && (
            <div className="rounded-xl border border-red-500/50 bg-red-500/15 p-3.5 text-xs font-bold text-red-400">
              {mockApiError}
            </div>
          )}

          {mtStatusMsg && (
            <div
              className="rounded-xl border p-3.5 text-xs font-bold"
              style={{
                backgroundColor: `${tokens.primary}20`,
                borderColor: tokens.accent,
                color: tokens.text,
              }}
            >
              {mtStatusMsg}
            </div>
          )}

          {/* Contrast-safe wrapper only when dark mode is active until AdminMockUploader.jsx is converted */}
          <div
            className={`rounded-2xl border p-3 sm:p-4 ${tokens.isDark ? 'bg-[#F8FAFC] text-[#111827]' : ''}`}
            style={{
              borderColor: tokens.border,
              backgroundColor: tokens.isDark ? undefined : tokens.surface,
            }}
          >
            <AdminMockUploader onTestCreated={loadAllMockTests} />
          </div>

          {/* Create New Mock Test Form */}
          <form
            onSubmit={handleCreateMockTest}
            className="rounded-2xl border p-5 backdrop-blur-xl"
            style={{
              backgroundColor: tokens.surface,
              borderColor: tokens.border,
              boxShadow: tokens.shadow,
            }}
          >
            <h3 className="mb-3.5 text-base font-extrabold" style={{ color: tokens.accent }}>
              1. Create New Exam Mock Test
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={mtCode}
                onChange={(e) => setMtCode(e.target.value)}
                className="rounded-xl border px-3 py-2.5 text-xs font-bold focus:outline-none"
                style={fieldStyle}
              >
                {[
                  'SSC CGL', 'SSC CHSL', 'SSC MTS', 'SSC GD',
                  'RRB NTPC', 'RRB Group D', 'RRB ALP',
                  'IBPS PO/Clerk', 'SBI PO/Clerk', 'DSSSB',
                  'UPSC CSE', 'NDA & NA', 'UPSC CDS', 'CAPF AC', 'UPSC IFoS', 'UPSC ESE', 'Geo-Scientist',
                  'UPSSSC PET', 'UPPSC PCS', 'UPPSC RO/ARO', 'UP Police Constable', 'UP Police SI', 'UPSSSC Lekhpal', 'UPSSSC VDO',
                  'NEET UG', 'CTET', 'CLAT UG', 'BPSC', 'MPPSC', 'RPSC RAS', 'UKPSC',
                ].map((c) => (
                  <option key={c} value={c} style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Test Title (e.g., SSC CGL Tier-I Full Mock #1)"
                value={mtTitle}
                onChange={(e) => setMtTitle(e.target.value)}
                className="rounded-xl border px-3 py-2.5 text-xs font-semibold focus:outline-none sm:col-span-2"
                style={fieldStyle}
              />
              <select
                value={mtMode}
                onChange={(e) => setMtMode(e.target.value)}
                className="rounded-xl border px-3 py-2.5 text-xs font-bold focus:outline-none"
                style={fieldStyle}
              >
                <option value="CBT" style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>CBT</option>
                <option value="OMR" style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>OMR BASED</option>
              </select>
              <input
                type="number"
                value={mtTotalQs}
                onChange={(e) => setMtTotalQs(e.target.value)}
                placeholder="Total Qs"
                className="rounded-xl border px-3 py-2.5 text-xs font-semibold focus:outline-none"
                style={fieldStyle}
              />
              <input
                type="number"
                value={mtDuration}
                onChange={(e) => setMtDuration(e.target.value)}
                placeholder="Duration (mins)"
                className="rounded-xl border px-3 py-2.5 text-xs font-semibold focus:outline-none"
                style={fieldStyle}
              />
              <input
                type="number"
                step="0.01"
                value={mtPosMarks}
                onChange={(e) => setMtPosMarks(e.target.value)}
                placeholder="+Marks"
                className="rounded-xl border px-3 py-2.5 text-xs font-semibold focus:outline-none"
                style={fieldStyle}
              />
              <input
                type="number"
                step="0.01"
                value={mtNegMarks}
                onChange={(e) => setMtNegMarks(e.target.value)}
                placeholder="-Negative"
                className="rounded-xl border px-3 py-2.5 text-xs font-semibold focus:outline-none"
                style={fieldStyle}
              />
              <button
                type="submit"
                className="rounded-xl px-4 py-2.5 text-xs font-extrabold transition hover:opacity-90"
                style={{ backgroundColor: tokens.primary, color: tokens.primaryText }}
              >
                + Save Mock Test
              </button>
            </div>
          </form>

          {/* Add Question to Mock Test */}
          <form
            onSubmit={handleAddMockQuestion}
            className="rounded-2xl border p-5 backdrop-blur-xl"
            style={{
              backgroundColor: tokens.surface,
              borderColor: tokens.border,
              boxShadow: tokens.shadow,
            }}
          >
            <h3 className="mb-3.5 text-base font-extrabold" style={{ color: tokens.text }}>
              2. Add Question to Mock Test
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select
                value={selectedTestId}
                onChange={(e) => setSelectedTestId(e.target.value)}
                className="rounded-xl border px-3 py-2.5 text-xs font-bold focus:outline-none"
                style={fieldStyle}
              >
                <option value="" style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>
                  Select Created Mock Test...
                </option>
                {mockTestsList.map((t) => (
                  <option key={t.id} value={t.id} style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>
                    [{t.exam_code || t.exam_name || 'EXAM'}] {t.title} ({t.total_questions ?? 0} Qs)
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={qSection}
                onChange={(e) => setQSection(e.target.value)}
                placeholder="Section (e.g., Polity / Quant / Reasoning)"
                className="rounded-xl border px-3 py-2.5 text-xs font-semibold focus:outline-none"
                style={fieldStyle}
              />
              <textarea
                rows={2}
                required
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                placeholder="Enter Question Text..."
                className="rounded-xl border px-3 py-2.5 text-xs font-semibold focus:outline-none sm:col-span-2"
                style={fieldStyle}
              />
              <input
                type="text"
                required
                value={qA}
                onChange={(e) => setQA(e.target.value)}
                placeholder="Option A"
                className="rounded-xl border px-3 py-2.5 text-xs font-semibold focus:outline-none"
                style={fieldStyle}
              />
              <input
                type="text"
                required
                value={qB}
                onChange={(e) => setQB(e.target.value)}
                placeholder="Option B"
                className="rounded-xl border px-3 py-2.5 text-xs font-semibold focus:outline-none"
                style={fieldStyle}
              />
              <input
                type="text"
                required
                value={qC}
                onChange={(e) => setQC(e.target.value)}
                placeholder="Option C"
                className="rounded-xl border px-3 py-2.5 text-xs font-semibold focus:outline-none"
                style={fieldStyle}
              />
              <input
                type="text"
                required
                value={qD}
                onChange={(e) => setQD(e.target.value)}
                placeholder="Option D"
                className="rounded-xl border px-3 py-2.5 text-xs font-semibold focus:outline-none"
                style={fieldStyle}
              />
              <select
                value={qCorrect}
                onChange={(e) => setQCorrect(e.target.value)}
                className="rounded-xl border px-3 py-2.5 text-xs font-bold focus:outline-none"
                style={fieldStyle}
              >
                <option value="A" style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>Correct Answer: A</option>
                <option value="B" style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>Correct Answer: B</option>
                <option value="C" style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>Correct Answer: C</option>
                <option value="D" style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>Correct Answer: D</option>
              </select>
              <input
                type="text"
                value={qExp}
                onChange={(e) => setQExp(e.target.value)}
                placeholder="Short Explanation (Optional)"
                className="rounded-xl border px-3 py-2.5 text-xs font-semibold focus:outline-none"
                style={fieldStyle}
              />
            </div>
            <button
              type="submit"
              className="mt-4 rounded-xl px-5 py-2.5 text-xs font-extrabold transition hover:opacity-90"
              style={{ backgroundColor: tokens.accent, color: tokens.accentText }}
            >
              + Add Question to Test
            </button>
          </form>
        </div>
      ) : (
        <div
          className="rounded-2xl border p-5 backdrop-blur-xl"
          style={{
            backgroundColor: tokens.surface,
            borderColor: tokens.border,
            boxShadow: tokens.shadow,
          }}
        >
          <div className="mb-4 flex flex-wrap gap-2">
            {['ALL', 'Notes', 'PYQ', 'Syllabus'].map((t) => {
              const active = typeFilter === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className="rounded-xl border px-3 py-1.5 text-xs font-bold transition"
                  style={{
                    backgroundColor: active ? tokens.primary : tokens.surfaceSubtle,
                    borderColor: active ? tokens.accent : tokens.border,
                    color: active ? tokens.primaryText : tokens.text,
                  }}
                >
                  {t === 'ALL' ? `All Live (${allMaterials.length})` : t}
                </button>
              );
            })}
          </div>

          <div className="overflow-x-auto rounded-xl border" style={{ borderColor: tokens.border }}>
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr
                  className="border-b text-[11px] font-extrabold uppercase tracking-wider"
                  style={{
                    borderColor: tokens.border,
                    backgroundColor: tokens.surfaceSubtle,
                    color: tokens.muted,
                  }}
                >
                  <th className="px-4 py-3">Title &amp; Uploader</th>
                  <th className="px-3 py-3">Type</th>
                  <th className="px-3 py-3">Branch</th>
                  <th className="px-3 py-3">Sem</th>
                  <th className="px-3 py-3">Year</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loadingTable ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-sm font-bold" style={{ color: tokens.accent }}>
                      Loading live materials...
                    </td>
                  </tr>
                ) : displayedRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-sm" style={{ color: tokens.muted }}>
                      No uploads found in this filter.
                    </td>
                  </tr>
                ) : (
                  displayedRows.map((row) => {
                    const busy = actionLoadingId === row.id;
                    const badge = getDocMetaColors(row.doc_type);

                    return (
                      <tr key={row.id} className="border-t" style={{ borderColor: tokens.border }}>
                        <td className="px-4 py-3">
                          <p className="font-bold" style={{ color: tokens.text }}>
                            {row.title}
                          </p>
                          <p className="text-xs" style={{ color: tokens.muted }}>
                            By {row.uploader_name || 'Anonymous'} • {row.file_size || 'PDF'}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className="rounded-md px-2 py-0.5 text-[11px] font-bold uppercase"
                            style={{
                              backgroundColor: badge.bg,
                              color: tokens.isDark ? badge.text : badge.lightText,
                            }}
                          >
                            {row.doc_type}
                          </span>
                        </td>
                        <td className="px-3 py-3 font-semibold" style={{ color: tokens.text }}>
                          {row.branch}
                        </td>
                        <td className="px-3 py-3 font-semibold" style={{ color: tokens.text }}>
                          {row.semester}
                        </td>
                        <td className="px-3 py-3 font-semibold" style={{ color: tokens.text }}>
                          {row.year}
                        </td>
                        <td className="px-3 py-3">
                          <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-emerald-400">
                            Live
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPreviewItem(row)}
                              className="rounded-lg border px-2.5 py-1 text-xs font-bold"
                              style={{
                                backgroundColor: tokens.surfaceSubtle,
                                borderColor: tokens.border,
                                color: tokens.text,
                              }}
                            >
                              Preview
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleRejectAndDelete(row)}
                              className="rounded-lg bg-red-600 px-3 py-1 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              {busy ? 'Deleting...' : 'Delete'}
                            </button>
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

      <PdfPreviewModal item={previewItem} onClose={() => setPreviewItem(null)} tokens={tokens} />
    </div>
  );
}

// 6. MAIN APPLICATION SHELL
export default function NotesPYQ() {
  const initialDocParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('doc')
      : null;

  const [themeColor, setThemeColor] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_COLOR_STORAGE_KEY);
      return saved && THEME_PRESETS[saved] ? saved : 'navy';
    } catch {
      return 'navy';
    }
  });

  const [themeMode, setThemeMode] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_MODE_STORAGE_KEY);
      return saved === 'light' || saved === 'dark' ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });

  const tokens = useMemo(() => getThemeTokens(themeColor, themeMode), [themeColor, themeMode]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_COLOR_STORAGE_KEY, themeColor);
    } catch {
      // Ignore storage errors
    }
  }, [themeColor]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_MODE_STORAGE_KEY, themeMode);
    } catch {
      // Ignore storage errors
    }
  }, [themeMode]);

  // Expose full theme CSS variables on :root so child modules inherit the active theme seamlessly
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--np-mode', tokens.mode);
    root.style.setProperty('--np-bg', tokens.bg);
    root.style.setProperty('--np-bg-gradient', tokens.bgGradient);
    root.style.setProperty('--np-surface', tokens.surfaceSolid);
    root.style.setProperty('--np-surface-glass', tokens.surface);
    root.style.setProperty('--np-surface-subtle', tokens.surfaceSubtle);
    root.style.setProperty('--np-input-bg', tokens.inputBg);
    root.style.setProperty('--np-nav-bg', tokens.navBg);
    root.style.setProperty('--np-border', tokens.border);
    root.style.setProperty('--np-text', tokens.text);
    root.style.setProperty('--np-muted', tokens.muted);
    root.style.setProperty('--np-subtle-text', tokens.subtleText);
    root.style.setProperty('--np-primary', tokens.primary);
    root.style.setProperty('--np-primary-hover', tokens.primaryHover);
    root.style.setProperty('--np-primary-text', tokens.primaryText);
    root.style.setProperty('--np-accent', tokens.accent);
    root.style.setProperty('--np-accent-text', tokens.accentText);
    root.style.setProperty('--np-shadow', tokens.shadow);
  }, [tokens]);

  const [showSharedBanner, setShowSharedBanner] = useState(Boolean(initialDocParam));
  const [activeTab, setActiveTab] = useState('Home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [materials, setMaterials] = useState([]);
  const [loadingMaterials, setLoadingMaterials] = useState(true);
  const [fetchError, setFetchError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');

  const [selectedPdf, setSelectedPdf] = useState(null);
  const [shareItem, setShareItem] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [adminSession, setAdminSession] = useState(null);
  const [idleSecondsLeft, setIdleSecondsLeft] = useState(ADMIN_IDLE_TIMEOUT_SEC);

  const libraryRef = useRef(null);

  const handleCardDownload = async (item) => {
    if (downloadingId === item.id) return;
    setDownloadingId(item.id);
    try {
      await forceDownloadPdf(item.file_url, item.title, item.doc_type, item.year);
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
      // Ignore signOut network errors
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

  const availableSubjects = useMemo(() => {
    const set = new Set(materials.map((m) => m.subject).filter(Boolean));
    return Array.from(set).sort();
  }, [materials]);

  const libraryStats = useMemo(() => {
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

  const filteredMaterials = useMemo(() => {
    return materials.filter((item) => {
      if (activeTab === 'Notes' && item.doc_type !== 'Notes') return false;
      if (activeTab === 'PYQs' && item.doc_type !== 'PYQ') return false;
      if (activeTab === 'Syllabus' && item.doc_type !== 'Syllabus') return false;
      if (branchFilter && item.branch !== branchFilter) return false;
      if (semesterFilter && item.semester !== semesterFilter) return false;
      if (subjectFilter && item.subject !== subjectFilter) return false;
      if (yearFilter && String(item.year) !== yearFilter) return false;

      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const hay = `${item.title} ${item.doc_type} ${item.subject} ${item.branch} ${item.semester} ${item.year}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [materials, activeTab, branchFilter, semesterFilter, subjectFilter, yearFilter, searchQuery]);

  const resetFilters = () => {
    setSearchQuery('');
    setBranchFilter('');
    setSemesterFilter('');
    setSubjectFilter('');
    setYearFilter('');
  };

  const navigateTab = (tab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHeroSearchSubmit = (e) => {
    e.preventDefault();
    libraryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const NAV_TABS = ['Home', 'Notes', 'PYQs', 'Syllabus', 'CBT Mocks', 'Virtual OMR'];

  const selectStyle = {
    backgroundColor: tokens.inputBg,
    borderColor: tokens.border,
    color: tokens.text,
  };

  const renderMaterialCard = (item) => {
    const badge = getDocMetaColors(item.doc_type);
    const isDownloading = downloadingId === item.id;

    return (
      <article
        key={item.id}
        className="flex flex-col justify-between rounded-2xl border p-4 backdrop-blur-xl transition hover:-translate-y-0.5"
        style={{
          backgroundColor: tokens.surface,
          borderColor: tokens.border,
          boxShadow: tokens.shadow,
        }}
      >
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: badge.solid }}
          >
            <DocFileIcon />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span
                className="rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase"
                style={{
                  backgroundColor: badge.bg,
                  color: tokens.isDark ? badge.text : badge.lightText,
                }}
              >
                {item.doc_type}
              </span>
              <span className="text-[11px] font-semibold" style={{ color: tokens.subtleText }}>
                {item.file_size || 'PDF'}
              </span>
            </div>

            <h3 className="mt-1.5 line-clamp-2 text-sm font-extrabold leading-snug" style={{ color: tokens.text }}>
              {item.title}
            </h3>
            <p className="mt-1 text-xs" style={{ color: tokens.muted }}>
              {item.branch} • {item.semester} Sem • {item.year}
            </p>
            <p className="mt-0.5 truncate text-[11px]" style={{ color: tokens.subtleText }}>
              {item.subject} • By {item.uploader_name || 'Anonymous'}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 border-t pt-3" style={{ borderColor: tokens.border }}>
          <button
            type="button"
            onClick={() => setSelectedPdf(item)}
            className="flex-1 rounded-xl border py-1.5 text-xs font-bold transition hover:opacity-90"
            style={{
              backgroundColor: tokens.surfaceSubtle,
              borderColor: tokens.border,
              color: tokens.text,
            }}
          >
            Preview
          </button>
          <button
            type="button"
            disabled={isDownloading}
            onClick={() => handleCardDownload(item)}
            className="flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-extrabold transition hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
            style={{
              backgroundColor: tokens.primary,
              color: tokens.primaryText,
            }}
          >
            <DownloadIcon />
            <span>{isDownloading ? 'Saving...' : 'Download'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShareItem(item)}
            title="Share PDF"
            className="rounded-xl border px-3 py-1.5 text-xs font-bold transition hover:opacity-90"
            style={{
              backgroundColor: tokens.surfaceSubtle,
              borderColor: tokens.border,
              color: tokens.accent,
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
      className="np-theme-scope min-h-screen font-sans transition-colors duration-300"
      style={{
        background: tokens.bgGradient,
        color: tokens.text,
      }}
    >
      <style>{`
        .np-theme-scope input::placeholder,
        .np-theme-scope textarea::placeholder {
          color: var(--np-subtle-text, #94A3B8);
          opacity: 1;
        }
        .np-theme-scope option {
          color: #0F172A;
          background-color: #FFFFFF;
        }
      `}</style>
      {/* Top Glassmorphic Sticky Header */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-xl"
        style={{
          backgroundColor: tokens.navBg,
          borderColor: tokens.border,
        }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => navigateTab('Home')}
            className="flex shrink-0 items-center gap-2 text-left"
          >
            <CapLogoIcon color={tokens.accent} />
            <span className="text-xl font-black tracking-tight" style={{ color: tokens.text }}>
              Notes<span style={{ color: tokens.accent }}>pyq</span>
            </span>
          </button>

          {/* Desktop Center Pill Nav */}
          <nav className="hidden items-center gap-1 rounded-full border p-1 lg:flex" style={{ borderColor: tokens.border, backgroundColor: tokens.surfaceSubtle }}>
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => navigateTab(tab)}
                  className="rounded-full px-3.5 py-1.5 text-xs font-bold transition"
                  style={{
                    backgroundColor: isActive ? tokens.primary : 'transparent',
                    color: isActive ? tokens.primaryText : tokens.muted,
                  }}
                >
                  {tab}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Theme Switcher + Upload + Admin + Mobile Menu */}
          <div className="flex items-center gap-2">
            <ThemeSwitcher
              themeColor={themeColor}
              themeMode={themeMode}
              onChangeColor={setThemeColor}
              onToggleMode={() => setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              tokens={tokens}
            />

            <button
              type="button"
              onClick={() => navigateTab('Upload')}
              className="hidden rounded-full px-3.5 py-1.5 text-xs font-extrabold transition hover:opacity-90 sm:inline-block"
              style={{
                backgroundColor: tokens.primary,
                color: tokens.primaryText,
              }}
            >
              + Upload
            </button>

            <button
              type="button"
              onClick={() => navigateTab('Admin')}
              className="hidden rounded-full px-3.5 py-1.5 text-xs font-extrabold transition hover:opacity-90 sm:inline-block"
              style={{
                backgroundColor: tokens.accent,
                color: tokens.accentText,
              }}
            >
              {adminSession ? 'Admin (Live)' : 'Admin'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-full border lg:hidden"
              style={{
                backgroundColor: tokens.surfaceSubtle,
                borderColor: tokens.border,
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
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside
            className="absolute inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col justify-between border-l p-5"
            style={{
              backgroundColor: tokens.surfaceSolid,
              borderColor: tokens.border,
              boxShadow: tokens.shadow,
            }}
          >
            <div>
              <div className="mb-5 flex items-center justify-between border-b pb-4" style={{ borderColor: tokens.border }}>
                <div className="flex items-center gap-2">
                  <CapLogoIcon color={tokens.accent} />
                  <span className="text-lg font-black" style={{ color: tokens.text }}>
                    Notes<span style={{ color: tokens.accent }}>pyq</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="flex h-8 w-8 items-center justify-center rounded-full border"
                  style={{ borderColor: tokens.border, color: tokens.text }}
                >
                  <CloseIcon />
                </button>
              </div>

              <div className="space-y-1.5">
                {NAV_TABS.map((tab) => {
                  const isActive = activeTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => navigateTab(tab)}
                      className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-bold transition"
                      style={{
                        backgroundColor: isActive ? tokens.primary : 'transparent',
                        color: isActive ? tokens.primaryText : tokens.muted,
                      }}
                    >
                      <span>{tab}</span>
                      {isActive && <span className="text-[10px] uppercase">Active</span>}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => navigateTab('Upload')}
                  className="flex w-full items-center rounded-xl px-3.5 py-2.5 text-sm font-bold transition"
                  style={{
                    backgroundColor: activeTab === 'Upload' ? tokens.primary : tokens.surfaceSubtle,
                    color: activeTab === 'Upload' ? tokens.primaryText : tokens.text,
                  }}
                >
                  + Upload Material
                </button>
              </div>

              {/* Theme Colour Picker inside Drawer */}
              <div className="mt-6 border-t pt-4" style={{ borderColor: tokens.border }}>
                <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-wider" style={{ color: tokens.subtleText }}>
                  Theme Colour
                </p>
                <div className="flex flex-wrap gap-2">
                  {THEME_KEYS.map((key) => {
                    const p = THEME_PRESETS[key];
                    const selected = themeColor === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setThemeColor(key)}
                        title={p.label}
                        className="h-8 w-8 rounded-full border-2 transition"
                        style={{
                          background: `linear-gradient(135deg, ${p.primary} 0%, ${p.accent} 100%)`,
                          borderColor: selected ? '#FFFFFF' : 'transparent',
                          transform: selected ? 'scale(1.12)' : 'scale(1)',
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigateTab('Admin')}
              className="w-full rounded-xl py-2.5 text-sm font-extrabold"
              style={{
                backgroundColor: tokens.accent,
                color: tokens.accentText,
              }}
            >
              {adminSession ? 'Open Admin Dashboard' : 'Admin Login'}
            </button>
          </aside>
        </div>
      )}

      {/* Main Content Container */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {showSharedBanner && (
          <div className="relative mb-6">
            <button
              type="button"
              onClick={() => setShowSharedBanner(false)}
              aria-label="Close banner"
              className="absolute right-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full border"
              style={{
                backgroundColor: tokens.surfaceSolid,
                borderColor: tokens.border,
                color: tokens.text,
              }}
            >
              <CloseIcon />
            </button>
            <PromoBannerCard compact tokens={tokens} />
          </div>
        )}

        {activeTab === 'CBT Mocks' ? (
          <div className="space-y-6">
            <div
              className="rounded-2xl border p-4 sm:p-5"
              style={{
                backgroundColor: tokens.surface,
                borderColor: tokens.border,
              }}
            >
              <h2 className="text-xl font-extrabold sm:text-2xl" style={{ color: tokens.text }}>
                CBT &amp; Live <span style={{ color: tokens.accent }}>Mock Tests</span>
              </h2>
              <p className="mt-1 text-xs sm:text-sm" style={{ color: tokens.muted }}>
                Practice uploaded live mock tests and built-in exam mock papers with instant scorecards and PDF export.
              </p>
            </div>
            {/* LiveMocksSection now renders directly in the active dark/light glass theme */}
            <LiveMocksSection tokens={tokens} />

            {/* Built-in demo MockTestSection keeps a contrast-safe inner panel in dark mode until its source is converted */}
            <div
              className="rounded-2xl border p-3 backdrop-blur-xl sm:p-5"
              style={{
                backgroundColor: tokens.surface,
                borderColor: tokens.border,
                boxShadow: tokens.shadow,
              }}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
                <div>
                  <span
                    className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
                    style={{
                      backgroundColor: `${tokens.primary}26`,
                      color: tokens.accent,
                      border: `1px solid ${tokens.border}`,
                    }}
                  >
                    Built-in Exam Mocks
                  </span>
                  <h3 className="mt-1 text-base font-extrabold" style={{ color: tokens.text }}>
                    Practice Demo Question Sets
                  </h3>
                </div>
              </div>
              <div
                className={`rounded-xl p-2 sm:p-4 ${tokens.isDark ? 'border bg-[#F8FAFC] text-[#111827]' : ''}`}
                style={{ borderColor: tokens.isDark ? tokens.border : 'transparent' }}
              >
                <MockTestSection onOpenVirtualOMR={() => navigateTab('Virtual OMR')} />
              </div>
            </div>
          </div>
        ) : activeTab === 'Virtual OMR' ? (
          <div
            className={`rounded-2xl border p-3 sm:p-5 ${tokens.isDark ? 'bg-[#F8FAFC] text-[#111827]' : ''}`}
            style={{
              borderColor: tokens.border,
              backgroundColor: tokens.isDark ? undefined : tokens.surface,
            }}
          >
            <VirtualOMRSheet onOpenCBTMocks={() => navigateTab('CBT Mocks')} />
          </div>
        ) : activeTab === 'Upload' ? (
          <UploadMaterialPage
            onUploadSuccess={fetchLiveMaterials}
            onGoHome={() => navigateTab('Home')}
            tokens={tokens}
          />
        ) : activeTab === 'Admin' ? (
          <AdminDashboardSection
            session={adminSession}
            idleSecondsLeft={idleSecondsLeft}
            onForceLogout={forceLogoutAdmin}
            onMaterialsChanged={fetchLiveMaterials}
            tokens={tokens}
          />
        ) : (
          <div className="space-y-7">
            {/* Hero Section (Only on Home Tab) */}
            {activeTab === 'Home' && (
              <section
                className="relative overflow-hidden rounded-3xl border p-6 backdrop-blur-xl sm:p-9 lg:p-11"
                style={{
                  background: `linear-gradient(125deg, ${tokens.primary}30 0%, ${tokens.surfaceSolid} 52%, ${tokens.accent}1A 100%)`,
                  borderColor: tokens.border,
                  boxShadow: tokens.shadow,
                }}
              >
                <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                  {/* Left Hero Copy + Search */}
                  <div className="lg:col-span-7">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold"
                      style={{
                        backgroundColor: tokens.surfaceSubtle,
                        borderColor: tokens.border,
                        color: tokens.muted,
                      }}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: tokens.accent }}
                      />
                      India&apos;s Smart Exam Platform
                    </span>

                    <h1
                      className="mt-4 text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl"
                      style={{ color: tokens.text }}
                    >
                      Study Smart.
                      <br />
                      Score{' '}
                      <span style={{ color: tokens.accent }}>Higher.</span>
                    </h1>

                    <p className="mt-3 text-sm font-medium sm:text-base" style={{ color: tokens.muted }}>
                      Notes • PYQ Papers • CBT Mock Tests • Virtual OMR — All in One Place
                    </p>

                    {/* Pill Search Bar */}
                    <form
                      onSubmit={handleHeroSearchSubmit}
                      className="mt-6 flex max-w-xl items-center rounded-full border p-1.5"
                      style={{
                        backgroundColor: tokens.isDark ? 'rgba(255,255,255,0.96)' : '#FFFFFF',
                        borderColor: tokens.border,
                      }}
                    >
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search any subject, exam, PYQ, or syllabus..."
                        className="w-full bg-transparent px-4 py-2 text-sm font-semibold text-[#0F172A] placeholder-[#64748B] focus:outline-none"
                      />
                      <button
                        type="submit"
                        aria-label="Search materials"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition hover:opacity-90"
                        style={{
                          backgroundColor: tokens.accent,
                          color: tokens.accentText,
                        }}
                      >
                        <SearchIcon />
                      </button>
                    </form>

                    {/* Quick Access Pills */}
                    <div className="mt-5 flex flex-wrap gap-2">
                      {[
                        { label: 'Study Notes', tab: 'Notes' },
                        { label: 'PYQ Papers', tab: 'PYQs' },
                        { label: 'CBT Mocks', tab: 'CBT Mocks' },
                        { label: 'Virtual OMR', tab: 'Virtual OMR' },
                      ].map((q) => (
                        <button
                          key={q.tab}
                          type="button"
                          onClick={() => navigateTab(q.tab)}
                          className="rounded-xl border px-3.5 py-2 text-xs font-bold transition hover:opacity-90"
                          style={{
                            backgroundColor: tokens.surfaceSubtle,
                            borderColor: tokens.border,
                            color: tokens.text,
                          }}
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>

                    {/* CTA Buttons */}
                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => navigateTab('CBT Mocks')}
                        className="rounded-full px-6 py-3 text-sm font-extrabold transition hover:opacity-90"
                        style={{
                          backgroundColor: tokens.accent,
                          color: tokens.accentText,
                        }}
                      >
                        Start Free Learning →
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTab('Upload')}
                        className="rounded-full border px-5 py-3 text-sm font-bold transition hover:opacity-90"
                        style={{
                          backgroundColor: tokens.surfaceSubtle,
                          borderColor: tokens.border,
                          color: tokens.text,
                        }}
                      >
                        + Contribute PDF
                      </button>
                    </div>
                  </div>

                  {/* Right Live Library Snapshot Card */}
                  <div className="lg:col-span-5">
                    <div
                      className="rounded-2xl border p-5 backdrop-blur-xl"
                      style={{
                        backgroundColor: tokens.surface,
                        borderColor: tokens.border,
                      }}
                    >
                      <div className="mb-4 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider" style={{ color: tokens.accent }}>
                            Live Library Overview
                          </p>
                          <h2 className="text-lg font-extrabold" style={{ color: tokens.text }}>
                            Ready to Practice
                          </h2>
                        </div>
                        <span
                          className="rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase"
                          style={{ backgroundColor: 'rgba(34,197,94,0.18)', color: '#4ADE80' }}
                        >
                          Free Access
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { label: 'Total PDFs', value: libraryStats.total, tint: tokens.primary },
                          { label: 'Study Notes', value: libraryStats.notes, tint: '#D97706' },
                          { label: 'PYQ Papers', value: libraryStats.pyqs, tint: '#DC2626' },
                          { label: 'Syllabus PDFs', value: libraryStats.syllabus, tint: '#0F766E' },
                        ].map((tile) => (
                          <div
                            key={tile.label}
                            className="rounded-xl border p-3.5"
                            style={{
                              background: `linear-gradient(135deg, ${tile.tint}26 0%, ${tokens.inputBg} 90%)`,
                              borderColor: tokens.border,
                            }}
                          >
                            <p className="text-2xl font-black" style={{ color: tokens.text }}>
                              {loadingMaterials ? '—' : tile.value}
                            </p>
                            <p className="mt-0.5 text-[11px] font-semibold" style={{ color: tokens.muted }}>
                              {tile.label}
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* Quick Theme Swatches Strip inside Hero Card */}
                      <div className="mt-4 flex items-center justify-between rounded-xl border px-3.5 py-2.5" style={{ backgroundColor: tokens.inputBg, borderColor: tokens.border }}>
                        <span className="text-xs font-bold" style={{ color: tokens.muted }}>
                          Theme Colour:
                        </span>
                        <div className="flex items-center gap-2">
                          {THEME_KEYS.map((key) => {
                            const p = THEME_PRESETS[key];
                            const selected = themeColor === key;
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => setThemeColor(key)}
                                aria-label={`Switch theme to ${p.label}`}
                                title={p.label}
                                className="h-5 w-5 rounded-full border-2 transition hover:scale-110"
                                style={{
                                  background: `linear-gradient(135deg, ${p.primary} 0%, ${p.accent} 100%)`,
                                  borderColor: selected ? (tokens.isDark ? '#FFFFFF' : '#0F172A') : 'transparent',
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Library Heading + Filters Bar */}
            <section ref={libraryRef} className="space-y-5">
              <div
                className="rounded-2xl border p-4 backdrop-blur-xl sm:p-5"
                style={{
                  backgroundColor: tokens.surface,
                  borderColor: tokens.border,
                  boxShadow: tokens.shadow,
                }}
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold sm:text-2xl" style={{ color: tokens.text }}>
                      {activeTab === 'PYQs'
                        ? 'PYQ Library'
                        : activeTab === 'Notes'
                        ? 'Notes Library'
                        : activeTab === 'Syllabus'
                        ? 'Syllabus Library'
                        : 'Study Library'}{' '}
                      <span className="text-sm font-bold" style={{ color: tokens.accent }}>
                        ({filteredMaterials.length})
                      </span>
                    </h2>
                    <p className="text-xs" style={{ color: tokens.muted }}>
                      Filter by branch, semester, subject, or exam year
                    </p>
                  </div>

                  {(searchQuery || branchFilter || semesterFilter || subjectFilter || yearFilter) && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="rounded-xl border border-red-500/40 bg-red-500/15 px-3.5 py-1.5 text-xs font-bold text-red-400"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search title or subject..."
                    className="rounded-xl border px-3.5 py-2 text-xs font-semibold focus:outline-none"
                    style={selectStyle}
                  />

                  <select
                    value={branchFilter}
                    onChange={(e) => setBranchFilter(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-xs font-bold focus:outline-none"
                    style={selectStyle}
                  >
                    <option value="" style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>
                      All Branches
                    </option>
                    {BRANCHES.map((b) => (
                      <option key={b} value={b} style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>
                        {b}
                      </option>
                    ))}
                  </select>

                  <select
                    value={semesterFilter}
                    onChange={(e) => setSemesterFilter(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-xs font-bold focus:outline-none"
                    style={selectStyle}
                  >
                    <option value="" style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>
                      All Semesters
                    </option>
                    {SEMESTERS.map((s) => (
                      <option key={s} value={s} style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>
                        {s} Sem
                      </option>
                    ))}
                  </select>

                  <select
                    value={subjectFilter}
                    onChange={(e) => setSubjectFilter(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-xs font-bold focus:outline-none"
                    style={selectStyle}
                  >
                    <option value="" style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>
                      All Subjects
                    </option>
                    {availableSubjects.map((sub) => (
                      <option key={sub} value={sub} style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>
                        {sub}
                      </option>
                    ))}
                  </select>

                  <select
                    value={yearFilter}
                    onChange={(e) => setYearFilter(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-xs font-bold focus:outline-none"
                    style={selectStyle}
                  >
                    <option value="" style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>
                      All Years
                    </option>
                    {YEARS.map((y) => (
                      <option key={y} value={y} style={{ color: '#0F172A', backgroundColor: '#FFFFFF' }}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {fetchError && (
                <div className="rounded-xl border border-red-500/50 bg-red-500/15 p-4 text-xs font-bold text-red-400">
                  Could not fetch materials from Supabase: {fetchError}
                </div>
              )}

              {loadingMaterials ? (
                <div className="py-16 text-center text-sm font-bold" style={{ color: tokens.accent }}>
                  Loading study library...
                </div>
              ) : filteredMaterials.length === 0 ? (
                <div
                  className="rounded-2xl border border-dashed p-10 text-center"
                  style={{
                    backgroundColor: tokens.surface,
                    borderColor: tokens.border,
                  }}
                >
                  <p className="text-base font-extrabold" style={{ color: tokens.text }}>
                    No{' '}
                    {activeTab === 'PYQs'
                      ? 'PYQs'
                      : activeTab === 'Notes'
                      ? 'Notes'
                      : activeTab === 'Syllabus'
                      ? 'Syllabus PDFs'
                      : 'study materials'}{' '}
                    found yet.
                  </p>
                  <p className="mt-1 text-xs" style={{ color: tokens.muted }}>
                    Upload a PDF to publish it to the library immediately.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateTab('Upload')}
                    className="mt-4 rounded-xl px-5 py-2.5 text-xs font-extrabold"
                    style={{
                      backgroundColor: tokens.accent,
                      color: tokens.accentText,
                    }}
                  >
                    + Upload Study Material
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredMaterials.map(renderMaterialCard)}
                </div>
              )}
            </section>
          </div>
        )}

        {/* Official Links Strip Footer */}
        <div
          className={`mt-10 rounded-2xl border p-3 sm:p-4 ${tokens.isDark ? 'bg-[#F8FAFC] text-[#111827]' : ''}`}
          style={{
            borderColor: tokens.border,
            backgroundColor: tokens.isDark ? undefined : tokens.surface,
          }}
        >
          <OfficialLinksStrip />
        </div>
      </main>

      <PdfPreviewModal
        item={selectedPdf}
        onClose={() => setSelectedPdf(null)}
        onShare={(item) => setShareItem(item)}
        tokens={tokens}
      />
      <ShareMaterialModal
        item={shareItem}
        onClose={() => setShareItem(null)}
        tokens={tokens}
      />
      <StudyChatbot />
    </div>
  );
}
