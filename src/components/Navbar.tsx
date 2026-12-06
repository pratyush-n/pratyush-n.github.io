import { useEffect, useState } from 'react'
import { Command, Download, Menu, X } from 'lucide-react'
import { PROFILE } from '../data/portfolioData'

interface NavbarProps {
  onOpenPalette: () => void
}

const NAV_LINKS = [
  { href: '#vault', label: 'Flagship Systems' },
  { href: '#archive', label: 'Lab Archive' },
  { href: '#stack', label: 'Architecture' },
  { href: '#resume', label: 'Resume Studio' },
  { href: '#contact', label: 'Contact' },
]

export function Navbar({ onOpenPalette }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [istTime, setIstTime] = useState('')

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const fmt = () => {
      try {
        const str = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(new Date())
        setIstTime(`${str} IST`)
      } catch {
        setIstTime('BLR · IST')
      }
    }
    fmt()
    const id = window.setInterval(fmt, 1000)
    return () => window.clearInterval(id)
  }, [])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'border-b border-white/[0.08] bg-[#06070a]/82 py-3 backdrop-blur-xl'
          : 'bg-gradient-to-b from-[#06070a]/85 to-transparent py-5'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8">
        {/* Monogram & Live Coordinates */}
        <a href="#top" className="group flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-gold/40 bg-gold/10 font-display text-sm font-extrabold tracking-tight text-gold transition-transform duration-200 group-hover:scale-105">
            {PROFILE.monogram}
            <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-mint shadow-[0_0_8px_#34f5a8]" />
          </div>
          <div className="flex flex-col">
            <span className="font-display text-sm font-bold tracking-wide text-bone">
              PRATYUSH NANDAN
            </span>
            <span className="hidden font-mono text-[10px] tracking-widest text-muted sm:block">
              BLR · {istTime || 'LIVE'}
            </span>
          </div>
        </a>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-xs font-medium uppercase tracking-[0.14em] text-muted transition-colors hover:text-bone"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenPalette}
            className="hidden items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 font-mono text-[11px] text-muted transition-colors hover:border-cyanx/40 hover:text-bone sm:flex"
            aria-label="Open command palette"
          >
            <Command className="h-3.5 w-3.5 text-cyanx" />
            <span>K</span>
          </button>

          <a
            href={PROFILE.resume1pUrl}
            target="_blank"
            rel="noreferrer"
            className="btn-gold inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs tracking-wide sm:px-3.5"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Resume PDF</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-bone lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#080b12]/95 px-6 py-5 backdrop-blur-2xl lg:hidden">
          <nav className="flex flex-col gap-4">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="font-mono text-xs uppercase tracking-[0.16em] text-bone/90 hover:text-gold"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                onOpenPalette()
              }}
              className="mt-1 flex items-center gap-2 font-mono text-xs text-cyanx"
            >
              <Command className="h-3.5 w-3.5" /> Open Command Palette
            </button>
          </nav>
        </div>
      )}
    </header>
  )
}
