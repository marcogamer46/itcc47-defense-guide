export interface PdfConnection {
  id: string;
  moduleBadge: string;
  pdfTitle: string;
  pdfFile: string;
  coreConcept: string;
  howItAppearsInProject: string;
  exactCodeTargets: {
    file: string;
    symbol: string;
    explanation: string;
  }[];
  defenseTalkingPoint: string;
}

export const PDF_CONNECTIONS: PdfConnection[] = [
  {
    id: 'topic-5-1',
    moduleBadge: 'Topic 5 · Part I',
    pdfTitle: 'Recursion, Call Stack & Base Cases',
    pdfFile: 'Topic_5_-_Part_I_c2c82bbc.pdf',
    coreConcept:
      'Every recursive solution needs a stopping base case and must shrink the problem toward it. Suspended stack frames remember local state until children return — and deep chains risk Python’s recursion limit.',
    howItAppearsInProject:
      'Just as Module 7 warns that long recursive chains can overflow Python’s call stack, our terrain builder (_grow_tree) and Dijkstra planner (_plan) deliberately convert tree/graph exploration into explicit heap-backed loops (frontier list and heapq) with crisp base termination conditions.',
    exactCodeTargets: [
      {
        file: 'terrain_generator.py',
        symbol: 'while len(opened) < target and frontier:',
        explanation: 'Iterative frontier expansion replaces deep recursion; stops cleanly when target tiles are opened or frontier empties.',
      },
      {
        file: 'controller.py',
        symbol: 'if position == state.level.exit: / if turn + 1 >= limit:',
        explanation: 'Explicit base conditions in Dijkstra stop expanding states at the goal or once turn budget is exhausted.',
      },
    ],
    defenseTalkingPoint:
      'We avoid recursive DFS on large grids because Python limits recursion depth (~1000 frames). Using explicit collections (frontier / heapq) keeps state on the heap with zero stack overflow risk.',
  },
  {
    id: 'topic-5-2',
    moduleBadge: 'Topic 5 · Part II',
    pdfTitle: 'Divide & Conquer, Binary Search & Sorting',
    pdfFile: 'Topic_5_-_Part_II_444de463.pdf',
    coreConcept:
      'Breaking problems into deterministic subproblems, comparing logarithmic O(log n) / O(n log n) scaling against quadratic O(n²), and maintaining invariants across partitions.',
    howItAppearsInProject:
      'In controller.py, heapq maintains a binary min-heap invariant so popping the lowest-cost state takes O(log V) instead of scanning all pending states in O(V) linear time. Meanwhile, LevelDefinition tuples are canonically ordered and determinism relies on sorted/fixed iteration order.',
    exactCodeTargets: [
      {
        file: 'controller.py',
        symbol: 'heapq.heappop(pending) / heapq.heappush(...)',
        explanation: 'Binary heap priority queue gives O(log N) extract-min and insert during shortest-path search.',
      },
      {
        file: 'level_generator.py',
        symbol: '_open_tiles(terrain) & rng.shuffle(...)',
        explanation: 'Deterministic row-major scan + seeded Fisher-Yates shuffle ensures identical outputs across fresh runs.',
      },
    ],
    defenseTalkingPoint:
      'Priority queue operations run in O(log N) via heapq instead of linear scanning, matching the logarithmic efficiency analyzed in Topic 5 Part II.',
  },
  {
    id: 'topic-6-1',
    moduleBadge: 'Topic 6 · Part I',
    pdfTitle: 'Trees, Degree, Leaves & Subtrees',
    pdfFile: 'Topic_6_-_Part_I_aafe06cb.pdf',
    coreConcept:
      'A tree is a connected acyclic graph. Leaf nodes have degree 1, internal path nodes have degree 2, and branching junctions have degree >= 3.',
    howItAppearsInProject:
      'Directly drives both TerrainGenerator and LevelGenerator! Straight/Bent paths pick their start and exit using _degree_one() leaves, while BRANCHING_TREE explicitly validates _has_branch() for an internal node of degree >= 3.',
    exactCodeTargets: [
      {
        file: 'level_generator.py',
        symbol: '_degree_one(terrain, open_tiles)',
        explanation: 'Finds tree leaf tiles (exactly 1 orthogonal floor neighbor) to use as canonical endpoints.',
      },
      {
        file: 'terrain_generator.py',
        symbol: '_has_branch(opened)',
        explanation: 'Verifies at least one internal vertex has degree >= 3 so BRANCHING_TREE creates real forks rather than a 1D corridor.',
      },
    ],
    defenseTalkingPoint:
      'Topic 6 Part I defines leaves (degree 1) and internal branches (degree >= 3). Our _degree_one and _has_branch helpers implement those exact definitions directly on the 2D floor grid.',
  },
  {
    id: 'topic-6-2',
    moduleBadge: 'Topic 6 · Part II',
    pdfTitle: 'Tree Traversal Orders & Search Properties',
    pdfFile: 'Topic_6_-_Part_II_1e5910ac.pdf',
    coreConcept:
      'Contrasts ordered tree search (discarding impossible branches) against general traversals (Level-order BFS queue vs Preorder/Postorder DFS stack) and shows how parent pointers recover paths.',
    howItAppearsInProject:
      'Because arbitrary game grids have walls, loops, and varying enemy penalties (not a sorted BST!), we cannot discard branches by key value alone — we systematically explore reachable states and store `previous[node]` backpointers for path reconstruction.',
    exactCodeTargets: [
      {
        file: 'controller.py',
        symbol: 'previous[node] = (current, action_type, target)',
        explanation: 'Builds the shortest-path discovery tree rooted at start; walking backward from goal and reversing reconstructs the exact move list.',
      },
    ],
    defenseTalkingPoint:
      'Just as Topic 6 Part II & Module 7 show, grid navigation lacks BST ordering, so we construct a parent-pointer tree during search and reverse the backpointer chain to recover the path.',
  },
  {
    id: 'topic-6-3',
    moduleBadge: 'Topic 6 · Part III',
    pdfTitle: 'Structural Invariants & Preventing Degeneracy',
    pdfFile: 'Topic_6_-_Part_III_c693bf55.pdf',
    coreConcept:
      'Preserving structural invariants during insertion (like AVL balance factors preventing linear O(n) skew) ensures predictable performance and structure.',
    howItAppearsInProject:
      'During _grow_tree(..., acyclic=True), our insertion step checks `len(connections) != 1` before opening a cell. That structural invariant guarantees adding a tile never creates a 4-cycle or blob — preserving a true spanning tree.',
    exactCodeTargets: [
      {
        file: 'terrain_generator.py',
        symbol: 'if acyclic and len(connections) != 1: continue',
        explanation: 'Every newly added floor tile connects to exactly 1 existing tree node, preserving the V - 1 edge tree invariant.',
      },
    ],
    defenseTalkingPoint:
      'Like AVL insertions maintaining tree balance invariants, _grow_tree enforces `len(connections) == 1` on every step so the generated terrain remains guaranteed cycle-free.',
  },
  {
    id: 'module-7',
    moduleBadge: 'Module 7',
    pdfTitle: 'Graphs, Implicit Grids, Weighted Routing & State Space',
    pdfFile: 'Module_7_-_Graphs_866e759a.pdf',
    coreConcept:
      'Section 8 models boards as implicit graphs via legal move offsets; Section 5/Ex 8 proves BFS fails when edges have unequal weights; Section 10/Ex 10 models `(room, has_key)` so revisiting after state changes works!',
    howItAppearsInProject:
      'Controller._plan is a textbook Module 7 engineering model: (1) implicit 4-neighbor grid graph, (2) weighted edges (move=1 vs engage=1+penalty) requiring Dijkstra instead of hop-count BFS, and (3) state-space vertices `(position, turn, defeated)` just like `(room, has_key)`!',
    exactCodeTargets: [
      {
        file: 'controller.py',
        symbol: 'start = (state.agent_position, state.turn, start_defeated)',
        explanation: 'Directly mirrors Module 7 Section 10: encoding `turn` (for patrols) and `defeated` (for cleared blockers) lets the agent WAIT or backtrack safely.',
      },
      {
        file: 'controller.py',
        symbol: 'step_cost = cost + 1 + enemy.encounter_penalty',
        explanation: 'Directly solves Module 7 Sec 5/Ex 8: skips a 4-step enemy route with penalty 6 (total 10) in favor of an 9-step clear outer route (total 9).',
      },
    ],
    defenseTalkingPoint:
      'Module 7 Section 10 literally explains why marking only rooms as visited breaks when an action unlocks new possibilities. Adding `(turn, defeated)` to our visited dictionary `dist` solves both patrols and enemy blockers.',
  },
  {
    id: 'module-8',
    moduleBadge: 'Module 8',
    pdfTitle: 'Greedy Pitfalls, Optimal Substructure & DP Witness',
    pdfFile: 'ITCC47_Module_08_Greedy_Algorithms_and_Dynamic_Programming_5df9a2de.pdf',
    coreConcept:
      'Greedy local choices fail when future constraints matter (like {1, 3, 4} coin change for 6). Dynamic programming / Dijkstra relies on optimal substructure (`dist` table initialized to `inf`, base case `0`) plus a `choice`/`previous` array to reconstruct the action witness.',
    howItAppearsInProject:
      'A naive greedy Manhattan-distance heuristic gets trapped in dead ends or walks into high-penalty enemies. Dijkstra acts as graph-based DP: `dist[start] = 0`, all unvisited states default to `float("inf")`, relaxation keeps strictly smaller costs, and `previous` reconstructs the witness.',
    exactCodeTargets: [
      {
        file: 'controller.py',
        symbol: 'dist = {start: 0} / dist.get(node, float("inf"))',
        explanation: 'Mirrors Module 8 Table DP: base state costs 0, unknown states default to infinity so any valid path beats inf.',
      },
      {
        file: 'controller.py',
        symbol: 'choose_action opportunistic COLLECT vs _plan exit route',
        explanation: 'Important nuance! _plan uses optimal substructure to minimize exit cost; choose_action applies a safe greedy check only when already standing on an artifact tile.',
      },
    ],
    defenseTalkingPoint:
      'Just like Module 8 contrasts greedy failures with `inf`-initialized DP tables and witness recovery, our planner avoids greedy Manhattan traps, relaxes `dist` from `inf`, and recovers the exact move witness via `previous`.',
  },
];
