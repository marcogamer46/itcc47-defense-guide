import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bot,
  Clock,
  Coins,
  DoorOpen,
  Gamepad2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DijkstraGraphIcon,
  GameCoinSprite,
  GameEnemySprite,
  GameExitPortalSprite,
  GameExplorerSprite,
  GamePatrolSprite,
} from './GruvboxIcons';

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
  baselineCost: number;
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

type PlayMode = 'play' | 'ai';
type ManualStatus = 'PLAYING' | 'VICTORY' | 'CAUGHT' | 'OUT_OF_TURNS';

const posEq = (a: Coord, b: Coord) => a.r === b.r && a.c === b.c;
const posKey = (p: Coord) => `${p.r},${p.c}`;
const isAdj = (a: Coord, b: Coord) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;

function patrolAtTurn(p: PatrolSpec, turn: number): Coord {
  const phase = (p.initialPhase + turn) % p.positions.length;
  return p.positions[phase];
}

function playTone(
  enabled: boolean,
  freq: number,
  durationMs: number,
  type: OscillatorType = 'square',
  freqEnd?: number
) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, ctx.currentTime + durationMs / 1000);
    }
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
    window.setTimeout(() => ctx.close().catch(() => {}), durationMs + 50);
  } catch {
    // ignore audio blocks
  }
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
            detail: `${actionName} to (${step.r}, ${step.c}) [+1 action]`,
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
            detail: `WAIT at (${current.pos.r}, ${current.pos.c}) while patrol moves [+1 action]`,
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
    actionDetail: `Spawned at (${pos.r}, ${pos.c}). Dijkstra evaluated ${initialPlan?.exploredCount ?? 0} state nodes.`,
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
        actionDetail: `Standing on Exit Portal (${pos.r}, ${pos.c}) -> returned WorldAction(EXIT). Escaped!`,
        defeated: [...defeated],
        collected: [...collected],
        patrolPositions: patrolCellsAt(turn - 1),
        actionsUsed,
        encounterCost,
        artifactPoints,
        exploredStatesCount: 1,
        frontierSample: ['Goal reached — EXIT action committed'],
      });
      break;
    }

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
        actionDetail: `Picked up ${artHere.id} gold coin (+${artHere.value} pts, +1 action)!`,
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
  const [enemyPenalty, setEnemyPenalty] = useState<number>(6);
  const [playMode, setPlayMode] = useState<PlayMode>('play');
  const [soundOn, setSoundOn] = useState<boolean>(true);

  // Auto-AI Playback State
  const [frameIdx, setFrameIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);

  // Quick Enemy Slider Lab
  const [sliderPenalty, setSliderPenalty] = useState<number>(6);
  const sliderDirectCost = 6 + sliderPenalty;
  const sliderDetourCost = 7;
  const sliderDetourWins = sliderPenalty > 1;
  const sliderPath = sliderDetourWins ? [5, 0, 1, 2, 3, 4, 9] : [5, 6, 7, 8, 9];

  const scenarios: ScenarioConfig[] = useMemo(
    () => [
      {
        id: 'case7',
        title: `Arena 1 · Coin & Enemy (Pen ${enemyPenalty})`,
        subtitle:
          'Play manually to grab the +20 Coin that Dijkstra AI skips — or toggle Auto AI and slide Enemy Penalty (0–8).',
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
        ],
        start: { r: 2, c: 1 },
        exit: { r: 0, c: 2 },
        staticEnemies: [{ id: 'ENM-1', pos: { r: 1, c: 1 }, penalty: enemyPenalty }],
        patrols: [],
        artifacts: [
          { id: 'COIN-1', pos: { r: 2, c: 5 }, value: 20 },
          { id: 'COIN-2', pos: { r: 0, c: 1 }, value: 15 },
        ],
        baselineCost: 9,
        maxTurns: 25,
      },
      {
        id: 'patrol',
        title: 'Arena 2 · Patrol Knight & Vault',
        subtitle:
          'A moving Patrol Knight guards the bridge! Time your step or WAIT, grab the +25 Coin, and defeat ENM-1.',
        rows: 4,
        cols: 6,
        walls: [
          { r: 0, c: 0 },
          { r: 0, c: 1 },
          { r: 0, c: 3 },
          { r: 0, c: 4 },
          { r: 2, c: 0 },
          { r: 2, c: 1 },
          { r: 2, c: 3 },
          { r: 3, c: 0 },
          { r: 3, c: 1 },
        ],
        start: { r: 1, c: 0 },
        exit: { r: 1, c: 5 },
        staticEnemies: [{ id: 'ENM-1', pos: { r: 1, c: 4 }, penalty: 2 }],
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
        artifacts: [
          { id: 'COIN-1', pos: { r: 1, c: 3 }, value: 15 },
          { id: 'COIN-2', pos: { r: 3, c: 5 }, value: 25 },
        ],
        baselineCost: 9,
        maxTurns: 24,
      },
      {
        id: 'gauntlet',
        title: 'Arena 3 · Dual-Enemy Gauntlet',
        subtitle:
          'Choose between a +5 penalty brute, a +2 scout, and patrolling danger while hunting 2 coins (+15 & +20).',
        rows: 4,
        cols: 5,
        walls: [
          { r: 0, c: 3 },
          { r: 2, c: 1 },
          { r: 2, c: 3 },
        ],
        start: { r: 0, c: 0 },
        exit: { r: 3, c: 4 },
        staticEnemies: [
          { id: 'ENM-1', pos: { r: 1, c: 2 }, penalty: 2 },
          { id: 'ENM-2', pos: { r: 2, c: 4 }, penalty: 5 },
        ],
        patrols: [
          {
            id: 'PAT-1',
            positions: [
              { r: 3, c: 1 },
              { r: 3, c: 2 },
              { r: 3, c: 3 },
              { r: 3, c: 2 },
            ],
            initialPhase: 0,
          },
        ],
        artifacts: [
          { id: 'COIN-1', pos: { r: 0, c: 2 }, value: 20 },
          { id: 'COIN-2', pos: { r: 3, c: 0 }, value: 15 },
        ],
        baselineCost: 10,
        maxTurns: 24,
      },
    ],
    [enemyPenalty]
  );

  const scenario = useMemo(
    () => scenarios.find((s) => s.id === scenarioId) ?? scenarios[0],
    [scenarios, scenarioId]
  );

  // Manual Game State
  const [mTurn, setMTurn] = useState<number>(0);
  const [mPos, setMPos] = useState<Coord>(scenario.start);
  const [mDefeated, setMDefeated] = useState<string[]>([]);
  const [mCollected, setMCollected] = useState<string[]>([]);
  const [mActions, setMActions] = useState<number>(0);
  const [mPenalty, setMPenalty] = useState<number>(0);
  const [mCoins, setMCoins] = useState<number>(0);
  const [mStatus, setMStatus] = useState<ManualStatus>('PLAYING');
  const [mEventBanner, setMEventBanner] = useState<string>('Ready! Move with WASD / Arrow Keys or click adjacent tiles.');
  const [mFloatingBadge, setMFloatingBadge] = useState<{ text: string; color: string; id: number } | null>(null);
  const arenaRef = useRef<HTMLDivElement>(null);

  const resetManualGame = useCallback(
    (sc: ScenarioConfig = scenario) => {
      setMTurn(0);
      setMPos({ ...sc.start });
      setMDefeated([]);
      setMCollected([]);
      setMActions(0);
      setMPenalty(0);
      setMCoins(0);
      setMStatus('PLAYING');
      setMEventBanner('Spawned! Grab coins, fight or detour enemies, and step on EXIT.');
      setMFloatingBadge(null);
    },
    [scenario]
  );

  useEffect(() => {
    resetManualGame(scenario);
    setPlaying(false);
    setFrameIdx(0);
  }, [scenario, resetManualGame]);

  const showFloating = (text: string, color: string) => {
    setMFloatingBadge({ text, color, id: Date.now() });
  };

  const commitTurnEnd = useCallback(
    (
      nextPos: Coord,
      nextTurn: number,
      nextActions: number,
      nextPenalty: number,
      nextDefeated: string[],
      nextCollected: string[],
      nextCoins: number,
      actionMessage: string,
      didExit = false
    ) => {
      setMPos(nextPos);
      setMTurn(nextTurn);
      setMActions(nextActions);
      setMPenalty(nextPenalty);
      setMDefeated(nextDefeated);
      setMCollected(nextCollected);
      setMCoins(nextCoins);

      if (didExit) {
        setMStatus('VICTORY');
        setMEventBanner(actionMessage);
        playTone(soundOn, 523, 180, 'triangle', 784);
        return;
      }

      const patrolNow = scenario.patrols.map((p) => patrolAtTurn(p, nextTurn));
      if (patrolNow.some((p) => posEq(p, nextPos))) {
        setMStatus('CAUGHT');
        setMEventBanner(`Patrol Knight intercepted you at (${nextPos.r}, ${nextPos.c}) on turn ${nextTurn}!`);
        showFloating('CAUGHT BY PATROL!', 'var(--gb-red)');
        playTone(soundOn, 220, 260, 'sawtooth', 110);
        return;
      }

      if (nextTurn >= scenario.maxTurns) {
        setMStatus('OUT_OF_TURNS');
        setMEventBanner(`Reached max_turns (${scenario.maxTurns}) before escaping!`);
        playTone(soundOn, 200, 200, 'sawtooth', 140);
        return;
      }

      setMEventBanner(actionMessage);
    },
    [scenario.patrols, scenario.maxTurns, soundOn]
  );

  const wallSet = useMemo(() => new Set(scenario.walls.map(posKey)), [scenario.walls]);
  const isFloor = useCallback(
    (p: Coord) =>
      p.r >= 0 && p.r < scenario.rows && p.c >= 0 && p.c < scenario.cols && !wallSet.has(posKey(p)),
    [scenario.rows, scenario.cols, wallSet]
  );

  const handleManualMove = useCallback(
    (dr: number, dc: number, label: string) => {
      if (playMode !== 'play' || mStatus !== 'PLAYING') return;
      const target = { r: mPos.r + dr, c: mPos.c + dc };
      if (!isFloor(target)) {
        setMEventBanner('Blocked by stone wall (#). Choose an open floor tile.');
        playTone(soundOn, 150, 80, 'sine');
        return;
      }

      const blockingEnemy = scenario.staticEnemies.find(
        (e) => posEq(e.pos, target) && !mDefeated.includes(e.id)
      );
      if (blockingEnemy) {
        // Engaging adjacent enemy directly if user walks into or clicks them!
        const newDef = [...mDefeated, blockingEnemy.id];
        const newActions = mActions + 1;
        const newPenalty = mPenalty + blockingEnemy.penalty;
        showFloating(`ENGAGE -${blockingEnemy.penalty} PENALTY`, 'var(--gb-red)');
        playTone(soundOn, 310, 140, 'square', 180);
        commitTurnEnd(
          mPos,
          mTurn + 1,
          newActions,
          newPenalty,
          newDef,
          mCollected,
          mCoins,
          `ENGAGED ${blockingEnemy.id}! Tile (${target.r},${target.c}) is now cleared (+1 action + ${blockingEnemy.penalty} penalty).`
        );
        return;
      }

      const patrolBeforeMove = scenario.patrols.map((p) => patrolAtTurn(p, mTurn));
      if (patrolBeforeMove.some((p) => posEq(p, target))) {
        setMStatus('CAUGHT');
        setMPos(target);
        setMTurn(mTurn + 1);
        setMActions(mActions + 1);
        setMEventBanner(`Stepped directly onto a Patrol Knight at (${target.r},${target.c})!`);
        showFloating('PATROL COLLISION!', 'var(--gb-red)');
        playTone(soundOn, 200, 260, 'sawtooth', 95);
        return;
      }

      playTone(soundOn, 420, 55, 'sine', 460);
      commitTurnEnd(
        target,
        mTurn + 1,
        mActions + 1,
        mPenalty,
        mDefeated,
        mCollected,
        mCoins,
        `${label} to (${target.r}, ${target.c}).`
      );
    },
    [
      playMode,
      mStatus,
      mPos,
      isFloor,
      scenario.staticEnemies,
      scenario.patrols,
      mDefeated,
      mActions,
      mPenalty,
      mTurn,
      mCollected,
      mCoins,
      soundOn,
      commitTurnEnd,
    ]
  );

  const coinUnderfoot = useMemo(
    () =>
      scenario.artifacts.find(
        (a) => posEq(a.pos, mPos) && !mCollected.includes(a.id)
      ) ?? null,
    [scenario.artifacts, mPos, mCollected]
  );

  const adjacentEnemy = useMemo(
    () =>
      scenario.staticEnemies.find(
        (e) => isAdj(e.pos, mPos) && !mDefeated.includes(e.id)
      ) ?? null,
    [scenario.staticEnemies, mPos, mDefeated]
  );

  const onExitTile = posEq(mPos, scenario.exit);

  const handleManualCollect = useCallback(() => {
    if (playMode !== 'play' || mStatus !== 'PLAYING' || !coinUnderfoot) return;
    const newCol = [...mCollected, coinUnderfoot.id];
    const newCoins = mCoins + coinUnderfoot.value;
    showFloating(`+${coinUnderfoot.value} COIN PTS!`, 'var(--gb-yellow)');
    playTone(soundOn, 587, 150, 'triangle', 880);
    commitTurnEnd(
      mPos,
      mTurn + 1,
      mActions + 1,
      mPenalty,
      mDefeated,
      newCol,
      newCoins,
      `COLLECT(${coinUnderfoot.id})! Earned +${coinUnderfoot.value} artifact points.`
    );
  }, [
    playMode,
    mStatus,
    coinUnderfoot,
    mCollected,
    mCoins,
    mPos,
    mTurn,
    mActions,
    mPenalty,
    mDefeated,
    soundOn,
    commitTurnEnd,
  ]);

  const handleManualEngage = useCallback(() => {
    if (playMode !== 'play' || mStatus !== 'PLAYING' || !adjacentEnemy) return;
    const newDef = [...mDefeated, adjacentEnemy.id];
    showFloating(`ENGAGE -${adjacentEnemy.penalty} PENALTY`, 'var(--gb-red)');
    playTone(soundOn, 300, 150, 'square', 170);
    commitTurnEnd(
      mPos,
      mTurn + 1,
      mActions + 1,
      mPenalty + adjacentEnemy.penalty,
      newDef,
      mCollected,
      mCoins,
      `ENGAGE(${adjacentEnemy.id}) defeated enemy! (+1 action + ${adjacentEnemy.penalty} penalty).`
    );
  }, [
    playMode,
    mStatus,
    adjacentEnemy,
    mDefeated,
    mPos,
    mTurn,
    mActions,
    mPenalty,
    mCollected,
    mCoins,
    soundOn,
    commitTurnEnd,
  ]);

  const handleManualWait = useCallback(() => {
    if (playMode !== 'play' || mStatus !== 'PLAYING') return;
    playTone(soundOn, 280, 60, 'sine');
    commitTurnEnd(
      mPos,
      mTurn + 1,
      mActions + 1,
      mPenalty,
      mDefeated,
      mCollected,
      mCoins,
      `WAIT at (${mPos.r}, ${mPos.c}) for 1 turn so Patrols shift.`
    );
  }, [playMode, mStatus, mPos, mTurn, mActions, mPenalty, mDefeated, mCollected, mCoins, soundOn, commitTurnEnd]);

  const handleManualExit = useCallback(() => {
    if (playMode !== 'play' || mStatus !== 'PLAYING' || !onExitTile) return;
    showFloating('ESCAPED!', 'var(--gb-aqua)');
    commitTurnEnd(
      mPos,
      mTurn + 1,
      mActions + 1,
      mPenalty,
      mDefeated,
      mCollected,
      mCoins,
      `WorldAction(EXIT) accepted! Escaped with ${mCoins} coin points.`,
      true
    );
  }, [playMode, mStatus, onExitTile, mPos, mTurn, mActions, mPenalty, mDefeated, mCollected, mCoins, commitTurnEnd]);

  // Keyboard bindings when Arena is focused or active
  const handleArenaKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (playMode !== 'play') return;
    const key = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      e.preventDefault();
    }
    if (key === 'w' || key === 'arrowup') handleManualMove(-1, 0, 'MOVE_NORTH');
    else if (key === 's' || key === 'arrowdown') handleManualMove(1, 0, 'MOVE_SOUTH');
    else if (key === 'a' || key === 'arrowleft') handleManualMove(0, -1, 'MOVE_WEST');
    else if (key === 'd' || key === 'arrowright') handleManualMove(0, 1, 'MOVE_EAST');
    else if (key === 'c') handleManualCollect();
    else if (key === 'e') handleManualEngage();
    else if (key === ' ') {
      if (onExitTile) handleManualExit();
      else if (coinUnderfoot) handleManualCollect();
      else handleManualWait();
    } else if (key === 'enter' && onExitTile) {
      handleManualExit();
    }
  };

  // Auto-AI Playback Data
  const frames = useMemo(() => runControllerSimulation(scenario), [scenario]);
  const safeIdx = Math.min(frameIdx, frames.length - 1);
  const frame = frames[safeIdx];

  useEffect(() => {
    if (playMode !== 'ai' || !playing) return;
    if (safeIdx >= frames.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setFrameIdx((prev) => Math.min(frames.length - 1, prev + 1));
    }, 640);
    return () => window.clearTimeout(timer);
  }, [playMode, playing, safeIdx, frames.length]);

  // Active Displayed View Values (Play Mode vs Auto AI Mode)
  const displayAgent = playMode === 'play' ? mPos : frame.agent;
  const displayTurn = playMode === 'play' ? mTurn : frame.turn;
  const displayDefeated = playMode === 'play' ? mDefeated : frame.defeated;
  const displayCollected = playMode === 'play' ? mCollected : frame.collected;
  const displayPatrols =
    playMode === 'play'
      ? scenario.patrols.map((p) => patrolAtTurn(p, mTurn))
      : frame.patrolPositions;
  const nextPatrols = scenario.patrols.map((p) => patrolAtTurn(p, displayTurn + 1));

  const displayActions = playMode === 'play' ? mActions : frame.actionsUsed;
  const displayPenalty = playMode === 'play' ? mPenalty : frame.encounterCost;
  const displayCoins = playMode === 'play' ? mCoins : frame.artifactPoints;
  const totalCost = displayActions + displayPenalty;
  const excessCost = Math.max(0, totalCost - scenario.baselineCost);
  const finalScore = displayCoins - 5 * excessCost;

  const handleSelectScenario = (id: string) => {
    setPlaying(false);
    setScenarioId(id);
    setFrameIdx(0);
  };

  return (
    <div className="space-y-6">
      {/* Main Interactive Game Arena + Auto AI Visualizer */}
      <div
        ref={arenaRef}
        tabIndex={0}
        onKeyDown={handleArenaKeyDown}
        className="gb-card rounded-lg p-5 sm:p-6 space-y-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gb-orange)]"
      >
        {/* Top Game Title & Mode Switch */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-[var(--gb-bg2)] pb-4">
          <div className="flex items-center gap-3">
            <DijkstraGraphIcon className="w-6 h-6 shrink-0" />
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-[var(--gb-fg0)]">
                Live Adventure Explorer Game Arena
              </h3>
              <p className="text-xs text-[var(--gb-fg-muted)]">{scenario.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Segmented Mode Switch */}
            <div className="flex items-center p-1 rounded-md bg-[var(--gb-bg0-h)] border border-[var(--gb-bg2)]">
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setPlayMode('play');
                }}
                className={`px-3 py-1.5 rounded text-xs font-mono font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  playMode === 'play'
                    ? 'bg-[var(--gb-green)] text-[#1d2021]'
                    : 'text-[var(--gb-fg-muted)] hover:text-[var(--gb-fg0)]'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>Play Yourself</span>
              </button>
              <button
                type="button"
                onClick={() => setPlayMode('ai')}
                className={`px-3 py-1.5 rounded text-xs font-mono font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  playMode === 'ai'
                    ? 'bg-[var(--gb-orange)] text-[#1d2021]'
                    : 'text-[var(--gb-fg-muted)] hover:text-[var(--gb-fg0)]'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Watch Dijkstra AI</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              aria-label="Toggle game sound effects"
              className="px-2.5 py-2 rounded-md bg-[var(--gb-bg0-h)] border border-[var(--gb-bg2)] text-[var(--gb-fg0)] hover:border-[var(--gb-yellow)] cursor-pointer flex items-center gap-1.5 text-xs font-mono"
            >
              {soundOn ? (
                <Volume2 className="w-3.5 h-3.5 text-[var(--gb-yellow)]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-[var(--gb-fg-muted)]" />
              )}
              <span className="hidden sm:inline">{soundOn ? 'SFX On' : 'Muted'}</span>
            </button>
          </div>
        </div>

        {/* Scenario Tabs + Live Enemy Penalty Slider */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {scenarios.map((sc) => {
              const active = sc.id === scenario.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => handleSelectScenario(sc.id)}
                  className={`px-3 py-1.5 rounded text-xs font-mono cursor-pointer border transition-colors whitespace-nowrap ${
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

          {scenarioId === 'case7' && (
            <div className="flex items-center gap-2 text-xs font-mono bg-[var(--gb-bg0-h)] border border-[var(--gb-bg2)] px-3 py-1.5 rounded">
              <Swords className="w-3.5 h-3.5 text-[var(--gb-red)] shrink-0" />
              <label htmlFor="live-arena-penalty" className="text-[var(--gb-fg-muted)]">
                ENM-1 Penalty:
              </label>
              <input
                id="live-arena-penalty"
                type="range"
                min={0}
                max={8}
                value={enemyPenalty}
                onChange={(e) => setEnemyPenalty(Number(e.target.value))}
                className="w-24 accent-[var(--gb-red)] cursor-pointer"
              />
              <span className="font-bold text-[var(--gb-red)] w-4">{enemyPenalty}</span>
            </div>
          )}
        </div>

        {/* Live Game HUD Bar (Coins, Actions, Enemy Penalty, Total Cost, Net Score) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs font-mono">
          <div className="gb-card-hard rounded p-3">
            <div className="text-[var(--gb-fg-muted)] flex items-center gap-1">
              <Coins className="w-3.5 h-3.5 text-[var(--gb-yellow)]" /> COIN POINTS
            </div>
            <div className="text-lg font-bold text-[var(--gb-yellow)] mt-0.5">+{displayCoins} pts</div>
          </div>
          <div className="gb-card-hard rounded p-3">
            <div className="text-[var(--gb-fg-muted)]">ACTIONS / TURN</div>
            <div className="text-lg font-bold text-[var(--gb-fg0)] mt-0.5">
              {displayActions} <span className="text-xs text-[var(--gb-fg-muted)]">/ {scenario.maxTurns}</span>
            </div>
          </div>
          <div className="gb-card-hard rounded p-3">
            <div className="text-[var(--gb-fg-muted)]">ENEMY PENALTY</div>
            <div className="text-lg font-bold text-[var(--gb-red)] mt-0.5">-{displayPenalty}</div>
          </div>
          <div className="gb-card-hard rounded p-3">
            <div className="text-[var(--gb-fg-muted)]">COST vs BASE ({scenario.baselineCost})</div>
            <div className="text-lg font-bold text-[var(--gb-aqua)] mt-0.5">{totalCost}</div>
          </div>
          <div className="gb-card-hard rounded p-3 col-span-2 sm:col-span-1">
            <div className="text-[var(--gb-fg-muted)]">FINAL SCORE</div>
            <div
              className="text-lg font-bold mt-0.5"
              style={{ color: finalScore >= 0 ? 'var(--gb-green)' : 'var(--gb-red)' }}
            >
              {finalScore} pts
            </div>
          </div>
        </div>

        {/* 2-Zone Sandbox: Game Board Left + Live Controls Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Game Board */}
          <div className="lg:col-span-7 gb-card-hard rounded-lg p-4 sm:p-5 space-y-4 relative">
            {/* Floating Popup Feedback */}
            {playMode === 'play' && mFloatingBadge && (
              <motion.div
                key={mFloatingBadge.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center font-mono text-xs font-bold py-1.5 px-3 rounded bg-[var(--gb-bg1)] border border-[var(--gb-bg2)]"
                style={{ color: mFloatingBadge.color }}
              >
                {mFloatingBadge.text}
              </motion.div>
            )}

            <div
              className="grid gap-2 mx-auto select-none"
              style={{
                gridTemplateColumns: `repeat(${scenario.cols}, minmax(0, 1fr))`,
                maxWidth: `${scenario.cols * 76}px`,
              }}
            >
              {Array.from({ length: scenario.rows * scenario.cols }).map((_, i) => {
                const r = Math.floor(i / scenario.cols);
                const c = i % scenario.cols;
                const coord = { r, c };
                const isWall = scenario.walls.some((w) => posEq(w, coord));
                const isAgent = posEq(displayAgent, coord);
                const isExit = posEq(scenario.exit, coord);
                const isPatrolNow = displayPatrols.some((p) => posEq(p, coord));
                const isPatrolNext = nextPatrols.some((p) => posEq(p, coord));

                const aliveEnemy = scenario.staticEnemies.find(
                  (e) => posEq(e.pos, coord) && !displayDefeated.includes(e.id)
                );
                const defeatedEnemy = scenario.staticEnemies.find(
                  (e) => posEq(e.pos, coord) && displayDefeated.includes(e.id)
                );
                const activeCoin = scenario.artifacts.find(
                  (a) => posEq(a.pos, coord) && !displayCollected.includes(a.id)
                );

                const clickableAdj =
                  playMode === 'play' && mStatus === 'PLAYING' && !isWall && isAdj(mPos, coord);

                const handleCellClick = () => {
                  if (!clickableAdj) return;
                  const dr = r - mPos.r;
                  const dc = c - mPos.c;
                  const dir =
                    dr === -1
                      ? 'MOVE_NORTH'
                      : dr === 1
                      ? 'MOVE_SOUTH'
                      : dc === -1
                      ? 'MOVE_WEST'
                      : 'MOVE_EAST';
                  handleManualMove(dr, dc, dir);
                };

                let cellBg = 'var(--gb-bg0-s)';
                let borderColor = 'var(--gb-bg2)';

                if (isWall) {
                  cellBg = 'var(--gb-bg2)';
                  borderColor = 'var(--gb-bg3)';
                } else if (isAgent) {
                  cellBg = 'rgba(121, 116, 14, 0.22)';
                  borderColor = 'var(--gb-green)';
                } else if (isPatrolNow) {
                  cellBg = 'rgba(143, 63, 113, 0.24)';
                  borderColor = 'var(--gb-purple)';
                } else if (aliveEnemy) {
                  cellBg = 'rgba(204, 36, 29, 0.22)';
                  borderColor = 'var(--gb-red)';
                } else if (isExit) {
                  cellBg = 'rgba(66, 123, 88, 0.22)';
                  borderColor = 'var(--gb-aqua)';
                } else if (clickableAdj) {
                  borderColor = 'var(--gb-orange)';
                }

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    disabled={!clickableAdj}
                    onClick={handleCellClick}
                    title={
                      aliveEnemy
                        ? `Enemy ${aliveEnemy.id} (-${aliveEnemy.penalty} penalty)`
                        : activeCoin
                        ? `Gold Coin +${activeCoin.value} pts`
                        : isExit
                        ? 'Dungeon Exit Portal'
                        : `Tile (${r},${c})`
                    }
                    className={`aspect-square rounded-md border-2 relative flex flex-col items-center justify-center transition-transform ${
                      clickableAdj ? 'cursor-pointer hover:scale-[1.04]' : 'cursor-default'
                    }`}
                    style={{
                      backgroundColor: cellBg,
                      borderColor,
                    }}
                  >
                    {/* Wall Texture */}
                    {isWall && (
                      <span className="font-mono text-sm font-bold text-[var(--gb-gray)]">#</span>
                    )}

                    {/* Underlying Exit / Coin / Defeated Marker when Explorer is elsewhere or sharing tile */}
                    {!isWall && isExit && !isAgent && <GameExitPortalSprite className="w-8 h-8" />}

                    {!isWall && activeCoin && !isAgent && !aliveEnemy && !isPatrolNow && (
                      <div className="flex flex-col items-center">
                        <GameCoinSprite className="w-7 h-7" />
                        <span className="font-mono text-[9px] font-bold text-[var(--gb-yellow)] leading-none">
                          +{activeCoin.value}
                        </span>
                      </div>
                    )}

                    {!isWall && aliveEnemy && !isAgent && (
                      <div className="flex flex-col items-center">
                        <GameEnemySprite className="w-7 h-7 sm:w-8 sm:h-8" />
                        <span className="font-mono text-[9px] font-bold text-[var(--gb-red)] leading-none">
                          -{aliveEnemy.penalty}
                        </span>
                      </div>
                    )}

                    {!isWall && isPatrolNow && !isAgent && (
                      <div className="flex flex-col items-center">
                        <GamePatrolSprite className="w-7 h-7 sm:w-8 sm:h-8" />
                        <span className="font-mono text-[9px] font-bold text-[var(--gb-purple)] leading-none">
                          PATROL
                        </span>
                      </div>
                    )}

                    {/* Explorer Character Sprite (Rendered on top if standing on coin/exit) */}
                    {isAgent && (
                      <motion.div
                        layoutId="explorer-sprite"
                        transition={{ duration: 0.16 }}
                        className="flex flex-col items-center"
                      >
                        <GameExplorerSprite className="w-8 h-8 sm:w-9 sm:h-9" />
                        <span className="font-mono text-[9px] font-bold text-[var(--gb-green)] leading-none">
                          {activeCoin ? `COIN +${activeCoin.value}` : isExit ? 'ON EXIT' : 'YOU'}
                        </span>
                      </motion.div>
                    )}

                    {/* Subtle indicator showing defeated enemy corpse or patrol next step warning */}
                    {!isWall && defeatedEnemy && !isAgent && !activeCoin && !isExit && (
                      <span className="font-mono text-[9px] text-[var(--gb-fg-muted)] line-through">
                        KO
                      </span>
                    )}

                    {!isWall && isPatrolNext && !isPatrolNow && (
                      <span
                        className="absolute top-0.5 right-1 font-mono text-[8px] font-bold text-[var(--gb-purple)]"
                        title="Patrol moves here on turn + 1"
                      >
                        t+1
                      </span>
                    )}

                    {!isWall && (
                      <span className="absolute bottom-0.5 left-1 font-mono text-[8px] opacity-60 text-[var(--gb-fg-muted)]">
                        {r},{c}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Visual Sprite Legend */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-mono pt-3 border-t border-[var(--gb-bg2)] text-[var(--gb-fg-muted)]">
              <span className="flex items-center gap-1.5">
                <GameExplorerSprite className="w-4 h-4" /> Explorer
              </span>
              <span className="flex items-center gap-1.5">
                <GameEnemySprite className="w-4 h-4" /> Static Enemy (ENGAGE)
              </span>
              <span className="flex items-center gap-1.5">
                <GamePatrolSprite className="w-4 h-4" /> Moving Patrol (t &amp; t+1)
              </span>
              <span className="flex items-center gap-1.5">
                <GameCoinSprite className="w-4 h-4" /> Coin Points
              </span>
              <span className="flex items-center gap-1.5">
                <GameExitPortalSprite className="w-4 h-4" /> Exit Portal
              </span>
            </div>
          </div>

          {/* Right Controls & Live Feedback Deck */}
          <div className="lg:col-span-5 space-y-4">
            {playMode === 'play' ? (
              <div className="gb-card-hard rounded-lg p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--gb-bg2)] pb-3">
                  <div>
                    <div className="text-xs font-mono text-[var(--gb-green)] font-bold">
                      PLAYABLE DUNGEON MODE
                    </div>
                    <div className="text-xs text-[var(--gb-fg-muted)]">
                      Click glowing adjacent tiles or use WASD / Arrow Keys
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => resetManualGame(scenario)}
                    className="px-3 py-1.5 rounded font-mono text-xs font-semibold bg-[var(--gb-bg1)] border border-[var(--gb-bg2)] text-[var(--gb-fg0)] hover:border-[var(--gb-orange)] cursor-pointer flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{mStatus === 'PLAYING' ? 'Restart' : 'Play Again'}</span>
                  </button>
                </div>

                {/* Live Event Feed / End State Callout */}
                <div
                  className="p-3 rounded border text-xs sm:text-sm leading-relaxed"
                  style={{
                    backgroundColor:
                      mStatus === 'VICTORY'
                        ? 'rgba(121, 116, 14, 0.16)'
                        : mStatus === 'CAUGHT' || mStatus === 'OUT_OF_TURNS'
                        ? 'rgba(204, 36, 29, 0.16)'
                        : 'var(--gb-bg1)',
                    borderColor:
                      mStatus === 'VICTORY'
                        ? 'var(--gb-green)'
                        : mStatus === 'CAUGHT' || mStatus === 'OUT_OF_TURNS'
                        ? 'var(--gb-red)'
                        : 'var(--gb-bg2)',
                    color: 'var(--gb-fg0)',
                  }}
                >
                  <div className="font-mono text-xs font-bold mb-1">
                    {mStatus === 'VICTORY'
                      ? `VICTORY · Final Score: ${finalScore} pts`
                      : mStatus === 'CAUGHT'
                      ? 'DEFEAT · Patrol Collision'
                      : mStatus === 'OUT_OF_TURNS'
                      ? 'DEFEAT · Deadline Reached'
                      : `Turn ${mTurn} · Ready for Action`}
                  </div>
                  <p>{mEventBanner}</p>
                </div>

                {/* D-Pad + Context Actions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  {/* D-Pad */}
                  <div className="grid grid-cols-3 gap-1.5 max-w-[168px] mx-auto">
                    <div />
                    <button
                      type="button"
                      disabled={mStatus !== 'PLAYING'}
                      onClick={() => handleManualMove(-1, 0, 'MOVE_NORTH')}
                      aria-label="Move North"
                      className="p-2.5 rounded bg-[var(--gb-bg1)] border border-[var(--gb-bg2)] hover:border-[var(--gb-orange)] text-[var(--gb-fg0)] flex items-center justify-center cursor-pointer disabled:opacity-40"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <div />
                    <button
                      type="button"
                      disabled={mStatus !== 'PLAYING'}
                      onClick={() => handleManualMove(0, -1, 'MOVE_WEST')}
                      aria-label="Move West"
                      className="p-2.5 rounded bg-[var(--gb-bg1)] border border-[var(--gb-bg2)] hover:border-[var(--gb-orange)] text-[var(--gb-fg0)] flex items-center justify-center cursor-pointer disabled:opacity-40"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={mStatus !== 'PLAYING'}
                      onClick={handleManualWait}
                      title="WAIT 1 turn in place"
                      className="p-2 rounded bg-[var(--gb-bg0-s)] border border-[var(--gb-bg2)] hover:border-[var(--gb-purple)] text-[var(--gb-purple)] font-mono text-[10px] font-bold flex items-center justify-center cursor-pointer disabled:opacity-40"
                    >
                      WAIT
                    </button>
                    <button
                      type="button"
                      disabled={mStatus !== 'PLAYING'}
                      onClick={() => handleManualMove(0, 1, 'MOVE_EAST')}
                      aria-label="Move East"
                      className="p-2.5 rounded bg-[var(--gb-bg1)] border border-[var(--gb-bg2)] hover:border-[var(--gb-orange)] text-[var(--gb-fg0)] flex items-center justify-center cursor-pointer disabled:opacity-40"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <div />
                    <button
                      type="button"
                      disabled={mStatus !== 'PLAYING'}
                      onClick={() => handleManualMove(1, 0, 'MOVE_SOUTH')}
                      aria-label="Move South"
                      className="p-2.5 rounded bg-[var(--gb-bg1)] border border-[var(--gb-bg2)] hover:border-[var(--gb-orange)] text-[var(--gb-fg0)] flex items-center justify-center cursor-pointer disabled:opacity-40"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <div />
                  </div>

                  {/* Special WorldAction Buttons */}
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={mStatus !== 'PLAYING' || !coinUnderfoot}
                      onClick={handleManualCollect}
                      className="w-full px-3 py-2 rounded font-mono text-xs font-bold flex items-center justify-between bg-[var(--gb-yellow)] text-[#1d2021] disabled:opacity-35 cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <Coins className="w-3.5 h-3.5" />
                        COLLECT Coin
                      </span>
                      <span>{coinUnderfoot ? `+${coinUnderfoot.value}` : '—'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={mStatus !== 'PLAYING' || !adjacentEnemy}
                      onClick={handleManualEngage}
                      className="w-full px-3 py-2 rounded font-mono text-xs font-bold flex items-center justify-between bg-[var(--gb-red)] text-[#fbf1c7] disabled:opacity-35 cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <Swords className="w-3.5 h-3.5" />
                        ENGAGE Enemy
                      </span>
                      <span>{adjacentEnemy ? `-${adjacentEnemy.penalty}` : '—'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={mStatus !== 'PLAYING' || !onExitTile}
                      onClick={handleManualExit}
                      className="w-full px-3 py-2 rounded font-mono text-xs font-bold flex items-center justify-between bg-[var(--gb-aqua)] text-[#1d2021] disabled:opacity-35 cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <DoorOpen className="w-3.5 h-3.5" />
                        Return EXIT
                      </span>
                      <span>{onExitTile ? 'READY' : '—'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={mStatus !== 'PLAYING'}
                      onClick={handleManualWait}
                      className="w-full px-3 py-1.5 rounded font-mono text-xs font-semibold flex items-center justify-between bg-[var(--gb-bg1)] border border-[var(--gb-bg2)] text-[var(--gb-fg)] disabled:opacity-35 cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[var(--gb-purple)]" />
                        WAIT 1 Turn
                      </span>
                      <span>+1 act</span>
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-[var(--gb-bg2)] text-xs text-[var(--gb-fg-muted)] leading-relaxed">
                  <strong>Notice how our game works:</strong> Walking onto a Coin or Exit does{' '}
                  <strong>not</strong> auto-collect or auto-win — just like{' '}
                  <code className="font-mono">src.api</code>, you must spend an explicit{' '}
                  <code className="font-mono">COLLECT</code> or <code className="font-mono">EXIT</code> action!
                </div>
              </div>
            ) : (
              /* Watch Dijkstra AI Mode */
              <div className="space-y-4">
                <div className="gb-card-hard rounded-lg p-4 space-y-4">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-[var(--gb-orange)] font-bold">AUTO DIJKSTRA AGENT</span>
                    <span className="text-[var(--gb-fg-muted)]">
                      Turn {frame.turn} · Frame {safeIdx + 1}/{frames.length}
                    </span>
                  </div>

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

                  <div className="pt-2 border-t border-[var(--gb-bg2)] space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-[var(--gb-fg-muted)]">CHOSEN ACTION</span>
                      <span className="font-bold text-[var(--gb-yellow)]">{frame.actionLabel}</span>
                    </div>
                    <p className="text-sm text-[var(--gb-fg)] leading-relaxed">{frame.actionDetail}</p>
                  </div>
                </div>

                <div className="gb-card-hard rounded-lg p-4 space-y-2.5 text-xs font-mono">
                  <div className="flex items-center justify-between text-[var(--gb-fg-muted)]">
                    <span>STATE (pos, turn, defeated)</span>
                    <span className="text-[var(--gb-blue)]">
                      ({frame.agent.r},{frame.agent.c}), t={frame.turn},{' '}
                      {frame.defeated.length ? `{${frame.defeated.join(',')}}` : '∅'}
                    </span>
                  </div>
                  <div className="text-[var(--gb-fg-muted)] pt-1 border-t border-[var(--gb-bg2)]">
                    HEAPQ FRONTIER ({frame.exploredStatesCount} states popped)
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
            )}
          </div>
        </div>
      </div>

      {/* Instant Enemy Penalty Comparison Slider */}
      <div className="gb-card rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[var(--gb-bg2)] pb-4">
          <div className="flex items-center gap-2.5">
            <GameEnemySprite className="w-6 h-6 shrink-0" />
            <div>
              <h3 className="text-lg font-bold text-[var(--gb-fg0)]">
                Quick Enemy Lab · See Why It&rsquo;s Dijkstra (Not BFS)
              </h3>
              <p className="text-xs text-[var(--gb-fg-muted)]">
                Drag the Enemy Penalty slider (<code className="font-mono">0–8</code>) to watch the cheapest path flip at penalty &gt; 1.
              </p>
            </div>
          </div>
          <div className="font-mono text-xs font-bold text-[var(--gb-red)]">
            Enemy Penalty: {sliderPenalty}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 gb-card-hard rounded-lg p-4 space-y-4">
            <div className="grid grid-cols-5 gap-1.5 max-w-xs mx-auto">
              {Array.from({ length: 15 }).map((_, idx) => {
                const isWall = idx > 9;
                const isOnPath = sliderPath.includes(idx);
                const isEnemy = idx === 7;
                const isStart = idx === 5;
                const isExit = idx === 9;

                let bg = 'var(--gb-bg0-s)';
                let border = 'var(--gb-bg2)';

                if (isWall) {
                  bg = 'var(--gb-bg2)';
                } else if (isEnemy && !isOnPath) {
                  bg = 'rgba(204, 36, 29, 0.22)';
                  border = 'var(--gb-red)';
                } else if (isOnPath) {
                  bg = isEnemy ? 'rgba(254, 128, 25, 0.28)' : 'rgba(121, 116, 14, 0.25)';
                  border = isEnemy ? 'var(--gb-orange)' : 'var(--gb-green)';
                }

                return (
                  <div
                    key={idx}
                    className="aspect-square rounded flex flex-col items-center justify-center font-mono text-xs font-bold border-2 transition-colors"
                    style={{
                      backgroundColor: bg,
                      borderColor: border,
                    }}
                  >
                    {isStart ? (
                      <GameExplorerSprite className="w-7 h-7" />
                    ) : isExit ? (
                      <GameExitPortalSprite className="w-7 h-7" />
                    ) : isEnemy ? (
                      <div className="flex flex-col items-center">
                        <GameEnemySprite className="w-6 h-6" />
                        <span className="text-[9px] text-[var(--gb-red)] leading-none">
                          -{sliderPenalty}
                        </span>
                      </div>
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

          <div className="lg:col-span-6 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <label htmlFor="enemy-penalty-slider" className="text-[var(--gb-fg-muted)]">
                  DRAG ENEMY ENCOUNTER PENALTY
                </label>
                <span className="text-sm font-bold text-[var(--gb-red)]">{sliderPenalty} pts</span>
              </div>
              <input
                id="enemy-penalty-slider"
                type="range"
                min={0}
                max={8}
                value={sliderPenalty}
                onChange={(e) => setSliderPenalty(Number(e.target.value))}
                className="w-full accent-[var(--gb-red)] cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="gb-card-hard rounded p-3 space-y-1">
                <div className="text-[var(--gb-red)] font-semibold">THROUGH ENEMY</div>
                <div className="text-lg font-bold text-[var(--gb-fg0)]">{sliderDirectCost} cost</div>
                <div className="text-[var(--gb-fg-muted)]">4 moves + ENGAGE + EXIT + {sliderPenalty}</div>
              </div>
              <div className="gb-card-hard rounded p-3 space-y-1">
                <div className="text-[var(--gb-green)] font-semibold">SAFE DETOUR</div>
                <div className="text-lg font-bold text-[var(--gb-fg0)]">{sliderDetourCost} cost</div>
                <div className="text-[var(--gb-fg-muted)]">6 clear moves + EXIT + 0 penalty</div>
              </div>
            </div>

            <div className="p-3.5 rounded bg-[var(--gb-bg1)] border border-[var(--gb-bg2)] text-sm font-semibold text-[var(--gb-fg0)]">
              {sliderPenalty === 1
                ? 'Tie (7 vs 7): Fighting through the enemy and taking the clear detour cost the exact same.'
                : sliderDetourWins
                ? `Dijkstra takes the safe detour (${sliderDetourCost} < ${sliderDirectCost}). Simple BFS would walk straight into the enemy!`
                : `Dijkstra fights the enemy directly (${sliderDirectCost} < ${sliderDetourCost}) because the penalty is tiny.`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
