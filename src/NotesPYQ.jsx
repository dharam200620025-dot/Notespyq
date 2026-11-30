import React, { useState, useEffect, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import AdminMockUploader from './components/AdminMockUploader';
import TcsMockPlayer from './components/TcsMockPlayer';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

const OFFICIAL_LINKS = [
  { name: 'BTEUP', url: 'https://bteup.ac.in' },
  { name: 'SSC', url: 'https://ssc.gov.in' },
  { name: 'UPSC', url: 'https://upsc.gov.in' },
  { name: 'UPPSC', url: 'https://uppsc.up.nic.in' },
  { name: 'UPSSSC', url: 'https://upsssc.gov.in' },
  { name: 'RRB', url: 'https://www.rrbcdg.gov.in' },
  { name: 'DBRAU', url: 'https://dbrau.ac.in' },
  { name: 'UP Board', url: 'https://upmsp.edu.in' }
];

function PdfPreviewModal({ item, onClose, onShare }) {
  if (!item) return null;

  const safeUrl = Boolean(item.file_url && item.file_url.startsWith('https://'));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/75 p-3 sm:p-6">
      <div className="flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border-2 border-[#111827] bg-[#FDFBF7] shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111827] bg-white px-4 py-3">
          <div className="min-w-0 pr-2">
            <div className="flex items-center gap-2">
              <span className="rounded border border-[#111827] bg-blue-50 px-1.5 py-0.5 text-[10px] font-black uppercase text-[#1D4ED8]">
                {item.doc_type || 'PDF'}
              </span>
              <h3 className="truncate text-sm font-extrabold text-[#1D4ED8] sm:text-base">
                {item.title}
              </h3>
            </div>
            <p className="mt-0.5 text-xs font-medium text-[#111827]">
              {item.branch} • {item.semester} Sem • {item.subject} ({item.year})
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {onShare && (
              <button
                type="button"
                onClick={() => onShare(item)}
                className="rounded-md border-2 border-[#111827] bg-[#FDFBF7] px-2.5 py-1 text-xs font-extrabold text-[#111827]"
              >
                Share
              </button>
            )}
            {safeUrl && (
              <a
                href={item.file_url}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="rounded-md border-2 border-[#111827] bg-[#1D4ED8] px-3 py-1 text-xs font-bold text-white"
              >
                Download PDF
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border-2 border-[#111827] bg-white px-2.5 py-1 text-xs font-extrabold text-[#DC2626]"
            >
              Close X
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
              Invalid or missing PDF URL.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Standalone Practice OMR Sheet for Offline PDFs / Books
function StandaloneOmrSheet({ totalQs, onClose }) {
  const [bubbles, setBubbles] = useState({});
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const toggleBubble = (qNum, opt) => {
    setBubbles((prev) => {
      const next = { ...prev };
      if (next[qNum] === opt) delete next[qNum];
      else next[qNum] = opt;
      return next;
    });
  };

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  return (
    <div className="overflow-hidden rounded-xl border-2 border-[#111827] bg-[#FFF5F5] shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-purple-800 px-4 py-3 text-white">
        <div>
          <div className="text-xs font-bold text-purple-200">OFFLINE PRACTICE OMR SHEET</div>
          <div className="text-sm font-extrabold">{totalQs} Questions Virtual OMR Sheet</div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded bg-[#111827] px-3 py-1 font-mono text-xs font-extrabold text-yellow-300">
            Elapsed: {mins}:{secs}
          </span>
          <button
            type="button"
            onClick={() => setBubbles({})}
            className="rounded border border-white px-2.5 py-1 text-xs font-bold"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded bg-[#111827] px-3 py-1 text-xs font-bold text-white"
          >
            Close
          </button>
        </div>
      </div>

      <div className="border-b border-[#DC2626]/30 bg-white px-4 py-2 text-xs font-extrabold text-purple-900">
        Filled Bubbles: {Object.keys(bubbles).length} / {totalQs}
      </div>

      <div className="grid max-h-[68vh] grid-cols-1 gap-2 overflow-y-auto p-4 sm:grid-cols-2 md:grid-cols-3">
        {Array.from({ length: totalQs }, (_, i) => i + 1).map((qNum) => (
          <div
            key={qNum}
            className="flex items-center justify-between rounded-lg border border-[#DC2626]/40 bg-white px-3 py-1.5"
          >
            <span className="font-mono text-xs font-black text-[#111827]">
              Q.{String(qNum).padStart(3, '0')}
            </span>
            <div className="flex gap-2">
              {['A', 'B', 'C', 'D'].map((opt) => {
                const active = bubbles[qNum] === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleBubble(qNum, opt)}
                    className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-black transition ${
                      active
                        ? 'border-[#111827] bg-[#111827] text-white'
                        : 'border-[#DC2626] bg-white text-[#DC2626]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function NotesPYQ() {
  const [activeTab, setActiveTab] = useState('library'); // 'library' | 'mocks' | 'upload' | 'admin'

  // Study Materials State
  const [materials, setMaterials] = useState([]);
  const [loadingMaterials, setLoadingMaterials] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState('ALL');
  const [previewItem, setPreviewItem] = useState(null);

  // Live Mock Tests State (CBT & OMR)
  const [mockTests, setMockTests] = useState([]);
  const [loadingMocks, setLoadingMocks] = useState(true);
  const [mockModeFilter, setMockModeFilter] = useState('ALL'); // 'ALL' | 'CBT' | 'OMR'
  const [mockExamFilter, setMockExamFilter] = useState('ALL');
  const [selectedTestId, setSelectedTestId] = useState(null);
  const [blankOmrCount, setBlankOmrCount] = useState(null); // 50 | 100 | 150 | null

  // AI Quick Explanation Modal (triggered from TcsMockPlayer result)
  const [aiExplanation, setAiExplanation] = useState({ open: false, loading: false, text: '' });

  // Upload Form State
  const [uploadForm, setUploadForm] = useState({
    title: '',
    doc_type: 'PYQ',
    branch: 'CSE',
    semester: '3rd',
    subject: '',
    year: '2026',
    uploaded_by: ''
  });
  const [pdfFile, setPdfFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState({ type: '', text: '' });

  // Admin Desk State
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [adminPassInput, setAdminPassInput] = useState('');
  const [adminAuthError, setAdminAuthError] = useState('');
  const [pendingMaterials, setPendingMaterials] = useState([]);

  const fetchMaterials = async () => {
    if (!supabase) {
      setLoadingMaterials(false);
      return;
    }
    setLoadingMaterials(true);
    try {
      const { data, error } = await supabase
        .from('study_materials')
        .select('*')
        .eq('status', 'approved')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        setMaterials(data);
      }
    } catch {
      // Keep empty list on network error
    } finally {
      setLoadingMaterials(false);
    }
  };

  const fetchLiveMockTests = async () => {
    if (!supabase) {
      setLoadingMocks(false);
      return;
    }
    setLoadingMocks(true);
    try {
      const { data, error } = await supabase
        .from('mock_tests')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        setMockTests(data);
      }
    } catch {
      // Keep empty list on error
    } finally {
      setLoadingMocks(false);
    }
  };

  const fetchPendingMaterials = async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('study_materials')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      setPendingMaterials(data);
    }
  };

  useEffect(() => {
    fetchMaterials();
    fetchLiveMockTests();
  }, []);

  const filteredMaterials = useMemo(() => {
    return materials.filter((m) => {
      const matchesType = docTypeFilter === 'ALL' || (m.doc_type || '').toUpperCase() === docTypeFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (m.title || '').toLowerCase().includes(q) ||
        (m.subject || '').toLowerCase().includes(q) ||
        (m.branch || '').toLowerCase().includes(q);
      return matchesType && matchesSearch;
    });
  }, [materials, docTypeFilter, searchQuery]);

  const availableExams = useMemo(() => {
    const set = new Set(mockTests.map((t) => t.exam_name).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [mockTests]);

  const filteredMocks = useMemo(() => {
    return mockTests.filter((t) => {
      const matchesMode = mockModeFilter === 'ALL' || t.mode === mockModeFilter;
      const matchesExam = mockExamFilter === 'ALL' || t.exam_name === mockExamFilter;
      return matchesMode && matchesExam;
    });
  }, [mockTests, mockModeFilter, mockExamFilter]);

  const handleShareItem = async (item) => {
    const shareText = `${item.title} (${item.branch} - ${item.semester} Sem) - Free PDF on NotesPYQ: ${item.file_url}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: item.title, text: shareText, url: item.file_url });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      alert('PDF link clipboard par copy ho gaya hai!');
    } catch {
      alert(item.file_url);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setUploadMsg({ type: '', text: '' });

    if (!supabase) {
      setUploadMsg({ type: 'error', text: 'Supabase environment variables configured nahi hain.' });
      return;
    }
    if (!pdfFile) {
      setUploadMsg({ type: 'error', text: 'Kripya ek PDF file select karein.' });
      return;
    }
    if (pdfFile.type !== 'application/pdf') {
      setUploadMsg({ type: 'error', text: 'Sirf valid PDF (.pdf) file hi upload karein.' });
      return;
    }
    if (pdfFile.size > 10 * 1024 * 1024) {
      setUploadMsg({ type: 'error', text: 'PDF size 10 MB se kam hona chahiye.' });
      return;
    }

    setUploading(true);
    try {
      const cleanName = pdfFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const filePath = `pyq/${Date.now()}_${cleanName}`;

      const { error: storageErr } = await supabase.storage
        .from('study-pdfs')
        .upload(filePath, pdfFile, { contentType: 'application/pdf' });

      if (storageErr) throw new Error(storageErr.message);

      const { data: urlData } = supabase.storage.from('study-pdfs').getPublicUrl(filePath);
      const sizeKb = `${Math.max(1, Math.round(pdfFile.size / 1024))} KB`;

      const { error: dbErr } = await supabase.from('study_materials').insert([
        {
          title: uploadForm.title.trim(),
          doc_type: uploadForm.doc_type,
          branch: uploadForm.branch.trim(),
          semester: uploadForm.semester.trim(),
          subject: uploadForm.subject.trim(),
          year: uploadForm.year.trim(),
          uploaded_by: uploadForm.uploaded_by.trim() || 'Student Contributor',
          file_size: sizeKb,
          file_url: urlData.publicUrl,
          status: 'pending'
        }
      ]);

      if (dbErr) throw new Error(dbErr.message);

      setUploadMsg({
        type: 'success',
        text: 'Dhanyavaad! Aapka PDF upload ho gaya hai aur Admin approval ke baad live ho jayega.'
      });
      setUploadForm({
        title: '',
        doc_type: 'PYQ',
        branch: 'CSE',
        semester: '3rd',
        subject: '',
        year: '2026',
        uploaded_by: ''
      });
      setPdfFile(null);
    } catch (err) {
      setUploadMsg({ type: 'error', text: err.message });
    } finally {
      setUploading(false);
    }
  };

  const handleAdminUnlock = (e) => {
    e.preventDefault();
    const expected = (import.meta.env.VITE_ADMIN_PASSWORD || 'admin123').trim();
    if (adminPassInput.trim() === expected) {
      setIsAdminUnlocked(true);
      setAdminAuthError('');
      fetchPendingMaterials();
    } else {
      setAdminAuthError('Galat Admin Password!');
    }
  };

  const handleModeration = async (id, nextStatus) => {
    if (!supabase) return;
    if (nextStatus === 'rejected') {
      await supabase.from('study_materials').delete().eq('id', id);
    } else {
      await supabase.from('study_materials').update({ status: 'approved' }).eq('id', id);
      fetchMaterials();
    }
    fetchPendingMaterials();
  };

  const handleExplainWithAI = async (promptText) => {
    setAiExplanation({ open: true, loading: true, text: '' });
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', text: promptText }]
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI explanation fetch nahi ho paya.');
      setAiExplanation({ open: true, loading: false, text: data.reply });
    } catch (err) {
      setAiExplanation({ open: true, loading: false, text: `Error: ${err.message}` });
    }
  };

  return (
    <div
      className="min-h-screen bg-[#FDFBF7] text-[#111827]"
      style={{
        backgroundImage: 'repeating-linear-gradient(transparent, transparent 31px, #E2E8F0 32px)'
      }}
    >
      {/* Top Notebook Header */}
      <header className="sticky top-0 z-30 border-b-2 border-[#111827] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-[#111827] bg-[#1D4ED8] font-black text-white shadow-[2px_2px_0px_#111827]">
              NP
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight text-[#1D4ED8] sm:text-xl">
                NotesPYQ
              </h1>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#DC2626]">
                THE STUDENT NOTEBOOK • NOTES • PYQ • CBT & OMR MOCKS
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex flex-wrap gap-1.5">
            {[
              { id: 'library', label: 'Notes & PYQ' },
              { id: 'mocks', label: 'CBT & OMR Mocks' },
              { id: 'upload', label: '+ Upload PDF' },
              { id: 'admin', label: 'Admin Desk' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id !== 'mocks') {
                    setSelectedTestId(null);
                    setBlankOmrCount(null);
                  }
                }}
                className={`rounded-lg border-2 border-[#111827] px-3 py-1.5 text-xs font-extrabold transition ${
                  activeTab === tab.id
                    ? 'bg-[#1D4ED8] text-white shadow-[2px_2px_0px_#111827]'
                    : 'bg-[#FDFBF7] text-[#111827] hover:bg-blue-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Main Ruled Margin Container */}
      <main className="mx-auto max-w-5xl border-l-4 border-[#DC2626] px-4 py-6 sm:px-6">
        {/* TAB 1: NOTES & PYQ LIBRARY */}
        {activeTab === 'library' && (
          <section className="space-y-5">
            <div className="rounded-xl border-2 border-[#111827] bg-white p-4 shadow-[4px_4px_0px_#111827]">
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Subject, Branch (CSE, Civil), ya Paper title khojein..."
                  className="flex-1 rounded-lg border-2 border-[#111827] bg-[#FDFBF7] px-3.5 py-2 text-sm font-medium outline-none"
                />
                <div className="flex gap-1.5">
                  {['ALL', 'PYQ', 'NOTES', 'SYLLABUS'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setDocTypeFilter(t)}
                      className={`rounded-lg border-2 border-[#111827] px-3 py-2 text-xs font-extrabold ${
                        docTypeFilter === t ? 'bg-[#111827] text-white' : 'bg-white text-[#111827]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {loadingMaterials ? (
              <div className="rounded-xl border-2 border-[#111827] bg-white p-8 text-center font-bold text-[#1D4ED8]">
                Notebook pages load ho rahe hain...
              </div>
            ) : filteredMaterials.length === 0 ? (
              <div className="rounded-xl border-2 border-[#111827] bg-white p-8 text-center">
                <p className="text-sm font-bold text-gray-700">
                  Abhi is filter mein koi approved PDF nahi hai.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('upload')}
                  className="mt-3 rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-4 py-2 text-xs font-extrabold text-white"
                >
                  Pehla PYQ / Note Upload Karein
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredMaterials.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-xl border-2 border-[#111827] bg-white p-4 shadow-[4px_4px_0px_#111827]"
                  >
                    <div>
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <h2 className="text-base font-extrabold text-[#1D4ED8]">{item.title}</h2>
                        <span className="shrink-0 rounded border border-[#DC2626] bg-red-50 px-2 py-0.5 text-[10px] font-black uppercase text-[#DC2626]">
                          {item.doc_type || 'PYQ'}
                        </span>
                      </div>

                      <div className="mb-2 flex flex-wrap gap-1.5 text-[11px] font-bold">
                        {item.branch && (
                          <span className="rounded border border-[#111827] bg-[#FDFBF7] px-2 py-0.5">
                            {item.branch}
                          </span>
                        )}
                        {item.semester && (
                          <span className="rounded border border-[#111827] bg-[#FDFBF7] px-2 py-0.5">
                            {item.semester} Sem
                          </span>
                        )}
                        {item.year && (
                          <span className="rounded border border-[#111827] bg-[#FDFBF7] px-2 py-0.5">
                            {item.year}
                          </span>
                        )}
                      </div>

                      <p className="text-xs font-semibold text-[#111827]">
                        Subject: <span className="font-normal">{item.subject}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-gray-500">
                        Uploaded by {item.uploaded_by || 'Student'} • {item.file_size || 'PDF'}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-gray-200 pt-3">
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        className="flex-1 rounded-lg border-2 border-[#111827] bg-[#FDFBF7] py-1.5 text-xs font-extrabold text-[#111827] hover:bg-blue-50"
                      >
                        Preview
                      </button>
                      <a
                        href={item.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        className="flex-1 rounded-lg border-2 border-[#111827] bg-[#1D4ED8] py-1.5 text-center text-xs font-extrabold text-white"
                      >
                        Download
                      </a>
                      <button
                        type="button"
                        onClick={() => handleShareItem(item)}
                        className="rounded-lg border-2 border-[#111827] bg-white px-3 py-1.5 text-xs font-extrabold text-[#111827]"
                      >
                        Share
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: CBT & OMR MOCK TESTS LIST + PLAYER CONNECTION */}
        {activeTab === 'mocks' && (
          <section className="space-y-5">
            {selectedTestId ? (
              <TcsMockPlayer
                testId={selectedTestId}
                onExit={() => setSelectedTestId(null)}
                onExplainWithAI={handleExplainWithAI}
              />
            ) : blankOmrCount ? (
              <StandaloneOmrSheet
                totalQs={blankOmrCount}
                onClose={() => setBlankOmrCount(null)}
              />
            ) : (
              <>
                {/* Header & Mode/Exam Filter Strip */}
                <div className="rounded-xl border-2 border-[#111827] bg-white p-4 shadow-[4px_4px_0px_#111827]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="rounded bg-[#1D4ED8] px-2 py-0.5 text-[10px] font-black uppercase text-white">
                        TCS iON CBT & OMR BUBBLE ENGINE
                      </span>
                      <h2 className="mt-1 text-lg font-black text-[#111827]">
                        Live Mock Test Series & Virtual OMR
                      </h2>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {['ALL', 'CBT', 'OMR'].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMockModeFilter(m)}
                          className={`rounded-lg border-2 border-[#111827] px-3 py-1.5 text-xs font-extrabold ${
                            mockModeFilter === m
                              ? m === 'OMR'
                                ? 'bg-purple-800 text-white'
                                : 'bg-[#1D4ED8] text-white'
                              : 'bg-[#FDFBF7] text-[#111827]'
                          }`}
                        >
                          {m === 'ALL' ? 'All Modes' : `${m} Mode`}
                        </button>
                      ))}

                      <select
                        value={mockExamFilter}
                        onChange={(e) => setMockExamFilter(e.target.value)}
                        className="rounded-lg border-2 border-[#111827] bg-white px-2.5 py-1.5 text-xs font-bold"
                      >
                        {availableExams.map((ex) => (
                          <option key={ex} value={ex}>
                            {ex === 'ALL' ? 'All Exams' : ex}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Quick Standalone OMR Sheet Strip for Offline PYQ PDFs */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-purple-900 bg-purple-50 p-3.5">
                  <div>
                    <div className="text-xs font-black uppercase text-purple-900">
                      Offline PYQ PDF Solve Kar Rahe Hain?
                    </div>
                    <div className="text-xs font-medium text-gray-700">
                      Bina question paper ke seedha khali Virtual OMR Sheet khol kar practice karein:
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[50, 100, 150].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setBlankOmrCount(cnt)}
                        className="rounded-lg border-2 border-[#111827] bg-purple-800 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-purple-900"
                      >
                        {cnt} Qs OMR
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Mock Tests List from Supabase */}
                {loadingMocks ? (
                  <div className="rounded-xl border-2 border-[#111827] bg-white p-8 text-center font-bold text-[#1D4ED8]">
                    Live Mock Tests load ho rahe hain...
                  </div>
                ) : filteredMocks.length === 0 ? (
                  <div className="rounded-xl border-2 border-[#111827] bg-white p-8 text-center">
                    <p className="text-sm font-bold text-gray-700">
                      Abhi is filter mein koi mock test nahi hai. Admin Desk se CBT ya OMR JSON paste karke naya test banayein!
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('admin')}
                      className="mt-3 rounded-lg border-2 border-[#111827] bg-[#1D4ED8] px-4 py-2 text-xs font-extrabold text-white"
                    >
                      Admin Desk Kholein
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {filteredMocks.map((test) => {
                      const isOmr = test.mode === 'OMR';
                      return (
                        <div
                          key={test.id}
                          className="flex flex-col justify-between rounded-xl border-2 border-[#111827] bg-white p-4 shadow-[4px_4px_0px_#111827]"
                        >
                          <div>
                            <div className="mb-2 flex items-center justify-between gap-2">
                              <span className="rounded border border-[#111827] bg-blue-50 px-2 py-0.5 text-[11px] font-extrabold text-[#1D4ED8]">
                                {test.exam_name}
                              </span>
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-black text-white ${
                                  isOmr ? 'bg-purple-800' : 'bg-[#111827]'
                                }`}
                              >
                                {isOmr ? 'OMR BUBBLE MODE' : 'TCS CBT MODE'}
                              </span>
                            </div>

                            <h3 className="text-base font-extrabold text-[#111827]">{test.title}</h3>

                            <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-gray-200 bg-[#FDFBF7] p-2.5 text-center text-xs">
                              <div>
                                <div className="text-[10px] font-bold text-gray-500">TOTAL QS</div>
                                <div className="font-black text-[#111827]">
                                  {test.total_questions} Qs
                                </div>
                              </div>
                              <div>
                                <div className="text-[10px] font-bold text-gray-500">TIME</div>
                                <div className="font-black text-[#1D4ED8]">
                                  {test.duration_minutes}m
                                </div>
                              </div>
                              <div>
                                <div className="text-[10px] font-bold text-gray-500">NEGATIVE</div>
                                <div className="font-black text-[#DC2626]">
                                  -{test.negative_marks}
                                </div>
                              </div>
                            </div>

                            <p className="mt-2 text-[11px] font-semibold text-gray-600">
                              +{test.positive_marks} Correct • -{test.negative_marks} Wrong •
                              Bilingual (EN/HI)
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedTestId(test.id)}
                            className={`mt-4 w-full rounded-lg border-2 border-[#111827] py-2.5 text-xs font-extrabold text-white shadow-[3px_3px_0px_#111827] ${
                              isOmr
                                ? 'bg-purple-800 hover:bg-purple-900'
                                : 'bg-green-600 hover:bg-green-700'
                            }`}
                          >
                            {isOmr ? 'Open OMR Sheet & Paper' : 'Start Live CBT Test'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* TAB 3: UPLOAD STUDY MATERIAL */}
        {activeTab === 'upload' && (
          <section className="mx-auto max-w-2xl rounded-xl border-2 border-[#111827] bg-white p-5 shadow-[4px_4px_0px_#111827]">
            <h2 className="border-b-2 border-[#111827] pb-2 text-lg font-black text-[#1D4ED8]">
              Upload Notes / PYQ / Syllabus (PDF Max 10 MB)
            </h2>

            <form onSubmit={handleUploadSubmit} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold">Document Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Operating System (PYQ - 2026)"
                  value={uploadForm.title}
                  onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                  className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF7] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold">Type</label>
                  <select
                    value={uploadForm.doc_type}
                    onChange={(e) => setUploadForm({ ...uploadForm, doc_type: e.target.value })}
                    className="w-full rounded-lg border-2 border-[#111827] bg-white px-2.5 py-2 text-sm font-bold"
                  >
                    <option value="PYQ">PYQ</option>
                    <option value="Notes">Notes</option>
                    <option value="Syllabus">Syllabus</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Branch / Exam</label>
                  <input
                    type="text"
                    required
                    value={uploadForm.branch}
                    onChange={(e) => setUploadForm({ ...uploadForm, branch: e.target.value })}
                    className="w-full rounded-lg border-2 border-[#111827] bg-white px-2.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Semester / Year</label>
                  <input
                    type="text"
                    required
                    value={uploadForm.semester}
                    onChange={(e) => setUploadForm({ ...uploadForm, semester: e.target.value })}
                    className="w-full rounded-lg border-2 border-[#111827] bg-white px-2.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold">Subject Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Computer Network"
                    value={uploadForm.subject}
                    onChange={(e) => setUploadForm({ ...uploadForm, subject: e.target.value })}
                    className="w-full rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Exam Year</label>
                  <input
                    type="text"
                    value={uploadForm.year}
                    onChange={(e) => setUploadForm({ ...uploadForm, year: e.target.value })}
                    className="w-full rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold">Your Name / Paper Code</label>
                  <input
                    type="text"
                    placeholder="e.g., Paper code-4354"
                    value={uploadForm.uploaded_by}
                    onChange={(e) => setUploadForm({ ...uploadForm, uploaded_by: e.target.value })}
                    className="w-full rounded-lg border-2 border-[#111827] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Select PDF File *</label>
                  <input
                    type="file"
                    accept="application/pdf"
                    required
                    onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                    className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF7] px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>

              {uploadMsg.text && (
                <div
                  className={`rounded-lg border-2 p-3 text-xs font-bold ${
                    uploadMsg.type === 'error'
                      ? 'border-[#DC2626] bg-red-50 text-[#DC2626]'
                      : 'border-green-700 bg-green-50 text-green-800'
                  }`}
                >
                  {uploadMsg.text}
                </div>
              )}

              <button
                type="submit"
                disabled={uploading}
                className="w-full rounded-lg border-2 border-[#111827] bg-[#1D4ED8] py-2.5 text-sm font-extrabold text-white shadow-[3px_3px_0px_#111827]"
              >
                {uploading ? 'Uploading PDF...' : 'Submit Material for Approval'}
              </button>
            </form>
          </section>
        )}

        {/* TAB 4: ADMIN DESK (JSON MOCK UPLOADER + PDF MODERATION) */}
        {activeTab === 'admin' && (
          <section className="space-y-6">
            {!isAdminUnlocked ? (
              <div className="mx-auto max-w-md rounded-xl border-2 border-[#111827] bg-white p-6 shadow-[4px_4px_0px_#111827]">
                <span className="rounded bg-[#DC2626] px-2 py-0.5 text-[10px] font-black text-white">
                  RESTRICTED ACCESS
                </span>
                <h2 className="mt-1 text-lg font-black text-[#111827]">Admin Desk Login</h2>
                <form onSubmit={handleAdminUnlock} className="mt-4 space-y-3">
                  <input
                    type="password"
                    required
                    placeholder="Enter Admin Password"
                    value={adminPassInput}
                    onChange={(e) => setAdminPassInput(e.target.value)}
                    className="w-full rounded-lg border-2 border-[#111827] bg-[#FDFBF7] px-3 py-2 text-sm"
                  />
                  {adminAuthError && (
                    <p className="text-xs font-bold text-[#DC2626]">{adminAuthError}</p>
                  )}
                  <button
                    type="submit"
                    className="w-full rounded-lg border-2 border-[#111827] bg-[#111827] py-2.5 text-xs font-extrabold text-white"
                  >
                    Unlock Admin Desk
                  </button>
                </form>
              </div>
            ) : (
              <>
                <AdminMockUploader onTestCreated={fetchLiveMockTests} />

                <div className="rounded-xl border-2 border-[#111827] bg-white p-5 shadow-md">
                  <div className="mb-3 flex items-center justify-between border-b-2 border-[#111827] pb-2">
                    <h3 className="text-base font-black text-[#111827]">
                      Pending PDF Submissions ({pendingMaterials.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setIsAdminUnlocked(false)}
                      className="rounded border border-[#111827] px-2.5 py-1 text-xs font-bold text-[#DC2626]"
                    >
                      Lock Admin
                    </button>
                  </div>

                  {pendingMaterials.length === 0 ? (
                    <p className="text-xs font-semibold text-gray-500">
                      Koi pending PDF approval ke liye baaki nahi hai.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {pendingMaterials.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-300 bg-[#FDFBF7] p-3"
                        >
                          <div>
                            <div className="text-sm font-extrabold text-[#1D4ED8]">{item.title}</div>
                            <div className="text-xs text-gray-600">
                              {item.branch} • {item.semester} • {item.subject}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setPreviewItem(item)}
                              className="rounded border border-[#111827] bg-white px-2.5 py-1 text-xs font-bold"
                            >
                              Check PDF
                            </button>
                            <button
                              type="button"
                              onClick={() => handleModeration(item.id, 'approved')}
                              className="rounded bg-green-600 px-3 py-1 text-xs font-bold text-white"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleModeration(item.id, 'rejected')}
                              className="rounded bg-[#DC2626] px-3 py-1 text-xs font-bold text-white"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </section>
        )}

        {/* Official Govt & University Links Strip */}
        <footer className="mt-10 rounded-xl border-2 border-[#111827] bg-white p-4 shadow-[4px_4px_0px_#111827]">
          <div className="mb-2.5 text-xs font-extrabold uppercase text-[#111827]">
            Verified Govt. & University Official Portals (Links open in a new tab)
          </div>
          <div className="flex flex-wrap gap-2">
            {OFFICIAL_LINKS.map((link) => (
              <a
                key={link.name}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#111827] bg-[#FDFBF7] px-3 py-1 text-xs font-extrabold text-[#111827] hover:bg-blue-50"
              >
                <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
                {link.name}
              </a>
            ))}
          </div>
        </footer>
      </main>

      {/* Google Docs Viewer PDF Preview Modal */}
      <PdfPreviewModal
        item={previewItem}
        onClose={() => setPreviewItem(null)}
        onShare={handleShareItem}
      />

      {/* AI Quick Explanation Modal for Wrong Mock Questions */}
      {aiExplanation.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/70 p-4">
          <div className="w-full max-w-lg rounded-xl border-2 border-[#111827] bg-[#FDFBF7] p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b-2 border-[#111827] pb-2">
              <span className="text-sm font-black text-[#1D4ED8]">
                NotesPYQ AI Sahayak — Short Trick Explanation
              </span>
              <button
                type="button"
                onClick={() => setAiExplanation({ open: false, loading: false, text: '' })}
                className="rounded border border-[#111827] px-2 py-0.5 text-xs font-extrabold text-[#DC2626]"
              >
                Close X
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-[#111827]">
              {aiExplanation.loading ? 'AI Sahayak short trick taiyar kar raha hai...' : aiExplanation.text}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
