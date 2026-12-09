import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Check, Sparkles } from 'lucide-react';
import { SHARED_STUDY_PILLARS } from '../data/defensePrep';
import { CodeConnectionDiagram } from './CodeConnectionDiagram';
import {
  ArtifactGemIcon,
  DijkstraGraphIcon,
  ExplorerAgentIcon,
  GameCoinSprite,
  GameEnemySprite,
  GameExitPortalSprite,
  GameExplorerSprite,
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
    q: '"Can you walk onto an enemy tile directly?"',
    a: 'No! In the real engine, walking onto an enemy tile is rejected. You must stop beside the enemy, send `ENGAGE` (paying +1 action + penalty), and move through next turn.',
  },
  {
    q: '"How do you make sure the same seed gives the same map?"',
    a: 'We create a local `random.Random(seed)` inside the function instead of using Python’s global random generator.',
  },
  {
    q: '"Why doesn’t the player stop automatically on the Exit or pick up Coins?"',
    a: 'Standing on a Coin or Exit does nothing automatically — `choose_action` must explicitly return `COLLECT` or `EXIT` on that turn.',
  },
];

export const KissModeView: React.FC<KissModeViewProps> = ({
  onExitKiss,
  theme,
  onToggleTheme,
}) => {
  const [checkedCards, setCheckedCards] = useState<Record<number, boolean>>({});
  const [kissPenalty, setKissPenalty] = useState<number>(6);
  const checkedCount = Object.values(checkedCards).filter(Boolean).length;

  const directCost = 6 + kissPenalty;
  const detourCost = 7;
  const detourWins = kissPenalty > 1;
  const kissPath = detourWins ? [5, 0, 1, 2, 3, 4, 9] : [5, 6, 7, 8, 9];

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
            Zero Jargon. Everyone Understands the Whole Game.
          </h1>
          <p className="text-base text-[var(--gb-fg)] leading-relaxed">
            Our whole codebase does <strong>two jobs</strong>: (1) build a grid maze from a seed
            number, and (2) steer a little explorer to pick up coins and reach the exit for the
            lowest possible cost without bumping into enemies or patrols.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3 text-xs font-mono text-[var(--gb-fg-muted)]">
            <span className="text-[var(--gb-green)] font-semibold">4 File Summaries</span>
            <span>·</span>
            <span className="text-[var(--gb-red)] font-semibold">Enemy &amp; Coin Mini-Lab</span>
            <span>·</span>
            <span className="text-[var(--gb-aqua)] font-semibold">5 Shared Rules Everyone Needs</span>
          </div>
        </section>

        {/* Visual Wiring Diagram in KISS Mode */}
        <CodeConnectionDiagram compact />

        {/* Interactive Enemy & Coin Mini-Lab in KISS Mode */}
        <section className="gb-card rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h2 className="text-xl font-bold text-[var(--gb-fg0)]">
              Enemy &amp; Coin Rule in 5 Seconds (Slide Penalty 0–8)
            </h2>
            <span className="font-mono text-xs font-bold text-[var(--gb-red)]">
              Enemy Penalty: -{kissPenalty}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-6 gb-card-hard rounded-lg p-4">
              <div className="grid grid-cols-5 gap-1.5 max-w-[270px] mx-auto">
                {Array.from({ length: 15 }).map((_, idx) => {
                  const isWall = idx > 9;
                  const isOnPath = kissPath.includes(idx);
                  const isStart = idx === 5;
                  const isEnemy = idx === 7;
                  const isExit = idx === 9;
                  const isCoin = idx === 2;

                  return (
                    <div
                      key={idx}
                      className="aspect-square rounded border-2 flex flex-col items-center justify-center font-mono text-xs font-bold"
                      style={{
                        backgroundColor: isWall
                          ? 'var(--gb-bg2)'
                          : isEnemy && !isOnPath
                          ? 'rgba(204, 36, 29, 0.22)'
                          : isOnPath
                          ? isEnemy
                            ? 'rgba(254, 128, 25, 0.26)'
                            : 'rgba(121, 116, 14, 0.24)'
                          : 'var(--gb-bg0-s)',
                        borderColor: isEnemy
                          ? 'var(--gb-red)'
                          : isOnPath
                          ? 'var(--gb-green)'
                          : 'var(--gb-bg2)',
                      }}
                    >
                      {isStart ? (
                        <GameExplorerSprite className="w-6 h-6" />
                      ) : isExit ? (
                        <GameExitPortalSprite className="w-6 h-6" />
                      ) : isEnemy ? (
                        <div className="flex flex-col items-center">
                          <GameEnemySprite className="w-5 h-5" />
                          <span className="text-[8px] text-[var(--gb-red)] leading-none">
                            -{kissPenalty}
                          </span>
                        </div>
                      ) : isCoin ? (
                        <GameCoinSprite className="w-5 h-5" />
                      ) : isWall ? (
                        <span className="text-[var(--gb-gray)]">#</span>
                      ) : (
                        <span className={isOnPath ? 'text-[var(--gb-green)]' : 'text-[var(--gb-fg-muted)]'}>
                          {isOnPath ? '•' : '.'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-6 space-y-3">
              <div className="space-y-1">
                <label htmlFor="kiss-enemy-slider" className="text-xs font-mono text-[var(--gb-fg-muted)]">
                  DRAG ENEMY PENALTY ({kissPenalty} pts)
                </label>
                <input
                  id="kiss-enemy-slider"
                  type="range"
                  min={0}
                  max={8}
                  value={kissPenalty}
                  onChange={(e) => setKissPenalty(Number(e.target.value))}
                  className="w-full accent-[var(--gb-red)] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="gb-card-hard rounded p-2.5">
                  <div className="text-[var(--gb-red)] font-bold">Fight (ENGAGE)</div>
                  <div className="text-base font-bold text-[var(--gb-fg0)]">{directCost} cost</div>
                </div>
                <div className="gb-card-hard rounded p-2.5">
                  <div className="text-[var(--gb-green)] font-bold">Walk Detour</div>
                  <div className="text-base font-bold text-[var(--gb-fg0)]">{detourCost} cost</div>
                </div>
              </div>

              <div className="p-2.5 rounded bg-[var(--gb-bg1)] border border-[var(--gb-bg2)] text-[11px] font-mono text-[var(--gb-aqua)]">
                Code used: step_cost = cost + 1 + enemy.encounter_penalty (controller.py:92)
              </div>

              <p className="text-xs sm:text-sm text-[var(--gb-fg)] leading-relaxed">
                {detourWins
                  ? `Walking around costs ${detourCost} < fighting (${directCost}), so Dijkstra takes the clear top path and grabs the coin along the way!`
                  : `With penalty ${kissPenalty}, fighting straight through (${directCost}) is cheaper than walking around (${detourCost}).`}
              </p>
            </div>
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

        {/* Step 3: Shared Defense Questions Everyone Must Know */}
        <section className="space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--gb-fg0)]">
            3. 5 Core File Truths Every Teammate Should Know
          </h2>
          <div className="gb-card rounded-lg divide-y divide-[var(--gb-bg2)]">
            {SHARED_STUDY_PILLARS.map((p) => (
              <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-5">
                <div className="font-mono text-xs font-bold text-[var(--gb-orange)] sm:w-48 shrink-0">
                  {p.filesCovered.join(' · ')}
                </div>
                <p className="text-sm text-[var(--gb-fg0)]">{p.defenseQuestion}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Step 4: The 4 PDFs in 1 Sentence Each */}
        <section className="space-y-4">
          <div className="flex items-center gap-2.5">
            <ScrollBookIcon className="w-5 h-5" />
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--gb-fg0)]">
              4. How Our Lecture PDFs Connect (1 Sentence Each)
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

        {/* Step 5: Interactive Defense Checklist */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--gb-fg0)]">
              5. Tap Each Question Once You Can Explain It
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
              Jump back to the full interactive playable dungeon game and live code tracer anytime.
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
