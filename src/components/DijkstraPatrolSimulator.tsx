import React, { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { DijkstraGraphIcon } from './GruvboxIcons';

interface Coord {
  r: number;
  c: number;
}

interface StaticEnemy {
  id: string;
  pos: Coord;
  penalty: number;
}

interface PatrolSpec {
  id: string;
  positions: Coord[];
  initialPhase: number;
}

interface ArtifactSpec {
  id: string;
  pos: Coord;
  value: number;
}

interface ScenarioConfig {
  id: string;
  title: string;
  subtitle: string;
  rows: number;
  cols: number;
  walls: Coord[];
  start: Coord;
  exit: Coord;
  staticEnemies: StaticEnemy[];
  patrols: PatrolSpec[];
  artifacts: ArtifactSpec[];
  maxTurns: number;
}

interface TraceFrame {
  turn: number;
  agent: Coord;
  actionLabel: string;
  actionDetail: string;
  defeated: string[];
  collected: string[];
  patrolPositions: Coord[];
  actionsUsed: number;
  encounterCost: number;
  artifactPoints: number;
  exploredStatesCount: number;
  frontierSample: string[];
}

const SCENARIOS: ScenarioConfig[] = [
  {
    id: 'case7',
    title: 'Case 7 · Enemy (Penalty 6) vs Longer Clear Detour',
    subtitle: 'Proves weighted Dijkstra chooses a 9-step safe corridor (cost 9) over fighting a 1-tile blocker (cost 10).',
    rows: 5,
    cols: 6,
    walls: [
      { r: 1, c: 0 },
      { r: 1, c: 2 },
      { r: 1, c: 3 },
      { r: 1, c: 4 },
      { r: 1, c: 5 },
      { r: 3, c: 1 },
      { r: 3, c: 2 },
      { r: 3, c: 3 },
      { r: 3, c: 4 },
    ],
    start: { r: 2, c: 1 },
    exit: { r: 0, c: 2 },
    staticEnemies: [{ id: 'ENM-1', pos: { r: 1, c: 1 }, penalty: 6 }],
    patrols: [],
    artifacts: [],
    maxTurns: 25,
  },
  {
    id: 'patrol',
    title: 'Patrol Timing · Modulo Clock & Safe WAIT',
    subtitle: 'State key (pos, turn, defeated) allows WAITing at (1, 1) while patrol clears the choke point.',
    rows: 3,
    cols: 6,
    walls: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 0, c: 3 },
      { r: 0, c: 4 },
      { r: 0, c: 5 },
      { r: 2, c: 0 },
      { r: 2, c: 1 },
      { r: 2, c: 3 },
      { r: 2, c: 4 },
      { r: 2, c: 5 },
    ],
    start: { r: 1, c: 0 },
    exit: { r: 1, c: 5 },
    staticEnemies: [],
    patrols: [
      {
        id: 'PAT-1',
        positions: [
          { r: 0, c: 2 },
          { r: 1, c: 2 },
          { r: 2, c: 2 },
          { r: 1, c: 2 },
        ],
        initialPhase: 0,
      },
    ],
    artifacts: [],
    maxTurns: 20,
  },
  {
    id: 'artifact',
    title: 'Case 3/4 · Opportunistic COLLECT + ENGAGE Trade-off',
    subtitle: 'Collects artifact on the path safely (+20 pts), clears low-penalty blocker (+2), and finishes with EXIT.',
    rows: 4,
    cols: 5,
    walls: [
      { r: 0, c: 3 },
      { r: 1, c: 1 },
      { r: 2, c: 1 },
      { r: 2, c: 3 },
    ],
    start: { r: 0, c: 0 },
    exit: { r: 3, c: 4 },
    staticEnemies: [{ id: 'ENM-1', pos: { r: 1, c: 2 }, penalty: 2 }],
    patrols: [],
    artifacts: [{ id: 'ART-1', pos: { r: 0, c: 2 }, value: 20 }],
    maxTurns: 20,
  },
];

const posEq = (a: Coord, b: Coord) => a.r === b.r && a.c === b.c;
const posKey = (p: Coord) => `${p.r},${p.c}`;

function patrolAtTurn(p: PatrolSpec, turn: number): Coord {
  const phase = (p.initialPhase + turn) % p.positions.length;
  return p.positions[phase];
}

