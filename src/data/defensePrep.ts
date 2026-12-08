export interface DefenseQA {
  id: string;
  category: 'Architecture' | 'Trees & Generators' | 'Dijkstra & Patrols' | 'Edge Cases & Trade-offs';
  question: string;
  shortAnswer: string;
  technicalProof: string;
  fileRef: string;
}

export interface SharedStudyPillar {
  id: string;
  title: string;
  filesCovered: string[];
  defenseQuestion: string;
  testedFinding: string;
}

export interface WeakSpot {
  id: string;
  title: string;
  severity: 'High' | 'Medium';
  finding: string;
  howToAnswerOrFix: string;
}

export interface HotsQuestion {
  id: string;
  level: 'Analyze' | 'Evaluate' | 'Create';
  question: string;
  answer: string;
}

export interface ApiContractRow {
  protocol: string;
  studentClass: string;
  requirement: string;
}

export interface BaseCaseRow {
  caseNum: number;
  title: string;
  goal: string;
  howCodeHandlesIt: string;
}

export interface ActionRow {
  name: string;
  effect: string;
  target: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceHint: string;
}

export const SHARED_STUDY_PILLARS: SharedStudyPillar[] = [
  {
    id: 'pillar-terrain',
    title: 'Map Geometry, Seeded RNG & Tree Invariants',
    filesCovered: ['terrain_generator.py'],
    defenseQuestion: 'What happens with an impossible terrain request?',
    testedFinding:
      'A 6-tile straight path in a 5×5 grid raises ValueError; a 9-tile tree in 3×3 silently stops at 7 tiles with no branch. Better long-term fix: raise GenerationFailure explicitly.',
  },
  {
    id: 'pillar-level',
    title: 'Dependency Injection, Endpoints & Entity Spawning',
    filesCovered: ['level_generator.py'],
    defenseQuestion: 'Does every exit strictly respect the route move bounds?',
    testedFinding:
      'On 7×7 trees with 6–10 move bounds, 27 out of 200 seeds exceeded the actual shortest-path move bounds because `_pick_endpoints` checks Manhattan distance rather than BFS path length.',
  },
  {
    id: 'pillar-entities',
    title: 'Static Blockers (Enemies) & Collectible Rewards',
    filesCovered: ['enemy.py', 'artifact.py'],
    defenseQuestion: 'Why validate through src.api definitions and expose only getters?',
    testedFinding:
      'Invalid data (blank IDs, negative values, negative penalties) fails immediately at construction, keeping one canonical rule source with zero public setters.',
  },
  {
    id: 'pillar-controller',
    title: 'Weighted Dijkstra State-Space Planner & Patrol Timing',
    filesCovered: ['controller.py'],
    defenseQuestion: 'Does your agent go out of its way to grab high-value artifacts?',
    testedFinding:
      'No — `_plan` only optimizes reaching the exit. It skips a 20-point artifact even 1 row off the path (and if an artifact sits on the exit tile itself, `EXIT` priority runs first).',
  },
  {
    id: 'pillar-character',
    title: 'Immutable Explorer Identity & WorldSnapshot Sync',
    filesCovered: ['character.py', 'src.api'],
    defenseQuestion: 'Why is position not stored inside the Character class?',
    testedFinding:
      '`WorldSnapshot.agent_position` is the single source of truth each turn, preventing duplicate stale coordinates from going out of sync.',
  },
];

export const API_CONTRACTS: ApiContractRow[] = [
  {
    protocol: 'CharacterContract',
    studentClass: 'Character(agent_id)',
    requirement: 'Read-only agent_id: str',
  },
  {
    protocol: 'ArtifactContract',
    studentClass: 'Artifact(artifact_id, position, value)',
    requirement: 'Read-only artifact_id, position: Position, value: int (>= 0)',
  },
  {
    protocol: 'EnemyContract',
    studentClass: 'Enemy(enemy_id, position, encounter_penalty)',
    requirement: 'Read-only enemy_id, position: Position, encounter_penalty: int (>= 0)',
  },
  {
    protocol: 'AgentControllerContract',
    studentClass: 'AgentController()',
    requirement: 'choose_action(self, state: WorldSnapshot, agent_id: str) -> WorldAction',
  },
  {
    protocol: 'TerrainGeneratorContract',
    studentClass: 'TerrainGenerator()',
    requirement: 'generate_terrain(self, specification: TerrainGenerationSpec, seed: int) -> Terrain',
  },
  {
    protocol: 'LevelGeneratorContract',
    studentClass: 'LevelGenerator(terrain_generator)',
    requirement: 'generate_level(self, specification: LevelSpecification, seed: int) -> LevelDefinition',
  },
];

