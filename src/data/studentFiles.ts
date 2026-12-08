export interface CodeAnnotation {
  id: string;
  title: string;
  startLine: number;
  endLine: number;
  plainEnglish: string;
  whyThisWay: string;
  ifBroken: string;
  lectureLink: string;
}

export interface StudentFileDoc {
  id: string;
  filename: string;
  role: string;
  summary: string;
  complexity: string;
  contractNote: string;
  code: string;
  annotations: CodeAnnotation[];
}

export const STUDENT_FILES: StudentFileDoc[] = [
  {
    id: 'character',
    filename: 'src/student/character.py',
    role: 'Canonical Explorer Identity Wrapper',
    summary:
      'Stores the immutable agent identifier validated through CharacterDefinition. Does not store coordinates or movement logic.',
    complexity: 'O(1) construction and property lookup',
    contractNote: 'Must expose a read-only agent_id string matching CharacterContract.',
    code: `"""TODO: implement your character's immutable, canonical public identity."""
from src.api import CharacterDefinition


class Character:
    """Character(agent_id); expose a read-only str agent_id property."""

    def __init__(self, agent_id: str) -> None:
        # Build the canonical definition up front so bad ids fail immediately.
        self._definition = CharacterDefinition(agent_id)
        self._agent_id = self._definition.agent_id

    @property
    def agent_id(self) -> str:
        return self._agent_id`,
    annotations: [
      {
        id: 'char-init',
        title: 'Fail-fast validation via CharacterDefinition',
        startLine: 8,
        endLine: 11,
        plainEnglish:
          'Instead of just saving raw input, we pass agent_id into the provided CharacterDefinition right inside __init__.',
        whyThisWay:
          'CharacterDefinition trims whitespace and checks that agent_id is a nonempty string, enforcing the project API contract immediately on creation.',
        ifBroken:
          'If we saved raw self._agent_id = agent_id without validating, empty strings like "" or whitespace "  " would sneak through until the runtime adapter rejects them later.',
        lectureLink: 'Data contracts & defensive preconditions before graph traversal.',
      },
      {
        id: 'char-prop',
        title: 'Read-only @property encapsulation',
        startLine: 13,
        endLine: 15,
        plainEnglish:
          'Using @property without a setter lets external code read character.agent_id, while preventing accidental mutation.',
        whyThisWay:
          'The workbench expects immutable canonical identity. Also note there is NO position attribute here — runtime state lives exclusively in WorldSnapshot.',
        ifBroken:
          'Adding a writable setter or storing current row/col inside Character creates stale state that disagrees with WorldSnapshot.agent_position.',
        lectureLink: 'Immutable state representation (Module 7 Section 10).',
      },
    ],
  },
  {
    id: 'artifact',
    filename: 'src/student/artifact.py',
    role: 'Optional Collectible Reward Definition',
    summary:
      'Holds validated artifact_id, Position, and nonnegative integer point value. Collection logic stays in the runtime & controller.',
    complexity: 'O(1) construction and property access',
    contractNote: 'Must expose read-only artifact_id, position, and value via ArtifactContract.',
    code: `"""TODO: implement initial artifact data; introductory gameplay has no artifacts."""
from src.api import ArtifactDefinition, Position


class Artifact:
    """Expose read-only canonical identity, position, and nonnegative value."""

    def __init__(self, artifact_id: str, position: Position, value: int) -> None:
        # Build the canonical definition up front so bad ids/positions and
        # negative values fail immediately instead of being silently clamped.
        definition = ArtifactDefinition(artifact_id, position, value)
        self._artifact_id = definition.artifact_id
        self._position = definition.position
        self._value = definition.value

    @property
    def artifact_id(self) -> str:
        return self._artifact_id

    @property
    def position(self) -> Position:
        return self._position

    @property
    def value(self) -> int:
        return self._value`,
    annotations: [
      {
        id: 'art-init',
        title: 'Strict validation without silent clamping',
        startLine: 8,
        endLine: 14,
        plainEnglish:
          'Delegated validation to ArtifactDefinition rejects negative point values, invalid coordinates, or blank IDs immediately.',
        whyThisWay:
          'Panelists often ask why we do not silently clamp value = max(0, value). Silent clamping hides bugs in tests and violates ContractViolation expectations.',
        ifBroken:
          'Clamping negative values to 0 or mutating Position breaks unit tests expecting an immediate exception on invalid specs.',
        lectureLink: 'Input normalization & invariant checking (Module 8 Section 2).',
      },
      {
        id: 'art-props',
        title: 'Pure initial data (no collected flag)',
        startLine: 16,
        endLine: 26,
        plainEnglish:
          'Artifact only describes where the reward starts and how much it is worth — never whether it has been picked up yet.',
        whyThisWay:
          'Runtime tracking of collected items lives in WorldSnapshot.collected_artifact_ids so levels remain immutable definitions.',
        ifBroken:
          'Putting a mutable is_collected flag on Artifact breaks replayability and causes controller state to desync from the engine.',
        lectureLink: 'Separation of static graph/map data from dynamic search state (Module 7).',
      },
    ],
  },
  {
    id: 'enemy',
    filename: 'src/student/enemy.py',
    role: 'Static Blocker & Encounter Cost Definition',
    summary:
      'Models an obstacle enemy at a fixed tile with a deterministic encounter_penalty added to total cost when engaged.',
    complexity: 'O(1) validation and read-only getters',
    contractNote: 'No HP, damage, or RNG combat — engagement simply adds encounter_penalty once.',
    code: `"""TODO: implement initial enemy data; introductory gameplay has no enemies."""
from src.api import EnemyDefinition, Position


class Enemy:
    """Expose read-only identity, position, and nonnegative encounter penalty."""

    def __init__(self, enemy_id: str, position: Position, encounter_penalty: int) -> None:
        # Mirror Character/Artifact: validate through the canonical definition so
        # bad ids/positions and negative penalties fail immediately.
        definition = EnemyDefinition(enemy_id, position, encounter_penalty)
        self._enemy_id = definition.enemy_id
        self._position = definition.position
        self._encounter_penalty = definition.encounter_penalty

    @property
    def enemy_id(self) -> str:
        return self._enemy_id

    @property
    def position(self) -> Position:
        return self._position

    @property
    def encounter_penalty(self) -> int:
        return self._encounter_penalty`,
    annotations: [
      {
        id: 'enm-init',
        title: 'Deterministic penalty instead of RPG combat',
        startLine: 8,
        endLine: 14,
        plainEnglish:
          'Validates enemy_id, Position, and nonnegative encounter_penalty through EnemyDefinition.',
        whyThisWay:
          'In this algorithmic engine, static enemies act as weighted graph barriers: clearing one costs 1 action (ENGAGE) plus encounter_penalty points.',
        ifBroken:
          'Adding random attack rolls or HP would make shortest-path planning non-deterministic and break the scoring contract.',
        lectureLink: 'Weighted graph edge costs (Module 7 Section 5 & Exercise 8).',
      },
    ],
  },
  {
    id: 'terrain_generator',
    filename: 'src/student/terrain_generator.py',
    role: 'Deterministic Seeded Topology & Tree Builder',
    summary:
      'Generates repeatable "." floor and "#" wall grids using a local Random(seed) across Straight, Bent, Branching Tree, and General topologies.',
    complexity: 'O(target · attempts) bounded frontier expansion',
    contractNote: 'Must return identical Terrain for identical (specification, seed) across fresh instances.',
    code: `"""TODO: generate canonical terrain deterministically from specification and seed."""
import random

from src.api import Terrain, TerrainGenerationSpec, TerrainTopology


class TerrainGenerator:
    """Keep state local; identical inputs must also agree across fresh instances."""

    def __init__(self) -> None:
        self._last_seed = None
        self._last_spec = None
        self._generated = 0

    @staticmethod
    def _neighbors(row, column):
        return ((row - 1, column), (row + 1, column),
                (row, column - 1), (row, column + 1))

    def _straight_path(self, rng, rows, columns, target):
        # A single line of floor on one axis. Prefer horizontal when it fits.
        if columns >= target:
            row = rng.randrange(rows)
            start_column = rng.randrange(0, columns - target + 1)
            return {(row, column) for column in range(start_column, start_column + target)}
        column = rng.randrange(columns)
        start_row = rng.randrange(0, rows - target + 1)
        return {(row, column) for row in range(start_row, start_row + target)}

    def _bent_path(self, rng, rows, columns, target):
        # One L-shape spanning both axes: a horizontal arm plus a vertical arm
        # sharing the corner, with total open cells == target.
        for _ in range(200):
            row = rng.randrange(rows)
            column = rng.randrange(columns)
            # horizontal length h in [2, columns-column], vertical v in [2, rows-row]
            # with h + v - 1 == target.
            v_min, v_max = 2, rows - row
            h_min, h_max = 2, columns - column
            low = max(h_min, target + 1 - v_max)
            high = min(h_max, target + 1 - v_min)
            if low <= high:
                h = rng.randint(low, high)
                v = target + 1 - h
                cells = {(row, c) for c in range(column, column + h)}
                cells |= {(r, column) for r in range(row + 1, row + v)}
                return cells
        # Degenerate fallback; real BENT specs always fit.
        return self._straight_path(rng, rows, columns, target)

    def _grow_tree(self, rng, rows, columns, target, acyclic=False):
        # Grow a connected region by expanding a random frontier. For a tree,
        # a new cell may touch exactly one open neighbor, which prevents cycles.
        start = (rng.randrange(rows), rng.randrange(columns))
        opened = {start}
        frontier = [neighbor for neighbor in self._neighbors(*start)
                    if 0 <= neighbor[0] < rows and 0 <= neighbor[1] < columns]
        while len(opened) < target and frontier:
            index = rng.randrange(len(frontier))
            cell = frontier.pop(index)
            connections = [neighbor for neighbor in self._neighbors(*cell)
                           if neighbor in opened]
            if acyclic and len(connections) != 1:
                continue
            if not connections:
                continue
            opened.add(cell)
            for neighbor in self._neighbors(*cell):
                if (0 <= neighbor[0] < rows and 0 <= neighbor[1] < columns
                        and neighbor not in opened and neighbor not in frontier):
                    frontier.append(neighbor)
        return opened

    @staticmethod
    def _has_branch(opened):
        for row, column in opened:
            degree = sum((neighbor in opened) for neighbor in ((row - 1, column), (row + 1, column), (row, column - 1), (row, column + 1)))
            if degree >= 3:
                return True
        return False

    def generate_terrain(self, specification: TerrainGenerationSpec, seed: int) -> Terrain:
        self._last_seed = seed
        self._last_spec = specification
        self._generated += 1
        rng = random.Random(seed)
        rows, columns = specification.rows, specification.columns
        low, high = specification.min_open_tiles, specification.max_open_tiles
        max_cells = rows * columns
        target = min(high, max_cells) if low <= high else min(low, max_cells)
        if low != high:
            target = rng.randint(low, min(high, max_cells))
        topology = specification.topology
        if topology is TerrainTopology.STRAIGHT_PATH:
            opened = self._straight_path(rng, rows, columns, target)
        elif topology is TerrainTopology.BENT_PATH:
            opened = self._bent_path(rng, rows, columns, target)
        elif topology is TerrainTopology.BRANCHING_TREE:
            # Grow candidate trees until one hits the target open count and
            # contains a degree-3 branch. Each attempt advances the same seeded
            # rng, so the result stays deterministic.
            attempts = max(specification.max_attempts * 4, 8)
            opened = self._grow_tree(rng, rows, columns, target, acyclic=True)
            for _ in range(attempts):
                if len(opened) == target and self._has_branch(opened):
                    break
                opened = self._grow_tree(rng, rows, columns, target, acyclic=True)
        else:
            opened = self._grow_tree(rng, rows, columns, target)
        grid = [['#'] * columns for _ in range(rows)]
        for row, column in opened:
            grid[row][column] = '.'
        return Terrain(terrain_rows=tuple(''.join(entry) for entry in grid))`,
    annotations: [
      {
        id: 'tg-bent',
        title: 'L-shape algebra: h + v - 1 == target',
        startLine: 30,
        endLine: 47,
        plainEnglish:
          'Picks a corner (row, column) and solves for valid horizontal (h >= 2) and vertical (v >= 2) arm lengths whose overlap at the corner equals target open tiles.',
        whyThisWay:
          'Because both arms share the corner cell, total cells = h + v - 1. Solving the exact interval [low, high] guarantees a valid single bend without trial-and-error waste.',
        ifBroken:
          'Forgetting "- 1" produces target + 1 open cells; setting h_min = 1 could collapse into a straight line instead of a bent path.',
        lectureLink: 'Constraint satisfaction & clean grid indexing.',
      },
      {
        id: 'tg-tree',
        title: 'Tree Invariant: len(connections) == 1',
        startLine: 51,
        endLine: 72,
        plainEnglish:
          'Expands a random frontier from a seed tile. When acyclic=True, a candidate tile is ONLY carved open if it touches exactly ONE already-open tile.',
        whyThisWay:
          'By Module 7 Section 1 & Topic 6, a connected graph with no cycles (a Tree) has a unique simple route between any two tiles. Opening a tile that touches 2 open tiles would close a cycle!',
        ifBroken:
          'Removing `len(connections) != 1` turns the branching tree into a messy open room with 2x2 loops, violating TREE topology specs.',
        lectureLink: 'Topic 6 (Trees) & Module 7 (Why a tree has a unique route, p. 3–4).',
      },
      {
        id: 'tg-branch',
        title: 'Degree >= 3 Branch Detection & Seeded Retries',
        startLine: 74,
        endLine: 108,
        plainEnglish:
          '_has_branch checks if at least one floor tile has 3 or 4 open orthogonal neighbors. If a tree ends up as a plain unbranched corridor, we retry using the same local rng.',
        whyThisWay:
          'A tree with max degree 2 is just a path! Requiring degree >= 3 guarantees a true fork/junction. Reusing the local `rng = random.Random(seed)` guarantees fresh instances stay 100% deterministic.',
        ifBroken:
          'Using Python global `random.randint(...)` instead of `rng = random.Random(seed)` leaks state between runs and fails determinism tests.',
        lectureLink: 'Topic 6 Part I (Node degree, internal nodes vs leaves).',
      },
    ],
  },
  {
    id: 'level_generator',
    filename: 'src/student/level_generator.py',
    role: 'Dependency-Injected World & Entity Assembler',
    summary:
      'Delegates terrain creation to an injected TerrainGeneratorContract, selects valid Start/Exit endpoints, and places Artifacts and Enemies deterministically.',
    complexity: 'O(R·C) grid scan + O(N) Fisher-Yates shuffle',
    contractNote: 'Must retain and call the injected terrain_generator; never instantiates its own.',
    code: `"""TODO: build a canonical level using the injected terrain generator."""
import random

from src.api import (
    ArtifactDefinition, CharacterDefinition, EnemyDefinition, LevelDefinition,
    LevelSpecification, Position, TerrainGeneratorContract, TerrainTopology,
)


class LevelGenerator:
    """Use the supplied TerrainGeneratorContract; do not instantiate a replacement."""

    def __init__(self, terrain_generator: TerrainGeneratorContract) -> None:
        self._generator = terrain_generator

    def _open_tiles(self, terrain):
        return [
            (row, column)
            for row in range(terrain.rows)
            for column in range(terrain.columns)
            if terrain.is_traversable(Position(row, column))
        ]

    def _degree_one(self, terrain, open_tiles):
        result = []
        for row, column in open_tiles:
            degree = sum(
                (row + dr, column + dc) in open_tiles
                for dr, dc in ((0, 1), (0, -1), (1, 0), (-1, 0))
            )
            if degree == 1:
                result.append((row, column))
        return result

    def _pick_endpoints(self, rng, specification, terrain, open_tiles):
        topology = specification.terrain_spec.topology
        if topology in (TerrainTopology.STRAIGHT_PATH, TerrainTopology.BENT_PATH):
            ends = self._degree_one(terrain, open_tiles)
            if len(ends) >= 2:
                return Position(*ends[0]), Position(*ends[1])
        # General / tree: start at the top-left open tile, then choose an exit
        # whose route distance fits the requested bounds.
        start = Position(*open_tiles[0])
        low, high = specification.min_route_moves, specification.max_route_moves
        for row, column in open_tiles[1:]:
            candidate = Position(row, column)
            if low <= candidate.manhattan_distance(start) <= high:
                return start, candidate
        return start, Position(*open_tiles[-1])

    def _place_entities(self, rng, specification, open_tiles, start, exit_pos):
        start_pair = (start.row, start.column)
        exit_pair = (exit_pos.row, exit_pos.column)
        artifact_blocked = set()
        enemy_blocked = {start_pair}  # enemies never occupy the start
        if not specification.allow_entities_on_endpoints:
            artifact_blocked |= {start_pair, exit_pair}
            enemy_blocked.add(exit_pair)
        artifact_pool = [tile for tile in open_tiles if tile not in artifact_blocked]
        enemy_pool = [tile for tile in open_tiles if tile not in enemy_blocked]
        rng.shuffle(artifact_pool)
        rng.shuffle(enemy_pool)
        used = set()
        artifacts = []
        for index in range(specification.artifact_count):
            if not artifact_pool:
                break
            tile = artifact_pool.pop()
            if not specification.allow_entity_overlap:
                while tile in used and artifact_pool:
                    tile = artifact_pool.pop()
                if tile in used:
                    break
            used.add(tile)
            value = rng.randint(specification.artifact_value_min, specification.artifact_value_max)
            artifacts.append(ArtifactDefinition(f"ART-{index + 1}", Position(*tile), value))
        enemies = []
        for index in range(specification.enemy_count):
            if not enemy_pool:
                break
            tile = enemy_pool.pop()
            if not specification.allow_entity_overlap:
                while tile in used and enemy_pool:
                    tile = enemy_pool.pop()
                if tile in used:
                    break
            used.add(tile)
            penalty = rng.randint(specification.enemy_penalty_min, specification.enemy_penalty_max)
            enemies.append(EnemyDefinition(f"ENM-{index + 1}", Position(*tile), penalty))
        return tuple(artifacts), tuple(enemies)

    def generate_level(self, specification: LevelSpecification, seed: int) -> LevelDefinition:
        rng = random.Random(seed)
        terrain = self._generator.generate_terrain(specification.terrain_spec, seed)
        open_tiles = self._open_tiles(terrain)
        start, exit_pos = self._pick_endpoints(rng, specification, terrain, open_tiles)
        artifacts, enemies = self._place_entities(rng, specification, open_tiles, start, exit_pos)
        return LevelDefinition(
            level_id=specification.level_id,
            profile_id=specification.profile_id,
            seed=seed,
            terrain=terrain,
            start=start,
            exit=exit_pos,
            character=CharacterDefinition(specification.agent_id),
            artifacts=artifacts,
            enemies=enemies,
        )`,
    annotations: [
      {
        id: 'lg-di',
        title: 'Dependency Injection via __init__',
        startLine: 13,
        endLine: 15,
        plainEnglish:
          'Receives any TerrainGeneratorContract (yours OR the workbench’s Provided terrain generator) and stores it in self._generator.',
        whyThisWay:
          'Allows the instructor/workbench to swap in a reference terrain generator when testing LevelGenerator independently.',
        ifBroken:
          'Writing `self._generator = TerrainGenerator()` inside LevelGenerator fails the workbench’s "Provided terrain generator" dependency test.',
        lectureLink: 'Interface abstraction & modular contracts.',
      },
      {
        id: 'lg-endpoints',
        title: 'Degree-1 Leaves & Manhattan Distance Bounds',
        startLine: 24,
        endLine: 49,
        plainEnglish:
          'For straight and bent paths, endpoints are the two degree-1 leaf tiles. For trees/general grids, it picks an exit whose Manhattan distance fits [min_route_moves, max_route_moves].',
        whyThisWay:
          'In Topic 6 (Trees), a degree-1 node is a leaf/tip of a branch. Note a subtle trade-off to mention at defense: on a winding tree, actual shortest-path distance can exceed Manhattan distance!',
        ifBroken:
          'Placing start == exit or ignoring endpoint distance bounds causes immediate trivial 0-move worlds or admission failures.',
        lectureLink: 'Topic 6 Part I (Leaves of a tree) & Module 7 (Shortest path vs heuristic distance).',
      },
      {
        id: 'lg-entities',
        title: 'Safe Placement Pools & Deterministic Shuffling',
        startLine: 51,
        endLine: 90,
        plainEnglish:
          'Never puts an enemy on the start tile, respects allow_entities_on_endpoints and allow_entity_overlap, and shuffles candidate tiles with the seeded rng.',
        whyThisWay:
          'Putting an enemy on the start tile would block/collide with the explorer at turn 0. Using a `used` set cleanly enforces non-overlap in O(1) lookup time.',
        ifBroken:
          'Allowing an enemy on start makes the world invalid; mutating or sampling without `used` lets an artifact and enemy spawn on the exact same square when overlap is forbidden.',
        lectureLink: 'Set membership O(1) filtering & deterministic Fisher-Yates shuffle.',
      },
    ],
  },
  {
    id: 'controller',
    filename: 'src/student/controller.py',
    role: 'Dijkstra State-Space Planner & Turn Controller',
    summary:
      'Models the grid + time + defeated enemies as a weighted state-space graph and runs heapq Dijkstra to compute the minimum-cost action sequence to the exit.',
    complexity: 'O(E_state log V_state) over (position, turn, defeated_frozenset)',
    contractNote: 'Must return one WorldAction per turn; patrols cannot be engaged and advance on every accepted action.',
    code: `"""TODO: select one public action from each immutable world observation."""
import heapq

from src.api import Position, WorldAction, WorldActionType, WorldSnapshot


class AgentController:
    """A new controller is constructed for each run; arrival still needs EXIT."""

    def __init__(self) -> None:
        self.turn_count = 0

    @staticmethod
    def _patrol_position(patrol, turn):
        # The patrol moves once per accepted action, so its phase at \`turn\` is
        # purely a function of the schedule and the number of accepted actions.
        phase = (patrol.initial_phase + turn) % len(patrol.positions)
        return patrol.positions[phase]

    def _patrol_cells(self, state, turn):
        return [self._patrol_position(patrol, turn) for patrol in state.level.patrols]

    def _static_enemies(self, state):
        # Enemies that own a patrol are dynamic and cannot be engaged; only the
        # remaining static, undefeated enemies are clearable blockers.
        patrol_ids = {patrol.enemy_id for patrol in state.level.patrols}
        return [
            enemy for enemy in state.level.enemies
            if enemy.enemy_id not in state.defeated_enemy_ids
            and enemy.enemy_id not in patrol_ids
        ]

    def _plan(self, state):
        """Lowest-cost path over (position, turn, defeated) states.

        Every accepted action advances the patrol clock by one turn, so routes
        are planned against the *future* positions of each patrol, not just the
        current snapshot. Static enemies are entered by ENGAGEing them first
        (which costs one action plus the encounter penalty); patrols are never
        engaged — only timed around. Total cost is actions plus encounter
        penalties, matching the workbench's scoring. Returns a list of
        (action_type, target_id) steps, or None if the exit is unreachable.
        """
        limit = state.deadline_turn if state.deadline_turn is not None else state.max_turns
        start_defeated = frozenset(state.defeated_enemy_ids)
        static_enemies = self._static_enemies(state)
        start = (state.agent_position, state.turn, start_defeated)
        dist = {start: 0}
        previous = {start: None}
        pending = [(0, start)]
        goal = None
        moves = ((0, 1, WorldActionType.MOVE_EAST), (0, -1, WorldActionType.MOVE_WEST),
                 (1, 0, WorldActionType.MOVE_SOUTH), (-1, 0, WorldActionType.MOVE_NORTH))
        while pending:
            cost, current = heapq.heappop(pending)
            if current not in dist or cost > dist[current]:
                continue
            position, turn, defeated = current
            if position == state.level.exit:
                goal = current
                break
            if turn + 1 >= limit:
                continue
            patrol_now = self._patrol_cells(state, turn)
            patrol_next = self._patrol_cells(state, turn + 1)
            for step_row, step_column, action_type in moves:
                step = Position(position.row + step_row, position.column + step_column)
                if not state.level.terrain.is_traversable(step):
                    continue
                # The next tile must be clear now and clear right after the move
                # advances the patrol clock (otherwise the agent collides).
                if step in patrol_now or step in patrol_next:
                    continue
                # A static enemy cell is entered only after ENGAGEing it, so it
                # is not a plain-move destination.
                if any(enemy.enemy_id not in defeated and enemy.position == step
                       for enemy in static_enemies):
                    continue
                node = (step, turn + 1, defeated)
                if cost + 1 < dist.get(node, float("inf")):
                    dist[node] = cost + 1
                    previous[node] = (current, action_type, None)
                    heapq.heappush(pending, (cost + 1, node))
            # Staying put for one accepted action (ENGAGE / WAIT) is only safe if
            # no patrol is here now and none arrives afterwards.
            if position not in patrol_now and position not in patrol_next:
                for enemy in static_enemies:
                    if (enemy.enemy_id not in defeated
                            and abs(enemy.position.row - position.row)
                            + abs(enemy.position.column - position.column) == 1):
                        node = (position, turn + 1, defeated | {enemy.enemy_id})
                        step_cost = cost + 1 + enemy.encounter_penalty
                        if step_cost < dist.get(node, float("inf")):
                            dist[node] = step_cost
                            previous[node] = (current, WorldActionType.ENGAGE, enemy.enemy_id)
                            heapq.heappush(pending, (step_cost, node))
                if WorldActionType.WAIT in state.allowed_actions:
                    node = (position, turn + 1, defeated)
                    if cost + 1 < dist.get(node, float("inf")):
                        dist[node] = cost + 1
                        previous[node] = (current, WorldActionType.WAIT, None)
                        heapq.heappush(pending, (cost + 1, node))
        if goal is None:
            return None
        steps = []
        current = goal
        while current != start:
            current, action_type, target = previous[current]
            steps.append((action_type, target))
        steps.reverse()
        return steps

    def choose_action(self, state, agent_id) -> WorldAction:
        self.turn_count += 1
        position = state.agent_position
        # If we are standing on the exit tile, leave.
        if position == state.level.exit:
            return WorldAction(action_type=WorldActionType.EXIT)
        # Collect an uncollected artifact on this tile, as long as no patrol is
        # about to arrive on this cell after the collection advances the clock.
        for artifact in state.level.artifacts:
            if (artifact.artifact_id not in state.collected_artifact_ids
                    and artifact.position == position
                    and position not in self._patrol_cells(state, state.turn + 1)):
                return WorldAction(action_type=WorldActionType.COLLECT, target_id=artifact.artifact_id)
        plan = self._plan(state)
        if plan:
            action_type, target_id = plan[0]
            return WorldAction(action_type=action_type, target_id=target_id)
        return WorldAction.wait()`,
    annotations: [
      {
        id: 'ctrl-patrol',
        title: 'Modulo Arithmetic for Cyclic Patrol Timing',
        startLine: 13,
        endLine: 21,
        plainEnglish:
          'Computes any patrol’s exact position at any future `turn` using `(initial_phase + turn) % len(positions)`.',
        whyThisWay:
          'Every accepted action advances the patrol clock by 1. Modulo arithmetic predicts future hazard positions in O(1) without simulating an entire world copy.',
        ifBroken:
          'Only checking `state.enemy_observations` (the current turn) walks straight into a patrol that steps onto your target tile right after you move!',
        lectureLink: 'Modulo periodicity & time-indexed graph states (Module 7 Section 10).',
      },
      {
        id: 'ctrl-state',
        title: 'State-Space Vertex: (position, turn, defeated)',
        startLine: 44,
        endLine: 58,
        plainEnglish:
          'Instead of marking only (row, col) as visited, Dijkstra keys every node by `(position, turn, frozenset(defeated))`.',
        whyThisWay:
          'Just like Module 7’s `(room, has_key)` state model, you may need to revisit a tile at a later `turn` (after a patrol leaves) or after `defeated` changes when clearing a static enemy.',
        ifBroken:
          'Using only `position` as the key blocks WAITing for a patrol to pass and fails when clearing an enemy opens a previously blocked corridor.',
        lectureLink: 'Module 7 Section 10 ("Every variable that changes what a later action can do must be part of the state").',
      },
      {
        id: 'ctrl-dijkstra',
        title: 'Weighted Relaxation & Two-Turn Patrol Safety Check',
        startLine: 64,
        endLine: 96,
        plainEnglish:
          'Moves cost +1; ENGAGE costs `1 + enemy.encounter_penalty`. Before stepping onto `step`, checks BOTH `patrol_now` and `patrol_next`.',
        whyThisWay:
          'Per API rules, moves validate against occupancy at action start (`patrol_now`), then patrols step (`patrol_next`) before collision checks. Checking both guarantees zero collisions! Weighted Dijkstra picks a 9-step clear detour over a 4-action + 6-penalty (=10) enemy.',
        ifBroken:
          'Plain unweighted BFS (hop count) blindly fights the enemy because 4 actions < 9 actions, losing points on Base Case 7.',
        lectureLink: 'Module 7 Sec 5 (BFS vs Weighted Shortest Path) & Module 8 DP Relaxation + Backpointer Witness.',
      },
      {
        id: 'ctrl-choose',
        title: 'EXIT Reserve, Turn Budget & Opportunistic COLLECT',
        startLine: 113,
        endLine: 130,
        plainEnglish:
          'At the exit -> immediately EXIT. Standing on an uncollected artifact safely -> COLLECT. Otherwise execute `plan[0]` from `_plan(state)`.',
        whyThisWay:
          'Notice line 62 checks `turn + 1 >= limit` so there is always 1 action left in the budget for EXIT! Also notice an honest defense insight: `_plan` minimizes exit cost without detouring for off-path artifacts, while `choose_action` grabs any artifact along the optimal path.',
        ifBroken:
          'Not reserving 1 turn for EXIT reaches the exit tile on `limit` and times out before returning EXIT.',
        lectureLink: 'Optimal substructure witness playback (Module 8 Section 7).',
      },
    ],
  },
];
