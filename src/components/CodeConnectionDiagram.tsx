import React, { useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';

export type DiagramNodeId =
  | 'terrain'
  | 'level'
  | 'character'
  | 'artifact'
  | 'enemy'
  | 'engine'
  | 'controller';

interface NodeMeta {
  id: DiagramNodeId;
  title: string;
  file: string;
  phase: 'Setup (Once per Seed)' | 'Validation Wrapper' | 'Engine Runtime' | 'Turn Loop (Every Tick)';
  accent: string;
  connectsFrom: string;
  connectsTo: string;
  codeLine: string;
  plainEnglish: string;
}

const NODE_DETAILS: Record<DiagramNodeId, NodeMeta> = {
  terrain: {
    id: 'terrain',
    title: 'TerrainGenerator',
    file: 'src/student/terrain_generator.py',
    phase: 'Setup (Once per Seed)',
    accent: 'var(--gb-aqua)',
    connectsFrom: 'TerrainGenerationSpec + int seed (from caller / LevelGenerator)',
    connectsTo: 'Injected into LevelGenerator.__init__(terrain_generator) -> outputs Terrain ("." / "#")',
    codeLine: 'terrain = self._generator.generate_terrain(spec.terrain_spec, seed)',
    plainEnglish:
      'Draws ONLY the floor (.) and wall (#) layout using a local Random(seed). Has zero knowledge of coins, enemies, or start/exit.',
  },
  level: {
    id: 'level',
    title: 'LevelGenerator',
    file: 'src/student/level_generator.py',
    phase: 'Setup (Once per Seed)',
    accent: 'var(--gb-green)',
    connectsFrom: 'Terrain from TerrainGenerator + LevelSpecification + seed',
    connectsTo: 'Creates CharacterDefinition, ArtifactDefinition[], EnemyDefinition[] -> outputs LevelDefinition',
    codeLine: 'return LevelDefinition(level_id=..., terrain=terrain, start=start, exit=exit_pos, ...)',
    plainEnglish:
      'Receives the maze from TerrainGenerator (via Dependency Injection), chooses Start & Exit endpoints, and safely spawns artifacts and static enemies.',
  },
  character: {
    id: 'character',
    title: 'Character',
    file: 'src/student/character.py',
    phase: 'Validation Wrapper',
    accent: 'var(--gb-blue)',
    connectsFrom: 'agent_id: str (via CharacterDefinition)',
    connectsTo: 'src.api adapter converts Character -> CharacterDefinition inside LevelDefinition',
    codeLine: 'self._definition = CharacterDefinition(agent_id)',
    plainEnglish:
      'Holds only the validated read-only agent_id. Current player row/col lives in WorldSnapshot, not here.',
  },
  artifact: {
    id: 'artifact',
    title: 'Artifact',
    file: 'src/student/artifact.py',
    phase: 'Validation Wrapper',
    accent: 'var(--gb-yellow)',
    connectsFrom: 'artifact_id, Position, value >= 0 (via ArtifactDefinition)',
    connectsTo: 'Read by level.artifacts in WorldSnapshot -> collected by controller.py',
    codeLine: 'definition = ArtifactDefinition(artifact_id, position, value)',
    plainEnglish:
      'Validates coin ID, tile position, and nonnegative point value. Collected IDs are tracked by the engine in WorldSnapshot.collected_artifact_ids.',
  },
  enemy: {
    id: 'enemy',
    title: 'Enemy',
    file: 'src/student/enemy.py',
    phase: 'Validation Wrapper',
    accent: 'var(--gb-red)',
    connectsFrom: 'enemy_id, Position, encounter_penalty >= 0 (via EnemyDefinition)',
    connectsTo: 'Read by level.enemies in WorldSnapshot -> weighted by controller.py (_plan)',
    codeLine: 'definition = EnemyDefinition(enemy_id, position, encounter_penalty)',
    plainEnglish:
      'Validates static blocker ID, tile position, and nonnegative penalty. Controller pays 1 + encounter_penalty when ENGAGEing.',
  },
  engine: {
    id: 'engine',
    title: 'src.api Runtime Engine',
    file: 'src/api/_values.py & Host Loop',
    phase: 'Engine Runtime',
    accent: 'var(--gb-purple)',
    connectsFrom: 'LevelDefinition (at turn 0) + WorldAction (returned every turn by controller.py)',
    connectsTo: 'Sends fresh immutable WorldSnapshot -> AgentController.choose_action(state, agent_id)',
    codeLine: 'WorldSnapshot(level=..., agent_position=..., turn=..., defeated_enemy_ids=...)',
    plainEnglish:
      'Owns the clock and rules: validates moves at action start, applies COLLECT/ENGAGE/EXIT, steps patrols (+1 turn), checks collisions, and sends the next snapshot.',
  },
  controller: {
    id: 'controller',
    title: 'AgentController',
    file: 'src/student/controller.py',
    phase: 'Turn Loop (Every Tick)',
    accent: 'var(--gb-orange)',
    connectsFrom: 'Immutable WorldSnapshot (from src.api Engine)',
    connectsTo: 'Returns one WorldAction -> loops back into src.api Engine every turn',
    codeLine: 'return WorldAction(action_type=action_type, target_id=target_id)',
    plainEnglish:
      'Checks EXIT -> safe COLLECT -> otherwise runs weighted Dijkstra (_plan) over (pos, turn, defeated) avoiding patrols at turn and turn+1, then returns 1 action.',
  },
};

const FLOW_STEPS: { id: DiagramNodeId; label: string }[] = [
  { id: 'terrain', label: '1. Carve Maze (terrain_generator.py)' },
  { id: 'level', label: '2. Assemble World (level_generator.py)' },
  { id: 'character', label: '3a. Validate Explorer (character.py)' },
  { id: 'artifact', label: '3b. Validate Coins (artifact.py)' },
  { id: 'enemy', label: '3c. Validate Enemies (enemy.py)' },
  { id: 'engine', label: '4. Engine Emits WorldSnapshot (src.api)' },
  { id: 'controller', label: '5. Pick Action & Loop (controller.py)' },
];

interface CodeConnectionDiagramProps {
  compact?: boolean;
}

export const CodeConnectionDiagram: React.FC<CodeConnectionDiagramProps> = ({ compact = false }) => {
  const [selected, setSelected] = useState<DiagramNodeId>('controller');
  const [flowIdx, setFlowIdx] = useState<number>(6);
  const active = NODE_DETAILS[selected];

  const handleSelect = (id: DiagramNodeId) => {
    setSelected(id);
    const idx = FLOW_STEPS.findIndex((s) => s.id === id);
    if (idx !== -1) setFlowIdx(idx);
  };

  const handleNextFlow = () => {
    const next = (flowIdx + 1) % FLOW_STEPS.length;
    setFlowIdx(next);
    setSelected(FLOW_STEPS[next].id);
  };

  const nodeBoxProps = (id: DiagramNodeId) => {
    const isSel = selected === id;
    return {
      onClick: () => handleSelect(id),
      style: { cursor: 'pointer' },
      stroke: isSel ? NODE_DETAILS[id].accent : 'var(--gb-bg3)',
      strokeWidth: isSel ? 3 : 1.75,
      fill: isSel ? 'var(--gb-bg1)' : 'var(--gb-bg0-h)',
    };
  };

  const wireColor = (from: DiagramNodeId, to: DiagramNodeId, defaultColor: string) =>
    selected === from || selected === to ? NODE_DETAILS[selected].accent : defaultColor;

  return (
    <div className="gb-card rounded-lg p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--gb-bg2)] pb-4">
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-[var(--gb-fg0)]">
            Visual Code Connection Map ({compact ? 'KISS View' : 'Click Any File Box or Trace Step-by-Step'})
          </h3>
          <p className="text-xs text-[var(--gb-fg-muted)]">
            Shows exactly how the 6 <code className="font-mono">src/student/</code> files feed into{' '}
            <code className="font-mono">src.api</code> and loop every turn.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleNextFlow}
            className="px-3 py-1.5 rounded font-mono text-xs font-bold bg-[var(--gb-orange)] text-[#1d2021] hover:opacity-90 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Step Flow ({flowIdx + 1}/{FLOW_STEPS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelect('terrain')}
            className="px-2.5 py-1.5 rounded font-mono text-xs font-semibold bg-[var(--gb-bg0-h)] border border-[var(--gb-bg2)] text-[var(--gb-fg)] hover:border-[var(--gb-orange)] cursor-pointer flex items-center gap-1"
            title="Start from step 1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Start</span>
          </button>
        </div>
      </div>

      {/* Responsive Interactive SVG Graph */}
      <div className="gb-card-hard rounded-lg p-3 sm:p-4 overflow-x-auto">
        <svg
          viewBox="0 0 960 410"
          className="w-full min-w-[700px] h-auto select-none"
          role="img"
          aria-label="Interactive diagram showing how student files connect to src.api and controller loop"
        >
          <defs>
            <marker
              id="arrow-aqua"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--gb-aqua)" />
            </marker>
            <marker
              id="arrow-green"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--gb-green)" />
            </marker>
            <marker
              id="arrow-orange"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--gb-orange)" />
            </marker>
            <marker
              id="arrow-purple"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--gb-purple)" />
            </marker>
            <marker
              id="arrow-muted"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--gb-fg-muted)" />
            </marker>
          </defs>

          {/* Column Phase Backgrounds */}
          <rect
            x="14"
            y="14"
            width="430"
            height="382"
            rx="10"
            fill="none"
            stroke="var(--gb-bg2)"
            strokeDasharray="6 4"
          />
          <text x="28" y="36" fontSize="11" fontFamily="monospace" fontWeight="700" fill="var(--gb-fg-muted)">
            PHASE A · WORLD BUILD &amp; VALIDATION (RUNS ONCE PER SEED)
          </text>

          <rect
            x="464"
            y="14"
            width="482"
            height="382"
            rx="10"
            fill="none"
            stroke="var(--gb-bg2)"
            strokeDasharray="6 4"
          />
          <text x="478" y="36" fontSize="11" fontFamily="monospace" fontWeight="700" fill="var(--gb-fg-muted)">
            PHASE B · LIVE TURN LOOP (REPEATS EVERY ACTION UNTIL EXIT)
          </text>

          {/* ARROWS / WIRES */}
          {/* 1. terrain -> level (DI) */}
          <path
            d="M 218 110 L 254 110"
            fill="none"
            stroke={wireColor('terrain', 'level', 'var(--gb-aqua)')}
            strokeWidth="2.5"
            markerEnd="url(#arrow-aqua)"
          />
          <text x="220" y="99" fontSize="10" fontFamily="monospace" fill="var(--gb-aqua)">
            DI
          </text>

          {/* 2. entities -> level / engine */}
          <path
            d="M 118 232 L 118 198 L 325 198 L 325 170"
            fill="none"
            stroke={wireColor('character', 'level', 'var(--gb-fg-muted)')}
            strokeWidth="1.8"
            markerEnd="url(#arrow-muted)"
          />
          <path
            d="M 248 232 L 248 198"
            fill="none"
            stroke={wireColor('artifact', 'level', 'var(--gb-fg-muted)')}
            strokeWidth="1.8"
          />
          <path
            d="M 378 232 L 378 198 L 325 198"
            fill="none"
            stroke={wireColor('enemy', 'level', 'var(--gb-fg-muted)')}
            strokeWidth="1.8"
          />
          <text x="150" y="216" fontSize="10" fontFamily="monospace" fill="var(--gb-fg-muted)">
            validated *Definition records (id, pos, value / penalty)
          </text>

          {/* 3. level -> engine (LevelDefinition) */}
          <path
            d="M 432 110 L 486 110"
            fill="none"
            stroke={wireColor('level', 'engine', 'var(--gb-green)')}
            strokeWidth="2.8"
            markerEnd="url(#arrow-green)"
          />
          <text x="438" y="96" fontSize="10" fontFamily="monospace" fontWeight="700" fill="var(--gb-green)">
            LevelDef
          </text>

          {/* 4. engine -> controller (WorldSnapshot top loop) */}
          <path
            d="M 678 100 C 710 100, 718 100, 738 100"
            fill="none"
            stroke={wireColor('engine', 'controller', 'var(--gb-purple)')}
            strokeWidth="2.8"
            markerEnd="url(#arrow-purple)"
          />
          <text x="682" y="88" fontSize="10" fontFamily="monospace" fontWeight="700" fill="var(--gb-purple)">
            Snapshot
          </text>

          {/* 5. controller -> engine (WorldAction return loop) */}
          <path
            d="M 835 174 L 835 280 L 580 280 L 580 176"
            fill="none"
            stroke={wireColor('controller', 'engine', 'var(--gb-orange)')}
            strokeWidth="2.8"
            strokeDasharray="6 4"
            markerEnd="url(#arrow-orange)"
          />
          <rect x="615" y="266" width="192" height="24" rx="4" fill="var(--gb-bg0)" stroke="var(--gb-orange)" strokeWidth="1.2" />
          <text x="711" y="282" textAnchor="middle" fontSize="10.5" fontFamily="monospace" fontWeight="700" fill="var(--gb-orange)">
            WorldAction (MOVE/COLLECT/ENGAGE/EXIT)
          </text>

          {/* NODE 1: terrain_generator.py */}
          <g {...nodeBoxProps('terrain')}>
            <rect x="28" y="64" width="190" height="96" rx="8" />
            <text x="42" y="86" fontSize="11" fontFamily="monospace" fontWeight="700" fill="var(--gb-aqua)">
              terrain_generator.py
            </text>
            <text x="42" y="106" fontSize="14" fontWeight="700" fill="var(--gb-fg0)">
              TerrainGenerator
            </text>
            <text x="42" y="126" fontSize="11" fill="var(--gb-fg-muted)">
              Local Random(seed)
            </text>
            <text x="42" y="143" fontSize="11" fill="var(--gb-fg-muted)">
              Carves "." &amp; "#" tree
            </text>
          </g>

          {/* NODE 2: level_generator.py */}
          <g {...nodeBoxProps('level')}>
            <rect x="256" y="64" width="176" height="104" rx="8" />
            <text x="270" y="86" fontSize="11" fontFamily="monospace" fontWeight="700" fill="var(--gb-green)">
              level_generator.py
            </text>
            <text x="270" y="106" fontSize="14" fontWeight="700" fill="var(--gb-fg0)">
              LevelGenerator
            </text>
            <text x="270" y="126" fontSize="11" fill="var(--gb-fg-muted)">
              Picks Start &amp; Exit
            </text>
            <text x="270" y="143" fontSize="11" fill="var(--gb-fg-muted)">
              Spawns coins + enemies
            </text>
          </g>

          {/* NODE 3a: character.py */}
          <g {...nodeBoxProps('character')}>
            <rect x="30" y="234" width="128" height="86" rx="8" />
            <text x="42" y="256" fontSize="10.5" fontFamily="monospace" fontWeight="700" fill="var(--gb-blue)">
              character.py
            </text>
            <text x="42" y="276" fontSize="13.5" fontWeight="700" fill="var(--gb-fg0)">
              Character
            </text>
            <text x="42" y="295" fontSize="10.5" fill="var(--gb-fg-muted)">
              agent_id (read-only)
            </text>
          </g>

          {/* NODE 3b: artifact.py */}
          <g {...nodeBoxProps('artifact')}>
            <rect x="172" y="234" width="132" height="86" rx="8" />
            <text x="184" y="256" fontSize="10.5" fontFamily="monospace" fontWeight="700" fill="var(--gb-yellow)">
              artifact.py
            </text>
            <text x="184" y="276" fontSize="13.5" fontWeight="700" fill="var(--gb-fg0)">
              Artifact
            </text>
            <text x="184" y="295" fontSize="10.5" fill="var(--gb-fg-muted)">
              id, pos, value &gt;= 0
            </text>
          </g>

          {/* NODE 3c: enemy.py */}
          <g {...nodeBoxProps('enemy')}>
            <rect x="318" y="234" width="114" height="86" rx="8" />
            <text x="330" y="256" fontSize="10.5" fontFamily="monospace" fontWeight="700" fill="var(--gb-red)">
              enemy.py
            </text>
            <text x="330" y="276" fontSize="13.5" fontWeight="700" fill="var(--gb-fg0)">
              Enemy
            </text>
            <text x="330" y="295" fontSize="10.5" fill="var(--gb-fg-muted)">
              penalty &gt;= 0
            </text>
          </g>

          {/* Rule note below entities */}
          <text x="30" y="352" fontSize="11" fontFamily="monospace" fill="var(--gb-fg-muted)">
            Entities validate inputs in __init__ via src.api; they NEVER move or store runtime HP.
          </text>

          {/* NODE 4: src.api Engine Loop */}
          <g {...nodeBoxProps('engine')}>
            <rect x="488" y="64" width="190" height="110" rx="8" />
            <text x="502" y="86" fontSize="11" fontFamily="monospace" fontWeight="700" fill="var(--gb-purple)">
              src.api (Game Engine)
            </text>
            <text x="502" y="106" fontSize="14" fontWeight="700" fill="var(--gb-fg0)">
              WorldSnapshot
            </text>
            <text x="502" y="126" fontSize="11" fill="var(--gb-fg-muted)">
              Owns pos, turn, score
            </text>
            <text x="502" y="143" fontSize="11" fill="var(--gb-fg-muted)">
              Steps patrols (+1 turn)
            </text>
            <text x="502" y="160" fontSize="11" fill="var(--gb-fg-muted)">
              Checks collision / exit
            </text>
          </g>

          {/* NODE 5: controller.py */}
          <g {...nodeBoxProps('controller')}>
            <rect x="740" y="64" width="192" height="110" rx="8" />
            <text x="754" y="86" fontSize="11" fontFamily="monospace" fontWeight="700" fill="var(--gb-orange)">
              controller.py
            </text>
            <text x="754" y="106" fontSize="14" fontWeight="700" fill="var(--gb-fg0)">
              AgentController
            </text>
            <text x="754" y="126" fontSize="11" fill="var(--gb-fg-muted)">
              1. On exit -&gt; EXIT
            </text>
            <text x="754" y="143" fontSize="11" fill="var(--gb-fg-muted)">
              2. Safe coin -&gt; COLLECT
            </text>
            <text x="754" y="160" fontSize="11" fill="var(--gb-fg-muted)">
              3. heapq Dijkstra _plan()
            </text>
          </g>

          {/* Loop Timing Explanation inside Phase B */}
          <rect x="488" y="316" width="444" height="62" rx="6" fill="var(--gb-bg0-s)" stroke="var(--gb-bg2)" />
          <text x="502" y="338" fontSize="11" fontFamily="monospace" fontWeight="700" fill="var(--gb-aqua)">
            Single-Turn Tick Order:
          </text>
          <text x="502" y="358" fontSize="11" fill="var(--gb-fg)">
            Validate Action → Move/Collect/Engage → Step Patrols (+1 turn) → Collision Check
          </text>
        </svg>
      </div>

      {/* Selected Node Connection Details */}
      <div className="gb-card-hard rounded-md p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span className="font-bold" style={{ color: active.accent }}>
            {active.title} · {active.file}
          </span>
          <span className="text-[var(--gb-fg-muted)]">{active.phase}</span>
        </div>

        <p className="text-sm text-[var(--gb-fg0)] leading-relaxed">{active.plainEnglish}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
          <div className="p-3 rounded bg-[var(--gb-bg0-s)] border border-[var(--gb-bg2)]">
            <div className="text-[var(--gb-aqua)] font-semibold mb-1">INCOMING CONNECTION (RECEIVES)</div>
            <div className="text-[var(--gb-fg)] leading-relaxed">{active.connectsFrom}</div>
          </div>
          <div className="p-3 rounded bg-[var(--gb-bg0-s)] border border-[var(--gb-bg2)]">
            <div className="text-[var(--gb-green)] font-semibold mb-1">OUTGOING CONNECTION (SENDS TO)</div>
            <div className="text-[var(--gb-fg)] leading-relaxed">{active.connectsTo}</div>
          </div>
        </div>

        <div
          className="p-2.5 rounded border text-xs font-mono overflow-x-auto"
          style={{
            backgroundColor: 'var(--gb-code-bg)',
            borderColor: 'var(--gb-code-border)',
            color: 'var(--gb-yellow)',
          }}
        >
          {active.codeLine}
        </div>
      </div>
    </div>
  );
};