export const BASE_CASES: BaseCaseRow[] = [
  {
    caseNum: 1,
    title: 'Straight path',
    goal: 'Walk to the exit and explicitly return EXIT without overshooting.',
    howCodeHandlesIt: 'Dijkstra walks straight to exit; choose_action returns EXIT once on state.level.exit.',
  },
  {
    caseNum: 2,
    title: 'Bent path',
    goal: 'Turn corners dynamically using coordinates instead of a fixed direction.',
    howCodeHandlesIt: 'Recomputing from state.agent_position each callback handles every bend naturally.',
  },
  {
    caseNum: 3,
    title: 'Path with artifacts',
    goal: 'Return COLLECT with artifact_id while standing on it (walking onto it does not collect).',
    howCodeHandlesIt: 'Priority 2 in choose_action checks collected_artifact_ids and emits COLLECT.',
  },
  {
    caseNum: 4,
    title: 'Bent path with artifacts',
    goal: 'Collect along a bend without losing your place in the route.',
    howCodeHandlesIt: 'Collects on the reward tile, then resumes Dijkstra from the current state next turn.',
  },
  {
    caseNum: 5,
    title: 'Cyclic path',
    goal: 'Avoid endless loops while permitting valid backtracking.',
    howCodeHandlesIt: 'State tuple (position, turn, defeated) strictly increases turn up to limit.',
  },
  {
    caseNum: 6,
    title: 'Path with an enemy',
    goal: 'Stop adjacent, ENGAGE enemy_id (+1 action + penalty), then step onto cleared tile.',
    howCodeHandlesIt: '_plan weights ENGAGE edges by 1 + encounter_penalty and updates defeated frozenset.',
  },
  {
    caseNum: 7,
    title: 'Enemy vs longer clear route',
    goal: 'Compare total cost (actions + penalty) rather than hop count alone.',
    howCodeHandlesIt: 'Dijkstra picks the 9-cost outer clear route over the 10-cost enemy shortcut.',
  },
];

export const ACTIONS_REFERENCE: ActionRow[] = [
  {
    name: 'MOVE_NORTH / SOUTH / WEST / EAST',
    effect: 'Move 1 tile if in-bounds floor and unoccupied by undefeated enemy at action start.',
    target: 'None',
  },
  {
    name: 'COLLECT',
    effect: 'Collect artifact on current tile once (+1 action, stay in place).',
    target: 'artifact_id',
  },
  {
    name: 'ENGAGE',
    effect: 'Defeat adjacent static enemy once (+1 action + encounter_penalty, stay in place).',
    target: 'enemy_id',
  },
  {
    name: 'WAIT',
    effect: 'Consume 1 turn without moving (still vulnerable if a patrol steps onto your tile).',
    target: 'None',
  },
  {
    name: 'EXIT',
    effect: 'Complete attempt while standing on exit (counts as 1 action; completes before patrol step).',
    target: 'None',
  },
  {
    name: 'INTERACT',
    effect: 'Present in enum but disabled in public rules — never return it (illegal action terminates run).',
    target: 'Disabled',
  },
];

