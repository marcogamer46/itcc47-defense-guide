export interface DefenseQA {
  id: string;
  category: 'Architecture' | 'Trees & Generators' | 'Dijkstra & Patrols' | 'Edge Cases & Trade-offs';
  question: string;
  shortAnswer: string;
  technicalProof: string;
  fileRef: string;
}

export interface TeamRoleSplit {
  member: string;
  focus: string;
  filesOwned: string[];
  keySlidePoints: string[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceHint: string;
}

export const TEAM_ROLES: TeamRoleSplit[] = [
  {
    member: 'Teammate 1',
    focus: 'System Architecture, API Contracts & Entity Validation',
    filesOwned: ['character.py', 'artifact.py', 'enemy.py'],
    keySlidePoints: [
      'Explain the boundary between src/student (our code) and src/api (immutable engine contracts).',
      'Show why Character, Artifact, and Enemy validate immediately via *Definition wrappers instead of storing mutable HP or positions.',
      'Walk through one WorldSnapshot -> WorldAction -> next WorldSnapshot turn tick.',
    ],
  },
  {
    member: 'Teammate 2',
    focus: 'Procedural Generation, Determinism & Tree Invariants',
    filesOwned: ['terrain_generator.py', 'level_generator.py'],
    keySlidePoints: [
      'Explain why local `random.Random(seed)` guarantees identical maps across fresh instances.',
      'Show the Topic 6 Tree invariant (`len(connections) == 1`) in `_grow_tree` and `_has_branch` (degree >= 3).',
      'Explain Dependency Injection in `LevelGenerator.__init__` and why enemies never spawn on `start`.',
    ],
  },
  {
    member: 'Teammate 3',
    focus: 'Dijkstra State-Space Search, Patrol Timing & Scoring',
    filesOwned: ['controller.py'],
    keySlidePoints: [
      'Explain why unweighted BFS fails Case 7 (4 actions + 6 penalty = 10 vs 9-step outer detour = 9).',
      'Break down the 3-tuple state `(position, turn, defeated)` and link it to Module 7 Sec 10 `(room, has_key)`.',
      'Explain modulo patrol prediction `(initial_phase + turn) % period` and checking BOTH `patrol_now` and `patrol_next`.',
    ],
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
      'In GUIDE.md and API_REFERENCE.md, the runtime converts our classes via `to_*_definition` adapters into immutable records. Tracking position inside `Character` or `is_collected` inside `Artifact` would create stale state disconnected from `WorldSnapshot`.',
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
    fileRef: 'character.py:8-11, artifact.py:8-14, enemy.py:8-14',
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
      'GUIDE.md explicitly highlights the "Provided terrain generator" mode. `LevelGenerator` delegates to `self._generator.generate_terrain(...)` against `TerrainGeneratorContract`, keeping terrain geometry decoupled from endpoint and entity placement.',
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
      'In `controller.py:121-125`, if an uncollected artifact is on `state.agent_position` and no patrol lands there at `turn + 1`, `choose_action` collects it (+1 action). It does NOT search for off-route detours where `artifact.value > extra_detour_steps * deduction_rate`, which is a clean extension opportunity if asked by panelists!',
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
