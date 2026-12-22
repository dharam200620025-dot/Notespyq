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
    url.startsWith(`${SUPABASE_URL_PREFIX}/storage/v1/object/public/study-pdfs/`) ) { return true; } return /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/study-pdfs\//i.test( url ); };  // Build clean ASCII .pdf filename so desktop & mobile save properly const buildPdfFileName = (title, docType = 'PDF', year = '') => { const cleaned = String(title \vert{}\vert{} '') .replace(/\.pdf$/i, '') .replace(/[^a-zA-Z0-9 _-]+/g, '') .trim() .replace(/\s+/g, '_') .slice(0, 80);  if (cleaned) return `${cleaned}.pdf`;
  const fallbackParts = ['NotesPYQ', docType, year].filter(Boolean);
  return `${fallbackParts.join('-')}.pdf`; };  // Append Supabase ?download= param so server sends Content-Disposition: attachment const getSupabaseDownloadUrl = (url, fileName) => { try { const parsed = new URL(url); if (!parsed.searchParams.has('download')) { parsed.searchParams.set('download', fileName); } return parsed.toString(); } catch { return url; } };  // Cross-origin safe PDF force downloader (Blob primary + Supabase attachment fallback) const forceDownloadPdf = async (fileUrl, title, docType = 'PDF', year = '') => { if (!isSafeStorageUrl(fileUrl)) { alert('Security Warning: Blocked untrusted file URL.'); return false; }  const fileName = buildPdfFileName(title, docType, year); const downloadUrl = getSupabaseDownloadUrl(fileUrl, fileName);  try { const response = await fetch(fileUrl, { mode: 'cors' }); if (!response.ok) { throw new Error(`HTTP ${response.status}`);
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
    `📄 *${item.title}*\n` + `🎓 Branch: ${item.branch} | Sem: ${item.semester} \vert{} Type:${item.doc_type}\n\n` +
    `👇 Direct PDF Preview & Download Link:\n${shareUrl}\n\n` +
    `✨ Free Notes, PYQs, Syllabus, Mock Tests & Virtual OMR: ${baseUrl}`;  const handleCopyText = async () => { try { await navigator.clipboard.writeText(promoMessage); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { const textarea = document.createElement('textarea'); textarea.value = promoMessage; document.body.appendChild(textarea); textarea.select(); document.execCommand('copy'); document.body.removeChild(textarea); setCopied(true); setTimeout(() => setCopied(false), 2500); } };  const handleWhatsAppShare = () => { const waUrl = `https://wa.me/?text=${encodeURIComponent(promoMessage)}`;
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
            title: `${item.title} — NotesPYQ`, text: promoMessage, files: [bannerFile], }); setSharingNative(false); return; } } await navigator.share({ title: `${item.title} — NotesPYQ`,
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
                className={`rounded border px-1.5 py-0.5 text-[10px] font-black uppercase ${getDocBadgeStyle( item.doc_type )}`} > {item.doc_type} </span> <h3 className="truncate text-base font-extrabold text-[#1D4ED8]"> {item.title} </h3> </div> <p className="mt-0.5 text-xs font-medium text-[#111827]"> {item.branch} • {item.semester} Sem • {item.subject} • {item.year} </p> </div>  <div className="flex shrink-0 items-center gap-2"> {onShare && ( <button type="button" onClick={() => onShare(item)} className="rounded-md border-2 border-[#111827] bg-[#FDFBF2] px-3 py-1.5 text-xs font-black text-[#111827] shadow-[2px_2px_0px_#111827] hover:bg-[#111827] hover:text-white" > Share </button> )} {safeUrl && ( <button type="button" disabled={downloading} onClick={handleModalDownload} className="rounded-md border-2 border-[#111827] bg-[#1D4ED8] px-3 py-1.5 text-xs font-bold text-white shadow-[2px_2px_0px_#111827] hover:bg-[#1E40AF] disabled:cursor-wait disabled:opacity-60" > {downloading ? 'Downloading...' : 'Download PDF'} </button> )} <button onClick={onClose} className="rounded-md border-2 border-[#111827] bg-white px-3 py-1.5 text-xs font-extrabold text-[#DC2626] hover:bg-[#DC2626] hover:text-white" > Close ✕ </button> </div> </div>  <div className="relative flex-1 bg-[#111827]/5"> {safeUrl ? ( <iframe src={`https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(item.file_url)}`}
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
      const generatedTitle = `${cleanSubject} (${docType} - ${year})`; const uniquePath = `${docType.toLowerCase()}/${Date.now()}_${sanitizeFileName(pdfFile.name)}`;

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
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#111827] px-3 py-3 text-xs font-black transition sm:text-sm ${ active ? `${activeBg} shadow-[3px_3px_0px_#111827]` : 'bg-white text-[#111827] hover:bg-[#1D4ED8]/5' } ${isSubmitting ? 'pointer-events-none opacity-60' : ''}`}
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
              className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition ${ isDragging ? 'border-[#1D4ED8] bg-[#1D4ED8]/10' : 'border-[#1D4ED8] bg-white/90 hover:bg-[#1D4ED8]/5' } ${isSubmitting ? 'pointer-events-none opacity-60' : ''}`}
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
              className={`rounded border px-2 py