export const WEAK_SPOTS: WeakSpot[] = [
  {
    id: 'ws-1',
    title: 'Planner does not detour for off-route artifacts',
    severity: 'High',
    finding:
      '`_plan` checks only `position == state.level.exit` and never puts `collected_artifact_ids` inside the Dijkstra state. A 20-pt artifact 1 tile off the path (or even sitting on the exit tile) is skipped.',
    howToAnswerOrFix:
      'State honestly that `_plan` optimizes exit cost, not maximum score. Fix: include `collected` in state `(position, turn, defeated, collected)` and optimize `reward - 5 * cost`.',
  },
  {
    id: 'ws-2',
    title: 'Manhattan distance vs actual BFS route length in LevelGenerator',
    severity: 'High',
    finding:
      'On winding `BRANCHING_TREE` maps, Manhattan distance underestimates true walking steps. Testing 200 seeds on 7×7 trees (bounds 6–10) showed 27 seeds exceeded `max_route_moves`.',
    howToAnswerOrFix:
      'Acknowledge this trade-off and explain the clean repair: run a quick BFS from `start` inside `_pick_endpoints` to measure exact shortest-path steps.',
  },
  {
    id: 'ws-3',
    title: 'Impossible terrain specs fail silently or raise ValueError',
    severity: 'Medium',
    finding:
      'A 6-tile straight path in a 5×5 grid raises `ValueError` (`randrange` empty range), while a 9-tile tree in 3×3 stops at 7 tiles with no degree-3 branch instead of raising `GenerationFailure`.',
    howToAnswerOrFix:
      'Explain we can validate feasibility up front and raise `src.api.GenerationFailure` when target open count or branch count cannot be satisfied.',
  },
  {
    id: 'ws-4',
    title: 'Exponential 2^k scaling with many static enemies',
    severity: 'Medium',
    finding:
      'With `C` floor cells, `T` turn limit, and `k` static enemies, worst-case state count is `V = C · T · 2^k`. At `k = 20`, `2^k` reaches ~1,000,000 combinations per cell and turn.',
    howToAnswerOrFix:
      'Defend it clearly: `k` is small in puzzle maps, and for large `k` you can track only enemies actually blocking corridors or prune dominated states.',
  },
  {
    id: 'ws-5',
    title: 'Confirm live scoring formula in Workbench before defense',
    severity: 'Medium',
    finding:
      'The study guide cites `artifacts - (actions + penalties)`, whereas project docs cite `5-point deduction per excess cost unit` (`Final = artifact_points - 5 * (total_cost - baseline)`).',
    howToAnswerOrFix:
      'Check Help -> How points work on the live workbench before presenting, and note that `baseline_cost` and `zero_score_excess` come from `WorldSnapshot` (not computed by student code).',
  },
  {
    id: 'ws-6',
    title: 'Nine enum action types vs seven (never return INTERACT)',
    severity: 'Medium',
    finding:
      'The `WorldActionType` enum actually defines 9 members (4 moves, COLLECT, INTERACT, ENGAGE, WAIT, EXIT), even though `INTERACT` is disabled in public rules.',
    howToAnswerOrFix:
      'Be accurate during defense: 8 usable public actions, 9 total enum members, and returning `INTERACT` or any bare string immediately terminates the run.',
  },
];

