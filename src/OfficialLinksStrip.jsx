import React from 'react';

const OFFICIAL_LINKS = [
  { name: 'BTEUP', url: 'https://bteup.ac.in', tag: 'Polytechnic' },
  { name: 'SSC', url: 'https://ssc.gov.in', tag: 'Central Govt' },
  { name: 'DBRAU', url: 'https://dbrau.ac.in', tag: 'University' },
  { name: 'UP Board', url: 'https://upmsp.edu.in', tag: 'UPMSP' },
  { name: 'CBSE Board', url: 'https://www.cbse.gov.in/', tag: 'Central' },
  { name: 'DSSSB', url: 'https://dsssb.delhi.gov.in', tag: 'Delhi' },
  { name: 'RRB', url: 'https://rrbapply.gov.in', tag: 'Railways' },
  { name: 'UP Scholarship', url: 'https://scholarship.up.gov.in', tag: 'Portal' },
  { name: 'AKTU', url: 'https://erp.aktu.ac.in', tag: 'ERP' },
  { name: 'UPSSSC', url: 'https://upsssc.gov.in', tag: 'PET / UP' },
];

export default function OfficialLinksStrip() {
  return (
    <footer className="mt-10 border-t-2 border-[#111827] pt-5">
      <div className="rounded-xl border-2 border-[#111827] bg-white/95 p-3.5 shadow-[4px_4px_0px_#111827] sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#111827]/30 pb-2">
          <div className="flex items-center gap-2">
            <span className="-rotate-2 rounded border-2 border-[#DC2626] bg-[#FDFBF2] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#DC2626]">
              Index Tabs
            </span>
            <h3 className="text-sm font-black tracking-tight text-[#111827]">
              Official Exam &amp; Board <span className="text-[#1D4ED8]">Portals</span>
            </h3>
          </div>
          <span className="text-[11px] font-bold text-[#111827]/70">
            Verified Govt. &amp; University Links
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {OFFICIAL_LINKS.map((link) => (
            <a
              key={link.name}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 rounded-lg border-2 border-[#111827] bg-[#FDFBF2] px-2.5 py-1.5 text-xs font-black text-[#111827] shadow-[2px_2px_0px_#111827] transition hover:-translate-y-0.5 hover:bg-[#1D4ED8] hover:text-white active:translate-y-0 active:shadow-none"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626] group-hover:bg-white" />
              <span>{link.name}</span>
              <svg
                className="h-3 w-3 shrink-0 opacity-80 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
            </a>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#111827]/70">
          <span>NotesPYQ — The Student Notebook (100% Free Study Portal)</span>
          <span className="font-bold text-[#1D4ED8]">
            Links open in a new secure tab
          </span>
        </div>
      </div>
    </footer>
  );
}
