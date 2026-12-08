import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles, Zap } from 'lucide-react';
import { ArchitectureFlow } from './components/ArchitectureFlow';
import { CodeWalkthrough } from './components/CodeWalkthrough';
import { DefensePrepSection } from './components/DefensePrepSection';
import { DijkstraPatrolSimulator } from './components/DijkstraPatrolSimulator';
import {
  ArtifactGemIcon,
  DijkstraGraphIcon,
  ExplorerAgentIcon,
  GruvboxLogoMark,
  MoonThemeIcon,
  PatrolGuardIcon,
  ScrollBookIcon,
  SunThemeIcon,
  TreeTopologyIcon,
} from './components/GruvboxIcons';
import { KissModeView } from './components/KissModeView';
import { PdfBridgeSection } from './components/PdfBridgeSection';
import { TerrainTreeSimulator } from './components/TerrainTreeSimulator';

type ThemeMode = 'dark' | 'light';

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('itcc47-gruvbox-theme');
      return saved === 'light' || saved === 'dark' ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [kissMode, setKissMode] = useState<boolean>(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.classList.toggle('light', theme === 'light');
    try {
      localStorage.setItem('itcc47-gruvbox-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const enterKiss = () => {
    setKissMode(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitKiss = () => {
    setKissMode(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AnimatePresence mode="wait">
      {kissMode ? (
        <KissModeView key="kiss" onExitKiss={exitKiss} theme={theme} onToggleTheme={toggleTheme} />
      ) : (
        <motion.div
          key="full"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="min-h-screen gb-surface transition-colors duration-200"
        >
          {/* Strictly 3-Zone Top Navigation Bar */}
          <header className="sticky top-0 z-40 border-b border-[var(--gb-bg2)] bg-[var(--gb-bg0-h)]/95 backdrop-blur-sm">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
              {/* Zone 1: Brand Wordmark */}
              <a href="#top" className="flex items-center gap-2.5 shrink-0 whitespace-nowrap">
                <GruvboxLogoMark className="w-7 h-7" />
                <span className="font-display font-bold text-base sm:text-lg text-[var(--gb-fg0)]">
                  ITCC47 Defense Guide
                </span>
              </a>

              {/* Zone 2: 5 Single-Line Nav Links */}
              <nav aria-label="Primary" className="hidden md:flex items-center gap-6 text-sm font-medium">
                <a
                  href="#overview"
                  className="text-[var(--gb-fg-muted)] hover:text-[var(--gb-orange)] transition-colors whitespace-nowrap"
                >
                  Overview
                </a>
                <a
                  href="#code"
                  className="text-[var(--gb-fg-muted)] hover:text-[var(--gb-orange)] transition-colors whitespace-nowrap"
                >
                  Code Walkthrough
                </a>
                <a
                  href="#simulators"
                  className="text-[var(--gb-fg-muted)] hover:text-[var(--gb-orange)] transition-colors whitespace-nowrap"
                >
                  Simulators
                </a>
                <a
                  href="#pdf-bridge"
                  className="text-[var(--gb-fg-muted)] hover:text-[var(--gb-orange)] transition-colors whitespace-nowrap"
                >
                  PDF Bridge
                </a>
                <a
                  href="#defense"
                  className="text-[var(--gb-fg-muted)] hover:text-[var(--gb-orange)] transition-colors whitespace-nowrap"
                >
                  Defense Q&amp;A
                </a>
              </nav>

              {/* Zone 3: Single Primary Action */}
              <a
                href="#quiz"
                className="px-3.5 py-2 rounded-md text-xs sm:text-sm font-mono font-semibold whitespace-nowrap bg-[var(--gb-orange)] text-[#1d2021] hover:opacity-90 transition-opacity shrink-0"
              >
                Test Readiness
              </a>
            </div>
          </header>

          <main id="top" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-20">
            {/* Hero */}
            <section className="gb-card rounded-xl p-6 sm:p-10 relative overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8 space-y-5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[var(--gb-fg-muted)]">
                    <span className="text-[var(--gb-orange)] font-semibold">ITCC47 ULTRA PROJECT</span>
                    <span>·</span>
                    <span>src/student/ Study Companion</span>
                    <span>·</span>
                    <span>Modules 5–8 Linked</span>
                  </div>

                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[var(--gb-fg0)] leading-[1.1]">
                    Understand Every Line, Graph &amp; Proof Before Project Defense
                  </h1>

                  <p className="text-base sm:text-lg text-[var(--gb-fg)] max-w-2xl leading-relaxed">
                    Built so every teammate can trace how our six Python files generate acyclic trees,
                    validate immutable entities, and route around weighted blockers and patrols using
                    the exact algorithms from Topics 5–8.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {/* Eye-catching Animated KISS Mode Button */}
                    <motion.button
                      type="button"
                      onClick={enterKiss}
                      whileHover={{ scale: 1.05, rotate: [-0.5, 0.5, 0] }}
                      whileTap={{ scale: 0.96 }}
                      animate={{
                        y: [0, -4, 0],
                        boxShadow: [
                          '0 0 0 0 rgba(250, 189, 47, 0.35)',
                          '0 0 18px 2px rgba(250, 189, 47, 0.45)',
                          '0 0 0 0 rgba(250, 189, 47, 0.35)',
                        ],
                      }}
                      transition={{
                        y: { repeat: Infinity, duration: 2.1, ease: 'easeInOut' },
                        boxShadow: { repeat: Infinity, duration: 2.1, ease: 'easeInOut' },
                      }}
                      className="px-4 py-2.5 rounded-lg font-mono text-xs sm:text-sm font-bold bg-[var(--gb-yellow)] text-[#1d2021] border-2 border-[var(--gb-orange)] cursor-pointer flex items-center gap-2 whitespace-nowrap"
                    >
                      <motion.span
                        animate={{ rotate: [0, 16, -16, 0] }}
                        transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut' }}
                        className="inline-flex"
                      >
                        <Sparkles className="w-4 h-4" />
                      </motion.span>
                      <span>Too Technical? Switch to KISS Mode</span>
                    </motion.button>

                    <a
                      href="#simulators"
                      className="px-4 py-2.5 rounded-md font-mono text-xs sm:text-sm font-semibold bg-[var(--gb-green)] text-[#1d2021] hover:opacity-90 transition-opacity whitespace-nowrap"
                    >
                      Open Live Simulators
                    </a>
                    <a
                      href="#code"
                      className="px-4 py-2.5 rounded-md font-mono text-xs sm:text-sm font-semibold bg-[var(--gb-bg0-h)] border border-[var(--gb-bg2)] text-[var(--gb-fg0)] hover:border-[var(--gb-orange)] transition-colors whitespace-nowrap"
                    >
                      Inspect src/student Code
                    </a>
                    <button
                      type="button"
                      onClick={toggleTheme}
                      aria-label="Toggle Gruvbox light or dark theme"
                      className="px-3.5 py-2.5 rounded-md font-mono text-xs sm:text-sm font-semibold bg-[var(--gb-bg1)] border border-[var(--gb-bg2)] text-[var(--gb-fg0)] hover:border-[var(--gb-yellow)] transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap"
                    >
                      {theme === 'dark' ? (
                        <>
                          <SunThemeIcon className="w-4 h-4 text-[var(--gb-yellow)]" />
                          <span>Gruvbox Light</span>
                        </>
                      ) : (
                        <>
                          <MoonThemeIcon className="w-4 h-4 text-[var(--gb-purple)]" />
                          <span>Gruvbox Dark</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Gruvbox Icon Matrix */}
                <div className="lg:col-span-4 grid grid-cols-2 gap-3">
                  <div className="gb-card-hard rounded-lg p-4 space-y-2">
                    <TreeTopologyIcon className="w-6 h-6" />
                    <div className="font-mono text-xs font-bold text-[var(--gb-fg0)]">Topic 6 Trees</div>
                    <div className="text-xs text-[var(--gb-fg-muted)]">
                      Acyclic growth &amp; degree-1 leaf endpoints
                    </div>
                  </div>
                  <div className="gb-card-hard rounded-lg p-4 space-y-2">
                    <DijkstraGraphIcon className="w-6 h-6" />
                    <div className="font-mono text-xs font-bold text-[var(--gb-fg0)]">Module 7 Graphs</div>
                    <div className="text-xs text-[var(--gb-fg-muted)]">
                      Weighted Dijkstra &amp; (pos, turn, defeated)
                    </div>
                  </div>
                  <div className="gb-card-hard rounded-lg p-4 space-y-2">
                    <PatrolGuardIcon className="w-6 h-6" />
                    <div className="font-mono text-xs font-bold text-[var(--gb-fg0)]">Patrol Timing</div>
                    <div className="text-xs text-[var(--gb-fg-muted)]">
                      Modulo period &amp; turn / turn+1 checks
                    </div>
                  </div>
                  <div className="gb-card-hard rounded-lg p-4 space-y-2">
                    <ArtifactGemIcon className="w-6 h-6" />
                    <div className="font-mono text-xs font-bold text-[var(--gb-fg0)]">Module 8 DP</div>
                    <div className="text-xs text-[var(--gb-fg-muted)]">
                      Optimal substructure &amp; witness paths
                    </div>
                  </div>
                  <div className="gb-card-hard rounded-lg p-4 space-y-2">
                    <ExplorerAgentIcon className="w-6 h-6" />
                    <div className="font-mono text-xs font-bold text-[var(--gb-fg0)]">Entity Contracts</div>
                    <div className="text-xs text-[var(--gb-fg-muted)]">
                      Fail-fast immutable definitions
                    </div>
                  </div>
                  <div className="gb-card-hard rounded-lg p-4 space-y-2">
                    <ScrollBookIcon className="w-6 h-6" />
                    <div className="font-mono text-xs font-bold text-[var(--gb-fg0)]">Defense Ready</div>
                    <div className="text-xs text-[var(--gb-fg-muted)]">
                      10 panelist Q&amp;As + 8-question drill
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Architecture & Role Split */}
            <ArchitectureFlow />

            {/* Interactive Code Walkthrough */}
            <CodeWalkthrough />

            {/* Two Live Interactive Simulators */}
            <section id="simulators" className="space-y-8">
              <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-[var(--gb-aqua)] font-semibold">
                    Interactive Algorithm Sandboxes
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[var(--gb-fg0)] mt-1">
                    Watch the Terrain &amp; Pathfinding Algorithms Execute Step-by-Step
                  </h2>
                </div>
                <p className="text-sm text-[var(--gb-fg-muted)] max-w-md">
                  Use Play, Step, and Reset to trace exactly why each branch is rejected or each action is chosen.
                </p>
              </div>

              <TerrainTreeSimulator />
              <DijkstraPatrolSimulator />
            </section>

            {/* PDF to Code Bridge */}
            <PdfBridgeSection />

            {/* Defense Q&A + Quiz */}
            <DefensePrepSection />
          </main>

          <footer className="border-t border-[var(--gb-bg2)] bg-[var(--gb-bg0-h)] mt-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-[var(--gb-fg-muted)]">
              <span>ITCC47 Ultra Project · Gruvbox Study &amp; Defense Companion</span>
              <span>Source aligned with marcogamer46/itcc47-ultra-project &amp; ITCC47 Modules 5–8</span>
            </div>
          </footer>

          {/* Floating Animated KISS Mode Button (Bottom-Left) */}
          <motion.button
            type="button"
            onClick={enterKiss}
            aria-label="Switch to KISS (Keep It Stupid Simple) Mode"
            whileHover={{ scale: 1.07, y: -2 }}
            whileTap={{ scale: 0.95 }}
            animate={{ y: [0, -5, 0] }}
            transition={{ y: { repeat: Infinity, duration: 2.3, ease: 'easeInOut' } }}
            className="fixed bottom-4 left-4 z-50 px-3.5 py-2.5 rounded-lg font-mono text-xs font-bold shadow-lg border-2 border-[var(--gb-orange)] bg-[var(--gb-yellow)] text-[#1d2021] cursor-pointer flex items-center gap-2"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>KISS Mode</span>
          </motion.button>

          {/* Quick Accessible Theme Toggle Button (Bottom-Right) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Switch Gruvbox color theme"
            className="fixed bottom-4 right-4 z-50 px-3 py-2 rounded-md font-mono text-xs font-semibold shadow-md border border-[var(--gb-bg2)] bg-[var(--gb-bg1)] text-[var(--gb-fg0)] hover:border-[var(--gb-orange)] transition-colors cursor-pointer flex items-center gap-2"
          >
            {theme === 'dark' ? (
              <>
                <SunThemeIcon className="w-3.5 h-3.5 text-[var(--gb-yellow)]" />
                <span>Light</span>
              </>
            ) : (
              <>
                <MoonThemeIcon className="w-3.5 h-3.5 text-[var(--gb-purple)]" />
                <span>Dark</span>
              </>
            )}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default App;
