import React, { useState, useEffect, useRef, useMemo } from 'react';
import { supabase } from './supabaseClient';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB strict limit
const COOLDOWN_SECONDS = 60;
const COOLDOWN_STORAGE_KEY = 'notespyq_last_upload_ts';

const BRANCHES = ['CSE', 'ECE', 'ME', 'Civil', 'EE', 'IT', 'Other'];
const SEMESTERS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const YEARS = ['2026', '2025', '2024', '2023', '2022', '2021', '2020', '2019', '2018'];

const formatBytes = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  const kb = bytes / 1024;
  return `${Math.round(kb)} KB`;
};

const sanitizeFileName = (name) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/-+/g, '-');

/* ============================================================================
   1. FIRST ENTRY SPLASH PAGE (GIF + ANIMATED NOTEBOOK LOGO FALLBACK)
   ============================================================================ */
function EntrySplashScreen({ onEnter }) {
  const [gifError, setGifError] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FDFBF2] px-4 text-[#111827]">
      {/* Subtle Ruled Background */}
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
          /* Fallback Vector Logo matching your exact GIF design */
          <div className="mb-6 flex flex-col items-center">
            <svg viewBox="0 0 220 160" className="h-40 w-56 drop-shadow-sm">
              {/* Spiral Notebook */}
              <rect x="42" y="22" width="84" height="112" rx="6" fill="#FFFFFF" stroke="#111827" strokeWidth="4" />
              <path d="M44 134 L126 122" stroke="#1D4ED8" strokeWidth="5" strokeLinecap="round" />
              {[34, 48, 62, 76, 90, 104, 118].map((y) => (
                <path key={y} d={`M33 ${y} C33 ${y - 4}, 47 ${y - 4}, 47 ${y}`} fill="none" stroke="#111827" strokeWidth="3.5" strokeLinecap="round" />
              ))}
              {/* Overlapping Question Paper */}
              <g transform="rotate(5 130 80)">
                <rect x="92" y="18" width="82" height="106" rx="4" fill="#FFFFFF" stroke="#111827" strokeWidth="4" />
                <line x1="104" y1="42" x2="160" y2="42" stroke="#BFDBFE" strokeWidth="3" />
                <line x1="104" y1="56" x2="160" y2="56" stroke="#BFDBFE" strokeWidth="3" />
                <line x1="104" y1="70" x2="148" y2="70" stroke="#BFDBFE" strokeWidth="3" />
                <line x1="104" y1="84" x2="142" y2="84" stroke="#BFDBFE" strokeWidth="3" />
                {/* Paperclip */}
                <path d="M112 10 V32 A6 6 0 0 0 124 32 V14 A4 4 0 0 0 116 14 V28" fill="none" stroke="#111827" strokeWidth="3.5" strokeLinecap="round" />
                {/* Crimson Question Mark */}
                <text x="118" y="88" fill="#DC2626" fontSize="54" fontWeight="900" fontFamily="sans-serif">?</text>
                {/* Royal Blue Upload Arrow */}
                <path d="M164 102 V76 H154 L170 58 L186 76 H176 V102 Z" fill="#1D4ED8" />
                {/* Crimson Checkmark */}
                <path d="M155 106 L165 116 L184 96" fill="none" stroke="#DC2626" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </svg>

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
              UPLOAD • APPROVE • STUDY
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

/* ============================================================================
   2. PDF PREVIEW MODAL
   ============================================================================ */
function PdfPreviewModal({ item, onClose }) {
  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/70 p-3 sm:p-6">
      <div className="flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border-2 border-[#111827] bg-[#FDFBF2] shadow-[8px_8px_0px_#111827]">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#111827] bg-white px-4 py-3">
          <div className="min-w-0 pr-3">
            <div className="flex items-center gap-2">
              <span className="rounded border border-[#DC2626] px-1.5 py-0.5 text-[10px] font-black uppercase text-[#DC2626]">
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
            <a
              href={item.file_url}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="rounded-md border-2 border-[#111827] bg-[#1D4ED8] px-3 py-1.5 text-xs font-bold text-white shadow-[2px_2px_0px_#111827] hover:bg-[#1E40AF]"
            >
              Download PDF
            </a>
            <button
              onClick={onClose}
              className="rounded-md border-2 border-[#111827] bg-white px-3 py-1.5 text-xs font-extrabold text-[#DC2626] hover:bg-[#DC2626] hover:text-white"
            >
              Close ✕
            </button>
          </div>
        </div>

        {/* Embedded PDF Viewer */}
        <div className="relative flex-1 bg-[#111827]/5">
          <iframe
            src={`${item.file_url}#toolbar=1`}
            title={item.title}
            className="h-full w-full border-0"
          />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   3. UPLOAD STUDY MATERIAL PAGE (STRICT PDF VALIDATION + SUPABASE UPLOAD)
   ============================================================================ */
function UploadMaterialPage({ onUploadSuccess }) {
  const [docType, setDocType] = useState('Notes');
  const [branch, setBranch] = useState('');
  const [semester, setSemester] = useState('');
  const [subject, setSubject] = useState('');
  const [year, setYear] = useState('');
  const [uploaderName, setUploaderName] = useState('');
  const [honeypot, setHoneypot] = useState(''); // Hidden bot trap

  const [pdfFile, setPdfFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [captchaVerified, setCaptchaVerified] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [cooldownLeft, setCooldownLeft] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitError, setSubmitError] = useState('');
  const [uploadSuccessBanner, setUploadSuccessBanner] = useState(false);

  const fileInputRef = useRef(null);

  // Check 60s localStorage cooldown timer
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

  // Strict Frontend PDF Validation (MIME + .pdf extension + 10 MB limit)
  const validateAndSetPdf = (file) => {
    setFileError('');
    setUploadSuccessBanner(false);

    if (!file) return;

    const hasPdfExtension = file.name.toLowerCase().endsWith('.pdf');
    const hasPdfMime = file.type === 'application/pdf';

    if (!hasPdfExtension || !hasPdfMime) {
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFileError('Invalid file format! Only genuine .pdf files (application/pdf) are allowed.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFileError(
        `File too large (${formatBytes(file.size)})! Maximum allowed PDF size is 10 MB.`
      );
      return;
    }

    if (file.size === 0) {
      setPdfFile(null);
      setFileError('The selected PDF file is empty (0 B). Please select a valid PDF.');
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
    const nextState = !captchaVerified;
    setCaptchaVerified(nextState);
    setCaptchaToken(nextState ? `turnstile_verified_${Date.now()}` : '');
  };

  const isFormValid =
    (docType === 'Notes' || docType === 'PYQ') &&
    branch.trim() !== '' &&
    semester.trim() !== '' &&
    subject.trim().length >= 2 &&
    year.trim() !== '' &&
    pdfFile !== null &&
    !fileError &&
    captchaVerified &&
    cooldownLeft === 0;

  // Real Supabase Storage + Database Submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setUploadSuccessBanner(false);

    // 1. Silently abort if bot filled hidden honeypot field
    if (honeypot.trim() !== '') {
      return;
    }

    if (!isFormValid || isSubmitting) return;

    setIsSubmitting(true);
    setUploadProgress(15);

    const progressTimer = setInterval(() => {
      setUploadProgress((prev) => (prev < 85 ? prev + 10 : prev));
    }, 300);

    try {
      // Prepare FormData metadata package
      const cleanSubject = subject.trim();
      const cleanUploader = uploaderName.trim() || 'Anonymous';
      const generatedTitle = `${cleanSubject} (${docType} - ${year})`;
      const uniquePath = `${docType.toLowerCase()}/${Date.now()}_${sanitizeFileName(pdfFile.name)}`;

      // 2. Upload PDF binary to Supabase Storage ('study-pdfs')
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

      // 3. Get Public URL for the uploaded PDF
      const { data: publicUrlData } = supabase.storage
        .from('study-pdfs')
        .getPublicUrl(uniquePath);

      const publicUrl = publicUrlData?.publicUrl;

      // 4. Insert metadata into 'materials' table (status defaults to PENDING)
      // Note: Do NOT chain .select() here because anon users can only SELECT approved rows via RLS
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
          status: 'PENDING',
        },
      ]);

      if (dbError) {
        // Rollback uploaded file if database insert fails
        await supabase.storage.from('study-pdfs').remove([uniquePath]);
        throw new Error(`Database error: ${dbError.message}`);
      }

      clearInterval(progressTimer);
      setUploadProgress(100);

      // 5. Activate 60-second anti-spam cooldown in localStorage
      localStorage.setItem(COOLDOWN_STORAGE_KEY, String(Date.now()));
      setCooldownLeft(COOLDOWN_SECONDS);

      // 6. Reset form & show rubber-stamp confirmation banner
      setDocType('Notes');
      setBranch('');
      setSemester('');
      setSubject('');
      setYear('');
      setUploaderName('');
      setPdfFile(null);
      setCaptchaVerified(false);
      setCaptchaToken('');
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
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111827] pb-3">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-[#1D4ED8] sm:text-3xl">
            Upload Study Material
          </h2>
          <p className="mt-1 text-xs font-semibold text-[#111827]">
            Contribute clean Notes or Previous Year Question Papers (PYQs) for fellow students.
          </p>
        </div>
        <span className="-rotate-2 rounded border-2 border-[#DC2626] bg-white px-3 py-1 text-xs font-black uppercase tracking-wider text-[#DC2626] shadow-[2px_2px_0px_#DC2626]">
          Status: Pending until Admin approves
        </span>
      </div>

      {/* Stamp Confirmation Banner on Success */}
      {uploadSuccessBanner && (
        <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-lg border-2 border-[#1D4ED8] bg-white p-4 shadow-[4px_4px_0px_#1D4ED8] sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-black text-[#1D4ED8]">
              Submission Received in Register!
            </p>
            <p className="mt-0.5 text-xs font-medium text-[#111827]">
              Your PDF has been safely stored and queued for Admin review before going live.
            </p>
          </div>
          <span className="-rotate-2 shrink-0 rounded border-2 border-[#DC2626] bg-[#FDFBF2] px-3 py-1.5 text-xs font-black uppercase tracking-wider text-[#DC2626]">
            Uploaded! Status: Pending Admin Approval
          </span>
        </div>
      )}

      {/* Submission Error Banner */}
      {submitError && (
        <div className="mb-6 rounded-lg border-2 border-[#DC2626] bg-white p-4 text-xs font-bold text-[#DC2626] shadow-[4px_4px_0px_#DC2626]">
          ⚠️ {submitError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* Hidden Honeypot Anti-Bot Field */}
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

        {/* 1. Document Type Radio Toggle */}
        <div>
          <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#111827]">
            1. Document Type <span className="text-[#DC2626]">*</span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            {['Notes', 'PYQ'].map((type) => {
              const active = docType === type;
              return (
                <label
                  key={type}
                  className={`flex cursor-pointer items-center justify-center gap-2.5 rounded-lg border-2 border-[#111827] px-4 py-3 text-sm font-black transition ${
                    active
                      ? type === 'Notes'
                        ? 'bg-[#1D4ED8] text-white shadow-[3px_3px_0px_#111827]'
                        : 'bg-[#DC2626] text-white shadow-[3px_3px_0px_#111827]'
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
                  <span>{type === 'Notes' ? '📓 Lecture Notes' : '📝 PYQ Paper'}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* 2 & 3. Branch & Semester */}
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

        {/* 4 & 5. Subject Name & Year */}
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
              required
              disabled={isSubmitting}
              placeholder="e.g., Database Management Systems (DBMS)"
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

        {/* 6. Uploader Name (Optional) */}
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
            disabled={isSubmitting}
            placeholder="Your name or leave blank for Anonymous"
            value={uploaderName}
            onChange={(e) => setUploaderName(e.target.value)}
            className="w-full rounded-lg border-2 border-[#111827] bg-white px-3.5 py-2.5 text-sm font-bold text-[#111827] placeholder-[#111827]/40 shadow-[2px_2px_0px_#111827] focus:border-[#1D4ED8] focus:outline-none disabled:opacity-60"
          />
        </div>

        {/* Strict PDF Drag-and-Drop Zone */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#111827]">
              Attach Study PDF <span className="text-[#DC2626]">*</span>
            </span>
            <span className="text-xs font-bold text-[#1D4ED8]">
              Only PDF files allowed • Max size: 10 MB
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
              {/* Black Paperclip Icon */}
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
                Drag & drop your PDF here, or{' '}
                <span className="text-[#1D4ED8] underline">browse file</span>
              </p>
              <p className="mt-1 text-xs font-semibold text-[#111827]/70">
                Only PDF files allowed • Max size: 10 MB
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
                    {formatBytes(pdfFile.size)} • Verified PDF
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

          {/* Crimson Red Inline Validation Error */}
          {fileError && (
            <p className="mt-2 rounded-md border border-[#DC2626] bg-white px-3 py-1.5 text-xs font-extrabold text-[#DC2626]">
              ✕ {fileError}
            </p>
          )}
        </div>

        {/* Cloudflare Turnstile Widget + Local Testing Toggle */}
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
                  Verify you are human (Cloudflare Turnstile)
                </span>
                <span className="block text-[11px] font-medium text-[#111827]/70">
                  Sitekey: <code className="font-mono">1x00000000000000000000AA</code> (Local Sandbox Mode)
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
              {captchaVerified ? 'Token Verified ✓' : 'Waiting Check'}
            </span>
          </div>
        </div>

        {/* Blue Ink Progress Bar during Upload */}
        {isSubmitting && (
          <div className="rounded-lg border-2 border-[#111827] bg-white p-3">
            <div className="mb-1 flex justify-between text-xs font-extrabold text-[#1D4ED8]">
              <span>Uploading PDF to Supabase Storage...</span>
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

        {/* Cooldown Warning if Active */}
        {cooldownLeft > 0 && (
          <div className="rounded-lg border-2 border-[#DC2626] bg-white px-4 py-2.5 text-xs font-extrabold text-[#DC2626]">
            ⏳ Anti-spam cooldown active: Please wait {cooldownLeft}s before submitting another PDF.
          </div>
        )}

        {/* Bottom Submit Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="submit"
            disabled={!isFormValid || isSubmitting}
            className="rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-6 py-3 text-sm font-black text-white shadow-[4px_4px_0px_#111827] transition hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
          >
            {isSubmitting ? 'Uploading PDF...' : 'Submit for Approval'}
          </button>

          <div className="rounded-md border border-dashed border-[#DC2626] bg-white px-3 py-2 text-xs font-extrabold text-[#DC2626]">
            Status: Pending until Admin approves
          </div>
        </div>
      </form>
    </div>
  );
            }
/* ============================================================================
   4. ADMIN LOGIN & ADMIN APPROVAL DESK (CONNECTED TO SUPABASE AUTH & DB)
   ============================================================================ */
function AdminDashboardSection({ session, onMaterialsChanged }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [allMaterials, setAllMaterials] = useState([]);
  const [loadingTable, setLoadingTable] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [previewItem, setPreviewItem] = useState(null);

  const fetchAdminMaterials = async () => {
    if (!session) return;
    setLoadingTable(true);
    const { data, error } = await supabase
      .from('materials')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setAllMaterials(data);
    }
    setLoadingTable(false);
  };

  useEffect(() => {
    if (session) {
      fetchAdminMaterials();
    } else {
      setAllMaterials([]);
    }
  }, [session]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setAuthError(error.message);
    }
    setAuthLoading(false);
  };

  const handleAdminLogout = async () => {
    await supabase.auth.signOut();
  };

  const handleApprove = async (item) => {
    setActionLoadingId(item.id);
    const { error } = await supabase
      .from('materials')
      .update({ status: 'APPROVED' })
      .eq('id', item.id);

    if (!error) {
      await fetchAdminMaterials();
      if (onMaterialsChanged) onMaterialsChanged();
    } else {
      alert(`Approve failed: ${error.message}`);
    }
    setActionLoadingId(null);
  };

  const handleRejectAndDelete = async (item) => {
    const confirmed = window.confirm(
      `Reject and permanently delete "${item.title}" PDF from storage?`
    );
    if (!confirmed) return;

    setActionLoadingId(item.id);

    // 1. Delete PDF file from Supabase Storage bucket
    if (item.file_path) {
      await supabase.storage.from('study-pdfs').remove([item.file_path]);
    }

    // 2. Delete record from materials table
    const { error } = await supabase.from('materials').delete().eq('id', item.id);

    if (!error) {
      await fetchAdminMaterials();
      if (onMaterialsChanged) onMaterialsChanged();
    } else {
      alert(`Reject failed: ${error.message}`);
    }
    setActionLoadingId(null);
  };

  // Admin Login Form View
  if (!session) {
    return (
      <div className="mx-auto max-w-md py-6">
        <div className="rounded-xl border-2 border-[#111827] bg-white p-6 shadow-[6px_6px_0px_#111827]">
          <div className="mb-4 border-b-2 border-[#111827] pb-3">
            <span className="inline-block rounded border border-[#DC2626] px-2 py-0.5 text-[10px] font-black uppercase text-[#DC2626]">
              Restricted Register
            </span>
            <h2 className="mt-1 text-2xl font-black text-[#111827]">
              Admin <span className="text-[#1D4ED8]">Login</span>
            </h2>
            <p className="mt-1 text-xs font-medium text-[#111827]/75">
              Sign in with your Supabase Admin email & password to approve or reject PDFs.
            </p>
          </div>

          {authError && (
            <div className="mb-4 rounded-lg border-2 border-[#DC2626] bg-[#FDFBF2] p-3 text-xs font-extrabold text-[#DC2626]">
              ✕ {authError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase text-[#111827]">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@notespyq.edu"
                className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3.5 py-2.5 text-sm font-bold text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase text-[#111827]">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3.5 py-2.5 text-sm font-bold text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-lg border-2 border-[#111827] bg-[#1D4ED8] py-2.5 text-sm font-black text-white shadow-[3px_3px_0px_#111827] hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {authLoading ? 'Signing in...' : 'Unlock Admin Desk →'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Counters
  const pendingCount = allMaterials.filter((m) => m.status === 'PENDING').length;
  const approvedCount = allMaterials.filter((m) => m.status === 'APPROVED').length;
  const totalCount = allMaterials.length;

  const displayedRows = allMaterials.filter((m) => {
    if (statusFilter === 'PENDING') return m.status === 'PENDING';
    if (statusFilter === 'APPROVED') return m.status === 'APPROVED';
    return true;
  });

  return (
    <div>
      {/* Top Heading + Counter Badges */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#111827] pb-4">
        <div>
          <h2 className="text-2xl font-black text-[#111827] sm:text-3xl">
            Admin <span className="text-[#1D4ED8]">Approval Desk</span>
          </h2>
          <p className="mt-0.5 text-xs font-semibold text-[#111827]/75">
            Logged in as <span className="font-bold text-[#1D4ED8]">{session.user.email}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setStatusFilter('PENDING')}
            className={`rounded-lg border-2 border-[#DC2626] px-3.5 py-1.5 text-xs font-black transition ${
              statusFilter === 'PENDING'
                ? 'bg-[#DC2626] text-white'
                : 'bg-white text-[#DC2626] hover:bg-[#DC2626]/10'
            }`}
          >
            Pending ({pendingCount})
          </button>

          <button
            onClick={() => setStatusFilter('APPROVED')}
            className={`rounded-lg border-2 border-[#1D4ED8] px-3.5 py-1.5 text-xs font-black transition ${
              statusFilter === 'APPROVED'
                ? 'bg-[#1D4ED8] text-white'
                : 'bg-white text-[#1D4ED8] hover:bg-[#1D4ED8]/10'
            }`}
          >
            Approved ({approvedCount})
          </button>

          <button
            onClick={() => setStatusFilter('ALL')}
            className={`rounded-lg border-2 border-[#111827] px-3.5 py-1.5 text-xs font-black transition ${
              statusFilter === 'ALL'
                ? 'bg-[#111827] text-white'
                : 'bg-white text-[#111827] hover:bg-[#111827]/10'
            }`}
          >
            Total Uploads ({totalCount})
          </button>

          <button
            onClick={handleAdminLogout}
            className="ml-1 rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-3 py-1.5 text-xs font-extrabold text-[#DC2626] hover:bg-[#DC2626] hover:text-white"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Structured Register Table */}
      <div className="overflow-x-auto rounded-xl border-2 border-[#111827] bg-white shadow-[5px_5px_0px_#111827]">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b-2 border-[#111827] bg-[#FDFBF2] text-xs font-black uppercase tracking-wider text-[#111827]">
              <th className="px-4 py-3">Title & Uploader</th>
              <th className="px-3 py-3">Type</th>
              <th className="px-3 py-3">Branch</th>
              <th className="px-3 py-3">Sem</th>
              <th className="px-3 py-3">Year</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#111827]/20">
            {loadingTable ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm font-bold text-[#1D4ED8]">
                  Loading register entries...
                </td>
              </tr>
            ) : displayedRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm font-bold text-[#111827]/60">
                  No submissions found in this filter.
                </td>
              </tr>
            ) : (
              displayedRows.map((row) => {
                const isPending = row.status === 'PENDING';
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
                        className={`rounded border px-2 py-0.5 text-[11px] font-black uppercase ${
                          row.doc_type === 'PYQ'
                            ? 'border-[#DC2626] text-[#DC2626]'
                            : 'border-[#1D4ED8] text-[#1D4ED8]'
                        }`}
                      >
                        {row.doc_type}
                      </span>
                    </td>

                    <td className="px-3 py-3 font-bold text-[#111827]">{row.branch}</td>
                    <td className="px-3 py-3 font-bold text-[#111827]">{row.semester}</td>
                    <td className="px-3 py-3 font-bold text-[#111827]">{row.year}</td>

                    <td className="px-3 py-3">
                      <span
                        className={`inline-block -rotate-2 rounded border-2 px-2 py-0.5 text-[11px] font-black uppercase tracking-wider ${
                          isPending
                            ? 'border-[#DC2626] text-[#DC2626]'
                            : 'border-[#1D4ED8] text-[#1D4ED8]'
                        }`}
                      >
                        {row.status}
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
                          👁 Preview
                        </button>

                        {isPending && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleApprove(row)}
                            className="rounded-md border-2 border-[#111827] bg-[#1D4ED8] px-3 py-1 text-xs font-black text-white hover:bg-[#1E40AF] disabled:opacity-50"
                          >
                            {busy ? '...' : 'Approve'}
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRejectAndDelete(row)}
                          className="rounded-md border-2 border-[#DC2626] bg-white px-2.5 py-1 text-xs font-black text-[#DC2626] hover:bg-[#DC2626] hover:text-white disabled:opacity-50"
                        >
                          {busy ? '...' : 'Reject'}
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

      <PdfPreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
    </div>
  );
}

/* ============================================================================
   5. MAIN APPLICATION SHELL (RULED NOTEBOOK PORTAL)
   ============================================================================ */
export default function NotesPYQ() {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState('Home'); // 'Home' | 'Notes' | 'PYQs' | 'Upload' | 'Admin'

  // Live Approved Materials from Supabase
  const [materials, setMaterials] = useState([]);
  const [loadingMaterials, setLoadingMaterials] = useState(true);
  const [fetchError, setFetchError] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');

  // PDF Preview Modal
  const [selectedPdf, setSelectedPdf] = useState(null);

  // Supabase Auth Session for Admin
  const [adminSession, setAdminSession] = useState(null);

  const fetchApprovedMaterials = async () => {
    setLoadingMaterials(true);
    setFetchError('');
    const { data, error } = await supabase
      .from('materials')
      .select('*')
      .eq('status', 'APPROVED')
      .order('created_at', { ascending: false });

    if (error) {
      setFetchError(error.message);
    } else {
      setMaterials(data || []);
    }
    setLoadingMaterials(false);
  };

  useEffect(() => {
    fetchApprovedMaterials();

    supabase.auth.getSession().then(({ data }) => {
      setAdminSession(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAdminSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Unique subjects for Subject dropdown filter
  const availableSubjects = useMemo(() => {
    const set = new Set(materials.map((m) => m.subject).filter(Boolean));
    return Array.from(set).sort();
  }, [materials]);

  // Filtered list for Home / Notes / PYQs tabs
  const filteredMaterials = useMemo(() => {
    return materials.filter((item) => {
      if (activeTab === 'Notes' && item.doc_type !== 'Notes') return false;
      if (activeTab === 'PYQs' && item.doc_type !== 'PYQ') return false;
      if (branchFilter && item.branch !== branchFilter) return false;
      if (semesterFilter && item.semester !== semesterFilter) return false;
      if (subjectFilter && item.subject !== subjectFilter) return false;
      if (yearFilter && String(item.year) !== yearFilter) return false;

      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const hay = `${item.title} ${item.subject} ${item.branch} ${item.semester} ${item.year}`.toLowerCase();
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
      {/* Open Ruled College Notebook Sheet */}
      <div className="relative mx-auto min-h-[88vh] max-w-6xl overflow-hidden rounded-2xl border-2 border-[#111827] bg-[#FDFBF2] shadow-[10px_10px_0px_#111827]">
        {/* Black Spiral Wire Binding along Left Edge */}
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

        {/* Crimson Red Vertical Left Margin Line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-9 z-10 w-[2px] bg-[#DC2626] sm:left-14"
        />

        {/* Horizontal Light-Blue Ruled Lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-65"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to bottom, transparent, transparent 31px, #DBEAFE 32px)',
          }}
        />

        {/* Main Content Area (Shifted right of spiral & red margin line) */}
        <div className="relative z-10 pl-12 pr-4 py-5 sm:pl-20 sm:pr-8 sm:py-7">
          {/* Top Navigation Bar styled like Notebook Index Tabs */}
          <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#111827] pb-4">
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

            <nav className="flex flex-wrap items-center gap-2">
              {['Home', 'Notes', 'PYQs'].map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`rounded-t-lg border-2 border-[#111827] px-3.5 py-1.5 text-xs font-black transition sm:text-sm ${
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
                className={`rounded-lg border-2 border-[#111827] px-4 py-1.5 text-xs font-black transition sm:text-sm ${
                  activeTab === 'Upload'
                    ? 'bg-[#1E40AF] text-white ring-2 ring-[#111827]'
                    : 'bg-[#1D4ED8] text-white shadow-[3px_3px_0px_#111827] hover:bg-[#1E40AF]'
              }`}
                  >
                    {tab}
                  </button>
                );
              })}

              <button
                onClick={() => setActiveTab('Upload')}
                className={`rounded-lg border-2 border-[#111827] px-4 py-1.5 text-xs font-black transition sm:text-sm ${
                  activeTab === 'Upload'
                    ? 'bg-[#1E40AF] text-white ring-2 ring-[#111827]'
                    : 'bg-[#1D4ED8] text-white shadow-[3px_3px_0px_#111827] hover:bg-[#1E40AF]'
                }`}
              >
                + Upload Notes
              </button>

              <button
                onClick={() => setActiveTab('Admin')}
                className={`rounded-lg border-2 border-[#111827] px-3 py-1.5 text-xs font-black transition sm:text-sm ${
                  activeTab === 'Admin'
                    ? 'bg-[#DC2626] text-white'
                    : 'bg-white text-[#DC2626] hover:bg-[#DC2626]/10'
                }`}
              >
                {adminSession ? 'Admin Desk' : 'Admin'}
              </button>
            </nav>
          </header>

          {/* Route Views */}
          {activeTab === 'Upload' ? (
            <UploadMaterialPage onUploadSuccess={fetchApprovedMaterials} />
          ) : activeTab === 'Admin' ? (
            <AdminDashboardSection
              session={adminSession}
              onMaterialsChanged={fetchApprovedMaterials}
            />
          ) : (
            /* Student Portal View (Home / Notes / PYQs) */
            <div>
              {/* Search Bar & Sketched Filter Dropdowns */}
              <div className="mb-7 rounded-xl border-2 border-[#111827] bg-white/95 p-4 shadow-[4px_4px_0px_#111827]">
                <div className="mb-3 flex flex-col gap-3 sm:flex-row">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search subject, topic, branch, or exam year..."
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

              {/* Error or Loading State */}
              {fetchError && (
                <div className="mb-6 rounded-lg border-2 border-[#DC2626] bg-white p-4 text-xs font-extrabold text-[#DC2626]">
                  ⚠️ Could not fetch notes from Supabase: {fetchError}
                </div>
              )}

              {loadingMaterials ? (
                <div className="py-16 text-center text-sm font-black text-[#1D4ED8]">
                  Opening notebook pages...
                </div>
              ) : filteredMaterials.length === 0 ? (
                <div className="rounded-xl border-2 border-dashed border-[#111827] bg-white/80 p-10 text-center">
                  <p className="text-base font-black text-[#111827]">
                    No approved {activeTab === 'PYQs' ? 'PYQs' : activeTab === 'Notes' ? 'Notes' : 'study materials'} found yet.
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#111827]/70">
                    Be the first to upload a PDF and get it approved by Admin!
                  </p>
                  <button
                    onClick={() => setActiveTab('Upload')}
                    className="mt-4 rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-5 py-2 text-xs font-black text-white shadow-[3px_3px_0px_#111827]"
                  >
                    + Upload Study Material
                  </button>
                </div>
              ) : (
                /* Grid of Paperclipped Study Material Cards */
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredMaterials.map((item) => (
                    <article
                      key={item.id}
                      className="group relative flex flex-col justify-between rounded-xl border-2 border-[#111827] bg-white p-4 pt-6 shadow-[4px_4px_0px_#111827] transition hover:-translate-y-0.5"
                    >
                      {/* Top Paperclip SVG */}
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

                      {/* Red Rubber-Stamp Tag */}
                      <span className="absolute right-3 top-3 -rotate-3 rounded border-2 border-[#DC2626] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#DC2626]">
                        {item.doc_type === 'PYQ' ? 'PYQ' : 'NOTES'}
                      </span>

                      <div>
                        <h3 className="pr-14 text-base font-black leading-snug text-[#1D4ED8]">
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

                      <div className="mt-4 flex items-center gap-2 border-t border-[#111827]/15 pt-3">
                        <button
                          onClick={() => setSelectedPdf(item)}
                          className="flex-1 rounded-lg border-2 border-[#111827] bg-[#FDFBF2] py-1.5 text-xs font-black text-[#111827] transition hover:bg-[#111827] hover:text-white"
                        >
                          Preview PDF
                        </button>
                        <a
                          href={item.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          download
                          className="flex-1 rounded-lg border-2 border-[#111827] bg-[#1D4ED8] py-1.5 text-center text-xs font-black text-white transition hover:bg-[#1E40AF]"
                        >
                          Download
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Student Portal PDF Preview Modal */}
      <PdfPreviewModal item={selectedPdf} onClose={() => setSelectedPdf(null)} />
    </div>
  );
                  }
           
