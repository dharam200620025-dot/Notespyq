import React, { useState, useEffect, useMemo } from 'react';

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

const OFFICIAL_PORTALS = [
  { label: 'BTEUP', href: 'https://bteup.ac.in' },
  { label: 'SSC', href: 'https://ssc.gov.in' },
  { label: 'DBRAU', href: 'https://dbrau.ac.in' },
  { label: 'UP Board', href: 'https://upmsp.edu.in' },
  { label: 'CBSE Board', href: 'https://cbse.gov.in' },
  { label: 'DSSSB', href: 'https://dsssb.delhi.gov.in' },
  { label: 'RRB', href: 'https://www.rrbcdg.gov.in' },
  { label: 'UP Scholarship', href: 'https://scholarship.up.gov.in' },
  { label: 'AKTU', href: 'https://aktu.ac.in' },
  { label: 'UPSSSC', href: 'https://upsssc.gov.in' },
];

export default function OfficialLinksStrip({ tokens: propTokens }) {
  const tokens = useStationeryTokens(propTokens);

  return (
    <section
      aria-label="Official exam and board portals"
      className="rounded-[5px] border p-4 sm:p-5"
      style={{
        backgroundColor: tokens.sheet,
        borderColor: tokens.border,
      }}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className="np-mono rounded-[3px] border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
            style={{
              borderColor: tokens.danger,
              color: tokens.danger,
              backgroundColor: tokens.dangerWash,
            }}
          >
            Index Tabs
          </span>
          <h3
            className="np-serif text-[18px] font-medium leading-snug"
            style={{ color: tokens.text }}
          >
            Official Exam &amp; Board Portals
          </h3>
        </div>
        <span className="np-mono text-[10.5px]" style={{ color: tokens.faint }}>
          Verified Govt. &amp; University Links
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {OFFICIAL_PORTALS.map((portal) => (
          <a
            key={portal.label}
            href={portal.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-[12.5px] font-medium transition-opacity hover:opacity-80"
            style={{
              backgroundColor: tokens.bg,
              borderColor: tokens.borderStrong,
              color: tokens.text,
            }}
          >
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: tokens.danger }}
            />
            <span>{portal.label}</span>
            <span className="text-[11px]" style={{ color: tokens.faint }}>
              &#8599;
            </span>
          </a>
        ))}
      </div>

      <div
        className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 text-[11px]"
        style={{ borderColor: tokens.border, color: tokens.faint }}
      >
        <span>NotesPYQ &mdash; Student Archive (Free Study Portal)</span>
        <span className="np-mono" style={{ color: tokens.primaryInk }}>
          Links open in a new tab
        </span>
      </div>
    </section>
  );
}
