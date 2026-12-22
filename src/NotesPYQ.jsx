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

const DOC_TYPES = ['Notes', 'PYQ', 'Syllabus'];
const BRANCHES = ['CSE', 'ECE', 'ME', 'Civil', 'EE', 'IT', 'Other'];
const SEMESTERS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const YEARS = ['2026', '2025', '2024', '2023', '2022', '2021', '2020', '2019', '2018'];

const ALLOWED_ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || '').trim().toLowerCase();
const SUPABASE_URL_PREFIX = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');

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

// Build clean ASCII .pdf filename so desktop & mobile save properly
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

// Append Supabase ?download= param so server sends Content-Disposition: attachment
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

// Cross-origin safe PDF force downloader (Blob primary + Supabase attachment fallback)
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
    // Fallback for CORS-blocked / in-app browsers: trigger attachment header download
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

const getDocBadgeStyle = (docType) => {
  if (docType === 'PYQ') return 'border-[#DC2626] text-[#DC2626] bg-white';
  if (docType === 'Syllabus') return 'border-[#111827] text-[#111827] bg-[#FDFBF2]';
  return 'border-[#1D4ED8] text-[#1D4ED8] bg-white';
};

// 1. ADVERTISEMENT BANNER COMPONENT
function PromoBannerCard({ item, compact = false }) {
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  if (!bannerImgFailed && !compact) {
    return (
      <div className="overflow-hidden rounded-xl border-2 border-[#111827] bg-[#FDFBF2] shadow-[4px_4px_0px_#111827]">
        <img
          src="/banner.png"
          alt="NotesPYQ — The Student Notebook Advertisement Banner"
          onError={() => setBannerImgFailed(true)}
          className="h-auto w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-xl border-2 border-[#111827] bg-[#FDFBF2] shadow-[4px_4px_0px_#111827] ${
        compact ? 'p-3 sm:p-4' : 'p-4 sm:p-5'
      }`}
      style={{
        backgroundImage:
          'repeating-linear-gradient(to bottom, transparent, transparent 23px, rgba(29, 78, 216, 0.14) 24px)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xl font-black italic tracking-tight text-[#111827] sm:text-2xl">
            Notes
          </span>
          <span className="-rotate-2 rounded bg-[#DC2626] px-2 py-0.5 text-lg font-black italic text-white shadow-[2px_2px_0px_#111827] sm:text-xl">
            PYQ
          </span>
          <span className="hidden rounded border border-[#111827] bg-white px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#1D4ED8] sm:inline-block">
            THE STUDENT NOTEBOOK
          </span>
        </div>

        <span className="rotate-2 rounded-full border-2 border-[#DC2626] bg-white px-2.5 py-0.5 text-[11px] font-black text-[#DC2626] shadow-[2px_2px_0px_#111827]">
          100% FREE!
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] font-black">
        <span className="rounded-md border border-[#111827] bg-[#1D4ED8] px-2 py-0.5 text-white">
          Notes &amp; Syllabus
        </span>
        <span className="rounded-md border border-[#111827] bg-[#DC2626] px-2 py-0.5 text-white">
          PYQ Papers
        </span>
        <span className="rounded-md border border-[#111827] bg-[#111827] px-2 py-0.5 text-white">
          CBT Mock Tests &amp; OMR
        </span>
      </div>

      {item && (
        <div className="mt-2.5 rounded-lg border border-[#111827] bg-white/95 px-3 py-1.5">
          <p className="truncate text-xs font-black text-[#1D4ED8]">
            Shared PDF: {item.title}
          </p>
          <p className="text-[11px] font-bold text-[#111827]/75">
            {item.branch} • {item.semester} Sem • {item.doc_type} • {item.year}
          </p>
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between rounded-lg border-2 border-[#111827] bg-white px-3 py-1.5 text-xs font-black text-[#111827]">
        <span>notespyq.vercel.app</span>
        <span className="text-[10px] font-extrabold uppercase text-[#DC2626]">
          Free Study Hub
        </span>
      </div>
    </div>
  );
}

// 2. SHARE MATERIAL MODAL WITH ADVERTISEMENT BANNER
function ShareMaterialModal({ item, onClose }) {
  const [copied, setCopied] = useState(false);
  const [sharingNative, setSharingNative] = useState(false);

  if (!item) return null;

  const baseUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://notespyq.vercel.app';
  const shareUrl = `${baseUrl}/?doc=${encodeURIComponent(item.id)}`;

  const promoMessage =
    `📚 *NotesPYQ — The Student Notebook* (100% Free)\n\n` +
    `📄 *${item.title}*\n` +
    `🎓 Branch: ${item.branch} | Sem: ${item.semester} | Type: ${item.doc_type}\n\n` +
    `👇 Direct PDF Preview & Download Link:\n${shareUrl}\n\n` +
    `✨ Free Notes, PYQs, Syllabus, Mock Tests & Virtual OMR: ${baseUrl}`;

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/75 p-3 sm:p-5">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border-2 border-[#111827] bg-[#FDFBF2] p-4 shadow-[8px_8px_0px_#111827] sm:p-6">
        <div className="mb-4 flex items-center justify-between border-b-2 border-[#111827] pb-3">
          <div>
            <h3 className="text-lg font-black text-[#111827]">
              Share PDF &amp; <span className="text-[#1D4ED8]">Promo Banner</span>
            </h3>
            <p className="text-xs font-semibold text-[#111827]/70">
              Link share karne par website ka advertisement banner saath jayega
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border-2 border-[#111827] bg-white px-2.5 py-1 text-xs font-black text-[#DC2626] hover:bg-[#DC2626] hover:text-white"
          >
            ✕
          </button>
        </div>

        <PromoBannerCard item={item} />

        <div className="mt-4">
          <label className="mb-1 block text-[11px] font-black uppercase tracking-wider text-[#111827]">
            Direct Shareable Link
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              onClick={(e) => e.target.select()}
              className="flex-1 rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-xs font-bold text-[#1D4ED8] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopyText}
              className="shrink-0 rounded-lg border-2 border-[#111827] bg-[#111827] px-3.5 py-2 text-xs font-black text-white hover:bg-[#1D4ED8]"
            >
              {copied ? 'Copied! ✓' : 'Copy Link'}
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="flex items-center justify-center gap-2 rounded-xl border-2 border-[#111827] bg-[#111827] px-4 py-2.5 text-xs font-black text-white shadow-[3px_3px_0px_#1D4ED8] hover:bg-[#1D4ED8]"
          >
            <span>Share on WhatsApp</span>
          </button>

          <button
            type="button"
            disabled={sharingNative}
            onClick={handleNativeShareWithBanner}
            className="flex items-center justify-center gap-2 rounded-xl border-2 border-[#111827] bg-[#1D4ED8] px-4 py-2.5 text-xs font-black text-white shadow-[3px_3px_0px_#111827] hover:bg-[#1E40AF] disabled:opacity-60"
          >
            <span>{sharingNative ? 'Preparing...' : 'Share Banner + Link'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// 3. FIRST ENTRY SPLASH PAGE
function EntrySplashScreen({ onEnter }) {
  const [gifError, setGifError] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FDFBF2] px-4 text-[#111827]">
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, transparent, transparent 31px, #DBEAFE 32px)',
        }}
      />
      <div className="pointer-events-none absolute inset-y-0 left-8 w-[2px] bg-[#DC2626]/40 sm:left-16" />

      <div className="relative z-10 flex max-w-md flex-col items-center text-center">
        {!gifError ? (
          <img
            src="/1000375887.gif"
            alt="NotesPYQ Animated Notebook Logo"
            onError={() => setGifError(true)}
            className="mb-6 w-72 max-w-full rounded-xl border-2 border-[#111827] bg-[#FDFBF2] p-2 shadow-[6px_6px_0px_#111827] sm:w-80"
          />
        ) : (
          <div className="mb-6 flex flex-col items-center">
            <div className="mt-1 flex items-center gap-1.5 text-3xl font-black tracking-tight sm:text-4xl">
              <span className="italic text-[#111827]">Notes</span>
              <span className="-rotate-2 rounded bg-[#DC2626] px-2.5 py-0.5 italic text-white shadow-[3px_3px_0px_#111827]">
                PYQ
              </span>
            </div>
            <p className="mt-2 text-xs font-extrabold tracking-widest text-[#1D4ED8]">
              THE STUDENT NOTEBOOK
            </p>
            <p className="mt-0.5 text-[11px] font-bold tracking-wider text-[#111827]">
              NOTES • PYQS • MOCK TESTS • OMR
            </p>
          </div>
        )}

        <button
          onClick={onEnter}
          className="group inline-flex items-center gap-2 rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-7 py-3 text-base font-extrabold text-white shadow-[4px_4px_0px_#111827] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-[#1E40AF] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
        >
          <span>Open Student Notebook</span>
          <span className="transition-transform group-hover:translate-x-1">→</span>
        </button>
      </div>
    </div>
  );
}

// 4. PDF PREVIEW MODAL (WITH URL SAFETY CHECK + FORCE PDF DOWNLOAD)
function PdfPreviewModal({ item, onClose, onShare }) {
  const [downloading, setDownloading] = useState(false);

  if (!item) return null;

  const safeUrl = isSafeStorageUrl(item.file_url);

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/70 p-3 sm:p-6">
      <div className="flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border-2 border-[#111827] bg-[#FDFBF2] shadow-[8px_8px_0px_#111827]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111827] bg-white px-4 py-3">
          <div className="min-w-0 pr-2">
            <div className="flex items-center gap-2">
              <span
                className={`rounded border px-1.5 py-0.5 text-[10px] font-black uppercase ${getDocBadgeStyle(
                  item.doc_type
                )}`}
              >
                {item.doc_type}
              </span>
              <h3 className="truncate text-base font-extrabold text-[#1D4ED8]">
                {item.title}
              </h3>
            </div>
            <p className="mt-0.5 text-xs font-medium text-[#111827]">
              {item.branch} • {item.semester} Sem • {item.subject} • {item.year}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {onShare && (
              <button
                type="button"
                onClick={() => onShare(item)}
                className="rounded-md border-2 border-[#111827] bg-[#FDFBF2] px-3 py-1.5 text-xs font-black text-[#111827] shadow-[2px_2px_0px_#111827] hover:bg-[#111827] hover:text-white"
              >
                Share
              </button>
            )}
            {safeUrl && (
              <button
                type="button"
                disabled={downloading}
                onClick={handleModalDownload}
                className="rounded-md border-2 border-[#111827] bg-[#1D4ED8] px-3 py-1.5 text-xs font-bold text-white shadow-[2px_2px_0px_#111827] hover:bg-[#1E40AF] disabled:cursor-wait disabled:opacity-60"
              >
                {downloading ? 'Downloading...' : 'Download PDF'}
              </button>
            )}
            <button
              onClick={onClose}
              className="rounded-md border-2 border-[#111827] bg-white px-3 py-1.5 text-xs font-extrabold text-[#DC2626] hover:bg-[#DC2626] hover:text-white"
            >
              Close ✕
            </button>
          </div>
        </div>

        <div className="relative flex-1 bg-[#111827]/5">
          {safeUrl ? (
            <iframe
              src={`https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(item.file_url)}`}
              title={item.title}
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center text-sm font-extrabold text-[#DC2626]">
              ⚠️ Security Warning: Blocked untrusted file URL.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// 5. UPLOAD STUDY MATERIAL PAGE (MAGIC-BYTES PDF VERIFICATION + SANITIZATION)
function UploadMaterialPage({ onUploadSuccess, onGoHome }) {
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
      setFileError('Invalid file format! Sirf genuine .pdf files allowed hain.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFileError(
        `File bahut badi hai (${formatBytes(file.size)})! Maximum PDF size 10 MB hai.`
      );
      return;
    }

    if (file.size < 100) {
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFileError('Selected PDF file khali ya corrupted hai.');
      return;
    }

    try {
      const headerBuffer = await file.slice(0, 5).arrayBuffer();
      const headerSignature = new TextDecoder().decode(headerBuffer);
      if (headerSignature !== '%PDF-') {
        setPdfFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        setFileError('Security Block: Yeh file asli PDF nahi hai (Invalid PDF signature).');
        return;
      }
    } catch {
      setPdfFile(null);
      setFileError('PDF file verify nahi ho payi. Dobara select karein.');
      return;
    }

    setPdfFile(file);
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    validateAndSetPdf(selected);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (isSubmitting) return;
    const dropped = e.dataTransfer.files?.[0];
    validateAndSetPdf(dropped);
  };

  const handleRemoveFile = () => {
    setPdfFile(null);
    setFileError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const toggleTurnstileTest = () => {
    if (isSubmitting) return;
    setCaptchaVerified((prev) => !prev);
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

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111827] pb-3">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-[#1D4ED8] sm:text-3xl">
            Upload Study Material
          </h2>
          <p className="mt-1 text-xs font-semibold text-[#111827]">
            Contribute clean Notes, PYQs, or Syllabus PDFs — your file goes live immediately!
          </p>
        </div>
        <span className="-rotate-2 rounded border-2 border-[#1D4ED8] bg-white px-3 py-1 text-xs font-black uppercase tracking-wider text-[#1D4ED8] shadow-[2px_2px_0px_#1D4ED8]">
          Instant Live • Magic-Byte Verified
        </span>
      </div>

      {uploadSuccessBanner && (
        <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-lg border-2 border-[#1D4ED8] bg-white p-4 shadow-[4px_4px_0px_#1D4ED8] sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-black text-[#1D4ED8]">
              Uploaded &amp; Live Now!
            </p>
            <p className="mt-0.5 text-xs font-medium text-[#111827]">
              Aapki PDF bina intezar ke seedha portal par live ho gayi hai.
            </p>
          </div>
          {onGoHome && (
            <button
              type="button"
              onClick={onGoHome}
              className="shrink-0 rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-black text-white shadow-[2px_2px_0px_#111827] hover:bg-[#1E40AF]"
            >
              View on Home →
            </button>
          )}
        </div>
      )}

      {submitError && (
        <div className="mb-6 rounded-lg border-2 border-[#DC2626] bg-white p-4 text-xs font-bold text-[#DC2626] shadow-[4px_4px_0px_#DC2626]">
          ⚠️ {submitError}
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
          <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#111827]">
            1. Document Type <span className="text-[#DC2626]">*</span>
          </label>
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            {DOC_TYPES.map((type) => {
              const active = docType === type;
              const activeBg =
                type === 'Notes'
                  ? 'bg-[#1D4ED8] text-white'
                  : type === 'PYQ'
                  ? 'bg-[#DC2626] text-white'
                  : 'bg-[#111827] text-white';

              return (
                <label
                  key={type}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#111827] px-3 py-3 text-xs font-black transition sm:text-sm ${
                    active
                      ? `${activeBg} shadow-[3px_3px_0px_#111827]`
                      : 'bg-white text-[#111827] hover:bg-[#1D4ED8]/5'
                  } ${isSubmitting ? 'pointer-events-none opacity-60' : ''}`}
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
            <label
              htmlFor="branch"
              className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#111827]"
            >
              2. Branch Name <span className="text-[#DC2626]">*</span>
            </label>
            <select
              id="branch"
              required
              disabled={isSubmitting}
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full rounded-lg border-2 border-[#111827] bg-white px-3.5 py-2.5 text-sm font-bold text-[#111827] shadow-[2px_2px_0px_#111827] focus:border-[#1D4ED8] focus:outline-none disabled:opacity-60"
            >
              <option value="">Select Branch...</option>
              {BRANCHES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="semester"
              className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#111827]"
            >
              3. Semester <span className="text-[#DC2626]">*</span>
            </label>
            <select
              id="semester"
              required
              disabled={isSubmitting}
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="w-full rounded-lg border-2 border-[#111827] bg-white px-3.5 py-2.5 text-sm font-bold text-[#111827] shadow-[2px_2px_0px_#111827] focus:border-[#1D4ED8] focus:outline-none disabled:opacity-60"
            >
              <option value="">Select Semester...</option>
              {SEMESTERS.map((sem) => (
                <option key={sem} value={sem}>
                  {sem} Semester
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="subject"
              className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#111827]"
            >
              4. Subject Name <span className="text-[#DC2626]">*</span>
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
              className="w-full rounded-lg border-2 border-[#111827] bg-white px-3.5 py-2.5 text-sm font-bold text-[#111827] placeholder-[#111827]/40 shadow-[2px_2px_0px_#111827] focus:border-[#1D4ED8] focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="year"
              className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#111827]"
            >
              5. Year <span className="text-[#DC2626]">*</span>
            </label>
            <select
              id="year"
              required
              disabled={isSubmitting}
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full rounded-lg border-2 border-[#111827] bg-white px-3.5 py-2.5 text-sm font-bold text-[#111827] shadow-[2px_2px_0px_#111827] focus:border-[#1D4ED8] focus:outline-none disabled:opacity-60"
            >
              <option value="">Select Year...</option>
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="uploaderName"
            className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#111827]"
          >
            6. Uploader Name <span className="font-normal text-[#111827]/60">(Optional)</span>
          </label>
          <input
            id="uploaderName"
            type="text"
            maxLength={60}
            disabled={isSubmitting}
            placeholder="Your name or leave blank for Anonymous"
            value={uploaderName}
            onChange={(e) => setUploaderName(e.target.value)}
            className="w-full rounded-lg border-2 border-[#111827] bg-white px-3.5 py-2.5 text-sm font-bold text-[#111827] placeholder-[#111827]/40 shadow-[2px_2px_0px_#111827] focus:border-[#1D4ED8] focus:outline-none disabled:opacity-60"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#111827]">
              Attach Study PDF <span className="text-[#DC2626]">*</span>
            </span>
            <span className="text-xs font-bold text-[#1D4ED8]">
              Genuine PDF only • Max size: 10 MB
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
              className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition ${
                isDragging
                  ? 'border-[#1D4ED8] bg-[#1D4ED8]/10'
                  : 'border-[#1D4ED8] bg-white/90 hover:bg-[#1D4ED8]/5'
              } ${isSubmitting ? 'pointer-events-none opacity-60' : ''}`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                disabled={isSubmitting}
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#111827] bg-[#FDFBF2] text-[#111827]">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"
                  />
                </svg>
              </div>
              <p className="text-sm font-black text-[#111827]">
                Drag &amp; drop your PDF here, or{' '}
                <span className="text-[#1D4ED8] underline">browse file</span>
              </p>
              <p className="mt-1 text-xs font-semibold text-[#111827]/70">
                Only genuine PDF files allowed • Max size: 10 MB
              </p>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#111827] bg-white p-4 shadow-[3px_3px_0px_#111827]">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#111827] bg-[#DC2626] text-xs font-black text-white">
                  PDF
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-[#111827]">
                    {pdfFile.name}
                  </p>
                  <p className="text-xs font-bold text-[#1D4ED8]">
                    {formatBytes(pdfFile.size)} • Signature Verified (%PDF)
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleRemoveFile}
                className="shrink-0 rounded-lg border-2 border-[#DC2626] bg-white px-3 py-1.5 text-xs font-black text-[#DC2626] transition hover:bg-[#DC2626] hover:text-white disabled:opacity-50"
              >
                Remove
              </button>
            </div>
          )}

          {fileError && (
            <p className="mt-2 rounded-md border border-[#DC2626] bg-white px-3 py-1.5 text-xs font-extrabold text-[#DC2626]">
              ✕ {fileError}
            </p>
          )}
        </div>

        <div className="rounded-xl border-2 border-[#111827] bg-white p-3.5 shadow-[3px_3px_0px_#111827]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={captchaVerified}
                disabled={isSubmitting}
                onChange={toggleTurnstileTest}
                className="h-5 w-5 accent-[#1D4ED8]"
              />
              <div>
                <span className="block text-xs font-black text-[#111827]">
                  Verify you are human (Anti-Spam Check)
                </span>
                <span className="block text-[11px] font-medium text-[#111827]/70">
                  Tick to confirm genuine study material upload
                </span>
              </div>
            </label>

            <span
              className={`rounded border px-2 py-0.5 text-[10px] font-black uppercase ${
                captchaVerified
                  ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8]'
                  : 'border-[#111827]/40 text-[#111827]/60'
              }`}
            >
              {captchaVerified ? 'Verified ✓' : 'Waiting Check'}
            </span>
          </div>
        </div>

        {isSubmitting && (
          <div className="rounded-lg border-2 border-[#111827] bg-white p-3">
            <div className="mb-1 flex justify-between text-xs font-extrabold text-[#1D4ED8]">
              <span>Publishing PDF Live...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#111827] bg-[#FDFBF2]">
              <div
                className="h-full bg-[#1D4ED8] transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {cooldownLeft > 0 && (
          <div className="rounded-lg border-2 border-[#DC2626] bg-white px-4 py-2.5 text-xs font-extrabold text-[#DC2626]">
            ⏳ Anti-spam cooldown active: Please wait {cooldownLeft}s before submitting another PDF.
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="submit"
            disabled={!isFormValid || isSubmitting}
            className="rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-6 py-3 text-sm font-black text-white shadow-[4px_4px_0px_#111827] transition hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
          >
            {isSubmitting ? 'Publishing Live...' : 'Upload & Publish Live'}
          </button>

          <div className="rounded-md border border-dashed border-[#1D4ED8] bg-white px-3 py-2 text-xs font-extrabold text-[#1D4ED8]">
            Auto-Approved • Admin spam files reject kar sakta hai
          </div>
        </div>
      </form>
    </div>
  );
}

