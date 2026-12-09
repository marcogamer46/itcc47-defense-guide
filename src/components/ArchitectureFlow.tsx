import React, { useState } from 'react';
import { Check } from 'lucide-react';
import {
  ACTIONS_REFERENCE,
  API_CONTRACTS,
  BASE_CASES,
  SHARED_STUDY_PILLARS,
} from '../data/defensePrep';
import {
  ArtifactGemIcon,
  DijkstraGraphIcon,
  ExplorerAgentIcon,
  PatrolGuardIcon,
  TreeTopologyIcon,
} from './GruvboxIcons';
import { CodeConnectionDiagram } from './CodeConnectionDiagram';

interface StageNode {
  id: string;
  label: string;
  sublabel: string;
  layer: 'src/student' | 'src/api';
  roleTag: string;
  inputDesc: string;
  outputDesc: string;
  explanation: string;
  defenseTip: string;
}

const PIPELINE_STAGES: StageNode[] = [
  {
    id: 'terrain',
    label: 'TerrainGenerator',
    sublabel: 'terrain_generator.py',
    layer: 'src/student',
    roleTag: 'Step 1 · Grid Topology',
    inputDesc: 'TerrainGenerationSpec + int seed',
    outputDesc: 'Immutable Terrain ("." floor / "#" wall rows)',
    explanation:
      'Carves geometry deterministically using a local Random(seed). Never places start, exit, artifacts, or enemies — pure floor vs. wall topology.',
    defenseTip:
      'Emphasize that `random.Random(seed)` is local to `generate_terrain`, so two separate instances produce the exact same maze for a given seed.',
  },
  {
    id: 'level',
    label: 'LevelGenerator',
    sublabel: 'level_generator.py',
    layer: 'src/student',
    roleTag: 'Step 2 · World Assembly',
    inputDesc: 'LevelSpecification + seed + injected TerrainGeneratorContract',
    outputDesc: 'Immutable LevelDefinition (start, exit, character, artifacts, enemies)',
    explanation:
      'Calls the injected terrain generator, selects start/exit endpoints (degree-1 leaves or Manhattan-bounded), and shuffles safe entity spawns.',
    defenseTip:
      'Point out Dependency Injection in `__init__`: the workbench can test LevelGenerator with its own reference terrain generator.',
  },
  {
    id: 'entities',
    label: 'Entity Wrappers',
    sublabel: 'character.py · artifact.py · enemy.py',
    layer: 'src/student',
    roleTag: 'Step 3 · Validated Records',
    inputDesc: 'Raw constructor args (IDs, Position, value / penalty)',
    outputDesc: 'Read-only validated objects -> adapted to *Definition records',
    explanation:
      'Validates arguments immediately through CharacterDefinition, ArtifactDefinition, and EnemyDefinition so negative values or blank IDs fail fast.',
    defenseTip:
      'Explain why Character has no move() and Artifact has no collected flag: mutable runtime state belongs exclusively to the engine snapshot.',
  },
  {
    id: 'snapshot',
    label: 'WorldSnapshot',
    sublabel: 'src/api (Engine Loop)',
    layer: 'src/api',
    roleTag: 'Step 4 · Immutable State',
    inputDesc: 'LevelDefinition + previous accepted WorldAction',
    outputDesc: 'Read-only turn state (agent_position, turn, collected_ids, defeated_ids, observations)',
    explanation:
      'Every turn, the engine validates the returned action against action-start occupancy, advances patrols by 1 step, checks collisions/deadlines, and emits a fresh immutable snapshot.',
    defenseTip:
      'Important rule: arriving on `exit` is nonterminal! The runtime keeps sending snapshots until the controller explicitly returns `EXIT`.',
  },
  {
    id: 'controller',
    label: 'AgentController',
    sublabel: 'controller.py',
    layer: 'src/student',
    roleTag: 'Step 5 · Dijkstra Brain',
    inputDesc: 'WorldSnapshot + agent_id',
    outputDesc: 'Single WorldAction (MOVE_*, COLLECT, ENGAGE, WAIT, EXIT)',
    explanation:
      'Runs weighted Dijkstra (`heapq`) over `(position, turn, defeated)` states to minimize `actions + encounter_penalties`, dodging patrols at both `turn` and `turn + 1`.',
    defenseTip:
      'Highlight the scoring rule: Total Cost = accepted actions + encounter penalties. Lower total cost avoids the 5-point per excess unit deduction!',
  },
];