export const HOTS_QUESTIONS: HotsQuestion[] = [
  {
    id: 'hots-1',
    level: 'Analyze',
    question: 'Why would BFS give a wrong answer in your world?',
    answer:
      'BFS only minimizes action count (hops). Because ENGAGE costs 1 action PLUS encounter_penalty, a path with fewer actions can have a much higher total cost than a longer clear detour.',
  },
  {
    id: 'hots-2',
    level: 'Analyze',
    question: 'Why is position alone not enough as a search node?',
    answer:
      'Patrol safety depends on `turn`, and passable enemy tiles depend on `defeated`. Merging states by position alone either hides valid waiting/revisit routes or allows illegal moves.',
  },
  {
    id: 'hots-3',
    level: 'Analyze',
    question: 'Your map has a cycle. Why does the search still terminate?',
    answer:
      'Every transition strictly increments `turn` by +1 up to `limit` (`deadline_turn` or `max_turns`). The turn cap guarantees a finite DAG of states even on cyclic floor plans.',
  },
  {
    id: 'hots-4',
    level: 'Analyze',
    question: 'What happens if an uncollected artifact sits on the exit tile?',
    answer:
      'In `choose_action`, Priority 1 checks `position == state.level.exit` before Priority 2 (COLLECT), so the agent exits immediately and misses the artifact. Better fix: check COLLECT first if `artifact.value > deduction_rate`.',
  },
  {
    id: 'hots-5',
    level: 'Analyze',
    question: 'Why check patrol cells for both this turn AND the next turn?',
    answer:
      'To avoid both stepping onto a patrol currently at a tile and moving/waiting onto a tile right as a patrol steps into it at `turn + 1`. It is slightly conservative against head-on swaps, ensuring zero collisions.',
  },
  {
    id: 'hots-6',
    level: 'Analyze',
    question: 'Two heap entries tie on cost. How does Python heapq order them?',
    answer:
      'Python compares the state tuples `(position, turn, defeated)` lexicographically: `Position` (order=True), then `turn`, then `frozenset` subset comparison. Adding a numeric tie-breaker counter makes ordering even cleaner.',
  },
  {
    id: 'hots-7',
    level: 'Analyze',
    question: 'Where is your helper code slower than it needs to be?',
    answer:
      'In `level_generator._degree_one`, checking `(row + dr, column + dc) in open_tiles` searches a Python list in O(n) per neighbor (O(n²) total). Converting `open_tiles` to a `set` drops it to O(n).',
  },
  {
    id: 'hots-8',
    level: 'Evaluate',
    question: 'You replan from scratch every turn. Is that wasteful?',
    answer:
      'Yes, it repeats full Dijkstra searches every turn, trading CPU time for simplicity and resilience against unexpected state changes. Caching the full plan with invalidation would avoid duplicate work.',
  },
  {
    id: 'hots-9',
    level: 'Evaluate',
    question: 'Would A* search be better than Dijkstra here?',
    answer:
      'In practice, yes: Manhattan distance is admissible and consistent (never overestimates cost since every move costs at least 1), so A* preserves optimality while exploring fewer tiles — though worst-case complexity remains the same.',
  },
  {
    id: 'hots-10',
    level: 'Evaluate',
    question: 'Is your agent truly optimal?',
    answer:
      'It is optimal for minimum total cost (`actions + penalties`) to reach the exit within the turn limit. It is NOT optimal for maximum final score when profitable off-route artifacts exist.',
  },
  {
    id: 'hots-11',
    level: 'Evaluate',
    question: 'What breaks if an enemy encounter_penalty were negative?',
    answer:
      'Dijkstra assumes once a state is popped from the min-heap, its cost can never be improved later. Negative edge weights violate that invariant, which is why `EnemyDefinition` enforces nonnegative penalties.',
  },
  {
    id: 'hots-12',
    level: 'Evaluate',
    question: 'How would you prove TerrainGenerator is deterministic?',
    answer:
      'Instantiate two separate `TerrainGenerator()` objects, call `generate_terrain(spec, 42)` on both and assert identical `terrain_rows`, then confirm `generate_terrain(spec, 43)` produces a different grid.',
  },
  {
    id: 'hots-13',
    level: 'Evaluate',
    question: 'Why use Dependency Injection in LevelGenerator instead of creating TerrainGenerator inside?',
    answer:
      'Because `LevelGenerator` depends on the `TerrainGeneratorContract` protocol. Injecting it lets tests pass a mock/reference terrain generator without modifying `level_generator.py`.',
  },
  {
    id: 'hots-14',
    level: 'Evaluate',
    question: 'What happens if a level has 20 static enemies?',
    answer:
      '`frozenset` combinations explode to `2^20` (~1,048,576) per `(cell, turn)`! You would need state pruning, only tracking enemies near valid paths, or an A* heuristic.',
  },
  {
    id: 'hots-15',
    level: 'Evaluate',
    question: 'How does `_grow_tree` guarantee zero cycles?',
    answer:
      'With `acyclic=True`, each newly opened cell touches `len(connections) == 1` already-open cell. Adding 1 vertex and 1 edge per step preserves the `|E| = |V| - 1` tree property.',
  },
  {
    id: 'hots-16',
    level: 'Create',
    question: 'Redesign the search so the agent actively collects profitable artifacts.',
    answer:
      'Expand state to `(position, turn, defeated, collected)`. At `exit`, evaluate `sum(collected values) - deduction_rate * cost` instead of stopping at first pop. Never put negative rewards on edges inside Dijkstra — keep edge costs nonnegative! State space grows by `2^a` for `a` artifacts.',
  },
  {
    id: 'hots-17',
    level: 'Create',
    question: 'If enemies started moving randomly instead of deterministic patrols, what changes?',
    answer:
      'Deterministic multi-turn schedules break. You must replan every turn from live `enemy_observations`, treat adjacent enemy tiles as high-risk/costly, or optimize expected cost (MDP / expectimax).',
  },
  {
    id: 'hots-18',
    level: 'Create',
    question: 'Add mud tiles that cost 3 movement points. What changes in code?',
    answer:
      'Update terrain symbol rules (`is_traversable` + tile weight lookup) and change Dijkstra’s move transition from `cost + 1` to `cost + tile_weight(step)`. Dijkstra still works automatically; hop-count BFS breaks.',
  },
  {
    id: 'hots-19',
    level: 'Create',
    question: 'Design a unit test proving the enemy-vs-detour comparison works.',
    answer:
      'Create a 2-path grid where the enemy route is 2 moves shorter than the clear outer detour. Assert: at `penalty = 0`, agent chooses ENGAGE; at `penalty = 6`, agent chooses detour; at `penalty = 1`, both tie at total cost 7.',
  },
];

