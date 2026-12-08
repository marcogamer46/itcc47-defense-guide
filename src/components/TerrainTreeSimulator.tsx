import React, { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { TreeTopologyIcon } from './GruvboxIcons';

type TopologyMode = 'BRANCHING_TREE' | 'BENT_PATH' | 'STRAIGHT_PATH';

interface TreeStep {
  opened: Set<string>;
  frontier: Set<string>;
  testedCell: string | null;
  status: 'init' | 'opened' | 'rejected_cycle' | 'complete';
  note: string;
  connectionsCount: number;
}

const ROWS = 5;
const COLS = 7;

const keyOf = (r: number, c: number) => `${r},${c}`;
const parseKey = (k: string): [number, number] => {
  const [r, c] = k.split(',').map(Number);
  return [r, c];
};

function createRng(seed: number) {
  let state = (seed >>> 0) + 0x6d2b79f5;
  return () => {
    state = Math.imul(state ^ (state >>> 15), state | 1);
    state ^= state + Math.imul(state ^ (state >>> 7), state | 61);
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296;
  };
}

function neighborsOf(r: number, c: number): [number, number][] {
  return [
    [r - 1, c],
    [r + 1, c],
    [r, c - 1],
    [r, c + 1],
  ].filter(([nr, nc]) => nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) as [number, number][];
}

function degreeOf(opened: Set<string>, r: number, c: number): number {
  return neighborsOf(r, c).filter(([nr, nc]) => opened.has(keyOf(nr, nc))).length;
}

function generateTrace(topology: TopologyMode, seed: number, targetTiles: number): TreeStep[] {
  const rng = createRng(seed);
  const steps: TreeStep[] = [];

  if (topology === 'STRAIGHT_PATH') {
    const row = Math.floor(rng() * ROWS);
    const len = Math.min(targetTiles, COLS);
    const startCol = Math.floor(rng() * (COLS - len + 1));
    const opened = new Set<string>();
    for (let c = startCol; c < startCol + len; c++) {
      opened.add(keyOf(row, c));
      steps.push({
        opened: new Set(opened),
        frontier: new Set(),
        testedCell: keyOf(row, c),
        status: c === startCol ? 'init' : c === startCol + len - 1 ? 'complete' : 'opened',
        note: `Carving straight corridor tile (${row}, ${c}) along row ${row}. Endpoints become degree-1 leaves.`,
        connectionsCount: c === startCol ? 0 : 1,
      });
    }
    return steps;
  }

  if (topology === 'BENT_PATH') {
    const h = Math.min(COLS - 1, Math.max(2, Math.floor(targetTiles / 2) + 1));
    const v = Math.min(ROWS, Math.max(2, targetTiles + 1 - h));
    const cornerR = Math.floor(rng() * (ROWS - v + 1));
    const cornerC = Math.floor(rng() * (COLS - h + 1));
    const opened = new Set<string>();

    for (let c = cornerC; c < cornerC + h; c++) {
      opened.add(keyOf(cornerR, c));
      steps.push({
        opened: new Set(opened),
        frontier: new Set(),
        testedCell: keyOf(cornerR, c),
        status: c === cornerC ? 'init' : 'opened',
        note: `Horizontal arm tile (${cornerR}, ${c}). Formula check: h(${h}) + v(${v}) - 1 shared corner = ${h + v - 1} cells.`,
        connectionsCount: c === cornerC ? 0 : 1,
      });
    }
    for (let r = cornerR + 1; r < cornerR + v; r++) {
      opened.add(keyOf(r, cornerC));
      steps.push({
        opened: new Set(opened),
        frontier: new Set(),
        testedCell: keyOf(r, cornerC),
        status: r === cornerR + v - 1 ? 'complete' : 'opened',
        note: `Vertical arm tile (${r}, ${cornerC}) branching down from corner (${cornerR}, ${cornerC}).`,
        connectionsCount: 1,
      });
    }
    return steps;
  }

  // BRANCHING_TREE: run acyclic frontier expansion mirroring terrain_generator.py
  const startR = 1 + Math.floor(rng() * (ROWS - 2));
  const startC = 1 + Math.floor(rng() * (COLS - 2));
  const startK = keyOf(startR, startC);
  const opened = new Set<string>([startK]);
  const frontierList: string[] = neighborsOf(startR, startC).map(([nr, nc]) => keyOf(nr, nc));

  steps.push({
    opened: new Set(opened),
    frontier: new Set(frontierList),
    testedCell: startK,
    status: 'init',
    note: `Seeded start tile (${startR}, ${startC}) opened. Added ${frontierList.length} orthogonal neighbors to frontier.`,
    connectionsCount: 0,
  });

  let guard = 0;
  while (opened.size < targetTiles && frontierList.length > 0 && guard < 80) {
    guard++;
    const idx = Math.floor(rng() * frontierList.length);
    const cell = frontierList.splice(idx, 1)[0];
    const [r, c] = parseKey(cell);
    const connections = neighborsOf(r, c).filter(([nr, nc]) => opened.has(keyOf(nr, nc))).length;

    if (connections !== 1) {
      steps.push({
        opened: new Set(opened),
        frontier: new Set(frontierList),
        testedCell: cell,
        status: 'rejected_cycle',
        note: `Rejected (${r}, ${c}): touches ${connections} open tiles! Opening it would close a cycle (acyclic invariant len(connections) == 1).`,
        connectionsCount: connections,
      });
      continue;
    }

    opened.add(cell);
    for (const [nr, nc] of neighborsOf(r, c)) {
      const nk = keyOf(nr, nc);
      if (!opened.has(nk) && !frontierList.includes(nk)) {
        frontierList.push(nk);
      }
    }

    steps.push({
      opened: new Set(opened),
      frontier: new Set(frontierList),
      testedCell: cell,
      status: opened.size === targetTiles || frontierList.length === 0 ? 'complete' : 'opened',
      note: `Opened (${r}, ${c}) — touches exactly 1 open parent. Opened count = ${opened.size}/${targetTiles}.`,
      connectionsCount: 1,
    });
  }

  if (steps.length > 0 && steps[steps.length - 1].status !== 'complete') {
    const last = steps[steps.length - 1];
    steps[steps.length - 1] = { ...last, status: 'complete' };
  }

  return steps;
}

export const TerrainTreeSimulator: React.FC = () => {
  const [topology, setTopology] = useState<TopologyMode>('BRANCHING_TREE');
  const [seed, setSeed] = useState<number>(42);
  const [targetTiles, setTargetTiles] = useState<number>(13);
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);

  const trace = useMemo(
    () => generateTrace(topology, seed, targetTiles),
    [topology, seed, targetTiles]
  );

  const safeIdx = Math.min(stepIdx, trace.length - 1);
  const current = trace[safeIdx];

  useEffect(() => {
    if (!playing) return;
    if (safeIdx >= trace.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => Math.min(trace.length - 1, prev + 1));
    }, 520);
    return () => window.clearTimeout(timer);
  }, [playing, safeIdx, trace.length]);

  const leafCount = useMemo(() => {
    let count = 0;
    current.opened.forEach((k) => {
      const [r, c] = parseKey(k);
      if (degreeOf(current.opened, r, c) === 1) count++;
    });
    return count;
  }, [current]);

  const branchCount = useMemo(() => {
    let count = 0;
    current.opened.forEach((k) => {
      const [r, c] = parseKey(k);
      if (degreeOf(current.opened, r, c) >= 3) count++;
    });
    return count;
  }, [current]);

  const resetTrace = (newTopology?: TopologyMode, newSeed?: number, newTarget?: number) => {
    setPlaying(false);
    setStepIdx(0);
    if (newTopology !== undefined) setTopology(newTopology);
    if (newSeed !== undefined) setSeed(newSeed);
    if (newTarget !== undefined) setTargetTiles(newTarget);
  };

  return (
    <div className="gb-card rounded-lg p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[var(--gb-bg2)] pb-4">
        <div className="flex items-center gap-2.5">
          <TreeTopologyIcon className="w-5 h-5 shrink-0" />
          <div>
            <h3 className="text-lg font-bold text-[var(--gb-fg0)]">
              Lab 1 · Acyclic Tree Terrain &amp; Endpoint Simulator
            </h3>
            <p className="text-xs text-[var(--gb-fg-muted)]">
              Step through <span className="font-mono">_grow_tree(..., acyclic=True)</span> and watch cycle rejection enforce Topic 6 tree invariants.
            </p>
          </div>
        </div>
        <div className="text-xs font-mono text-[var(--gb-aqua)]">
          Step {safeIdx + 1}/{trace.length}
        </div>
      </div>

      {/* 2-Zone Simulation Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Visual Grid Canvas (~60%) */}
        <div className="lg:col-span-7 gb-card-hard rounded-lg p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-7 gap-2 max-w-lg mx-auto">
            {Array.from({ length: ROWS * COLS }).map((_, i) => {
              const r = Math.floor(i / COLS);
              const c = i % COLS;
              const k = keyOf(r, c);
              const isOpen = current.opened.has(k);
              const isFrontier = current.frontier.has(k);
              const isTested = current.testedCell === k;
              const isRejected = isTested && current.status === 'rejected_cycle';
              const deg = isOpen ? degreeOf(current.opened, r, c) : 0;
              const isBranch = isOpen && deg >= 3;
              const isLeaf = isOpen && deg === 1 && current.opened.size > 1;

              let bg = 'var(--gb-bg1)';
              let border = 'var(--gb-bg2)';
              let text = 'var(--gb-gray)';
              let label = '#';

              if (isOpen) {
                bg = isBranch ? 'var(--gb-orange)' : isLeaf ? 'var(--gb-aqua)' : 'var(--gb-green)';
                border = 'var(--gb-fg0)';
                text = '#1d2021';
                label = isBranch ? `B${deg}` : isLeaf ? 'L1' : `d${deg}`;
              } else if (isRejected) {
                bg = 'var(--gb-red)';
                border = 'var(--gb-fg0)';
                text = '#fbf1c7';
                label = 'X2+';
              } else if (isFrontier) {
                bg = 'var(--gb-bg0)';
                border = 'var(--gb-yellow)';
                text = 'var(--gb-yellow)';
                label = '?';
              }

              return (
                <div
                  key={k}
                  className="aspect-square rounded flex flex-col items-center justify-center font-mono text-xs font-bold transition-all border-2"
                  style={{
                    backgroundColor: bg,
                    borderColor: isTested ? 'var(--gb-fg0)' : border,
                    color: text,
                    transform: isTested ? 'scale(1.06)' : 'scale(1)',
                  }}
                  title={`(${r}, ${c})`}
                >
                  <span>{label}</span>
                  <span className="text-[9px] opacity-75">
                    {r},{c}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Inline Legend (No Pills) */}
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-mono pt-2 border-t border-[var(--gb-bg2)] text-[var(--gb-fg-muted)]">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs inline-block bg-[var(--gb-green)]" /> Open Corridor (deg 2)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs inline-block bg-[var(--gb-aqua)]" /> Leaf Endpoint (deg 1)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs inline-block bg-[var(--gb-orange)]" /> Branch Node (deg &gt;= 3)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs inline-block border-2 border-[var(--gb-yellow)]" /> Frontier
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs inline-block bg-[var(--gb-red)]" /> Cycle Rejected
            </span>
          </div>
        </div>

        {/* Control & Annotation Deck (~40%) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Transport Bar */}
          <div className="gb-card-hard rounded-lg p-4 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="px-3.5 py-2 rounded font-mono text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap bg-[var(--gb-orange)] text-[#1d2021]"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{playing ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                disabled={safeIdx >= trace.length - 1}
                onClick={() => {
                  setPlaying(false);
                  setStepIdx((i) => Math.min(trace.length - 1, i + 1));
                }}
                className="px-3 py-2 rounded font-mono text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap bg-[var(--gb-bg1)] border border-[var(--gb-bg2)] text-[var(--gb-fg)] disabled:opacity-40"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Step</span>
              </button>
              <button
                type="button"
                onClick={() => resetTrace()}
                className="px-3 py-2 rounded font-mono text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap bg-[var(--gb-bg1)] border border-[var(--gb-bg2)] text-[var(--gb-fg)]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            {/* Parameters */}
            <div className="space-y-3 pt-2 border-t border-[var(--gb-bg2)]">
              <div>
                <div className="text-xs font-mono text-[var(--gb-fg-muted)] mb-1.5">TOPOLOGY</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['BRANCHING_TREE', 'BENT_PATH', 'STRAIGHT_PATH'] as TopologyMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => resetTrace(mode)}
                      className={`px-2 py-1.5 rounded text-[11px] font-mono cursor-pointer border truncate ${
                        topology === mode
                          ? 'bg-[var(--gb-bg1)] border-[var(--gb-orange)] text-[var(--gb-orange)] font-semibold'
                          : 'bg-[var(--gb-bg0-s)] border-[var(--gb-bg2)] text-[var(--gb-fg-muted)]'
                      }`}
                    >
                      {mode === 'BRANCHING_TREE' ? 'TREE' : mode === 'BENT_PATH' ? 'BENT' : 'STRAIGHT'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs font-mono text-[var(--gb-fg-muted)] mb-1.5">SEED</div>
                  <div className="flex gap-1.5">
                    {[7, 42, 108, 256].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => resetTrace(undefined, s)}
                        className={`px-2 py-1 rounded text-xs font-mono cursor-pointer border ${
                          seed === s
                            ? 'bg-[var(--gb-bg1)] border-[var(--gb-aqua)] text-[var(--gb-aqua)] font-semibold'
                            : 'bg-[var(--gb-bg0-s)] border-[var(--gb-bg2)] text-[var(--gb-fg-muted)]'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-[var(--gb-fg-muted)] mb-1.5">
                    <span>TARGET CELLS</span>
                    <span className="text-[var(--gb-yellow)] font-bold">{targetTiles}</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={17}
                    value={targetTiles}
                    onChange={(e) => resetTrace(undefined, undefined, Number(e.target.value))}
                    className="w-full accent-[var(--gb-orange)] cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Live Step Readout */}
          <div className="gb-card-hard rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[var(--gb-fg-muted)]">STEP TRACE</span>
              <span
                className="font-semibold"
                style={{
                  color:
                    current.status === 'rejected_cycle'
                      ? 'var(--gb-red)'
                      : current.status === 'complete'
                      ? 'var(--gb-aqua)'
                      : 'var(--gb-green)',
                }}
              >
                {current.status === 'rejected_cycle'
                  ? 'REJECTED (WOULD LOOP)'
                  : current.status === 'complete'
                  ? 'GENERATION COMPLETE'
                  : 'EXPANDING FRONTIER'}
              </span>
            </div>
            <p className="text-sm text-[var(--gb-fg)] leading-relaxed">{current.note}</p>

            <div className="pt-3 border-t border-[var(--gb-bg2)] grid grid-cols-3 gap-2 text-xs font-mono">
              <div>
                <div className="text-[var(--gb-fg-muted)]">OPENED</div>
                <div className="text-base font-bold text-[var(--gb-fg0)]">{current.opened.size}</div>
              </div>
              <div>
                <div className="text-[var(--gb-fg-muted)]">LEAVES (deg 1)</div>
                <div className="text-base font-bold text-[var(--gb-aqua)]">{leafCount}</div>
              </div>
              <div>
                <div className="text-[var(--gb-fg-muted)]">BRANCHES (&gt;=3)</div>
                <div className="text-base font-bold text-[var(--gb-orange)]">{branchCount}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
