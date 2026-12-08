import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Check, Sparkles } from 'lucide-react';
import {
  ArtifactGemIcon,
  DijkstraGraphIcon,
  ExplorerAgentIcon,
  MoonThemeIcon,
  PatrolGuardIcon,
  ScrollBookIcon,
  SunThemeIcon,
  TreeTopologyIcon,
} from './GruvboxIcons';

interface KissModeViewProps {
  onExitKiss: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

const SIMPLE_FILES = [
  {
    name: 'character.py · artifact.py · enemy.py',
    nickname: 'The 3 ID Cards',
    color: 'var(--gb-green)',
    oneLiner: 'Just stores checked info (name, spot, points/penalty). Does NOT move or fight.',
    analogy: 'Like a student ID or price tag — it holds facts and rejects blanks or negative numbers right away.',
  },
  {
    name: 'terrain_generator.py',
    nickname: 'The Maze Drawer',
    color: 'var(--gb-aqua)',
    oneLiner: 'Turns `#` walls into `.` floors using a `seed` number so the same seed always makes the exact same map.',
    analogy: 'For trees, it obeys one golden rule: a new floor tile can only touch ONE open tile — so it never makes loops!',
  },
  {
    name: 'level_generator.py',
    nickname: 'The Game Board Placer',
    color: 'var(--gb-yellow)',
    oneLiner: 'Asks the Maze Drawer for floors, picks Start & Exit, and drops Coins and Enemies safely.',
    analogy: 'Never puts an enemy on Start. Picks dead-end tips (degree 1) as endpoints on paths.',
  },
  {
    name: 'controller.py',
    nickname: 'The Smart GPS Brain',
    color: 'var(--gb-orange)',
    oneLiner: 'Uses Dijkstra (cheapest-cost GPS) to reach Exit while dodging patrols and avoiding pricey fights.',
    analogy: 'If fighting an enemy costs +6 penalty, walking 4 extra steps around him is actually cheaper — so our brain takes the detour!',
  },
];

const SIMPLE_PDFS = [
  {
    topic: 'Topic 5 · Recursion',
    inPlainEnglish: 'Instead of functions calling themselves too deep and crashing Python, we use safe `while` loops.',
  },
  {
    topic: 'Topic 6 · Trees',
    inPlainEnglish: 'A tree has zero loops. Tips have 1 neighbor (`_degree_one`); real forks have 3+ neighbors (`_has_branch`).',
  },
  {
    topic: 'Module 7 · Graphs',
    inPlainEnglish: 'Map = Graph. We track `(spot, turn, beaten_enemies)` so waiting for a guard at turn `t+1` is allowed.',
  },
  {
    topic: 'Module 8 · Greedy & DP',
    inPlainEnglish: 'Walking straight to Exit is "greedy" and walks into traps. Dijkstra checks total cost from `inf` upward.',
  },
];

const QUICK_SCRIPTS = [
  {
    q: '"Why not just use BFS (shortest steps)?"',
    a: 'BFS counts steps only and ignores enemy penalties. A 4-step fight (+6 penalty = 10) loses to an 8-step safe detour (9). Dijkstra finds the real cheapest cost.',
  },
  {
    q: '"How do you dodge moving patrols?"',
    a: 'Every turn moves patrols by 1 step in a loop (`% len`). Before stepping onto a tile, we check that no patrol is there NOW or NEXT turn.',
  },
  {
    q: '"Why are Character/Artifact/Enemy classes so short?"',
    a: 'The engine owns movement and points. Our 3 classes simply validate inputs through `src.api` definitions so bad data fails immediately.',
  },
  {
    q: '"How do you make sure the same seed gives the same map?"',
    a: 'We create a local `random.Random(seed)` inside the function instead of using Python’s global random generator.',
  },
  {
    q: '"Why doesn’t the player stop automatically on the Exit?"',
    a: 'By game rules, standing on Exit is not enough — `choose_action` must explicitly return `EXIT` on that turn.',
  },
];

export const KissModeView: React.FC<KissModeViewProps> = ({
  onExitKiss,
  theme,
  onToggleTheme,
}) => {
  const [checkedCards, setCheckedCards] = useState<Record<number, boolean>>({});
  const checkedCount = Object.values(checkedCards).filter(Boolean).length;

  const toggleCheck = (idx: number) => {
    setCheckedCards((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -14 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className="min-h-screen gb-surface"
    >
      {/* Top Bar in KISS Mode */}
      <header className="sticky top-0 z-40 border-b border-[var(--gb-bg2)] bg-[var(--gb-bg0-h)]/95 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-[var(--gb-yellow)]" />
            <span className="font-display font-bold text-base sm:text-lg text-[var(--gb-fg0)]">
              ITCC47 · KISS Mode
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle Gruvbox light or dark mode"
              className="px-3 py-2 rounded-md font-mono text-xs font-semibold border border-[var(--gb-bg2)] bg-[var(--gb-bg1)] text-[var(--gb-fg0)] cursor-pointer flex items-center gap-1.5"
            >
              {theme === 'dark' ? (
                <>
                  <SunThemeIcon className="w-3.5 h-3.5 text-[var(--gb-yellow)]" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <MoonThemeIcon className="w-3.5 h-3.5 text-[var(--gb-purple)]" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            <motion.button
              type="button"
              onClick={onExitKiss}
              whileHover={{ scale: 1.04, x: -2 }}
              whileTap={{ scale: 0.96 }}
              className="px-3.5 py-2 rounded-md font-mono text-xs sm:text-sm font-bold bg-[var(--gb-orange)] text-[#1d2021] cursor-pointer flex items-center gap-2 whitespace-nowrap shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Full Guide</span>
            </motion.button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-12">
        {/* Big Simple Intro */}
        <section className="gb-card rounded-xl p-6 sm:p-8 space-y-4">
          <div className="text-xs font-mono uppercase tracking-wider text-[var(--gb-yellow)] font-bold">
            Keep It Stupid Simple · 60-Second Defense Cheat Sheet
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--gb-fg0)] leading-tight">
            Zero Jargon. Just How Our Project Works.
          </h1>
          <p className="text-base text-[var(--gb-fg)] leading-relaxed">
            Our whole codebase does <strong>two jobs</strong>: (1) build a grid maze from a seed
            number, and (2) steer a little explorer to the exit for the lowest possible cost without
            bumping into guards.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3 text-xs font-mono text-[var(--gb-fg-muted)]">
            <span className="text-[var(--gb-green)] font-semibold">4 Simple Blocks</span>
            <span>·</span>
            <span className="text-[var(--gb-aqua)] font-semibold">4 One-Line PDF Links</span>
            <span>·</span>
            <span className="text-[var(--gb-orange)] font-semibold">5 Defense Scripts</span>
          </div>
        </section>

        {/* Step 1: The 4 Simple Blocks */}
        <section className="space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--gb-fg0)]">
            1. What Each File Does (In Normal Words)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {SIMPLE_FILES.map((item, idx) => (
              <motion.div
                key={item.name}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
                className="gb-card rounded-lg p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold" style={{ color: item.color }}>
                    {item.nickname}
                  </span>
                  {idx === 0 && <ExplorerAgentIcon className="w-5 h-5" />}
                  {idx === 1 && <TreeTopologyIcon className="w-5 h-5" />}
                  {idx === 2 && <ArtifactGemIcon className="w-5 h-5" />}
                  {idx === 3 && <DijkstraGraphIcon className="w-5 h-5" />}
                </div>
                <div className="font-mono text-xs text-[var(--gb-fg-muted)]">{item.name}</div>
                <p className="text-sm font-semibold text-[var(--gb-fg0)] leading-relaxed">
                  {item.oneLiner}
                </p>
                <p className="text-xs text-[var(--gb-fg-muted)] leading-relaxed border-t border-[var(--gb-bg2)] pt-2.5">
                  {item.analogy}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Step 2: 1-Turn Story */}
        <section className="gb-card rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <PatrolGuardIcon className="w-5 h-5" />
            <h2 className="text-xl font-bold text-[var(--gb-fg0)]">
              2. What Happens Every Turn (4 Easy Checks)
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm">
            <div className="gb-card-hard rounded-md p-3.5 space-y-1">
              <div className="font-mono text-xs font-bold text-[var(--gb-aqua)]">STEP 1</div>
              <div className="font-bold text-[var(--gb-fg0)]">On Exit?</div>
              <p className="text-xs text-[var(--gb-fg-muted)]">Return EXIT and win!</p>
            </div>
            <div className="gb-card-hard rounded-md p-3.5 space-y-1">
              <div className="font-mono text-xs font-bold text-[var(--gb-yellow)]">STEP 2</div>
              <div className="font-bold text-[var(--gb-fg0)]">On Coin?</div>
              <p className="text-xs text-[var(--gb-fg-muted)]">If no patrol lands next turn, COLLECT it.</p>
            </div>
            <div className="gb-card-hard rounded-md p-3.5 space-y-1">
              <div className="font-mono text-xs font-bold text-[var(--gb-orange)]">STEP 3</div>
              <div className="font-bold text-[var(--gb-fg0)]">Run GPS</div>
              <p className="text-xs text-[var(--gb-fg-muted)]">Dijkstra finds the cheapest safe path.</p>
            </div>
            <div className="gb-card-hard rounded-md p-3.5 space-y-1">
              <div className="font-mono text-xs font-bold text-[var(--gb-green)]">STEP 4</div>
              <div className="font-bold text-[var(--gb-fg0)]">Take 1 Step</div>
              <p className="text-xs text-[var(--gb-fg-muted)]">Do step #1 (`MOVE`, `WAIT`, or `ENGAGE`).</p>
            </div>
          </div>
        </section>

        {/* Step 3: The 4 PDFs in 1 Sentence Each */}
        <section className="space-y-4">
          <div className="flex items-center gap-2.5">
            <ScrollBookIcon className="w-5 h-5" />
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--gb-fg0)]">
              3. How Our Lecture PDFs Connect (1 Sentence Each)
            </h2>
          </div>
          <div className="gb-card rounded-lg divide-y divide-[var(--gb-bg2)]">
            {SIMPLE_PDFS.map((row) => (
              <div key={row.topic} className="p-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-5">
                <div className="font-mono text-xs font-bold text-[var(--gb-purple)] sm:w-44 shrink-0">
                  {row.topic}
                </div>
                <p className="text-sm text-[var(--gb-fg0)]">{row.inPlainEnglish}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Step 4: Interactive Defense Checklist */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--gb-fg0)]">
              4. Tap Each Question Once You Can Explain It
            </h2>
            <span className="font-mono text-xs font-bold text-[var(--gb-green)]">
              Ready: {checkedCount}/{QUICK_SCRIPTS.length}
            </span>
          </div>

          <div className="space-y-3">
            {QUICK_SCRIPTS.map((item, idx) => {
              const done = !!checkedCards[idx];
              return (
                <button
                  key={item.q}
                  type="button"
                  onClick={() => toggleCheck(idx)}
                  className={`w-full text-left p-4 sm:p-5 rounded-lg border transition-colors cursor-pointer flex items-start justify-between gap-4 ${
                    done
                      ? 'bg-[var(--gb-bg1)] border-[var(--gb-green)]'
                      : 'bg-[var(--gb-bg0-s)] border-[var(--gb-bg2)] hover:border-[var(--gb-orange)]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="font-display font-bold text-base text-[var(--gb-fg0)]">
                      {item.q}
                    </div>
                    <p className="text-sm text-[var(--gb-fg)] leading-relaxed">{item.a}</p>
                  </div>
                  <div
                    className={`w-6 h-6 rounded flex items-center justify-center shrink-0 mt-0.5 border ${
                      done
                        ? 'bg-[var(--gb-green)] border-[var(--gb-green)] text-[#1d2021]'
                        : 'bg-[var(--gb-bg0-h)] border-[var(--gb-bg2)] text-transparent'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Bottom Return CTA */}
        <div className="gb-card rounded-xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <div className="font-display font-bold text-lg text-[var(--gb-fg0)]">
              Got the big picture?
            </div>
            <p className="text-sm text-[var(--gb-fg-muted)]">
              Jump back to the full interactive code walkthroughs and live simulators anytime.
            </p>
          </div>
          <motion.button
            type="button"
            onClick={onExitKiss}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.96 }}
            animate={{ y: [0, -3, 0] }}
            transition={{ y: { repeat: Infinity, duration: 2.2, ease: 'easeInOut' } }}
            className="px-5 py-3 rounded-lg font-mono text-sm font-bold bg-[var(--gb-orange)] text-[#1d2021] cursor-pointer flex items-center gap-2 whitespace-nowrap shadow-md"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Go Back to Full Version</span>
          </motion.button>
        </div>
      </main>
    </motion.div>
  );
};
