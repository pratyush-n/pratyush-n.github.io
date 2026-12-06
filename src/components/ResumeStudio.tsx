import { useState } from 'react'
import {
  Award,
  Briefcase,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
} from 'lucide-react'
import { EDUCATION, EXPERIENCE, HONORS, PROFILE } from '../data/portfolioData'

export function ResumeStudio() {
  const [edition, setEdition] = useState<'1p' | '2p'>('1p')

  return (
    <section id="resume" className="relative border-t border-white/[0.06] py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Section Header + Edition Switcher + PDF Downloads */}
        <div className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-gold">
              <FileText className="h-3.5 w-3.5" />
              <span>04 / Interactive Updated Resume Studio</span>
            </div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-bone sm:text-5xl">
              Research, experience &amp;{' '}
              <span className="font-serif font-normal italic text-gold">credentials.</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Edition Toggle */}
            <div className="inline-flex rounded-xl border border-white/10 bg-[#0b0e16] p-1">
              <button
                type="button"
                onClick={() => setEdition('1p')}
                className={`rounded-lg px-3.5 py-1.5 font-mono text-xs transition-all ${
                  edition === '1p'
                    ? 'bg-gold text-[#090b10] font-semibold'
                    : 'text-muted hover:text-bone'
                }`}
              >
                1-Page Flagship
              </button>
              <button
                type="button"
                onClick={() => setEdition('2p')}
                className={`rounded-lg px-3.5 py-1.5 font-mono text-xs transition-all ${
                  edition === '2p'
                    ? 'bg-cyanx text-[#090b10] font-semibold'
                    : 'text-muted hover:text-bone'
                }`}
              >
                2-Page Technical CV
              </button>
            </div>

            <a
              href={PROFILE.resume1pUrl}
              download="Pratyush_Nandan_AI_Engineer_Resume.pdf"
              className="btn-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              <span>1-Page PDF</span>
            </a>

            <a
              href={PROFILE.resume2pUrl}
              download="Pratyush_Nandan_AI_Engineer_2Page.pdf"
              className="btn-outline inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-medium"
            >
              <Download className="h-3.5 w-3.5 text-cyanx" />
              <span>2-Page CV PDF</span>
            </a>
          </div>
        </div>

        {/* Executive Summary Strip */}
        <div className="glass-panel mb-8 rounded-2xl p-6 sm:p-7">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-cyanx">
              {edition === '1p' ? 'Executive Summary · Flagship Edition' : 'Technical Summary · Comprehensive 2-Page Edition'}
            </span>
            <a
              href={edition === '1p' ? PROFILE.resume1pUrl : PROFILE.resume2pUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[11px] text-gold hover:underline"
            >
              <span>Open PDF in Browser</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <p className="text-sm leading-relaxed text-bone/88 sm:text-base">
            {edition === '1p' ? PROFILE.summary1p : PROFILE.summary2p}
          </p>
        </div>

        {/* Experience + Education/Honors Two-Column Layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Experience Column */}
          <div className="space-y-6 lg:col-span-7">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-muted">
              <Briefcase className="h-4 w-4 text-gold" />
              <span>Research &amp; Industry Experience</span>
            </div>

            {EXPERIENCE.map((exp) => {
              const bullets = edition === '1p' ? exp.bullets1p : exp.bullets2p
              return (
                <div key={exp.organization} className="glass-panel rounded-2xl p-6 sm:p-7">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="inline-block rounded-full border border-mint/30 bg-mint/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-mint">
                        {exp.badge}
                      </span>
                      <h3 className="mt-2.5 font-display text-xl font-bold text-bone">
                        {exp.title}
                      </h3>
                      <div className="mt-1 text-sm font-medium text-gold">
                        {exp.organization} · <span className="text-muted">{exp.location}</span>
                      </div>
                    </div>
                    <span className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-xs text-bone/80">
                      {exp.dates}
                    </span>
                  </div>

                  <ul className="mt-5 space-y-3">
                    {bullets.map((b) => (
                      <li
                        key={b}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-bone/82"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>

          {/* Education & Honors Column */}
          <div className="space-y-6 lg:col-span-5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-muted">
              <GraduationCap className="h-4 w-4 text-cyanx" />
              <span>Education &amp; Honors</span>
            </div>

            {/* Education Card */}
            <div className="glass-panel rounded-2xl p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-cyanx">
                  UNDERGRADUATE DEGREE
                </span>
                <span className="rounded bg-cyanx/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-cyanx">
                  {EDUCATION.gpa}
                </span>
              </div>
              <h3 className="mt-2.5 font-display text-lg font-bold text-bone">
                {EDUCATION.degree}
              </h3>
              <div className="mt-1 text-sm text-gold">
                {EDUCATION.school} · <span className="text-muted">{EDUCATION.location}</span>
              </div>
              <div className="mt-2 font-mono text-xs text-muted">{EDUCATION.dates}</div>
              <div className="mt-4 border-t border-white/[0.08] pt-3.5 font-mono text-[11px] leading-relaxed text-muted">
                {EDUCATION.schooling}
              </div>
            </div>

            {/* Honors & Awards */}
            <div className="glass-panel rounded-2xl p-6">
              <div className="mb-4 flex items-center gap-2">
                <Award className="h-4 w-4 text-gold" />
                <h3 className="font-display text-base font-bold text-bone">
                  Honors, Awards &amp; Certifications
                </h3>
              </div>

              <div className="space-y-4">
                {HONORS.map((honor) => (
                  <div
                    key={honor.title}
                    className="rounded-xl border border-white/[0.07] bg-[#080b12]/80 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-bone">{honor.title}</span>
                      <span className="shrink-0 rounded bg-gold/15 px-2 py-0.5 font-mono text-[10px] text-gold">
                        {honor.tag}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">{honor.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