export const DEFENSE_QA: DefenseQA[] = [
  {
    id: 'qa-1',
    category: 'Architecture',
    question: 'Why don’t Character, Artifact, or Enemy have move(), collect(), or attack() methods?',
    shortAnswer:
      'Because our student entity classes only represent validated initial definitions; the game runtime owns all mutable world state and delivers it read-only via WorldSnapshot.',
    technicalProof:
      'The runtime converts our classes via `to_*_definition` adapters into immutable records. Tracking position inside `Character` or `is_collected` inside `Artifact` would create stale state disconnected from `WorldSnapshot`.',
    fileRef: 'character.py, artifact.py, enemy.py',
  },
  {
    id: 'qa-2',
    category: 'Architecture',
    question: 'Why do you pass arguments into CharacterDefinition / ArtifactDefinition / EnemyDefinition inside __init__?',
    shortAnswer:
      'To fail fast on invalid inputs (blank IDs, negative values/penalties, bad positions) using the canonical validation rules instead of silently clamping bad values.',
    technicalProof:
      'Lines 10–11 of character.py, artifact.py, and enemy.py invoke the `src.api` definition constructors immediately. That guarantees whitespace trimming and raises exceptions on negative `value` or `encounter_penalty` before any level runs.',
    fileRef: 'character.py, artifact.py, enemy.py',
  },
  {
    id: 'qa-3',
    category: 'Trees & Generators',
    question: 'How does TerrainGenerator guarantee deterministic outputs across two separate runs or fresh instances?',
    shortAnswer:
      'Every call creates a fresh local `rng = random.Random(seed)` inside `generate_terrain` instead of touching Python’s global `random` module.',
    technicalProof:
      'Even though `TerrainGenerator` tracks `_last_seed` and `_generated` for diagnostics, the actual map carving depends strictly on `(specification, seed)` via the local Mersenne Twister instance `rng`. Calling `generate_terrain(spec, 42)` on two separate instances produces identical rows.',
    fileRef: 'terrain_generator.py:82-113',
  },
  {
    id: 'qa-4',
    category: 'Trees & Generators',
    question: 'How do you guarantee BRANCHING_TREE creates a true acyclic tree with forks and zero loops?',
    shortAnswer:
      'In `_grow_tree(..., acyclic=True)`, a frontier cell can only be opened if `len(connections) == 1`, and `_has_branch` verifies at least one tile reaches degree >= 3.',
    technicalProof:
      'Opening a cell that touches 2 or more already-open cells would create a cycle (contradicting Topic 6 / Module 7’s unique-route tree theorem). Looping up to `max(max_attempts * 4, 8)` with the same seeded RNG ensures both exact open-tile count and a degree >= 3 junction.',
    fileRef: 'terrain_generator.py:61-80, 98-107',
  },
  {
    id: 'qa-5',
    category: 'Trees & Generators',
    question: 'Why does LevelGenerator accept `terrain_generator` in `__init__` instead of creating `TerrainGenerator()` itself?',
    shortAnswer:
      'To follow Dependency Injection so the workbench can swap in its own reference terrain generator to test our LevelGenerator independently.',
    technicalProof:
      'GUIDE.md highlights the "Provided terrain generator" mode. `LevelGenerator` delegates to `self._generator.generate_terrain(...)` against `TerrainGeneratorContract`, keeping terrain geometry decoupled from endpoint and entity placement.',
    fileRef: 'level_generator.py:13-15, 94',
  },
  {
    id: 'qa-6',
    category: 'Dijkstra & Patrols',
    question: 'Why did you use Dijkstra (`heapq`) instead of BFS or DFS from Module 7?',
    shortAnswer:
      'Because edges have unequal costs: normal moves and WAIT cost 1, whereas ENGAGEing a static enemy costs `1 + encounter_penalty`. BFS only minimizes hop count, not total cost.',
    technicalProof:
      'Module 7 Section 5 & Exercise 8 explicitly prove that when edges have different weights (e.g., direct path with penalty 6 = total 10 vs 9-step clear outer detour = total 9), BFS picks the worse route. Dijkstra with nonnegative weights guarantees minimum total cost.',
    fileRef: 'controller.py:54-96',
  },
  {
    id: 'qa-7',
    category: 'Dijkstra & Patrols',
    question: 'Why is each Dijkstra node `(position, turn, defeated)` instead of just `position`?',
    shortAnswer:
      'Because whether you can enter a tile later depends on patrol timing (`turn`) and which static blockers you have already cleared (`defeated`).',
    technicalProof:
      'Just like Module 7 Section 10’s `(room, has_key)` state model, keying `dist` only by `position` would make revisiting a corridor after WAITing for a patrol or after ENGAGEing an enemy impossible.',
    fileRef: 'controller.py:45-58, 79, 91',
  },
  {
    id: 'qa-8',
    category: 'Dijkstra & Patrols',
    question: 'Why does `_plan` check BOTH `patrol_now` AND `patrol_next` before moving or waiting?',
    shortAnswer:
      'Because the engine checks occupancy at action start (`turn`), then advances patrols (`turn + 1`) before checking collisions — checking both prevents head-on swaps and being stepped on.',
    technicalProof:
      'From API_REFERENCE.md: "action validation uses occupancy at action start. After a non-EXIT accepted action, patrol movement occurs before collision checks." If we only checked `patrol_now`, we could step onto a tile just as a patrol moves onto it at `turn + 1`.',
    fileRef: 'controller.py:64-73, 86',
  },
  {
    id: 'qa-9',
    category: 'Edge Cases & Trade-offs',
    question: 'What happens to artifacts in your controller? Does `_plan` detour to collect high-value artifacts?',
    shortAnswer:
      'Honest trade-off: `_plan` optimizes strictly for minimum exit cost, while `choose_action` opportunistically runs `COLLECT` whenever standing safely on an uncollected artifact along the way.',
    technicalProof:
      'In `controller.py:121-125`, if an uncollected artifact is on `state.agent_position` and no patrol lands there at `turn + 1`, `choose_action` collects it (+1 action). It does NOT search for off-route detours where `artifact.value > extra_detour_steps * deduction_rate`.',
    fileRef: 'controller.py:113-130',
  },
  {
    id: 'qa-10',
    category: 'Edge Cases & Trade-offs',
    question: 'Why does `_plan` stop expanding when `turn + 1 >= limit` instead of `turn >= limit`?',
    shortAnswer:
      'Because arriving on the exit tile does not win the level — we must still spend 1 accepted action to return `EXIT` before hitting `deadline_turn` or `max_turns`!',
    technicalProof:
      'Per `GUIDE.md`, "Arrival is still nonterminal. Accepted EXIT also counts as an action." Checking `turn + 1 >= limit` reserves the final turn slot specifically for `WorldActionType.EXIT`.',
    fileRef: 'controller.py:44, 62, 117-118',
  },
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    question: 'If `_grow_tree(..., acyclic=True)` considers a frontier cell that touches TWO already-open tiles, what happens and why?',
    options: [
      'It opens the cell immediately to widen the corridor.',
      'It skips the cell because connecting two open branches would form a cycle, breaking the tree invariant.',
      'It turns the cell into an artifact tile.',
      'It restarts the entire grid with seed + 1.',
    ],
    correctIndex: 1,
    explanation:
      'By Topic 6 & Module 7, a tree has a unique simple route between any two nodes. Opening a cell adjacent to 2 open cells closes a cycle (`len(connections) != 1`).',
    sourceHint: 'terrain_generator.py lines 61–64',
  },
  {
    id: 'q2',
    question: 'In Base Case 7, a direct route takes 2 moves + 1 ENGAGE (penalty 6) + 1 EXIT, while an outer detour takes 8 moves + 1 EXIT. Which does AgentController pick?',
    options: [
      'The direct route because 4 actions is fewer hops than 9 actions.',
      'Neither — it returns WAIT forever.',
      'The outer detour because total cost 9 < total cost 10 (4 actions + 6 penalty).',
      'It fights the enemy only if Manhattan distance is odd.',
    ],
    correctIndex: 2,
    explanation:
      'Dijkstra weights ENGAGE by `1 + enemy.encounter_penalty` (1 + 6 = 7), so total cost through the enemy is 10 vs 9 along the clear outer path.',
    sourceHint: 'controller.py lines 92–96 & Module 7 Sec 5',
  },
  {
    id: 'q3',
    question: 'Why does `LevelGenerator` take `terrain_generator` in `__init__` instead of instantiating `TerrainGenerator()` internally?',
    options: [
      'Python classes cannot import other student classes.',
      'Dependency Injection lets the workbench test `LevelGenerator` with its own reference terrain generator.',
      'It saves RAM by sharing a single global grid across seeds.',
      'So `LevelGenerator` can mutate the terrain walls during combat.',
    ],
    correctIndex: 1,
    explanation:
      'Dependency Injection decouples terrain generation from level assembly, letting the workbench verify LevelGenerator independently.',
    sourceHint: 'level_generator.py lines 13–15',
  },
  {
    id: 'q4',
    question: 'What happens if `controller.py` checks only `patrol_now` (turn) and ignores `patrol_next` (turn + 1)?',
    options: [
      'The explorer moves onto a tile just as a patrol steps onto that same tile at the end of the action, causing a collision.',
      'Patrols freeze in place for the rest of the match.',
      'The explorer automatically ENGAGEs the patrol for 0 penalty.',
      'Nothing changes because patrols move every two turns.',
    ],
    correctIndex: 0,
    explanation:
      'In this runtime, an accepted non-EXIT action moves the explorer first, then advances all patrols by 1 step before checking collisions.',
    sourceHint: 'controller.py lines 64–73 & API_REFERENCE.md',
  },
  {
    id: 'q5',
    question: 'How does Module 7 Section 10’s `(room, has_key)` lesson directly explain `controller.py`?',
    options: [
      'It shows why DFS uses less stack memory than BFS.',
      'It proves any variable that unlocks future moves — here `turn` and `defeated` — must be part of the visited state key.',
      'It explains how to sort adjacency lists alphabetically.',
      'It proves unweighted graphs always outperform weighted graphs.',
    ],
    correctIndex: 1,
    explanation:
      'Without `turn` and `defeated` in the state tuple `(position, turn, defeated)`, Dijkstra would mark a tile visited and refuse to WAIT or revisit after defeating a blocker.',
    sourceHint: 'Module 7 p. 30 & controller.py line 47',
  },
  {
    id: 'q6',
    question: 'In `_bent_path`, why is the total open tile formula `h + v - 1 == target` instead of `h + v == target`?',
    options: [
      'One tile is reserved for the wall border.',
      'Because the horizontal arm and vertical arm share the corner cell, so adding `h + v` counts the corner twice.',
      'Because `EXIT` does not count as a tile.',
      'To leave room for an enemy spawn.',
    ],
    correctIndex: 1,
    explanation:
      'Both arms meet at `(row, column)`. Subtracting 1 removes the double-counted shared corner.',
    sourceHint: 'terrain_generator.py lines 37–47',
  },
  {
    id: 'q7',
    question: 'What happens on arrival at `state.level.exit` if the agent stops returning actions?',
    options: [
      'The level automatically completes as a win.',
      'The attempt is still running — the controller MUST explicitly return `WorldAction(WorldActionType.EXIT)`.',
      'All remaining artifacts are auto-collected.',
      'Turn count resets to 0.',
    ],
    correctIndex: 1,
    explanation:
      'Arrival is non-terminal. Returning `EXIT` while standing on the exit tile is required to complete the run (and counts as 1 accepted action).',
    sourceHint: 'GUIDE.md Case 1 & controller.py lines 117–118',
  },
  {
    id: 'q8',
    question: 'In Module 8 DP terms, what role do `dist = {start: 0}` and `dist.get(node, float("inf"))` play in `controller.py`?',
    options: [
      'They implement greedy coin change from largest to smallest.',
      'They set the base-case cost to 0 and initialize unsolved states to infinity so any valid path strictly improves them.',
      'They count the number of distinct paths modulo 10^9.',
      'They cache recursive Python call frames with `@lru_cache`.',
    ],
    correctIndex: 1,
    explanation:
      'Just like Module 8 Section 7 warns never to initialize unknown min-states to 0, initializing `dist` defaults to `inf` ensures unsolved states lose to any real feasible path.',
    sourceHint: 'Module 8 p. 23 & controller.py lines 48, 80',
  },
];
