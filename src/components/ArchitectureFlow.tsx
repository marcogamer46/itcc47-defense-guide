import React, { useState } from 'react';
import { TEAM_ROLES } from '../data/defensePrep';
import {
  ArtifactGemIcon,
  DijkstraGraphIcon,
  ExplorerAgentIcon,
  PatrolGuardIcon,
  TreeTopologyIcon,
} from './GruvboxIcons';

interface StageNode {
  id: string;
  label: string;
  sublabel: string;
  layer: 'src/student' | 'src/api';
  owner: string;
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
    owner: 'Teammate 2',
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
    owner: 'Teammate 2',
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
    owner: 'Teammate 1',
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
    owner: 'Runtime Engine',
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
    owner: 'Teammate 3',
    inputDesc: 'WorldSnapshot + agent_id',
    outputDesc: 'Single WorldAction (MOVE_*, COLLECT, ENGAGE, WAIT, EXIT)',
    explanation:
      'Runs weighted Dijkstra (`heapq`) over `(position, turn, defeated)` states to minimize `actions + encounter_penalties`, dodging patrols at both `turn` and `turn + 1`.',
    defenseTip:
      'Highlight the scoring formula: Total Cost = accepted actions + encounter penalties. Lower total cost keeps final points above the zero-score ceiling!',
  },
];

export const ArchitectureFlow: React.FC = () => {
  const [selectedStageId, setSelectedStageId] = useState<string>('controller');
  const activeStage = PIPELINE_STAGES.find((s) => s.id === selectedStageId) ?? PIPELINE_STAGES[0];

  return (
    <section id="overview" className="space-y-8">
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
          Click any module in the data pipeline to inspect its exact inputs, outputs, and what to say if panelists ask about it.
        </p>
      </div>

      {/* Interactive Horizontal Pipeline */}
      <div className="gb-card rounded-lg p-5 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {PIPELINE_STAGES.map((stage, idx) => {
            const isSelected = stage.id === selectedStageId;
            const isApi = stage.layer === 'src/api';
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
                  {isApi ? 'Provided Runtime' : `Owner: ${stage.owner}`}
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
              <span className="text-[var(--gb-aqua)]">{activeStage.owner}</span>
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

      {/* 3-Teammate Defense Division */}
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-bold text-[var(--gb-fg0)]">
            Recommended 3-Person Defense Split
          </h3>
          <p className="text-sm text-[var(--gb-fg-muted)]">
            Divide the presentation cleanly so every teammate understands the entire system while owning specific files deeply.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TEAM_ROLES.map((role, index) => {
            const accentVars = ['var(--gb-green)', 'var(--gb-aqua)', 'var(--gb-orange)'];
            const accent = accentVars[index % accentVars.length];
            return (
              <div key={role.member} className="gb-card rounded-lg p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-bold" style={{ color: accent }}>
                      {role.member}
                    </span>
                    <span className="text-[var(--gb-fg-muted)]">
                      {role.filesOwned.join(' · ')}
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-[var(--gb-fg0)]">{role.focus}</h4>
                  <ul className="space-y-2 pt-1">
                    {role.keySlidePoints.map((pt) => (
                      <li key={pt} className="text-xs sm:text-sm text-[var(--gb-fg)] leading-relaxed flex gap-2">
                        <span className="font-mono font-bold shrink-0" style={{ color: accent }}>
                          →
                        </span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
