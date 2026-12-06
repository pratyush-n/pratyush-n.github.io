import { useEffect, useState } from 'react'
import { motion, useScroll, useSpring } from 'framer-motion'
import { Navbar } from './components/Navbar'
import { HeroSection } from './components/HeroSection'
import { FlagshipVault } from './components/FlagshipVault'
import { EngineeringArchive } from './components/EngineeringArchive'
import { SkillConstellationSection } from './components/SkillConstellationSection'
import { ResumeStudio } from './components/ResumeStudio'
import { FooterContact } from './components/FooterContact'
import { CommandPalette } from './components/CommandPalette'
import { FLAGSHIP_PROJECTS, type AstrolabeMode } from './data/portfolioData'

export function App() {
  const [astrolabeMode, setAstrolabeMode] = useState<AstrolabeMode>('astrolabe')
  const [selectedProjectId, setSelectedProjectId] = useState<string>(FLAGSHIP_PROJECTS[0].id)
  const [paletteOpen, setPaletteOpen] = useState(false)

  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    restDelta: 0.001,
  })

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="arch-grid relative min-h-screen bg-[#06070a] text-bone">
      {/* Subtle film-grain atmosphere */}
      <div className="film-grain" aria-hidden="true" />

      {/* Top Scroll Progress Telemetry Bar */}
      <motion.div
        style={{ scaleX }}
        className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-gradient-to-r from-gold via-cyanx to-mint"
      />

      <Navbar onOpenPalette={() => setPaletteOpen(true)} />

      <main>
        <HeroSection mode={astrolabeMode} onModeChange={setAstrolabeMode} />
        <FlagshipVault selectedId={selectedProjectId} onSelect={setSelectedProjectId} />
        <EngineeringArchive />
        <SkillConstellationSection />
        <ResumeStudio />
      </main>

      <FooterContact />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onSelectMode={setAstrolabeMode}
        onSelectProject={setSelectedProjectId}
      />
    </div>
  )
}

export default App
