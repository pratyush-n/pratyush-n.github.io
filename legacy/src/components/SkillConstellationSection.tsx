import { Suspense, lazy, useState } from 'react'
import { Cpu } from 'lucide-react'
import { SKILL_DOMAINS } from '../data/portfolioData'

const ConstellationCanvas = lazy(() =>
  import('./three/ConstellationCanvas').then((m) => ({ default: m.ConstellationCanvas }))
)

export function SkillConstellationSection() {
  const [activeId, setActiveId] = useState(SKILL_DOMAINS[0].id)
  const active = SKILL_DOMAINS.find((d) => d.id === activeId) ?? SKILL_DOMAINS[0]

  return (
    <section id="stack" className="relative border-t border-white/[0.06] py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-mint">
              <Cpu className="h-3.5 w-3.5" />
              <span>03 / Interactive 3D Skill Constellation</span>
            </div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-bone sm:text-5xl">
              Full-stack AI{' '}
              <span className="font-serif font-normal italic text-mint">architecture.</span>
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-muted">
            Select or hover any capability layer to rotate the 3D neural constellation and inspect
            the tools used across production systems.
          </p>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* 3D Interactive Constellation Viewport */}
          <div className="glass-panel relative flex flex-col justify-between overflow-hidden rounded-3xl lg:col-span-5">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: active.color,
                    boxShadow: `0 0 12px ${active.color}`,
                  }}
                />
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-bone">
                  {active.shortLabel} CLUSTER
                </span>
              </div>
              <span className="font-mono text-[10px] text-muted">58 NODES · DRAG TO ROTATE</span>
            </div>

            <div className="relative h-[340px] w-full sm:h-[390px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-30"
                style={{
                  background: `radial-gradient(circle at 50% 50%, ${active.color}30, transparent 65%)`,
                }}
              />
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center font-mono text-xs text-muted">
                    Initializing Neural Constellation…
                  </div>
                }
              >
                <ConstellationCanvas activeDomainId={active.id} />
              </Suspense>
            </div>

            <div className="border-t border-white/[0.07] bg-[#080b12]/80 px-5 py-4">
              <div className="text-sm font-semibold text-bone">{active.title}</div>
              <p className="mt-1 text-xs leading-relaxed text-muted">{active.summary}</p>
            </div>
          </div>

          {/* 5 Capability Layer Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
            {SKILL_DOMAINS.map((domain, idx) => {
              const isSelected = domain.id === active.id
              return (
                <div
                  key={domain.id}
                  onMouseEnter={() => setActiveId(domain.id)}
                  onClick={() => setActiveId(domain.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setActiveId(domain.id)
                  }}
                  className={`glass-panel cursor-pointer rounded-2xl p-5 transition-all ${
                    idx === SKILL_DOMAINS.length - 1 ? 'sm:col-span-2' : ''
                  } ${
                    isSelected
                      ? 'border-white/30 bg-[#121826]/90 shadow-xl'
                      : 'border-white/[0.08] hover:border-white/20'
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor: domain.color,
                          boxShadow: isSelected ? `0 0 12px ${domain.color}` : 'none',
                        }}
                      />
                      <h3 className="font-display text-base font-bold text-bone">{domain.title}</h3>
                    </div>
                    <span className="font-mono text-[10px] text-muted">
                      {domain.items.length} TOOLS
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {domain.items.map((skill) => (
                      <span
                        key={skill}
                        className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                          isSelected
                            ? 'border-white/15 bg-white/[0.06] text-bone'
                            : 'border-white/[0.07] bg-white/[0.02] text-muted'
                        }`}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
