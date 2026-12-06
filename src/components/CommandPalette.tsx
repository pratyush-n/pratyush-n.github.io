import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Box,
  Check,
  Copy,
  Download,
  ExternalLink,
  Navigation,
  Orbit,
  Search,
  X,
} from 'lucide-react'
import {
  ASTROLABE_MODES,
  FLAGSHIP_PROJECTS,
  PROFILE,
  type AstrolabeMode,
} from '../data/portfolioData'

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  onSelectMode: (mode: AstrolabeMode) => void
  onSelectProject: (id: string) => void
}

interface PaletteItem {
  id: string
  group: string
  label: string
  hint: string
  action: () => void
}

export function CommandPalette({
  open,
  onClose,
  onSelectMode,
  onSelectProject,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!open) setQuery('')
  }, [open])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const items = useMemo<PaletteItem[]>(() => {
    const jump = (hash: string) => {
      onClose()
      const el = document.querySelector(hash)
      el?.scrollIntoView({ behavior: 'smooth' })
    }

    return [
      {
        id: 'nav-vault',
        group: 'Navigate',
        label: 'Flagship 3D Artifact Vault',
        hint: '#vault',
        action: () => jump('#vault'),
      },
      {
        id: 'nav-archive',
        group: 'Navigate',
        label: 'Extended Lab Archive',
        hint: '#archive',
        action: () => jump('#archive'),
      },
      {
        id: 'nav-stack',
        group: 'Navigate',
        label: '3D Skill Constellation',
        hint: '#stack',
        action: () => jump('#stack'),
      },
      {
        id: 'nav-resume',
        group: 'Navigate',
        label: 'Interactive Resume Studio',
        hint: '#resume',
        action: () => jump('#resume'),
      },
      ...FLAGSHIP_PROJECTS.map((p) => ({
        id: `proj-${p.id}`,
        group: 'Inspect 3D System',
        label: `${p.name} — ${p.domain}`,
        hint: p.headlineMetric.value,
        action: () => {
          onSelectProject(p.id)
          jump('#vault')
        },
      })),
      ...ASTROLABE_MODES.map((m) => ({
        id: `mode-${m.id}`,
        group: '3D Astrolabe Lens',
        label: `Switch 3D Lens → ${m.label}`,
        hint: m.tag,
        action: () => {
          onSelectMode(m.id)
          jump('#top')
        },
      })),
      {
        id: 'act-resume-1p',
        group: 'Quick Actions',
        label: 'Download 1-Page Flagship Resume (PDF)',
        hint: 'PDF',
        action: () => {
          window.open(PROFILE.resume1pUrl, '_blank', 'noopener,noreferrer')
          onClose()
        },
      },
      {
        id: 'act-resume-2p',
        group: 'Quick Actions',
        label: 'Download 2-Page Technical CV (PDF)',
        hint: 'PDF',
        action: () => {
          window.open(PROFILE.resume2pUrl, '_blank', 'noopener,noreferrer')
          onClose()
        },
      },
      {
        id: 'act-copy-email',
        group: 'Quick Actions',
        label: `Copy Email (${PROFILE.email})`,
        hint: copied ? 'COPIED' : 'CLIPBOARD',
        action: () => {
          navigator.clipboard?.writeText(PROFILE.email)
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1800)
        },
      },
      {
        id: 'act-github',
        group: 'External',
        label: `Open GitHub (@${PROFILE.githubHandle})`,
        hint: 'github.com',
        action: () => {
          window.open(PROFILE.githubUrl, '_blank', 'noopener,noreferrer')
          onClose()
        },
      },
    ]
  }, [copied, onClose, onSelectMode, onSelectProject])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q) ||
        i.hint.toLowerCase().includes(q)
    )
  }, [items, query])

  const iconFor = (group: string) => {
    if (group === 'Inspect 3D System') return <Box className="h-3.5 w-3.5 text-gold" />
    if (group === '3D Astrolabe Lens') return <Orbit className="h-3.5 w-3.5 text-cyanx" />
    if (group === 'External') return <ExternalLink className="h-3.5 w-3.5 text-mint" />
    if (group === 'Quick Actions')
      return copied ? (
        <Check className="h-3.5 w-3.5 text-mint" />
      ) : (
        <Download className="h-3.5 w-3.5 text-gold" />
      )
    return <Navigation className="h-3.5 w-3.5 text-muted" />
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[80] flex items-start justify-center bg-black/80 px-4 pt-20 backdrop-blur-md sm:pt-28"
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/15 bg-[#0a0d15] shadow-[0_32px_90px_-15px_rgba(0,0,0,0.95)]"
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
              <Search className="h-4 w-4 text-cyanx" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to project, 3D lens, resume, or copy email…"
                className="w-full bg-transparent text-sm text-bone placeholder-muted outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-white/10 p-1 text-muted hover:text-bone"
                aria-label="Close palette"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="max-h-[58vh] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="py-10 text-center font-mono text-xs text-muted">
                  No matching commands for “{query}”
                </div>
              ) : (
                filtered.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.action}
                    className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-white/[0.06]"
                  >
                    <div className="flex items-center gap-3">
                      {item.id === 'act-copy-email' ? (
                        copied ? (
                          <Check className="h-3.5 w-3.5 text-mint" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-cyanx" />
                        )
                      ) : (
                        iconFor(item.group)
                      )}
                      <div>
                        <div className="text-sm text-bone">{item.label}</div>
                        <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                          {item.group}
                        </div>
                      </div>
                    </div>
                    <span className="rounded bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] text-muted">
                      {item.hint}
                    </span>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
