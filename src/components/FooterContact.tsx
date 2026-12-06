import { useState } from 'react'
import { ArrowUpRight, Check, Copy, Github, Globe, Linkedin, Mail, Phone } from 'lucide-react'
import { PROFILE } from '../data/portfolioData'

export function FooterContact() {
  const [copiedKey, setCopiedKey] = useState<'email' | 'phone' | null>(null)

  const copyValue = (key: 'email' | 'phone', val: string) => {
    navigator.clipboard?.writeText(val)
    setCopiedKey(key)
    window.setTimeout(() => setCopiedKey(null), 2000)
  }

  return (
    <footer id="contact" className="relative border-t border-white/[0.08] pt-24 pb-12">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="glass-panel relative overflow-hidden rounded-3xl p-8 sm:p-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gold/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-cyanx/15 blur-3xl"
          />

          <div className="relative z-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-mint">
                05 / Initiate Collaboration
              </div>
              <h2 className="font-display text-3xl font-extrabold tracking-tight text-bone sm:text-5xl">
                Let’s build systems that{' '}
                <span className="font-serif font-normal italic text-gold">survive production.</span>
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
                Open to AI Engineer, Applied Scientist, MLOps, and Computer Vision roles across
                frontier labs, high-velocity startups, and research teams.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={`mailto:${PROFILE.email}`}
                  className="btn-gold inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm"
                >
                  <Mail className="h-4 w-4" />
                  <span>{PROFILE.email}</span>
                </a>
                <button
                  type="button"
                  onClick={() => copyValue('email', PROFILE.email)}
                  className="btn-outline inline-flex items-center gap-2 rounded-xl px-4 py-3 font-mono text-xs"
                >
                  {copiedKey === 'email' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-mint" />
                      <span className="text-mint">Email Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-cyanx" />
                      <span>Copy Email</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-3 lg:col-span-5">
              <a
                href={PROFILE.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#070a10]/80 px-5 py-4 transition-colors hover:border-gold/40"
              >
                <div className="flex items-center gap-3">
                  <Github className="h-5 w-5 text-gold" />
                  <div>
                    <div className="text-sm font-semibold text-bone">GitHub</div>
                    <div className="font-mono text-xs text-muted">github.com/{PROFILE.githubHandle}</div>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted" />
              </a>

              <a
                href={PROFILE.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#070a10]/80 px-5 py-4 transition-colors hover:border-cyanx/40"
              >
                <div className="flex items-center gap-3">
                  <Linkedin className="h-5 w-5 text-cyanx" />
                  <div>
                    <div className="text-sm font-semibold text-bone">LinkedIn</div>
                    <div className="font-mono text-xs text-muted">Pratyush Nandan</div>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted" />
              </a>

              <a
                href={PROFILE.observatoryUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#070a10]/80 px-5 py-4 transition-colors hover:border-mint/40"
              >
                <div className="flex items-center gap-3">
                  <Globe className="h-5 w-5 text-mint" />
                  <div>
                    <div className="text-sm font-semibold text-bone">Open-Science Observatory</div>
                    <div className="font-mono text-xs text-muted">741p Math &amp; Physics + 16 WebGL Labs</div>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted" />
              </a>

              <button
                type="button"
                onClick={() => copyValue('phone', PROFILE.phone)}
                className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-[#070a10]/80 px-5 py-4 text-left transition-colors hover:border-white/25"
              >
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 text-bone/80" />
                  <div>
                    <div className="text-sm font-semibold text-bone">{PROFILE.phone}</div>
                    <div className="font-mono text-xs text-muted">{PROFILE.coordinates}</div>
                  </div>
                </div>
                <span className="font-mono text-[10px] text-cyanx">
                  {copiedKey === 'phone' ? 'COPIED ✓' : 'COPY'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Metadata Row */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/[0.06] pt-6 font-mono text-[11px] text-muted sm:flex-row">
          <div>
            © {new Date().getFullYear()} {PROFILE.name} · Engineered with Blender 5.3, React Three Fiber &amp; Custom GLSL
          </div>
          <div className="flex items-center gap-4">
            <span>{PROFILE.location}</span>
            <span>·</span>
            <a href="#top" className="text-gold hover:underline">
              Back to Observatory ↑
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