type ReferenceTab = 'contracts' | 'cases' | 'actions';

export const ArchitectureFlow: React.FC = () => {
  const [selectedStageId, setSelectedStageId] = useState<string>('controller');
  const [refTab, setRefTab] = useState<ReferenceTab>('contracts');
  const [masteredPillars, setMasteredPillars] = useState<Record<string, boolean>>({});
  const activeStage = PIPELINE_STAGES.find((s) => s.id === selectedStageId) ?? PIPELINE_STAGES[0];
  const masteredCount = Object.values(masteredPillars).filter(Boolean).length;

  const toggleMastered = (id: string) => {
    setMasteredPillars((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section id="overview" className="space-y-10">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[var(--gb-orange)] font-semibold">
            System Architecture &amp; Turn Lifecycle
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--gb-fg0)] mt-1">
            How All 6 Student Files Connect to the Engine
          </h2>
        </div>
        <p className="text-sm text-[var(--gb-fg-muted)] max-w-md">
          Click any box or arrow in the diagram below to trace how the 6 student files wire into <code className="font-mono">src.api</code> and loop every turn.
        </p>
      </div>

      {/* Visual SVG Node & Arrow Connection Diagram */}
      <CodeConnectionDiagram />

      {/* Interactive Horizontal Pipeline */}
      <div className="gb-card rounded-lg p-5 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {PIPELINE_STAGES.map((stage, idx) => {
            const isSelected = stage.id === selectedStageId;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setSelectedStageId(stage.id)}
                className={`text-left rounded-md p-4 transition-all border cursor-pointer relative ${
                  isSelected
                    ? 'bg-[var(--gb-bg1)] border-[var(--gb-orange)] shadow-sm'
                    : 'bg-[var(--gb-bg0-h)] border-[var(--gb-bg2)] hover:border-[var(--gb-bg3)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-mono text-[var(--gb-fg-muted)]">
                    0{idx + 1} · {stage.layer}
                  </span>
                  {stage.id === 'terrain' && <TreeTopologyIcon className="w-4 h-4 shrink-0" />}
                  {stage.id === 'level' && <ArtifactGemIcon className="w-4 h-4 shrink-0" />}
                  {stage.id === 'entities' && <ExplorerAgentIcon className="w-4 h-4 shrink-0" />}
                  {stage.id === 'snapshot' && <PatrolGuardIcon className="w-4 h-4 shrink-0" />}
                  {stage.id === 'controller' && <DijkstraGraphIcon className="w-4 h-4 shrink-0" />}
                </div>
                <div className="font-display font-bold text-base text-[var(--gb-fg0)]">
                  {stage.label}
                </div>
                <div className="text-xs font-mono text-[var(--gb-blue)] mt-1 truncate">
                  {stage.sublabel}
                </div>
                <div className="mt-3 text-xs font-medium text-[var(--gb-fg-muted)]">
                  {stage.roleTag}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Stage Inspector */}
        <div className="gb-card-hard rounded-md p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[var(--gb-fg-muted)]">
              <span className="text-[var(--gb-yellow)] font-semibold">{activeStage.layer}</span>
              <span>·</span>
              <span>{activeStage.sublabel}</span>
              <span>·</span>
              <span className="text-[var(--gb-aqua)]">{activeStage.roleTag}</span>
            </div>
            <h3 className="text-xl font-bold text-[var(--gb-fg0)]">{activeStage.label}</h3>
            <p className="text-sm leading-relaxed text-[var(--gb-fg)]">{activeStage.explanation}</p>
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
              <div className="p-3 rounded bg-[var(--gb-bg0-s)] border border-[var(--gb-bg2)]">
                <div className="text-[var(--gb-aqua)] font-semibold mb-1">RECEIVES</div>
                <div className="text-[var(--gb-fg)] leading-relaxed">{activeStage.inputDesc}</div>
              </div>
              <div className="p-3 rounded bg-[var(--gb-bg0-s)] border border-[var(--gb-bg2)]">
                <div className="text-[var(--gb-green)] font-semibold mb-1">PRODUCES</div>
                <div className="text-[var(--gb-fg)] leading-relaxed">{activeStage.outputDesc}</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between p-4 rounded bg-[var(--gb-bg1)] border border-[var(--gb-bg2)]">
            <div className="space-y-2">
              <div className="text-xs font-mono uppercase tracking-wider text-[var(--gb-orange)] font-semibold">
                Defense Soundbite
              </div>
              <p className="text-sm leading-relaxed text-[var(--gb-fg0)]">{activeStage.defenseTip}</p>
            </div>
            <div className="mt-4 pt-3 border-t border-[var(--gb-bg2)] text-xs font-mono text-[var(--gb-fg-muted)]">
              Single Turn Tick: Validate Action → Apply Move/Collect/Engage → Step Patrols (+1 turn) → Check Collision &amp; Deadline
            </div>
          </div>
        </div>
      </div>

      {/* Shared Team Mastery Checklist (Everyone Understands All 6 Files) */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-[var(--gb-fg0)]">
              Full-Codebase Mastery · What Every Teammate Must Understand
            </h3>
            <p className="text-sm text-[var(--gb-fg-muted)]">
              Panelists can ask anyone on the team about any file in <code className="font-mono">src/student/</code>. Check off each module once you can explain its toughest edge case.
            </p>
          </div>
          <div className="font-mono text-xs font-bold text-[var(--gb-green)] whitespace-nowrap">
            Mastered: {masteredCount}/{SHARED_STUDY_PILLARS.length}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SHARED_STUDY_PILLARS.map((pillar, index) => {
            const accentVars = [
              'var(--gb-aqua)',
              'var(--gb-green)',
              'var(--gb-red)',
              'var(--gb-orange)',
              'var(--gb-purple)',
            ];
            const accent = accentVars[index % accentVars.length];
            const checked = !!masteredPillars[pillar.id];
            return (
              <div
                key={pillar.id}
                className={`gb-card rounded-lg p-5 flex flex-col justify-between space-y-4 transition-colors ${
                  checked ? 'ring-1 ring-[var(--gb-green)]' : ''
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono">
                    <span className="font-bold truncate" style={{ color: accent }}>
                      {pillar.filesCovered.join(' · ')}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleMastered(pillar.id)}
                      aria-label={`Mark ${pillar.title} mastered`}
                      className={`px-2 py-1 rounded border text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0 ${
                        checked
                          ? 'bg-[var(--gb-green)] border-[var(--gb-green)] text-[#1d2021]'
                          : 'bg-[var(--gb-bg0-h)] border-[var(--gb-bg2)] text-[var(--gb-fg-muted)] hover:text-[var(--gb-fg0)]'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                      <span>{checked ? 'Got It' : 'Check'}</span>
                    </button>
                  </div>
                  <h4 className="text-base font-bold text-[var(--gb-fg0)] leading-snug">{pillar.title}</h4>
                  <div className="pt-2 border-t border-[var(--gb-bg2)] space-y-1.5">
                    <div className="text-xs font-mono font-semibold text-[var(--gb-yellow)]">
                      Key Question: {pillar.defenseQuestion}
                    </div>
                    <p className="text-xs sm:text-sm text-[var(--gb-fg)] leading-relaxed">
                      {pillar.testedFinding}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabbed Engine Contracts, 7 Base Cases, Actions & Scoring Reference */}
      <div className="gb-card rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--gb-bg2)] pb-4">
          <div>
            <h3 className="text-lg font-bold text-[var(--gb-fg0)]">
              Engine Rules, Contracts &amp; 7 Benchmark Cases
            </h3>
            <p className="text-xs text-[var(--gb-fg-muted)]">
              Quick lookup tables matching <code className="font-mono">src.api</code> and the Workbench scoring system.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setRefTab('contracts')}
              className={`px-3 py-1.5 rounded font-mono text-xs cursor-pointer border transition-colors whitespace-nowrap ${
                refTab === 'contracts'
                  ? 'bg-[var(--gb-bg1)] border-[var(--gb-orange)] text-[var(--gb-orange)] font-semibold'
                  : 'bg-[var(--gb-bg0-h)] border-[var(--gb-bg2)] text-[var(--gb-fg-muted)] hover:text-[var(--gb-fg0)]'
              }`}
            >
              6 API Contracts
            </button>
            <button
              type="button"
              onClick={() => setRefTab('cases')}
              className={`px-3 py-1.5 rounded font-mono text-xs cursor-pointer border transition-colors whitespace-nowrap ${
                refTab === 'cases'
                  ? 'bg-[var(--gb-bg1)] border-[var(--gb-orange)] text-[var(--gb-orange)] font-semibold'
                  : 'bg-[var(--gb-bg0-h)] border-[var(--gb-bg2)] text-[var(--gb-fg-muted)] hover:text-[var(--gb-fg0)]'
              }`}
            >
              7 Base Cases
            </button>
            <button
              type="button"
              onClick={() => setRefTab('actions')}
              className={`px-3 py-1.5 rounded font-mono text-xs cursor-pointer border transition-colors whitespace-nowrap ${
                refTab === 'actions'
                  ? 'bg-[var(--gb-bg1)] border-[var(--gb-orange)] text-[var(--gb-orange)] font-semibold'
                  : 'bg-[var(--gb-bg0-h)] border-[var(--gb-bg2)] text-[var(--gb-fg-muted)] hover:text-[var(--gb-fg0)]'
              }`}
            >
              Actions &amp; Scoring
            </button>
          </div>
        </div>

        {refTab === 'contracts' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--gb-bg2)] font-mono text-xs text-[var(--gb-fg-muted)]">
                  <th className="py-2.5 pr-4">src.api Protocol</th>
                  <th className="py-2.5 pr-4">Student Implementation</th>
                  <th className="py-2.5">Required Signature / Fields</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--gb-bg2)]">
                {API_CONTRACTS.map((row) => (
                  <tr key={row.protocol}>
                    <td className="py-2.5 pr-4 font-mono font-semibold text-[var(--gb-aqua)]">
                      {row.protocol}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[var(--gb-yellow)]">
                      {row.studentClass}
                    </td>
                    <td className="py-2.5 text-[var(--gb-fg)]">{row.requirement}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {refTab === 'cases' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--gb-bg2)] font-mono text-xs text-[var(--gb-fg-muted)]">
                  <th className="py-2.5 pr-4">Case</th>
                  <th className="py-2.5 pr-4">What It Tests</th>
                  <th className="py-2.5">How controller.py Handles It</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--gb-bg2)]">
                {BASE_CASES.map((row) => (
                  <tr key={row.caseNum}>
                    <td className="py-2.5 pr-4 font-mono font-bold text-[var(--gb-orange)] whitespace-nowrap">
                      Case {row.caseNum} · {row.title}
                    </td>
                    <td className="py-2.5 pr-4 text-[var(--gb-fg)]">{row.goal}</td>
                    <td className="py-2.5 text-[var(--gb-fg0)]">{row.howCodeHandlesIt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {refTab === 'actions' && (
          <div className="space-y-4">
            <div className="p-4 rounded-md bg-[var(--gb-bg1)] border border-[var(--gb-bg2)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs sm:text-sm">
              <div className="font-mono font-semibold text-[var(--gb-fg0)]">
                Scoring Formula:{' '}
                <span className="text-[var(--gb-green)]">
                  Final = artifact_points − 5 × max(0, total_cost − baseline_cost)
                </span>
              </div>
              <div className="font-mono text-xs text-[var(--gb-fg-muted)]">
                Total Cost = accepted actions + enemy encounter penalties
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[var(--gb-bg2)] font-mono text-xs text-[var(--gb-fg-muted)]">
                    <th className="py-2.5 pr-4">Action</th>
                    <th className="py-2.5 pr-4">Runtime Effect</th>
                    <th className="py-2.5">Target ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--gb-bg2)]">
                  {ACTIONS_REFERENCE.map((row) => (
                    <tr key={row.name}>
                      <td
                        className={`py-2.5 pr-4 font-mono font-semibold whitespace-nowrap ${
                          row.target === 'Disabled' ? 'text-[var(--gb-red)]' : 'text-[var(--gb-aqua)]'
                        }`}
                      >
                        {row.name}
                      </td>
                      <td className="py-2.5 pr-4 text-[var(--gb-fg)]">{row.effect}</td>
                      <td className="py-2.5 font-mono text-[var(--gb-yellow)]">{row.target}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
