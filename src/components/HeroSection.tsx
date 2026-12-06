import { Suspense, lazy } from 'react'
import { motion } from 'framer-motion'
import { ArrowDownRight, ArrowUpRight, FileText, Github, Orbit, Sparkles } from 'lucide-react'
import {
  ASTROLABE_MODES,
  HEADLINE_METRICS,
  PROFILE,
  type AstrolabeMode,
} from '../data/portfolioData'

const HeroCanvas = lazy(() =>
  import('./three/HeroCanvas').then((m) => ({ default: m.HeroCanvas }))
)

interface HeroSectionProps {
  mode: AstrolabeMode
  onModeChange: (mode: AstrolabeMode) => void
}

const ACCENT_TEXT: Record<'gold' | 'cyan' | 'mint' | 'coral', string> = {
  gold: 'text-gold',
  cyan: 'text-cyanx',
  mint: 'text-mint',
  coral: 'text-coral',
}

export function HeroSection({ mode, onModeChange }: HeroSectionProps) {
  const activeMode = ASTROLABE_MODES.find((m) => m.id === mode) ?? ASTROLABE_MODES[0]

  return (
    <section
      id="top"
      className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden pt-24 pb-8"
    >
      {/* Full-bleed Live Blender 5.3 + Three.js Neural Astrolabe Viewport */}
      <div className="absolute inset-0 z-0">
        <Suspense
          fallback={
            <div className="flex h-full w-full items-center justify-center bg-[#06070a]">
              <img
                src="./evidence/astrolabe_og.png"
                alt="Neural Astrolabe loading preview"
                className="h-full w-full object-cover opacity-55"
              />
            </div>
          }
        >
          <HeroCanvas mode={mode} />
        </Suspense>
      </div>

      {/* Directional Readability Scrims — keeps left editorial copy razor-sharp while the 3D Astrolabe shines right-of-center */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#06070a]/96 via-[#06070a]/70 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-64 bg-gradient-to-t from-[#06070a] via-[#06070a]/80 to-transparent"
      />

      {/* Main Editorial Grid */}
      <div className="pointer-events-none relative z-10 mx-auto my-auto grid w-full max-w-7xl grid-cols-1 items-end gap-8 px-5 py-6 sm:px-8 lg:grid-cols-12">
        {/* Left Editorial Column */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto lg:col-span-6"
        >
          <div className="mb-5 inline-flex items-center gap-2.5 rounded-full border border-gold/30 bg-[#0b0e16]/80 px-3.5 py-1.5 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-mint shadow-[0_0_10px_#34f5a8]" />
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-bone/90">
              {PROFILE.roleBadge}
            </span>
            <span className="hidden text-white/20 sm:inline">|</span>
            <span className="hidden font-mono text-[11px] text-gold sm:inline">
              {PROFILE.location}
            </span>
          </div>

          <h1 className="font-display text-4xl font-extrabold leading-[1.02] tracking-tight text-bone sm:text-6xl lg:text-[4.35rem]">
            Engineering{' '}
            <span className="font-serif font-normal italic text-gold">verified</span>
            <br />
            AI systems at scale.
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-bone/78 sm:text-lg">
            I build <strong className="font-semibold text-bone">evaluated multi-agent RAG</strong>,{' '}
            <strong className="font-semibold text-bone">sub-millisecond ONNX MLOps</strong>,{' '}
            <strong className="font-semibold text-bone">multi-sensor satellite vision</strong> at{' '}
            <span className="text-gold">IISc</span>, and{' '}
            <strong className="font-semibold text-bone">connectome spiking controllers</strong>—grounded
            in zero-leakage benchmarks and deterministic guardrails.
          </p>

          {/* Primary Actions */}
          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <a
              href="#vault"
              className="btn-gold inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm"
            >
              <span>Inspect 3D Flagship Vault</span>
              <ArrowDownRight className="h-4 w-4" />
            </a>
            <a
              href="#resume"
              className="btn-outline inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-medium"
            >
              <FileText className="h-4 w-4 text-cyanx" />
              <span>Interactive Resume</span>
            </a>
            <a
              href={PROFILE.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-outline inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium"
            >
              <Github className="h-4 w-4 text-gold" />
              <span>@{PROFILE.githubHandle}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-muted" />
            </a>
          </div>
        </motion.div>

        {/* Right Bottom-Aligned Compact Telemetry Lens Dock — leaves the upper-right 3D Astrolabe completely unobstructed */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto flex flex-col items-start lg:col-span-6 lg:items-end lg:self-end"
        >
          <div className="glass-panel w-full max-w-lg rounded-2xl p-3.5 sm:p-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Orbit className="h-3.5 w-3.5 text-cyanx" />
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-bone/90">
                  3D Telemetry Lens
                </span>
              </div>
              <span
                className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em]"
                style={{ color: activeMode.accent }}
              >
                <Sparkles className="h-3 w-3" />
                {activeMode.tag}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {ASTROLABE_MODES.map((item) => {
                const active = item.id === mode
                const shortName =
                  item.id === 'astrolabe'
                    ? 'Core'
                    : item.id === 'connectome'
                      ? 'Neural'
                      : item.id === 'orbital'
                        ? 'Orbital'
                        : 'Lattice'
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onModeChange(item.id)}
                    className={`group rounded-lg border px-2.5 py-2 text-left transition-all ${
                      active
                        ? 'border-white/30 bg-white/[0.11] shadow-md'
                        : 'border-white/[0.07] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full transition-transform group-hover:scale-125"
                        style={{
                          backgroundColor: item.accent,
                          boxShadow: active ? `0 0 8px ${item.accent}` : 'none',
                        }}
                      />
                      <span className="text-[11px] font-semibold text-bone">{shortName}</span>
                    </div>
                  </button>
                )
              })}
            </div>

            <p className="mt-2.5 text-[11px] leading-relaxed text-muted">{activeMode.description}</p>
          </div>
        </motion.div>
      </div>

      {/* Bottom Quantified Telemetry Ribbon */}
      <div className="relative z-10 mx-auto mt-6 w-full max-w-7xl px-5 sm:px-8">
        <div className="glass-panel grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/[0.08] sm:grid-cols-3 lg:grid-cols-6">
          {HEADLINE_METRICS.map((kpi) => (
            <div
              key={kpi.label}
              className="flex flex-col justify-between bg-[#080b12]/90 px-4 py-3.5 transition-colors hover:bg-[#0d121d]/95"
            >
              <div className={`font-display text-xl font-bold tabular-nums sm:text-2xl ${ACCENT_TEXT[kpi.accent]}`}>
                {kpi.value}
              </div>
              <div className="mt-1">
                <div className="text-xs font-semibold text-bone">{kpi.label}</div>
                <div className="font-mono text-[10px] text-muted">{kpi.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