function runControllerSimulation(scenario: ScenarioConfig): TraceFrame[] {
  const wallSet = new Set(scenario.walls.map(posKey));
  const isTraversable = (p: Coord) =>
    p.r >= 0 && p.r < scenario.rows && p.c >= 0 && p.c < scenario.cols && !wallSet.has(posKey(p));

  const patrolCellsAt = (t: number) => scenario.patrols.map((p) => patrolAtTurn(p, t));

  function planFromState(
    startPos: Coord,
    startTurn: number,
    defeatedInit: string[]
  ): {
    steps: { action: string; detail: string; nextPos: Coord; newDefeated: string[]; penaltyAdded: number }[];
    exploredCount: number;
    frontierSample: string[];
  } | null {
    interface NodeEntry {
      cost: number;
      pos: Coord;
      turn: number;
      defeated: string[];
      key: string;
    }

    const makeKey = (pos: Coord, t: number, def: string[]) =>
      `${pos.r},${pos.c}@t${t}|${[...def].sort().join(',')}`;

    const startKey = makeKey(startPos, startTurn, defeatedInit);
    const dist = new Map<string, number>([[startKey, 0]]);
    const previous = new Map<
      string,
      { prevKey: string; action: string; detail: string; nextPos: Coord; newDefeated: string[]; penaltyAdded: number }
    >();
    const queue: NodeEntry[] = [
      { cost: 0, pos: startPos, turn: startTurn, defeated: defeatedInit, key: startKey },
    ];
    let goalKey: string | null = null;
    let exploredCount = 0;

    const moves: [number, number, string][] = [
      [0, 1, 'MOVE_EAST'],
      [0, -1, 'MOVE_WEST'],
      [1, 0, 'MOVE_SOUTH'],
      [-1, 0, 'MOVE_NORTH'],
    ];

    while (queue.length > 0) {
      queue.sort((a, b) => a.cost - b.cost || a.turn - b.turn);
      const current = queue.shift()!;
      const bestKnown = dist.get(current.key);
      if (bestKnown === undefined || current.cost > bestKnown) continue;
      exploredCount++;

      if (posEq(current.pos, scenario.exit)) {
        goalKey = current.key;
        break;
      }
      if (current.turn + 1 >= scenario.maxTurns) continue;

      const patrolNow = patrolCellsAt(current.turn);
      const patrolNext = patrolCellsAt(current.turn + 1);
      const blockedByPatrol = (p: Coord) =>
        patrolNow.some((q) => posEq(p, q)) || patrolNext.some((q) => posEq(p, q));

      for (const [dr, dc, actionName] of moves) {
        const step = { r: current.pos.r + dr, c: current.pos.c + dc };
        if (!isTraversable(step)) continue;
        if (blockedByPatrol(step)) continue;
        if (
          scenario.staticEnemies.some(
            (e) => !current.defeated.includes(e.id) && posEq(e.pos, step)
          )
        ) {
          continue;
        }
        const nKey = makeKey(step, current.turn + 1, current.defeated);
        const nCost = current.cost + 1;
        if (nCost < (dist.get(nKey) ?? Infinity)) {
          dist.set(nKey, nCost);
          previous.set(nKey, {
            prevKey: current.key,
            action: actionName,
            detail: `${actionName} to (${step.r}, ${step.c}) [+1 cost]`,
            nextPos: step,
            newDefeated: current.defeated,
            penaltyAdded: 0,
          });
          queue.push({
            cost: nCost,
            pos: step,
            turn: current.turn + 1,
            defeated: current.defeated,
            key: nKey,
          });
        }
      }

      if (!blockedByPatrol(current.pos)) {
        for (const enemy of scenario.staticEnemies) {
          if (
            !current.defeated.includes(enemy.id) &&
            Math.abs(enemy.pos.r - current.pos.r) + Math.abs(enemy.pos.c - current.pos.c) === 1
          ) {
            const nextDef = [...current.defeated, enemy.id].sort();
            const nKey = makeKey(current.pos, current.turn + 1, nextDef);
            const nCost = current.cost + 1 + enemy.penalty;
            if (nCost < (dist.get(nKey) ?? Infinity)) {
              dist.set(nKey, nCost);
              previous.set(nKey, {
                prevKey: current.key,
                action: `ENGAGE(${enemy.id})`,
                detail: `ENGAGE ${enemy.id} [+1 action + ${enemy.penalty} penalty]`,
                nextPos: current.pos,
                newDefeated: nextDef,
                penaltyAdded: enemy.penalty,
              });
              queue.push({
                cost: nCost,
                pos: current.pos,
                turn: current.turn + 1,
                defeated: nextDef,
                key: nKey,
              });
            }
          }
        }

        const waitKey = makeKey(current.pos, current.turn + 1, current.defeated);
        const waitCost = current.cost + 1;
        if (waitCost < (dist.get(waitKey) ?? Infinity)) {
          dist.set(waitKey, waitCost);
          previous.set(waitKey, {
            prevKey: current.key,
            action: 'WAIT',
            detail: `WAIT at (${current.pos.r}, ${current.pos.c}) while patrol shifts [+1 cost]`,
            nextPos: current.pos,
            newDefeated: current.defeated,
            penaltyAdded: 0,
          });
          queue.push({
            cost: waitCost,
            pos: current.pos,
            turn: current.turn + 1,
            defeated: current.defeated,
            key: waitKey,
          });
        }
      }
    }

    if (!goalKey) return null;
    const steps: { action: string; detail: string; nextPos: Coord; newDefeated: string[]; penaltyAdded: number }[] = [];
    let cur = goalKey;
    while (cur !== startKey) {
      const edge = previous.get(cur)!;
      steps.push(edge);
      cur = edge.prevKey;
    }
    steps.reverse();
    const frontierSample = queue
      .slice(0, 4)
      .map((q) => `(cost=${q.cost}, (${q.pos.r},${q.pos.c}), t=${q.turn})`);
    return { steps, exploredCount, frontierSample };
  }

  // Step through choose_action turn by turn
  const frames: TraceFrame[] = [];
  let pos = { ...scenario.start };
  let turn = 0;
  let defeated: string[] = [];
  let collected: string[] = [];
  let actionsUsed = 0;
  let encounterCost = 0;
  let artifactPoints = 0;

  const initialPlan = planFromState(pos, turn, defeated);
  frames.push({
    turn: 0,
    agent: { ...pos },
    actionLabel: 'START',
    actionDetail: `Initialized at (${pos.r}, ${pos.c}). Dijkstra evaluated ${initialPlan?.exploredCount ?? 0} state nodes.`,
    defeated: [...defeated],
    collected: [...collected],
    patrolPositions: patrolCellsAt(0),
    actionsUsed: 0,
    encounterCost: 0,
    artifactPoints: 0,
    exploredStatesCount: initialPlan?.exploredCount ?? 0,
    frontierSample: initialPlan?.frontierSample ?? [],
  });

  for (let tick = 0; tick < scenario.maxTurns; tick++) {
    if (posEq(pos, scenario.exit)) {
      actionsUsed += 1;
      turn += 1;
      frames.push({
        turn,
        agent: { ...pos },
        actionLabel: 'EXIT',
        actionDetail: `Standing on exit (${pos.r}, ${pos.c}) -> returned WorldAction(EXIT). Run complete!`,
        defeated: [...defeated],
        collected: [...collected],
        patrolPositions: patrolCellsAt(turn - 1), // EXIT completes before next patrol tick
        actionsUsed,
        encounterCost,
        artifactPoints,
        exploredStatesCount: 1,
        frontierSample: ['Goal reached — no planning needed'],
      });
      break;
    }

    // Opportunistic artifact check (exact mirror of choose_action lines 121-125)
    const artHere = scenario.artifacts.find(
      (a) =>
        !collected.includes(a.id) &&
        posEq(a.pos, pos) &&
        !patrolCellsAt(turn + 1).some((p) => posEq(p, pos))
    );

    if (artHere) {
      collected = [...collected, artHere.id];
      artifactPoints += artHere.value;
      actionsUsed += 1;
      turn += 1;
      frames.push({
        turn,
        agent: { ...pos },
        actionLabel: `COLLECT(${artHere.id})`,
        actionDetail: `Standing safely on ${artHere.id} -> opportunistic COLLECT (+${artHere.value} pts, +1 action).`,
        defeated: [...defeated],
        collected: [...collected],
        patrolPositions: patrolCellsAt(turn),
        actionsUsed,
        encounterCost,
        artifactPoints,
        exploredStatesCount: 0,
        frontierSample: ['Immediate choose_action priority 2 (before _plan)'],
      });
      continue;
    }

    const plan = planFromState(pos, turn, defeated);
    if (!plan || plan.steps.length === 0) break;
    const next = plan.steps[0];
    pos = { ...next.nextPos };
    defeated = [...next.newDefeated];
    actionsUsed += 1;
    encounterCost += next.penaltyAdded;
    turn += 1;

    frames.push({
      turn,
      agent: { ...pos },
      actionLabel: next.action,
      actionDetail: next.detail,
      defeated: [...defeated],
      collected: [...collected],
      patrolPositions: patrolCellsAt(turn),
      actionsUsed,
      encounterCost,
      artifactPoints,
      exploredStatesCount: plan.exploredCount,
      frontierSample: plan.frontierSample,
    });
  }

  return frames;
}

