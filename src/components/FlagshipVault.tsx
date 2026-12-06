import { Suspense, lazy, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowUpRight,
  Box,
  CheckCircle2,
  Expand,
  Github,
  Grid3X3,
  Layers,
  X,
} from 'lucide-react'
import {
  FLAGSHIP_PROJECTS,
  type EvidenceAsset,
  type FlagshipProject,
} from '../data/portfolioData'

const ArtifactStageCanvas = lazy(() =>
  import('./three/ArtifactStageCanvas').then((m) => ({ default: m.ArtifactStageCanvas }))
)

interface FlagshipVaultProps {
  selectedId: string
  onSelect: (id: string) => void
}

export function FlagshipVault({ selectedId, onSelect }: FlagshipVaultProps) {
  const [wireframe, setWireframe] = useState(false)
  const [lightbox, setLightbox] = useState<EvidenceAsset | null>(null)

  const active: FlagshipProject =
    FLAGSHIP_PROJECTS.find((p) => p.id === selectedId) ?? FLAGSHIP_PROJECTS[0]

  return (
    <section id="vault" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Section Header */}
        <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-gold">
              <Box className="h-3.5 w-3.5" />
              <span>01 / Flagship 3D Artifact Vault</span>
            </div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-bone sm:text-5xl">
              Production systems,{' '}
              <span className="font-serif font-normal italic text-cyanx">benchmarked.</span>
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-muted">
            Every flagship system pairs a custom Blender 5.3 interactive sculpture with real
            architectural pipelines, non-circular benchmarks, and verifiable visual evidence.
          </p>
        </div>

        {/* Selector Rail */}
        <div
          className="mb-8 flex gap-2.5 overflow-x-auto pb-2"
          role="tablist"
          aria-label="Flagship systems"
        >
          {FLAGSHIP_PROJECTS.map((proj) => {
            const isActive = proj.id === active.id
            return (
              <button
                key={proj.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelect(proj.id)}
                className={`group flex shrink-0 items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all ${
                  isActive
                    ? 'border-white/30 bg-[#121826] shadow-[0_12px_36px_-12px_rgba(0,0,0,0.85)]'
                    : 'border-white/[0.08] bg-[#0a0d14]/70 hover:border-white/20 hover:bg-[#0f1420]'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full transition-transform group-hover:scale-125"
                  style={{
                    backgroundColor: proj.accentHex,
                    boxShadow: isActive ? `0 0 12px ${proj.accentHex}` : 'none',
                  }}
                />
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-muted">
                    {proj.code}
                  </div>
                  <div className="text-sm font-semibold text-bone">{proj.name}</div>
                </div>
              </button>
            )
          })}
        </div>

        {/* Main 3D Stage + Architectural Deep-Dive */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Interactive 3D Blender Sculpture Inspector */}
          <div className="glass-panel relative flex flex-col justify-between overflow-hidden rounded-3xl lg:col-span-5">
            <div className="relative z-10 flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
              <div>
                <div
                  className="font-mono text-[10px] uppercase tracking-[0.18em]"
                  style={{ color: active.accentHex }}
                >
                  {active.code} · {active.domain}
                </div>
                <div className="mt-0.5 font-mono text-xs text-muted">
                  Blender 5.3 GLB · 360° Interactive
                </div>
              </div>

              <button
                type="button"
                onClick={() => setWireframe((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                  wireframe
                    ? 'border-cyanx/60 bg-cyanx/15 text-cyanx'
                    : 'border-white/10 bg-white/[0.04] text-muted hover:text-bone'
                }`}
              >
                <Grid3X3 className="h-3.5 w-3.5" />
                <span>{wireframe ? 'X-Ray ON' : 'Wireframe'}</span>
              </button>
            </div>

            {/* Live 3D Stage */}
            <div className="relative min-h-[360px] w-full flex-1 sm:min-h-[440px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-35"
                style={{
                  background: `radial-gradient(circle at 50% 48%, ${active.accentHex}33, transparent 68%)`,
                }}
              />
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center font-mono text-xs text-muted">
                    Loading 3D Artifact…
                  </div>
                }
              >
                <ArtifactStageCanvas
                  artifactNode={active.artifactNode}
                  accentHex={active.accentHex}
                  wireframe={wireframe}
                />
              </Suspense>
            </div>

            {/* Headline KPI Footer inside 3D Stage */}
            <div className="relative z-10 border-t border-white/[0.07] bg-[#080b12]/80 px-6 py-4">
              <div className="flex items-baseline justify-between gap-4">
                <span
                  className="font-display text-3xl font-extrabold tabular-nums"
                  style={{ color: active.accentHex }}
                >
                  {active.headlineMetric.value}
                </span>
                <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
                  {active.visibility === 'public' ? 'PUBLIC REPO' : 'RESEARCH SYSTEM'}
                </span>
              </div>
              <div className="mt-1 text-xs text-bone/80">{active.headlineMetric.label}</div>
            </div>
          </div>

          {/* Right: Deep Engineering Specs + Real Evidence Gallery */}
          <div className="glass-panel rounded-3xl p-6 sm:p-8 lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.28 }}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display text-2xl font-bold text-bone sm:text-3xl">
                      {active.name}
                    </h3>
                    <p className="mt-1 text-sm text-muted">{active.subtitle}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {active.liveUrl && (
                      <a
                        href={active.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-gold inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs"
                      >
                        <span>Live Site</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {active.githubUrl && (
                      <a
                        href={active.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-outline inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium"
                      >
                        <Github className="h-3.5 w-3.5 text-gold" />
                        <span>Source Code</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-muted" />
                      </a>
                    )}
                  </div>
                </div>

                {/* 4-Metric Bar */}
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {active.metrics.map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl border border-white/[0.08] bg-white/[0.025] px-3.5 py-3"
                    >
                      <div
                        className="font-display text-lg font-bold tabular-nums"
                        style={{ color: active.accentHex }}
                      >
                        {m.value}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-muted">{m.label}</div>
                    </div>
                  ))}
                </div>

                <p className="mt-6 text-sm leading-relaxed text-bone/85">{active.summary}</p>

                {/* Architecture Flow Pipeline */}
                <div className="mt-6">
                  <div className="mb-2.5 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                    <Layers className="h-3.5 w-3.5 text-cyanx" />
                    <span>System Pipeline</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {active.architecture.map((step, idx) => (
                      <div key={step} className="flex items-center gap-2">
                        <span className="rounded-lg border border-white/10 bg-[#080c14] px-2.5 py-1.5 font-mono text-[11px] text-bone/90">
                          <span className="mr-1.5 text-gold">0{idx + 1}</span>
                          {step}
                        </span>
                        {idx < active.architecture.length - 1 && (
                          <span className="font-mono text-xs text-muted/60">→</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Engineering Highlights */}
                <ul className="mt-6 space-y-2.5">
                  {active.highlights.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5 text-sm leading-relaxed text-bone/80">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: active.accentHex }}
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>

                {/* Real Evidence Screenshots (clickable lightbox) */}
                {active.evidence && active.evidence.length > 0 && (
                  <div className="mt-6">
                    <div className="mb-2.5 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                      Verified Visual Evidence (Click to Expand)
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {active.evidence.map((ev) => (
                        <button
                          key={ev.src}
                          type="button"
                          onClick={() => setLightbox(ev)}
                          className="group relative overflow-hidden rounded-xl border border-white/10 bg-[#06080e] text-left transition-all hover:border-gold/50"
                        >
                          <div className="relative h-36 w-full overflow-hidden">
                            <img
                              src={ev.src}
                              alt={ev.caption}
                              loading="lazy"
                              className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#06080e] via-transparent to-transparent opacity-80" />
                            <span className="absolute left-2.5 top-2.5 rounded bg-[#06080e]/85 px-2 py-0.5 font-mono text-[10px] font-medium text-gold backdrop-blur-sm">
                              {ev.tag}
                            </span>
                            <span className="absolute right-2.5 top-2.5 rounded-full bg-[#06080e]/80 p-1.5 text-bone/80 opacity-0 transition-opacity group-hover:opacity-100">
                              <Expand className="h-3.5 w-3.5" />
                            </span>
                          </div>
                          <p className="line-clamp-2 px-3 py-2 text-[11px] leading-snug text-muted">
                            {ev.caption}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Stack Pills */}
                <div className="mt-6 flex flex-wrap gap-1.5 border-t border-white/[0.08] pt-5">
                  {active.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-bone/80"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Lightbox Modal for Real Evidence Inspection */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(null)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/88 p-4 backdrop-blur-xl sm:p-8"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-2xl border border-white/15 bg-[#0a0d14] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
                <span className="font-mono text-xs uppercase tracking-widest text-gold">
                  {lightbox.tag}
                </span>
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  className="rounded-lg border border-white/10 p-1.5 text-muted hover:text-bone"
                  aria-label="Close evidence preview"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="max-h-[72vh] overflow-auto bg-[#06070a] p-3">
                <img
                  src={lightbox.src}
                  alt={lightbox.caption}
                  className="mx-auto max-h-[68vh] w-auto rounded-lg object-contain"
                />
              </div>
              <div className="border-t border-white/10 px-5 py-3.5 text-sm text-bone/85">
                {lightbox.caption}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
