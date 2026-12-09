import React, { useState } from 'react';
import { ArrowRight, Code2, ExternalLink, Play, RotateCcw } from 'lucide-react';

export type DiagramSelectionId =
  | 'terrain'
  | 'level'
  | 'character'
  | 'artifact'
  | 'enemy'
  | 'engine'
  | 'controller'
  | 'wire-di'
  | 'wire-entities'
  | 'wire-leveldef'
  | 'wire-snapshot'
  | 'wire-action';

interface SelectionMeta {
  id: DiagramSelectionId;
  kind: 'File Node' | 'Connection Wire';
  title: string;
  subtitle: string;
  accent: string;
  highlightNodes: DiagramSelectionId[];
  connectsFrom: string;
  connectsTo: string;
  howConnected: string;
  leftCodeTitle: string;
  leftCode: string[];
  rightCodeTitle: string;
  rightCode: string[];
  walkthroughFileId?: 'character' | 'artifact' | 'enemy' | 'terrain_generator' | 'level_generator' | 'controller';
}

const SELECTION_DETAILS: Record<DiagramSelectionId, SelectionMeta> = {
  terrain: {
    id: 'terrain',
    kind: 'File Node',
    title: 'TerrainGenerator',
    subtitle: 'src/student/terrain_generator.py',
    accent: 'var(--gb-aqua)',
    highlightNodes: ['terrain', 'level', 'wire-di'],
    connectsFrom: 'TerrainGenerationSpec + int seed',
    connectsTo: 'LevelGenerator (injected via TerrainGeneratorContract)',
    howConnected:
      'TerrainGenerator never imports LevelGenerator or enemies. It receives (specification, seed), creates a local random.Random(seed), carves acyclic "." floor cells via _grow_tree(..., acyclic=True), and returns an immutable Terrain grid.',
    leftCodeTitle: 'Inside src/student/terrain_generator.py (lines 47–108)',
    leftCode: [
      'def _grow_tree(self, rng, rows, columns, target, acyclic=False):',
      '    if acyclic and len(connections) != 1:',
      '        continue  # guarantees zero loops!',
      '',
      'def generate_terrain(self, specification, seed: int) -> Terrain:',
      '    rng = random.Random(seed)  # deterministic across runs',
      '    opened = self._grow_tree(rng, rows, columns, target, acyclic=True)',
      '    return Terrain(terrain_rows=tuple("".join(row) for row in grid))',
    ],
    rightCodeTitle: 'Where it connects -> src/student/level_generator.py',
    rightCode: [
      'class LevelGenerator:',
      '    def __init__(self, terrain_generator: TerrainGeneratorContract):',
      '        self._generator = terrain_generator  # injected!',
      '',
      '    def generate_level(self, specification, seed: int):',
      '        terrain = self._generator.generate_terrain(spec.terrain_spec, seed)',
    ],
    walkthroughFileId: 'terrain_generator',
  },
  level: {
    id: 'level',
    kind: 'File Node',
    title: 'LevelGenerator',
    subtitle: 'src/student/level_generator.py',
    accent: 'var(--gb-green)',
    highlightNodes: ['level', 'terrain', 'engine', 'wire-di', 'wire-entities', 'wire-leveldef'],
    connectsFrom: 'Terrain (from injected TerrainGenerator) + LevelSpecification + seed',
    connectsTo: 'src.api Runtime (outputs immutable LevelDefinition)',
    howConnected:
      'LevelGenerator acts as the world assembler: it calls self._generator.generate_terrain(...) to get the floor layout, picks Start/Exit endpoints, creates validated CharacterDefinition / ArtifactDefinition / EnemyDefinition objects, and hands the finished LevelDefinition to the engine.',
    leftCodeTitle: 'Inside src/student/level_generator.py',
    leftCode: [
      'def generate_level(self, specification, seed: int) -> LevelDefinition:',
      '    rng = random.Random(seed)',
      '    terrain = self._generator.generate_terrain(spec.terrain_spec, seed)',
      '    open_tiles = self._open_tiles(terrain)',
      '    start, exit_pos = self._pick_endpoints(rng, spec, terrain, open_tiles)',
      '    artifacts, enemies = self._place_entities(rng, spec, open_tiles, start, exit_pos)',
      '    return LevelDefinition(terrain=terrain, start=start, exit=exit_pos, ...)',
    ],
    rightCodeTitle: 'What receives this -> src.api LevelDefinition',
    rightCode: [
      '# Host engine stores the immutable LevelDefinition for the run:',
      '@dataclass(frozen=True) class LevelDefinition:',
      '    terrain: Terrain',
      '    start: Position',
      '    exit: Position',
      '    character: CharacterDefinition',
      '    artifacts: tuple[ArtifactDefinition, ...]',
      '    enemies: tuple[EnemyDefinition, ...]',
    ],
    walkthroughFileId: 'level_generator',
  },
  character: {
    id: 'character',
    kind: 'File Node',
    title: 'Character',
    subtitle: 'src/student/character.py',
    accent: 'var(--gb-blue)',
    highlightNodes: ['character', 'level', 'wire-entities'],
    connectsFrom: 'agent_id: str -> CharacterDefinition(agent_id)',
    connectsTo: 'Adapted into LevelDefinition.character -> read as state.agent_id',
    howConnected:
      'Character is a fail-fast identity wrapper. It validates agent_id using src.api.CharacterDefinition at creation, then exposes a read-only @property. Movement coordinates never live here — the engine tracks position inside WorldSnapshot.agent_position.',
    leftCodeTitle: 'Full code in src/student/character.py',
    leftCode: [
      'from src.api import CharacterDefinition',
      '',
      'class Character:',
      '    def __init__(self, agent_id: str) -> None:',
      '        self._definition = CharacterDefinition(agent_id)',
      '        self._agent_id = self._definition.agent_id',
      '',
      '    @property',
      '    def agent_id(self) -> str:',
      '        return self._agent_id',
    ],
    rightCodeTitle: 'Connected runtime check -> src/api + controller.py',
    rightCode: [
      '# In level_generator.py:',
      'character=CharacterDefinition(specification.agent_id)',
      '',
      '# During play, position comes ONLY from WorldSnapshot:',
      'def choose_action(self, state: WorldSnapshot, agent_id: str):',
      '    position = state.agent_position  # single source of truth',
    ],
    walkthroughFileId: 'character',
  },
  artifact: {
    id: 'artifact',
    kind: 'File Node',
    title: 'Artifact',
    subtitle: 'src/student/artifact.py',
    accent: 'var(--gb-yellow)',
    highlightNodes: ['artifact', 'level', 'wire-entities'],
    connectsFrom: 'artifact_id, Position, value >= 0 -> ArtifactDefinition',
    connectsTo: 'Placed by LevelGenerator -> collected in controller.py via COLLECT',
    howConnected:
      'Artifact validates nonnegative coin values up front using ArtifactDefinition and exposes read-only getters. Whether a coin has been picked up is stored by the engine in state.collected_artifact_ids — never inside Artifact itself.',
    leftCodeTitle: 'Inside src/student/artifact.py',
    leftCode: [
      'from src.api import ArtifactDefinition, Position',
      '',
      'class Artifact:',
      '    def __init__(self, artifact_id: str, position: Position, value: int):',
      '        definition = ArtifactDefinition(artifact_id, position, value)',
      '        self._artifact_id = definition.artifact_id',
      '        self._position = definition.position',
      '        self._value = definition.value',
    ],
    rightCodeTitle: 'Connected pickup logic -> src/student/controller.py',
    rightCode: [
      'for artifact in state.level.artifacts:',
      '    if (artifact.artifact_id not in state.collected_artifact_ids',
      '            and artifact.position == position',
      '            and position not in self._patrol_cells(state, state.turn + 1)):',
      '        return WorldAction(WorldActionType.COLLECT, target_id=artifact.artifact_id)',
    ],
    walkthroughFileId: 'artifact',
  },
  enemy: {
    id: 'enemy',
    kind: 'File Node',
    title: 'Enemy',
    subtitle: 'src/student/enemy.py',
    accent: 'var(--gb-red)',
    highlightNodes: ['enemy', 'level', 'wire-entities'],
    connectsFrom: 'enemy_id, Position, encounter_penalty >= 0 -> EnemyDefinition',
    connectsTo: 'Placed by LevelGenerator -> weighted in controller.py Dijkstra _plan()',
    howConnected:
      'Enemy validates static blocker data through EnemyDefinition (no HP or random combat). During the game, controller.py reads state.level.enemies and treats undefeated enemies as walls for plain MOVE, only allowing entry after paying ENGAGE (+1 action + encounter_penalty).',
    leftCodeTitle: 'Inside src/student/enemy.py',
    leftCode: [
      'from src.api import EnemyDefinition, Position',
      '',
      'class Enemy:',
      '    def __init__(self, enemy_id: str, position: Position, encounter_penalty: int):',
      '        definition = EnemyDefinition(enemy_id, position, encounter_penalty)',
      '        self._enemy_id = definition.enemy_id',
      '        self._position = definition.position',
      '        self._encounter_penalty = definition.encounter_penalty',
    ],
    rightCodeTitle: 'Connected Dijkstra weight -> src/student/controller.py',
    rightCode: [
      'node = (position, turn + 1, defeated | {enemy.enemy_id})',
      'step_cost = cost + 1 + enemy.encounter_penalty',
      'if step_cost < dist.get(node, float("inf")):',
      '    dist[node] = step_cost',
      '    previous[node] = (current, WorldActionType.ENGAGE, enemy.enemy_id)',
    ],
    walkthroughFileId: 'enemy',
  },
  engine: {
    id: 'engine',
    kind: 'File Node',
    title: 'src.api Game Engine Loop',
    subtitle: 'src/api/_values.py (Host Runtime)',
    accent: 'var(--gb-purple)',
    highlightNodes: ['engine', 'level', 'controller', 'wire-leveldef', 'wire-snapshot', 'wire-action'],
    connectsFrom: 'LevelDefinition (start) + WorldAction (returned by AgentController)',
    connectsTo: 'WorldSnapshot -> AgentController.choose_action(state, agent_id)',
    howConnected:
      'The provided runtime engine receives your LevelDefinition once at the start, then runs a strict turn loop: it emits an immutable WorldSnapshot, receives one WorldAction from controller.py, validates occupancy at action start, applies the action, advances patrols by +1 turn, and repeats until EXIT or collision.',
    leftCodeTitle: 'WorldSnapshot emitted each turn (src/api/_values.py)',
    leftCode: [
      '@dataclass(frozen=True) class WorldSnapshot:',
      '    level: LevelDefinition',
      '    agent_position: Position',
      '    turn: int',
      '    collected_artifact_ids: tuple[str, ...]',
      '    defeated_enemy_ids: tuple[str, ...]',
      '    baseline_cost: int',
      '    max_turns: int',
    ],
    rightCodeTitle: 'Engine loop calling src/student/controller.py',
    rightCode: [
      '# Host workbench loop every tick:',
      'action = controller.choose_action(snapshot, agent_id)',
      '# 1. Validate action against occupancy at snapshot.turn',
      '# 2. If EXIT on exit tile -> complete run BEFORE patrols step',
      '# 3. Else apply Move/Collect/Engage -> advance patrols -> check collision',
    ],
    walkthroughFileId: 'controller',
  },
  controller: {
    id: 'controller',
    kind: 'File Node',
    title: 'AgentController',
    subtitle: 'src/student/controller.py',
    accent: 'var(--gb-orange)',
    highlightNodes: ['controller', 'engine', 'wire-snapshot', 'wire-action'],
    connectsFrom: 'WorldSnapshot + agent_id (from src.api Engine)',
    connectsTo: 'Returns one WorldAction back into src.api Engine',
    howConnected:
      'Every turn, the engine calls choose_action(state, agent_id). AgentController checks EXIT first, safe COLLECT second, and otherwise runs weighted heapq Dijkstra (_plan) over (position, turn, defeated) states to pick the lowest-cost safe next WorldAction.',
    leftCodeTitle: 'Decision tree in choose_action() (controller.py)',
    leftCode: [
      'def choose_action(self, state, agent_id) -> WorldAction:',
      '    if state.agent_position == state.level.exit:',
      '        return WorldAction(action_type=WorldActionType.EXIT)',
      '    # Check safe artifact pickup on current tile:',
      '    if artifact_on_tile and not patrol_arrives_next_turn:',
      '        return WorldAction(WorldActionType.COLLECT, target_id=artifact.artifact_id)',
      '    plan = self._plan(state)',
      '    action_type, target_id = plan[0]',
      '    return WorldAction(action_type=action_type, target_id=target_id)',
    ],
    rightCodeTitle: 'Dijkstra state & patrol check in _plan()',
    rightCode: [
      'start = (state.agent_position, state.turn, frozenset(state.defeated_enemy_ids))',
      'patrol_now = self._patrol_cells(state, turn)',
      'patrol_next = self._patrol_cells(state, turn + 1)',
      'if step in patrol_now or step in patrol_next: continue',
      'heapq.heappush(pending, (cost + 1, (step, turn + 1, defeated)))',
    ],
    walkthroughFileId: 'controller',
  },

  /* ---- CLICKABLE CONNECTION WIRES ---- */
  'wire-di': {
    id: 'wire-di',
    kind: 'Connection Wire',
    title: 'Wire 1 · Dependency Injection (TerrainGenerator -> LevelGenerator)',
    subtitle: 'terrain_generator.py  ===>  level_generator.py',
    accent: 'var(--gb-aqua)',
    highlightNodes: ['terrain', 'level', 'wire-di'],
    connectsFrom: 'TerrainGenerator.generate_terrain(spec, seed) -> Terrain',
    connectsTo: 'LevelGenerator.__init__(self, terrain_generator: TerrainGeneratorContract)',
    howConnected:
      'LevelGenerator does NOT create TerrainGenerator() inside itself! Instead, whoever runs the code passes a TerrainGenerator instance into LevelGenerator.__init__. That lets the grading workbench plug in its own reference terrain generator to test LevelGenerator independently.',
    leftCodeTitle: 'Sender: terrain_generator.py',
    leftCode: [
      'def generate_terrain(self, specification: TerrainGenerationSpec, seed: int) -> Terrain:',
      '    rng = random.Random(seed)',
      '    ...',
      '    return Terrain(terrain_rows=tuple("".join(entry) for entry in grid))',
    ],
    rightCodeTitle: 'Receiver: level_generator.py',
    rightCode: [
      'def __init__(self, terrain_generator: TerrainGeneratorContract) -> None:',
      '    self._generator = terrain_generator  # Dependency Injection!',
      '',
      'def generate_level(self, specification: LevelSpecification, seed: int) -> LevelDefinition:',
      '    terrain = self._generator.generate_terrain(specification.terrain_spec, seed)',
    ],
    walkthroughFileId: 'level_generator',
  },
  'wire-entities': {
    id: 'wire-entities',
    kind: 'Connection Wire',
    title: 'Wire 2 · Canonical Definition Builders (Entities -> LevelGenerator)',
    subtitle: 'character.py + artifact.py + enemy.py  ===>  level_generator.py',
    accent: 'var(--gb-yellow)',
    highlightNodes: ['character', 'artifact', 'enemy', 'level', 'wire-entities'],
    connectsFrom: 'CharacterDefinition, ArtifactDefinition, EnemyDefinition',
    connectsTo: 'Packed into LevelDefinition inside LevelGenerator.generate_level()',
    howConnected:
      'Both our entity classes and LevelGenerator rely on the same canonical src.api Definition records. That guarantees blank IDs, invalid coordinates, negative coin values, or negative enemy penalties fail immediately everywhere in the pipeline.',
    leftCodeTitle: 'Entity wrappers (character.py / artifact.py / enemy.py)',
    leftCode: [
      'CharacterDefinition(agent_id)',
      'ArtifactDefinition(artifact_id, position, value)',
      'EnemyDefinition(enemy_id, position, encounter_penalty)',
    ],
    rightCodeTitle: 'Used inside level_generator.py',
    rightCode: [
      'artifacts.append(ArtifactDefinition(f"ART-{index + 1}", Position(*tile), value))',
      'enemies.append(EnemyDefinition(f"ENM-{index + 1}", Position(*tile), penalty))',
      'return LevelDefinition(..., character=CharacterDefinition(specification.agent_id),',
      '                       artifacts=tuple(artifacts), enemies=tuple(enemies))',
    ],
    walkthroughFileId: 'level_generator',
  },
  'wire-leveldef': {
    id: 'wire-leveldef',
    kind: 'Connection Wire',
    title: 'Wire 3 · World Handoff (LevelGenerator -> src.api Engine)',
    subtitle: 'level_generator.py  ===>  src.api Game Engine',
    accent: 'var(--gb-green)',
    highlightNodes: ['level', 'engine', 'wire-leveldef'],
    connectsFrom: 'LevelGenerator.generate_level(spec, seed)',
    connectsTo: 'src.api Engine initializes Turn 0 WorldSnapshot',
    howConnected:
      'Runs once when a level starts. LevelGenerator hands the immutable LevelDefinition (maze grid, Start, Exit, coins, enemies) to the engine. From that point on, the engine never asks LevelGenerator again—it freezes that level and begins the turn loop.',
    leftCodeTitle: 'Output of level_generator.py',
    leftCode: [
      'return LevelDefinition(',
      '    level_id=specification.level_id,',
      '    terrain=terrain, start=start, exit=exit_pos,',
      '    character=CharacterDefinition(specification.agent_id),',
      '    artifacts=artifacts, enemies=enemies,',
      ')',
    ],
    rightCodeTitle: 'Engine creates initial Turn 0 WorldSnapshot',
    rightCode: [
      'WorldSnapshot(',
      '    level=level_definition,',
      '    agent_position=level_definition.start,',
      '    turn=0, collected_artifact_ids=(), defeated_enemy_ids=()',
      ')',
    ],
    walkthroughFileId: 'level_generator',
  },
  'wire-snapshot': {
    id: 'wire-snapshot',
    kind: 'Connection Wire',
    title: 'Wire 4 · Turn State Feed (src.api Engine -> AgentController)',
    subtitle: 'src.api WorldSnapshot  ===>  controller.py choose_action()',
    accent: 'var(--gb-purple)',
    highlightNodes: ['engine', 'controller', 'wire-snapshot'],
    connectsFrom: 'Immutable WorldSnapshot emitted by src.api Engine every turn',
    connectsTo: 'AgentController.choose_action(self, state: WorldSnapshot, agent_id: str)',
    howConnected:
      'Every single turn, the engine builds a brand-new read-only WorldSnapshot containing your current Position, turn number, collected coins, defeated enemies, and patrol schedules, and passes it into controller.py.',
    leftCodeTitle: 'Engine passes WorldSnapshot to student controller',
    leftCode: [
      '# Snapshot fields available to controller.py:',
      'state.agent_position           # where you are NOW',
      'state.turn                     # current clock tick',
      'state.collected_artifact_ids   # coins already grabbed',
      'state.defeated_enemy_ids       # static enemies already cleared',
      'state.level.patrols            # patrol routes & initial_phase',
    ],
    rightCodeTitle: 'controller.py consumes WorldSnapshot',
    rightCode: [
      'def choose_action(self, state: WorldSnapshot, agent_id: str) -> WorldAction:',
      '    position = state.agent_position',
      '    start_defeated = frozenset(state.defeated_enemy_ids)',
      '    patrol_now = self._patrol_cells(state, state.turn)',
      '    patrol_next = self._patrol_cells(state, state.turn + 1)',
    ],
    walkthroughFileId: 'controller',
  },
  'wire-action': {
    id: 'wire-action',
    kind: 'Connection Wire',
    title: 'Wire 5 · Action Return Loop (AgentController -> src.api Engine)',
    subtitle: 'controller.py WorldAction  ===>  src.api Engine (Next Turn)',
    accent: 'var(--gb-orange)',
    highlightNodes: ['controller', 'engine', 'wire-action'],
    connectsFrom: 'AgentController.choose_action() returns 1 WorldAction',
    connectsTo: 'src.api Engine validates, moves explorer, steps patrols, and sends next WorldSnapshot',
    howConnected:
      'This dotted orange feedback arrow closes the game loop! controller.py returns exactly ONE WorldAction (MOVE_*, COLLECT, ENGAGE, WAIT, or EXIT). The engine checks if it is legal at turn t, advances patrols to turn t+1, and sends back the next WorldSnapshot until EXIT completes the run.',
    leftCodeTitle: 'Returned by src/student/controller.py',
    leftCode: [
      '# Must return one WorldAction object (never a plain string):',
      'return WorldAction(action_type=WorldActionType.EXIT)',
      'return WorldAction(action_type=WorldActionType.COLLECT, target_id=art_id)',
      'return WorldAction(action_type=WorldActionType.ENGAGE, target_id=enemy_id)',
      'return WorldAction(action_type=action_type, target_id=target_id)',
    ],
    rightCodeTitle: 'Processed by src.api Engine for turn + 1',
    rightCode: [
      '# Engine turn-tick sequence:',
      '# 1. Validate action against occupancy at state.turn',
      '# 2. If EXIT on exit tile -> WIN before patrols move!',
      '# 3. Else apply Move/Collect/Engage -> increment state.turn += 1',
      '# 4. Advance all patrols: (initial_phase + turn) % len(positions)',
    ],
    walkthroughFileId: 'controller',
  },
};