export const DijkstraPatrolSimulator: React.FC = () => {
  const [scenarioId, setScenarioId] = useState<string>('case7');
  const [frameIdx, setFrameIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);

  const scenario = useMemo(
    () => SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0],
    [scenarioId]
  );

  const frames = useMemo(() => runControllerSimulation(scenario), [scenario]);
  const safeIdx = Math.min(frameIdx, frames.length - 1);
  const frame = frames[safeIdx];

  useEffect(() => {
    if (!playing) return;
    if (safeIdx >= frames.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setFrameIdx((prev) => Math.min(frames.length - 1, prev + 1));
    }, 680);
    return () => window.clearTimeout(timer);
  }, [playing, safeIdx, frames.length]);

  const handleSelectScenario = (id: string) => {
    setPlaying(false);
    setScenarioId(id);
    setFrameIdx(0);
  };

  return (
    <div className="gb-card rounded-lg p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[var(--gb-bg2)] pb-4">
        <div className="flex items-center gap-2.5">
          <DijkstraGraphIcon className="w-5 h-5 shrink-0" />
          <div>
            <h3 className="text-lg font-bold text-[var(--gb-fg0)]">
              Lab 2 · Dijkstra State-Space &amp; Patrol Timing Simulator
            </h3>
            <p className="text-xs text-[var(--gb-fg-muted)]">{scenario.subtitle}</p>
          </div>
        </div>
        <div className="text-xs font-mono text-[var(--gb-orange)] font-semibold">
          Turn {frame.turn} · Frame {safeIdx + 1}/{frames.length}
        </div>
      </div>

      {/* Scenario Selector */}
      <div className="flex flex-wrap gap-2">
        {SCENARIOS.map((sc) => {
          const active = sc.id === scenario.id;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => handleSelectScenario(sc.id)}
              className={`px-3 py-1.5 rounded text-xs font-mono cursor-pointer border transition-colors ${
                active
                  ? 'bg-[var(--gb-bg1)] border-[var(--gb-orange)] text-[var(--gb-orange)] font-semibold'
                  : 'bg-[var(--gb-bg0-h)] border-[var(--gb-bg2)] text-[var(--gb-fg-muted)] hover:text-[var(--gb-fg0)]'
              }`}
            >
              {sc.title}
            </button>
          );
        })}
      </div>

      {/* 2-Zone Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Grid Canvas */}
        <div className="lg:col-span-7 gb-card-hard rounded-lg p-4 sm:p-5 space-y-4">
          <div
            className="grid gap-2 mx-auto"
            style={{
              gridTemplateColumns: `repeat(${scenario.cols}, minmax(0, 1fr))`,
              maxWidth: `${scenario.cols * 68}px`,
            }}
          >
            {Array.from({ length: scenario.rows * scenario.cols }).map((_, i) => {
              const r = Math.floor(i / scenario.cols);
              const c = i % scenario.cols;
              const coord = { r, c };
              const isWall = scenario.walls.some((w) => posEq(w, coord));
              const isAgent = posEq(frame.agent, coord);
              const isExit = posEq(scenario.exit, coord);
              const isPatrol = frame.patrolPositions.some((p) => posEq(p, coord));
              const staticEnemy = scenario.staticEnemies.find(
                (e) => posEq(e.pos, coord) && !frame.defeated.includes(e.id)
              );
              const artifact = scenario.artifacts.find(
                (a) => posEq(a.pos, coord) && !frame.collected.includes(a.id)
              );

              let bg = 'var(--gb-bg0-s)';
              let border = 'var(--gb-bg2)';
              let color = 'var(--gb-fg-muted)';
              let badge = `${r},${c}`;

              if (isWall) {
                bg = 'var(--gb-bg2)';
                border = 'var(--gb-bg3)';
                color = 'var(--gb-gray)';
                badge = '#';
              } else if (isAgent) {
                bg = 'var(--gb-green)';
                border = 'var(--gb-fg0)';
                color = '#1d2021';
                badge = frame.actionLabel === 'EXIT' ? 'EXIT' : 'YOU';
              } else if (isPatrol) {
                bg = 'var(--gb-purple)';
                border = 'var(--gb-fg0)';
                color = '#1d2021';
                badge = 'PAT';
              } else if (staticEnemy) {
                bg = 'var(--gb-red)';
                border = 'var(--gb-fg0)';
                color = '#fbf1c7';
                badge = `-${staticEnemy.penalty}`;
              } else if (artifact) {
                bg = 'var(--gb-yellow)';
                border = 'var(--gb-fg0)';
                color = '#1d2021';
                badge = `+${artifact.value}`;
              } else if (isExit) {
                bg = 'var(--gb-aqua)';
                border = 'var(--gb-fg0)';
                color = '#1d2021';
                badge = 'END';
              }

              return (
                <div
                  key={`${r}-${c}`}
                  className="aspect-square rounded flex flex-col items-center justify-center font-mono text-xs font-bold border-2 transition-all"
                  style={{
                    backgroundColor: bg,
                    borderColor: border,
                    color,
                  }}
                >
                  <span>{badge}</span>
                  {!isWall && <span className="text-[9px] opacity-80">{r},{c}</span>}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-mono pt-2 border-t border-[var(--gb-bg2)] text-[var(--gb-fg-muted)]">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs inline-block bg-[var(--gb-green)]" /> Explorer
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs inline-block bg-[var(--gb-aqua)]" /> Exit
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs inline-block bg-[var(--gb-red)]" /> Static Enemy
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs inline-block bg-[var(--gb-purple)]" /> Moving Patrol
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs inline-block bg-[var(--gb-yellow)]" /> Artifact
            </span>
          </div>
        </div>

        {/* Right Controls & State Readout */}
        <div className="lg:col-span-5 space-y-4">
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
                disabled={safeIdx >= frames.length - 1}
                onClick={() => {
                  setPlaying(false);
                  setFrameIdx((i) => Math.min(frames.length - 1, i + 1));
                }}
                className="px-3 py-2 rounded font-mono text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap bg-[var(--gb-bg1)] border border-[var(--gb-bg2)] text-[var(--gb-fg)] disabled:opacity-40"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Step</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setFrameIdx(0);
                }}
                className="px-3 py-2 rounded font-mono text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap bg-[var(--gb-bg1)] border border-[var(--gb-bg2)] text-[var(--gb-fg)]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            {/* Action & Metrics */}
            <div className="pt-2 border-t border-[var(--gb-bg2)] space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[var(--gb-fg-muted)]">CHOSEN ACTION</span>
                <span className="font-bold text-[var(--gb-yellow)]">{frame.actionLabel}</span>
              </div>
              <p className="text-sm text-[var(--gb-fg)] leading-relaxed">{frame.actionDetail}</p>
            </div>

            <div className="pt-3 border-t border-[var(--gb-bg2)] grid grid-cols-3 gap-2 text-xs font-mono">
              <div>
                <div className="text-[var(--gb-fg-muted)]">ACTIONS</div>
                <div className="text-base font-bold text-[var(--gb-fg0)]">{frame.actionsUsed}</div>
              </div>
              <div>
                <div className="text-[var(--gb-fg-muted)]">PENALTY</div>
                <div className="text-base font-bold text-[var(--gb-red)]">{frame.encounterCost}</div>
              </div>
              <div>
                <div className="text-[var(--gb-fg-muted)]">TOTAL COST</div>
                <div className="text-base font-bold text-[var(--gb-aqua)]">
                  {frame.actionsUsed + frame.encounterCost}
                </div>
              </div>
            </div>
          </div>

          <div className="gb-card-hard rounded-lg p-4 space-y-2.5 text-xs font-mono">
            <div className="flex items-center justify-between text-[var(--gb-fg-muted)]">
              <span>STATE KEY (pos, turn, defeated)</span>
              <span className="text-[var(--gb-blue)]">
                ({frame.agent.r},{frame.agent.c}), t={frame.turn},{' '}
                {frame.defeated.length ? `{${frame.defeated.join(',')}}` : '∅'}
              </span>
            </div>
            <div className="text-[var(--gb-fg-muted)] pt-1 border-t border-[var(--gb-bg2)]">
              HEAPQ FRONTIER PREVIEW ({frame.exploredStatesCount} states popped)
            </div>
            <div className="space-y-1 text-[11px] text-[var(--gb-fg)]">
              {frame.frontierSample.length === 0 ? (
                <div className="text-[var(--gb-fg-muted)]">Frontier empty</div>
              ) : (
                frame.frontierSample.map((entry, idx) => (
                  <div key={idx} className="truncate">
                    · {entry}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
