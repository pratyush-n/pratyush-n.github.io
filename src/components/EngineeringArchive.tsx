import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowUpRight, Compass, Github, Sparkles } from 'lucide-react'
import { ARCHIVE_PROJECTS, type ArchiveProject } from '../data/portfolioData'

const CATEGORIES: ('All' | ArchiveProject['category'])[] = [
  'All',
  'LLM & Agents',
  'Geospatial & CV',
  'MLOps & Quant',
  'Full-Stack & 3D',
]

export function EngineeringArchive() {
  const [filter, setFilter] = useState<'All' | ArchiveProject['category']>('All')

  const filtered =
    filter === 'All'
      ? ARCHIVE_PROJECTS
      : ARCHIVE_PROJECTS.filter((item) => item.category === filter)

  return (
    <section id="archive" className="relative border-t border-white/[0.06] py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-cyanx">
              <Compass className="h-3.5 w-3.5" />
              <span>02 / Extended Engineering Lab Archive</span>
            </div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-bone sm:text-5xl">
              Breadth across{' '}
              <span className="font-serif font-normal italic text-gold">edge, vision &amp; 3D.</span>
            </h2>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = filter === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`rounded-lg border px-3.5 py-2 font-mono text-xs transition-all ${
                    active
                      ? 'border-gold/60 bg-gold/15 text-gold'
                      : 'border-white/10 bg-white/[0.03] text-muted hover:border-white/25 hover:text-bone'
                  }`}
                >
                  {cat}
                </button>
              )
            })}
          </div>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item, idx) => (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.25) }}
              className="glass-panel glass-panel-hover flex flex-col justify-between overflow-hidden rounded-2xl p-6"
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-cyanx">
                    {item.category}
                  </span>
                  {item.badge && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 font-mono text-[10px] text-gold">
                      <Sparkles className="h-2.5 w-2.5" />
                      {item.badge}
                    </span>
                  )}
                </div>

                {item.image && (
                  <div className="mb-4 overflow-hidden rounded-xl border border-white/10">
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      className="h-36 w-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                  </div>
                )}

                <h3 className="font-display text-lg font-bold text-bone">{item.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.tagline}</p>

                <div className="mt-4 rounded-xl border border-white/[0.07] bg-[#070a10]/85 px-3.5 py-2.5 text-xs leading-relaxed text-bone/85">
                  {item.impact}
                </div>
              </div>

              <div className="mt-5">
                <div className="flex flex-wrap gap-1.5">
                  {item.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded border border-white/[0.08] bg-white/[0.025] px-2 py-0.5 font-mono text-[10px] text-muted"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                {(item.githubUrl || item.liveUrl) && (
                  <div className="mt-4 flex items-center gap-4 border-t border-white/[0.07] pt-3.5">
                    {item.githubUrl && (
                      <a
                        href={item.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-mono text-xs text-bone/85 transition-colors hover:text-gold"
                      >
                        <Github className="h-3.5 w-3.5" />
                        <span>GitHub</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    )}
                    {item.liveUrl && (
                      <a
                        href={item.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-mono text-xs text-cyanx transition-colors hover:text-bone"
                      >
                        <span>Live Demo</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  )
}