// 6. HARDENED ADMIN MODERATION DESK (PDF MODERATION + MOCK TEST BUILDER)
function AdminDashboardSection({ session, idleSecondsLeft, onForceLogout, onMaterialsChanged }) {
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

  // Admin Mock Test Builder State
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
        setAuthError(`Too many failed attempts! Login is locked for ${LOGIN_LOCKOUT_SEC}s.`);
      } else {
        setAuthError(
          `${error.message} (${MAX_LOGIN_ATTEMPTS - nextFails} attempts remaining)`
        );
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
      setMtStatusMsg(`Error: ${error.message} (Check if mock_tests SQL table is created)`);
    } else {
      setMtTitle('');
      setMtStatusMsg(`Mock Test "${data.title}" created! Add questions below.`);
      await fetchAdminMockTests();
      setSelectedTestId(data.id);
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
    if (adminSubTab === 'MOCKS') {
      loadAllMockTests();
    }
  }, [adminSubTab]);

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
      setMtStatusMsg(`Question added successfully! Total questions in this test: ${data.totalQuestions}`);
    } catch (err) {
      setMtStatusMsg(`Network Error: ${err.message}`);
    }
  };

  if (!session) {
    return (
      <div className="mx-auto max-w-md py-6">
        <div className="rounded-xl border-2 border-[#111827] bg-white p-6 shadow-[6px_6px_0px_#111827]">
          <div className="mb-4 border-b-2 border-[#111827] pb-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-block rounded border border-[#DC2626] px-2 py-0.5 text-[10px] font-black uppercase text-[#DC2626]">
                Zero-Storage RAM Session
              </span>
              <span className="text-[10px] font-extrabold text-[#1D4ED8]">
                🔒 Auto-Logout Active
              </span>
            </div>
            <h2 className="mt-1.5 text-2xl font-black text-[#111827]">
              Admin <span className="text-[#1D4ED8]">Login</span>
            </h2>
            <p className="mt-1 text-xs font-medium text-[#111827]/75">
              For security, your session automatically logs out when the browser is refreshed or closed.
            </p>
          </div>

          {authError && (
            <div className="mb-4 rounded-lg border-2 border-[#DC2626] bg-[#FDFBF2] p-3 text-xs font-extrabold text-[#DC2626]">
              ✕ {authError}
            </div>
          )}

          {lockoutLeft > 0 && (
            <div className="mb-4 rounded-lg border-2 border-[#111827] bg-[#FDFBF2] p-3 text-xs font-black text-[#DC2626]">
              ⏳ Security Lockout: {lockoutLeft}s please try again after.
            </div>
          )}

          <form onSubmit={handleAdminLogin} autoComplete="off" className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase text-[#111827]">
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
                className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3.5 py-2.5 text-sm font-bold text-[#111827] focus:border-[#1D4ED8] focus:outline-none disabled:opacity-50"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase text-[#111827]">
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
                className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3.5 py-2.5 text-sm font-bold text-[#111827] focus:border-[#1D4ED8] focus:outline-none disabled:opacity-50"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading || lockoutLeft > 0}
              className="w-full rounded-lg border-2 border-[#111827] bg-[#1D4ED8] py-2.5 text-sm font-black text-white shadow-[3px_3px_0px_#111827] hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {authLoading ? 'Verifying...' : 'Unlock Moderation Desk →'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const displayedRows = allMaterials.filter((m) =>
    typeFilter === 'ALL' ? true : m.doc_type === typeFilter
  );

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#111827] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-black text-[#111827] sm:text-3xl">
              Admin <span className="text-[#DC2626]">Desk</span>
            </h2>
            <span className="rounded-md border-2 border-[#111827] bg-[#FDFBF2] px-2.5 py-0.5 text-[11px] font-black text-[#111827]">
              ⏱ Auto-Lock: {formatTimer(idleSecondsLeft)}
            </span>
          </div>
          <p className="mt-1 text-xs font-semibold text-[#111827]/75">
            RAM-only session active • Browser refresh ya close hote hi auto-logout ho jayega
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAdminSubTab('PDFS')}
            className={`rounded-lg border-2 border-[#111827] px-3 py-1.5 text-xs font-black ${
              adminSubTab === 'PDFS' ? 'bg-[#1D4ED8] text-white' : 'bg-white text-[#111827]'
            }`}
          >
            Moderate PDFs ({allMaterials.length})
          </button>
          <button
            type="button"
            onClick={() => setAdminSubTab('MOCKS')}
            className={`rounded-lg border-2 border-[#111827] px-3 py-1.5 text-xs font-black ${
              adminSubTab === 'MOCKS' ? 'bg-[#1D4ED8] text-white' : 'bg-white text-[#111827]'
            }`}
          >
            + Add Mock Tests
          </button>
          <button
            onClick={onForceLogout}
            className="rounded-lg border-2 border-[#111827] bg-[#DC2626] px-3.5 py-1.5 text-xs font-black text-white shadow-[2px_2px_0px_#111827] hover:bg-[#B91C1C]"
          >
            🔒 Lock &amp; Logout
          </button>
        </div>
      </div>

      {adminSubTab === 'MOCKS' ? (
        <div className="space-y-6">
          {mockApiError && (
            <div className="rounded-lg border-2 border-[#DC2626] bg-[#FEF2F2] p-3 text-xs font-black text-[#DC2626]">
              ⚠️ {mockApiError}
            </div>
          )}

          {mtStatusMsg && (
            <div className="rounded-lg border-2 border-[#1D4ED8] bg-white p-3 text-xs font-black text-[#1D4ED8]">
              {mtStatusMsg}
            </div>
          )}

          <AdminMockUploader onTestCreated={loadAllMockTests} />

          {/* Create New Mock Test Form */}
          <form
            onSubmit={handleCreateMockTest}
            className="rounded-xl border-2 border-[#111827] bg-white p-4 shadow-[4px_4px_0px_#111827]"
          >
            <h3 className="mb-3 text-base font-black text-[#1D4ED8]">
              1. Create New Exam Mock Test
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={mtCode}
                onChange={(e) => setMtCode(e.target.value)}
                className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-black"
              >
                {[
                  'SSC CGL', 'SSC CHSL', 'SSC MTS', 'SSC GD',
                  'RRB NTPC', 'RRB Group D', 'RRB ALP',
                  'IBPS PO/Clerk', 'SBI PO/Clerk', 'DSSSB',
                  'UPSC CSE', 'NDA & NA', 'UPSC CDS', 'CAPF AC', 'UPSC IFoS', 'UPSC ESE', 'Geo-Scientist',
                  'UPSSSC PET', 'UPPSC PCS', 'UPPSC RO/ARO', 'UP Police Constable', 'UP Police SI', 'UPSSSC Lekhpal', 'UPSSSC VDO',
                  'NEET UG', 'CTET', 'CLAT UG', 'BPSC', 'MPPSC', 'RPSC RAS', 'UKPSC'
                ].map((c) => (
                  <option key={c} value={c}>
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
                className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-bold sm:col-span-2"
              />
              <select
                value={mtMode}
                onChange={(e) => setMtMode(e.target.value)}
                className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-black"
              >
                <option value="CBT">CBT</option>
                <option value="OMR">OMR BASED</option>
              </select>
              <input
                type="number"
                value={mtTotalQs}
                onChange={(e) => setMtTotalQs(e.target.value)}
                placeholder="Total Qs"
                className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-bold"
              />
              <input
                type="number"
                value={mtDuration}
                onChange={(e) => setMtDuration(e.target.value)}
                placeholder="Duration (mins)"
                className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-bold"
              />
              <input
                type="number"
                step="0.01"
                value={mtPosMarks}
                onChange={(e) => setMtPosMarks(e.target.value)}
                placeholder="+Marks"
                className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-bold"
              />
              <input
                type="number"
                step="0.01"
                value={mtNegMarks}
                onChange={(e) => setMtNegMarks(e.target.value)}
                placeholder="-Negative"
                className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-bold"
              />
              <button
                type="submit"
                className="rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-4 py-2 text-xs font-black text-white shadow-[2px_2px_0px_#111827]"
              >
                + Save Mock Test
              </button>
            </div>
          </form>

          {/* Add Question to Existing Mock Test */}
          <form
            onSubmit={handleAddMockQuestion}
            className="rounded-xl border-2 border-[#111827] bg-white p-4 shadow-[4px_4px_0px_#111827]"
          >
            <h3 className="mb-3 text-base font-black text-[#111827]">
              2. Add Question to Mock Test
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select
                value={selectedTestId}
                onChange={(e) => setSelectedTestId(e.target.value)}
                className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-black"
              >
                <option value="">Select Created Mock Test...</option>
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
                className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-bold"
              />
              <textarea
                rows={2}
                required
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                placeholder="Enter Question Text..."
                className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-bold sm:col-span-2"
              />
              <input
                type="text"
                required
                value={qA}
                onChange={(e) => setQA(e.target.value)}
                placeholder="Option A"
                className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-bold"
              />
              <input
                type="text"
                required
                value={qB}
                onChange={(e) => setQB(e.target.value)}
                placeholder="Option B"
                className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-bold"
              />
              <input
                type="text"
                required
                value={qC}
                onChange={(e) => setQC(e.target.value)}
                placeholder="Option C"
                className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-bold"
              />
              <input
                type="text"
                required
                value={qD}
                onChange={(e) => setQD(e.target.value)}
                placeholder="Option D"
                className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-bold"
              />
              <select
                value={qCorrect}
                onChange={(e) => setQCorrect(e.target.value)}
                className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-black"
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
                placeholder="Short Explanation (Optional)"
                className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-2 text-xs font-bold"
              />
            </div>
            <button
              type="submit"
              className="mt-3 rounded-lg border-2 border-[#111827] bg-[#111827] px-5 py-2 text-xs font-black text-white shadow-[2px_2px_0px_#1D4ED8] hover:bg-[#1D4ED8]"
            >
              + Add Question to Test
            </button>
          </form>
        </div>
      ) : (
        <div>
          <div className="mb-4 flex flex-wrap gap-2">
            {['ALL', 'Notes', 'PYQ', 'Syllabus'].map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`rounded-lg border-2 border-[#111827] px-3 py-1.5 text-xs font-black transition ${
                  typeFilter === t
                    ? 'bg-[#111827] text-white'
                    : 'bg-white text-[#111827] hover:bg-[#111827]/10'
                }`}
              >
                {t === 'ALL' ? `All Live (${allMaterials.length})` : t}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto rounded-xl border-2 border-[#111827] bg-white shadow-[5px_5px_0px_#111827]">
            <table className="w-full min-w-[740px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#111827] bg-[#FDFBF2] text-xs font-black uppercase tracking-wider text-[#111827]">
                  <th className="px-4 py-3">Title &amp; Uploader</th>
                  <th className="px-3 py-3">Type</th>
                  <th className="px-3 py-3">Branch</th>
                  <th className="px-3 py-3">Sem</th>
                  <th className="px-3 py-3">Year</th>
                  <th className="px-3 py-3">Visibility</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111827]/20">
                {loadingTable ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-sm font-bold text-[#1D4ED8]">
                      Loading live materials...
                    </td>
                  </tr>
                ) : displayedRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-sm font-bold text-[#111827]/60">
                      No uploads found in this filter.
                    </td>
                  </tr>
                ) : (
                  displayedRows.map((row) => {
                    const busy = actionLoadingId === row.id;

                    return (
                      <tr key={row.id} className="hover:bg-[#FDFBF2]/80">
                        <td className="px-4 py-3">
                          <p className="font-extrabold text-[#111827]">{row.title}</p>
                          <p className="text-xs font-medium text-[#111827]/65">
                            By {row.uploader_name || 'Anonymous'} • {row.file_size || 'PDF'}
                          </p>
                        </td>

                        <td className="px-3 py-3">
                          <span
                            className={`rounded border px-2 py-0.5 text-[11px] font-black uppercase ${getDocBadgeStyle(
                              row.doc_type
                            )}`}
                          >
                            {row.doc_type}
                          </span>
                        </td>

                        <td className="px-3 py-3 font-bold text-[#111827]">{row.branch}</td>
                        <td className="px-3 py-3 font-bold text-[#111827]">{row.semester}</td>
                        <td className="px-3 py-3 font-bold text-[#111827]">{row.year}</td>

                        <td className="px-3 py-3">
                          <span className="inline-block -rotate-2 rounded border-2 border-[#1D4ED8] px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-[#1D4ED8]">
                            LIVE
                          </span>
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPreviewItem(row)}
                              title="Preview PDF"
                              className="rounded-md border-2 border-[#111827] bg-white px-2.5 py-1 text-xs font-extrabold text-[#111827] hover:bg-[#111827] hover:text-white"
                            >
                              Preview
                            </button>

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleRejectAndDelete(row)}
                              className="rounded-md border-2 border-[#DC2626] bg-[#DC2626] px-3 py-1 text-xs font-black text-white hover:bg-[#B91C1C] disabled:opacity-50"
                            >
                              {busy ? 'Deleting...' : 'Reject & Delete'}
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

      <PdfPreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
    </div>
  );
}

// 7. MAIN APPLICATION SHELL
export default function NotesPYQ() {
  const initialDocParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('doc')
      : null;

  const [showSplash, setShowSplash] = useState(!initialDocParam);
  const [showSharedBanner, setShowSharedBanner] = useState(Boolean(initialDocParam));
  const [activeTab, setActiveTab] = useState('Home');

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
    if (!adminSession) return;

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

  if (showSplash) {
    return <EntrySplashScreen onEnter={() => setShowSplash(false)} />;
  }

  return (
    <div className="min-h-screen bg-[#E5E7EB] px-2 py-4 font-sans text-[#111827] sm:px-6 sm:py-8">
      <div className="relative mx-auto min-h-[88vh] max-w-6xl overflow-hidden rounded-2xl border-2 border-[#111827] bg-[#FDFBF2] shadow-[10px_10px_0px_#111827]">
        {/* Notebook Spiral Rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-20 flex w-6 flex-col justify-around py-6 sm:w-8"
        >
          {Array.from({ length: 16 }).map((_, idx) => (
            <div key={idx} className="flex items-center">
              <div className="h-2.5 w-5 rounded-r-full border-2 border-[#111827] bg-[#111827] sm:w-7" />
              <div className="-ml-1.5 h-3.5 w-3.5 rounded-full border-2 border-[#111827] bg-[#E5E7EB]" />
            </div>
          ))}
        </div>

        {/* Crisp Crimson Red Vertical Left Margin Line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-9 z-10 w-[2px] bg-[#DC2626] sm:left-14"
        />

        {/* Subtle Light-Blue Horizontal Ruled Lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-65"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to bottom, transparent, transparent 31px, #DBEAFE 32px)',
          }}
        />

        <div className="relative z-10 py-5 pl-12 pr-3 sm:py-7 sm:pl-20 sm:pr-8">
          {showSharedBanner && (
            <div className="relative mb-5">
              <button
                type="button"
                onClick={() => setShowSharedBanner(false)}
                aria-label="Close advertisement banner"
                className="absolute right-2.5 top-2.5 z-10 rounded-md border border-[#111827] bg-white px-2 py-0.5 text-[11px] font-black text-[#DC2626] hover:bg-[#DC2626] hover:text-white"
              >
                ✕
              </button>
              <PromoBannerCard compact />
            </div>
          )}

          {/* Header & Responsive Navigation */}
          <header className="mb-7 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111827] pb-4">
            <button
              onClick={() => setActiveTab('Home')}
              className="flex items-center gap-2 text-left"
            >
              <span className="text-2xl font-black italic tracking-tight text-[#111827]">
                Notes
              </span>
              <span className="-rotate-2 rounded bg-[#DC2626] px-2 py-0.5 text-xl font-black italic text-white shadow-[2px_2px_0px_#111827]">
                PYQ
              </span>
            </button>

            <nav className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {['Home', 'Notes', 'PYQs', 'Syllabus', 'CBT Mocks', 'Virtual OMR'].map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`rounded-t-lg border-2 border-[#111827] px-2.5 py-1.5 text-[11px] font-black transition sm:px-3.5 sm:text-sm ${
                      isActive
                        ? 'bg-[#111827] text-white'
                        : 'bg-white text-[#111827] hover:bg-[#1D4ED8]/10'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}

              <button
                onClick={() => setActiveTab('Upload')}
                className={`rounded-lg border-2 border-[#111827] px-3 py-1.5 text-[11px] font-black transition sm:px-4 sm:text-sm ${
                  activeTab === 'Upload'
                    ? 'bg-[#1E40AF] text-white ring-2 ring-[#111827]'
                    : 'bg-[#1D4ED8] text-white shadow-[3px_3px_0px_#111827] hover:bg-[#1E40AF]'
                }`}
              >
                + Upload
              </button>

              <button
                onClick={() => setActiveTab('Admin')}
                className={`rounded-lg border-2 border-[#111827] px-2.5 py-1.5 text-[11px] font-black transition sm:px-3 sm:text-sm ${
                  activeTab === 'Admin'
                    ? 'bg-[#DC2626] text-white'
                    : 'bg-white text-[#DC2626] hover:bg-[#DC2626]/10'
                }`}
              >
                {adminSession ? '🔒 Admin' : 'Admin'}
              </button>
            </nav>
          </header>

          {/* Main Tab Content */}
          {activeTab === 'CBT Mocks' ? (
            <div className="space-y-6">
              <LiveMocksSection />
              <MockTestSection onOpenVirtualOMR={() => setActiveTab('Virtual OMR')} />
            </div>
          ) : activeTab === 'Virtual OMR' ? (
            <VirtualOMRSheet onOpenCBTMocks={() => setActiveTab('CBT Mocks')} />
          ) : activeTab === 'Upload' ? (
            <UploadMaterialPage
              onUploadSuccess={fetchLiveMaterials}
              onGoHome={() => setActiveTab('Home')}
            />
          ) : activeTab === 'Admin' ? (
            <AdminDashboardSection
              session={adminSession}
              idleSecondsLeft={idleSecondsLeft}
              onForceLogout={forceLogoutAdmin}
              onMaterialsChanged={fetchLiveMaterials}
            />
          ) : (
            <div>
              <div className="mb-7 rounded-xl border-2 border-[#111827] bg-white/95 p-4 shadow-[4px_4px_0px_#111827]">
                <div className="mb-3 flex flex-col gap-3 sm:flex-row">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search subject, syllabus, branch, or exam year..."
                    className="flex-1 rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3.5 py-2 text-sm font-bold text-[#111827] placeholder-[#111827]/45 focus:border-[#1D4ED8] focus:outline-none"
                  />
                  {(searchQuery || branchFilter || semesterFilter || subjectFilter || yearFilter) && (
                    <button
                      onClick={resetFilters}
                      className="rounded-lg border-2 border-[#DC2626] bg-white px-4 py-2 text-xs font-black text-[#DC2626] hover:bg-[#DC2626] hover:text-white"
                    >
                      Clear Filters ✕
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <select
                    value={branchFilter}
                    onChange={(e) => setBranchFilter(e.target.value)}
                    className="rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-xs font-extrabold text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="">All Branches</option>
                    {BRANCHES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>

                  <select
                    value={semesterFilter}
                    onChange={(e) => setSemesterFilter(e.target.value)}
                    className="rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-xs font-extrabold text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="">All Semesters</option>
                    {SEMESTERS.map((s) => (
                      <option key={s} value={s}>
                        {s} Sem
                      </option>
                    ))}
                  </select>

                  <select
                    value={subjectFilter}
                    onChange={(e) => setSubjectFilter(e.target.value)}
                    className="rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-xs font-extrabold text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="">All Subjects</option>
                    {availableSubjects.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>

                  <select
                    value={yearFilter}
                    onChange={(e) => setYearFilter(e.target.value)}
                    className="rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-xs font-extrabold text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="">All Years</option>
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {fetchError && (
                <div className="mb-6 rounded-lg border-2 border-[#DC2626] bg-white p-4 text-xs font-extrabold text-[#DC2626]">
                  ⚠️ Could not fetch materials from Supabase: {fetchError}
                </div>
              )}

              {loadingMaterials ? (
                <div className="py-16 text-center text-sm font-black text-[#1D4ED8]">
                  Opening notebook pages...
                </div>
              ) : filteredMaterials.length === 0 ? (
                <div className="rounded-xl border-2 border-dashed border-[#111827] bg-white/80 p-10 text-center">
                  <p className="text-base font-black text-[#111827]">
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
                  <p className="mt-1 text-xs font-semibold text-[#111827]/70">
                    Upload a PDF now — it publishes live immediately!
                  </p>
                  <button
                    onClick={() => setActiveTab('Upload')}
                    className="mt-4 rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-5 py-2 text-xs font-black text-white shadow-[3px_3px_0px_#111827]"
                  >
                    + Upload Study Material
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredMaterials.map((item) => (
                    <article
                      key={item.id}
                      className="group relative flex flex-col justify-between rounded-xl border-2 border-[#111827] bg-white p-4 pt-6 shadow-[4px_4px_0px_#111827] transition hover:-translate-y-0.5"
                    >
                      <div
                        aria-hidden="true"
                        className="absolute -top-3.5 left-4 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#111827] bg-[#FDFBF2] text-[#111827]"
                      >
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"
                          />
                        </svg>
                      </div>

                      <span
                        className={`absolute right-3 top-3 -rotate-3 rounded border-2 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${getDocBadgeStyle(
                          item.doc_type
                        )}`}
                      >
                        {item.doc_type}
                      </span>

                      <div>
                        <h3 className="pr-16 text-base font-black leading-snug text-[#1D4ED8]">
                          {item.title}
                        </h3>

                        <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] font-extrabold text-[#111827]">
                          <span className="rounded border border-[#111827]/30 bg-[#FDFBF2] px-2 py-0.5">
                            {item.branch}
                          </span>
                          <span className="rounded border border-[#111827]/30 bg-[#FDFBF2] px-2 py-0.5">
                            {item.semester} Sem
                          </span>
                          <span className="rounded border border-[#111827]/30 bg-[#FDFBF2] px-2 py-0.5">
                            {item.year}
                          </span>
                        </div>

                        <p className="mt-2.5 text-xs font-medium text-[#111827]/75">
                          Subject: <strong className="text-[#111827]">{item.subject}</strong>
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-[#111827]/60">
                          Uploaded by {item.uploader_name || 'Anonymous'} • {item.file_size || 'PDF'}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center gap-1.5 border-t border-[#111827]/15 pt-3">
                        <button
                          onClick={() => setSelectedPdf(item)}
                          className="flex-1 rounded-lg border-2 border-[#111827] bg-[#FDFBF2] py-1.5 text-xs font-black text-[#111827] transition hover:bg-[#111827] hover:text-white"
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          disabled={downloadingId === item.id}
                          onClick={() => handleCardDownload(item)}
                          className="flex-1 rounded-lg border-2 border-[#111827] bg-[#1D4ED8] py-1.5 text-center text-xs font-black text-white transition hover:bg-[#1E40AF] disabled:cursor-wait disabled:opacity-60"
                        >
                          {downloadingId === item.id ? 'Saving...' : 'Download'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShareItem(item)}
                          title="Share PDF with Promo Banner"
                          className="rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-2.5 py-1.5 text-xs font-black text-[#DC2626] transition hover:bg-[#DC2626] hover:text-white"
                        >
                          Share
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Compact Official Websites Link Strip Footer */}
          <OfficialLinksStrip />
        </div>
      </div>

      <PdfPreviewModal
        item={selectedPdf}
        onClose={() => setSelectedPdf(null)}
        onShare={(item) => setShareItem(item)}
      />
      <ShareMaterialModal item={shareItem} onClose={() => setShareItem(null)} />
      <StudyChatbot />
    </div>
  );
}