const FLOW_ORDER: DiagramSelectionId[] = [
  'terrain',
  'wire-di',
  'level',
  'wire-entities',
  'wire-leveldef',
  'engine',
  'wire-snapshot',
  'controller',
  'wire-action',
];

interface CodeConnectionDiagramProps {
  compact?: boolean;
}

export const CodeConnectionDiagram: React.FC<CodeConnectionDiagramProps> = ({ compact = false }) => {
  const [selected, setSelected] = useState<DiagramSelectionId>('wire-di');
  const [flowIdx, setFlowIdx] = useState<number>(1);
  const active = SELECTION_DETAILS[selected];

  const handleSelect = (id: DiagramSelectionId) => {
    setSelected(id);
    const idx = FLOW_ORDER.indexOf(id);
    if (idx !== -1) setFlowIdx(idx);
  };

  const handleNextFlow = () => {
    const next = (flowIdx + 1) % FLOW_ORDER.length;
    setFlowIdx(next);
    setSelected(FLOW_ORDER[next]);
  };

  const handleJumpToWalkthrough = (fileId?: string) => {
    if (!fileId) return;
    window.dispatchEvent(new CustomEvent('open-student-file', { detail: fileId }));
    const el = document.getElementById('code');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const isHighlighted = (id: DiagramSelectionId) =>
    selected === id || active.highlightNodes.includes(id);

  const nodeBoxProps = (id: DiagramSelectionId) => {
    const isSel = selected === id;
    const isRel = active.highlightNodes.includes(id);
    return {
      onClick: () => handleSelect(id),
      style: { cursor: 'pointer' },
      stroke: isSel ? SELECTION_DETAILS[id].accent : isRel ? active.accent : 'var(--gb-bg3)',
      strokeWidth: isSel ? 3.2 : isRel ? 2.2 : 1.5,
      fill: isSel ? 'var(--gb-bg1)' : 'var(--gb-bg0-h)',
    };
  };

  const wireStroke = (wireId: DiagramSelectionId, baseColor: string) =>
    isHighlighted(wireId) ? SELECTION_DETAILS[wireId].accent : baseColor;

  const wireWidth = (wireId: DiagramSelectionId) => (selected === wireId ? 4 : isHighlighted(wireId) ? 3 : 2);

  return (
    <div className="gb-card rounded-lg p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--gb-bg2)] pb-4">
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-[var(--gb-fg0)]">
            Interactive Code Connection Diagram ({compact ? 'KISS View' : 'Click Any Box or Arrow'})
          </h3>
          <p className="text-xs text-[var(--gb-fg-muted)]">
            Click any <strong className="text-[var(--gb-fg0)]">file box</strong> OR any{' '}
            <strong className="text-[var(--gb-orange)]">connection arrow</strong> in the diagram to see the exact Python code running across it.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleNextFlow}
            className="px-3 py-1.5 rounded font-mono text-xs font-bold bg-[var(--gb-orange)] text-[#1d2021] hover:opacity-90 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Trace Next ({flowIdx + 1}/{FLOW_ORDER.length})</span>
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

      {/* Interactive Clickable SVG Graph (Boxes + Clickable Arrows!) */}
      <div className="gb-card-hard rounded-lg p-3 sm:p-4 overflow-x-auto">
        <svg
          viewBox="0 0 960 415"
          className="w-full min-w-[700px] h-auto select-none"
          role="img"
          aria-label="Interactive code wiring diagram where both file nodes and connection arrows are clickable"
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
              id="arrow-yellow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--gb-yellow)" />
            </marker>
          </defs>

          {/* Column Phase Backgrounds */}
          <rect
            x="14"
            y="14"
            width="430"
            height="386"
            rx="10"
            fill="none"
            stroke="var(--gb-bg2)"
            strokeDasharray="6 4"
          />
          <text x="28" y="36" fontSize="11" fontFamily="monospace" fontWeight="700" fill="var(--gb-fg-muted)">
            PHASE A · WORLD BUILD &amp; VALIDATION (ONCE PER SEED)
          </text>

          <rect
            x="464"
            y="14"
            width="482"
            height="386"
            rx="10"
            fill="none"
            stroke="var(--gb-bg2)"
            strokeDasharray="6 4"
          />
          <text x="478" y="36" fontSize="11" fontFamily="monospace" fontWeight="700" fill="var(--gb-fg-muted)">
            PHASE B · LIVE TURN LOOP (EVERY ACTION UNTIL EXIT)
          </text>

          {/* CLICKABLE WIRES */}
          {/* Wire 1: terrain -> level (DI) */}
          <g onClick={() => handleSelect('wire-di')} style={{ cursor: 'pointer' }}>
            <path d="M 210 112 L 260 112" fill="none" stroke="transparent" strokeWidth="22" />
            <path
              d="M 214 112 L 254 112"
              fill="none"
              stroke={wireStroke('wire-di', 'var(--gb-aqua)')}
              strokeWidth={wireWidth('wire-di')}
              markerEnd="url(#arrow-aqua)"
            />
            <rect
              x="217"
              y="84"
              width="34"
              height="18"
              rx="4"
              fill={selected === 'wire-di' ? 'var(--gb-aqua)' : 'var(--gb-bg0)'}
              stroke="var(--gb-aqua)"
              strokeWidth="1.2"
            />
            <text
              x="234"
              y="97"
              textAnchor="middle"
              fontSize="10"
              fontFamily="monospace"
              fontWeight="700"
              fill={selected === 'wire-di' ? '#1d2021' : 'var(--gb-aqua)'}
            >
              DI
            </text>
          </g>

          {/* Wire 2: entities -> level */}
          <g onClick={() => handleSelect('wire-entities')} style={{ cursor: 'pointer' }}>
            <path d="M 94 232 L 94 198 L 378 198" fill="none" stroke="transparent" strokeWidth="20" />
            <path
              d="M 94 232 L 94 198 L 325 198 L 325 170"
              fill="none"
              stroke={wireStroke('wire-entities', 'var(--gb-yellow)')}
              strokeWidth={wireWidth('wire-entities')}
              markerEnd="url(#arrow-yellow)"
            />
            <path
              d="M 238 232 L 238 198"
              fill="none"
              stroke={wireStroke('wire-entities', 'var(--gb-yellow)')}
              strokeWidth={wireWidth('wire-entities')}
            />
            <path
              d="M 378 232 L 378 198 L 325 198"
              fill="none"
              stroke={wireStroke('wire-entities', 'var(--gb-yellow)')}
              strokeWidth={wireWidth('wire-entities')}
            />
            <rect
              x="128"
              y="188"
              width="174"
              height="20"
              rx="4"
              fill={selected === 'wire-entities' ? 'var(--gb-yellow)' : 'var(--gb-bg0)'}
              stroke="var(--gb-yellow)"
              strokeWidth="1.2"
            />
            <text
              x="215"
              y="202"
              textAnchor="middle"
              fontSize="10"
              fontFamily="monospace"
              fontWeight="700"
              fill={selected === 'wire-entities' ? '#1d2021' : 'var(--gb-yellow)'}
            >
              *Definition Records
            </text>
          </g>

          {/* Wire 3: level -> engine */}
          <g onClick={() => handleSelect('wire-leveldef')} style={{ cursor: 'pointer' }}>
            <path d="M 432 112 L 490 112" fill="none" stroke="transparent" strokeWidth="24" />
            <path
              d="M 432 112 L 485 112"
              fill="none"
              stroke={wireStroke('wire-leveldef', 'var(--gb-green)')}
              strokeWidth={wireWidth('wire-leveldef')}
              markerEnd="url(#arrow-green)"
            />
            <rect
              x="433"
              y="84"
              width="52"
              height="18"
              rx="4"
              fill={selected === 'wire-leveldef' ? 'var(--gb-green)' : 'var(--gb-bg0)'}
              stroke="var(--gb-green)"
              strokeWidth="1.2"
            />
            <text
              x="459"
              y="97"
              textAnchor="middle"
              fontSize="9.5"
              fontFamily="monospace"
              fontWeight="700"
              fill={selected === 'wire-leveldef' ? '#1d2021' : 'var(--gb-green)'}
            >
              LevelDef
            </text>
          </g>

          {/* Wire 4: engine -> controller (WorldSnapshot) */}
          <g onClick={() => handleSelect('wire-snapshot')} style={{ cursor: 'pointer' }}>
            <path d="M 678 102 L 740 102" fill="none" stroke="transparent" strokeWidth="24" />
            <path
              d="M 678 102 L 736 102"
              fill="none"
              stroke={wireStroke('wire-snapshot', 'var(--gb-purple)')}
              strokeWidth={wireWidth('wire-snapshot')}
              markerEnd="url(#arrow-purple)"
            />
            <rect
              x="680"
              y="74"
              width="58"
              height="18"
              rx="4"
              fill={selected === 'wire-snapshot' ? 'var(--gb-purple)' : 'var(--gb-bg0)'}
              stroke="var(--gb-purple)"
              strokeWidth="1.2"
            />
            <text
              x="709"
              y="87"
              textAnchor="middle"
              fontSize="9.5"
              fontFamily="monospace"
              fontWeight="700"
              fill={selected === 'wire-snapshot' ? '#1d2021' : 'var(--gb-purple)'}
            >
              Snapshot
            </text>
          </g>

          {/* Wire 5: controller -> engine (WorldAction return loop) */}
          <g onClick={() => handleSelect('wire-action')} style={{ cursor: 'pointer' }}>
            <path d="M 835 174 L 835 280 L 580 280 L 580 176" fill="none" stroke="transparent" strokeWidth="24" />
            <path
              d="M 835 174 L 835 280 L 580 280 L 580 176"
              fill="none"
              stroke={wireStroke('wire-action', 'var(--gb-orange)')}
              strokeWidth={wireWidth('wire-action')}
              strokeDasharray="6 4"
              markerEnd="url(#arrow-orange)"
            />
            <rect
              x="600"
              y="266"
              width="218"
              height="24"
              rx="4"
              fill={selected === 'wire-action' ? 'var(--gb-orange)' : 'var(--gb-bg0)'}
              stroke="var(--gb-orange)"
              strokeWidth="1.3"
            />
            <text
              x="709"
              y="282"
              textAnchor="middle"
              fontSize="10.5"
              fontFamily="monospace"
              fontWeight="700"
              fill={selected === 'wire-action' ? '#1d2021' : 'var(--gb-orange)'}
            >
              WorldAction (MOVE / COLLECT / ENGAGE / EXIT)
            </text>
          </g>

          {/* NODE 1: terrain_generator.py */}
          <g {...nodeBoxProps('terrain')}>
            <rect x="28" y="64" width="186" height="96" rx="8" />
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

          <text x="30" y="355" fontSize="11" fontFamily="monospace" fill="var(--gb-fg-muted)">
            Tip: Click any arrow label ("DI", "LevelDef", "Snapshot", "WorldAction") to see its exact code!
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
          <rect x="488" y="320" width="444" height="62" rx="6" fill="var(--gb-bg0-s)" stroke="var(--gb-bg2)" />
          <text x="502" y="342" fontSize="11" fontFamily="monospace" fontWeight="700" fill="var(--gb-aqua)">
            Single-Turn Tick Order:
          </text>
          <text x="502" y="362" fontSize="11" fill="var(--gb-fg)">
            Validate Action → Move/Collect/Engage → Step Patrols (+1 turn) → Collision Check
          </text>
        </svg>
      </div>

      {/* Selected Node / Wire Exact Code Inspector */}
      <div className="gb-card-hard rounded-md p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[var(--gb-bg2)] pb-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="font-bold" style={{ color: active.accent }}>
                {active.kind}
              </span>
              <span className="text-[var(--gb-fg-muted)]">·</span>
              <span className="text-[var(--gb-fg-muted)]">{active.subtitle}</span>
            </div>
            <h4 className="text-base sm:text-lg font-bold text-[var(--gb-fg0)] mt-0.5">
              {active.title}
            </h4>
          </div>

          {!compact && active.walkthroughFileId && (
            <button
              type="button"
              onClick={() => handleJumpToWalkthrough(active.walkthroughFileId)}
              className="px-3 py-1.5 rounded font-mono text-xs font-semibold bg-[var(--gb-bg1)] border border-[var(--gb-bg2)] text-[var(--gb-orange)] hover:border-[var(--gb-orange)] cursor-pointer flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Open Full Annotated File</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* How It Connects Chain */}
        <div className="p-3 rounded bg-[var(--gb-bg0-s)] border border-[var(--gb-bg2)] space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="text-[var(--gb-aqua)] font-semibold">{active.connectsFrom}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[var(--gb-orange)] shrink-0" />
            <span className="text-[var(--gb-green)] font-semibold">{active.connectsTo}</span>
          </div>
          <p className="text-xs sm:text-sm text-[var(--gb-fg)] leading-relaxed">{active.howConnected}</p>
        </div>

        {/* Side-by-Side Exact Python Code Used on Both Ends */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-mono font-bold text-[var(--gb-yellow)]">
              {active.leftCodeTitle}
            </div>
            <pre
              className="rounded p-3 text-xs font-mono overflow-x-auto leading-relaxed border"
              style={{
                backgroundColor: 'var(--gb-code-bg)',
                borderColor: 'var(--gb-code-border)',
                color: 'var(--gb-fg0)',
              }}
            >
              {active.leftCode.join('\n')}
            </pre>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-mono font-bold text-[var(--gb-aqua)]">
              {active.rightCodeTitle}
            </div>
            <pre
              className="rounded p-3 text-xs font-mono overflow-x-auto leading-relaxed border"
              style={{
                backgroundColor: 'var(--gb-code-bg)',
                borderColor: 'var(--gb-code-border)',
                color: 'var(--gb-fg0)',
              }}
            >
              {active.rightCode.join('\n')}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
