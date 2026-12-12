import {
  Activity,
  BarChart3,
  Dices,
  FastForward,
  Flame,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  Settings2,
  StepForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CRISES } from '../engine/crises';
import { SCENARIO_LABELS, STARTUP_CRISIS_COPY } from '../engine/scenarios';
import {
  AgentPolicyMode,
  CrisisId,
  DifficultyMode,
  GameState,
  ScenarioMode,
} from '../engine/types';

export type ActiveTab = 'mission' | 'benchmark';
export type PlaySpeed = '1x' | '2x' | 'instant';

const POLICY_OPTIONS: { id: AgentPolicyMode; label: string }[] = [
  { id: 'hybrid', label: 'Hybrid' },
  { id: 'rule', label: 'Rule' },
  { id: 'greedy', label: 'Greedy' },
];

const MILESTONE_GATES: Record<number, { day: number; target: number }> = {
  5: { day: 10, target: 42 },
  10: { day: 5, target: 58 },
  13: { day: 2, target: 70 },
};

interface TopCueBarProps {
  state: GameState;
  isPlaying: boolean;
  isThinking: boolean;
  speed: PlaySpeed;
  activeTab: ActiveTab;
  seedInput: number;
  scenario: ScenarioMode;
  difficulty: DifficultyMode;
  policyMode: AgentPolicyMode;
  queuedCrisisId: CrisisId | '';
  clearedMilestones: number[];
  soundEnabled: boolean;
  hasLiveLLM: boolean;
  onTogglePlay: () => void;
  onStepDay: () => void;
  onReset: (
    newSeed?: number,
    newScenario?: ScenarioMode,
    newDifficulty?: DifficultyMode,
    newPolicy?: AgentPolicyMode
  ) => void;
  onSpeedChange: (speed: PlaySpeed) => void;
  onTabChange: (tab: ActiveTab) => void;
  onSeedChange: (seed: number) => void;
  onScenarioChange: (scenario: ScenarioMode) => void;
  onDifficultyChange: (difficulty: DifficultyMode) => void;
  onPolicyChange: (policy: AgentPolicyMode) => void;
  onQueueCrisis: (id: CrisisId | '') => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
}

export function TopCueBar({
  state,
  isPlaying,
  isThinking,
  speed,
  activeTab,
  seedInput,
  scenario,
  difficulty,
  policyMode,
  queuedCrisisId,
  clearedMilestones,
  soundEnabled,
  hasLiveLLM,
  onTogglePlay,
  onStepDay,
  onReset,
  onSpeedChange,
  onTabChange,
  onSeedChange,
  onScenarioChange,
  onDifficultyChange,
  onPolicyChange,
  onQueueCrisis,
  onToggleSound,
  onOpenSettings,
}: TopCueBarProps) {
  const totalSlots = 15;
  const labels = SCENARIO_LABELS[scenario];
  const activeMilestones = clearedMilestones ?? state.clearedMilestones;
  const queuedCrisisTitle = queuedCrisisId
    ? scenario === 'startup'
      ? STARTUP_CRISIS_COPY[queuedCrisisId].title
      : CRISES.find((c) => c.id === queuedCrisisId)?.title ?? queuedCrisisId
    : null;

  return (
    <header className="border-b border-white/[0.08] bg-[#12151d] px-4 py-3 sm:px-6">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3">
        {/* Row 1: Brand, Countdown, Workspace Tabs & Utility Icons */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400">
              {scenario === 'startup' ? (
                <Rocket className="h-5 w-5" />
              ) : (
                <Activity className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">
                  FESTFORGE
                </h1>
                <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                  {labels.title}
                </span>
                {difficulty === 'chaos' && (
                  <span className="flex items-center gap-1 rounded border border-rose-500/35 bg-rose-500/15 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-rose-300">
                    <Flame className="h-3 w-3" /> Chaos Crunch
                  </span>
                )}
                {hasLiveLLM && (
                  <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                    LIVE LLM
                  </span>
                )}
              </div>
              <p className="text-xs text-[#788196]">
                {labels.subtitle} · War-Room Debate · 3-Day Lookahead World Model
              </p>
            </div>
          </div>

          {/* T-Minus Clock */}
          <div className="flex items-center gap-3 rounded-lg border border-white/[0.08] bg-[#0b0d12] px-3.5 py-1.5">
            <div className="text-right">
              <div className="text-[10px] font-medium uppercase tracking-widest text-[#788196]">
                Countdown
              </div>
              <div className="font-mono-num text-lg font-bold tracking-tight text-amber-400">
                {!state.alive
                  ? `HALTED · D-${state.daysLeft}`
                  : state.daysLeft === 0
                    ? 'DAY 0 · SHOWTIME'
                    : `T-MINUS ${String(state.daysLeft).padStart(2, '0')}D`}
              </div>
            </div>
            <div className="h-7 w-px bg-white/[0.08]" />
            <div className="text-left">
              <div className="text-[10px] font-medium uppercase tracking-widest text-[#788196]">
                Turn
              </div>
              <div className="font-mono-num text-sm font-semibold text-[#f4f5f7]">
                {state.turn} / 15
              </div>
            </div>
          </div>

          {/* Tabs + Audio + LLM Settings */}
          <div className="flex items-center gap-2">
            <div
              role="tablist"
              aria-label="Workspace views"
              className="flex rounded-lg border border-white/[0.08] bg-[#0b0d12] p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'mission'}
                onClick={() => onTabChange('mission')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === 'mission'
                    ? 'bg-[#1e2331] text-white'
                    : 'text-[#788196] hover:text-[#b4bac8]'
                }`}
              >
                <Activity className="h-3.5 w-3.5" />
                Mission Control
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'benchmark'}
                onClick={() => onTabChange('benchmark')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === 'benchmark'
                    ? 'bg-[#1e2331] text-white'
                    : 'text-[#788196] hover:text-[#b4bac8]'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Multi-Seed Benchmark
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound cues' : 'Enable sound cues'}
              title={soundEnabled ? 'Sound cues on' : 'Sound cues muted'}
              className={`rounded-lg border border-white/[0.1] p-2 transition-colors ${
                soundEnabled
                  ? 'bg-amber-500/15 text-amber-300'
                  : 'bg-[#171b26] text-[#788196] hover:text-white'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Configure live LLM settings"
              title="Configure Live LLM Key (Optional)"
              className="rounded-lg border border-white/[0.1] bg-[#171b26] p-2 text-[#b4bac8] hover:bg-[#1e2331] hover:text-amber-400 active:scale-[0.97]"
            >
              <Settings2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Row 2: Mission Controls + 15-Day Progress Strip */}
        {activeTab === 'mission' && (
          <div className="flex flex-col gap-2.5 border-t border-white/[0.06] pt-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Scenario & Difficulty Presets */}
              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label="Simulation domain"
                  className="flex rounded-lg border border-white/[0.08] bg-[#0b0d12] p-0.5"
                >
                  {(['fest', 'startup'] as ScenarioMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        onScenarioChange(mode);
                        onReset(seedInput, mode, difficulty, policyMode);
                      }}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        scenario === mode
                          ? 'bg-[#1e2331] text-white'
                          : 'text-[#788196] hover:text-[#b4bac8]'
                      }`}
                    >
                      {mode === 'fest' ? 'College Fest' : 'Seed Startup'}
                    </button>
                  ))}
                </div>

                <div
                  role="group"
                  aria-label="Simulation difficulty"
                  className="flex rounded-lg border border-white/[0.08] bg-[#0b0d12] p-0.5"
                >
                  {(['standard', 'chaos'] as DifficultyMode[]).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => {
                        onDifficultyChange(diff);
                        onReset(seedInput, scenario, diff, policyMode);
                      }}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        difficulty === diff
                          ? diff === 'chaos'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-[#1e2331] text-white'
                          : 'text-[#788196] hover:text-[#b4bac8]'
                      }`}
                    >
                      {diff === 'standard' ? 'Standard' : 'Chaos Crunch'}
                    </button>
                  ))}
                </div>

                <div
                  role="group"
                  aria-label="Active agent policy"
                  className="flex rounded-lg border border-white/[0.08] bg-[#0b0d12] p-0.5"
                >
                  {POLICY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onPolicyChange(opt.id);
                        onReset(seedInput, scenario, difficulty, opt.id);
                      }}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        policyMode === opt.id
                          ? opt.id === 'hybrid'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-[#1e2331] text-white'
                          : 'text-[#788196] hover:text-[#b4bac8]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center rounded-lg border border-white/[0.08] bg-[#0b0d12] px-2.5 py-1">
                  <label
                    htmlFor="seed-input"
                    className="mr-1.5 text-[11px] text-[#788196]"
                  >
                    Seed
                  </label>
                  <input
                    id="seed-input"
                    type="number"
                    value={seedInput}
                    onChange={(e) => onSeedChange(Number(e.target.value) || 1)}
                    className="w-14 rounded bg-transparent font-mono-num text-xs font-semibold text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const nextSeed = Math.floor(Math.random() * 900) + 100;
                      onSeedChange(nextSeed);
                      onReset(nextSeed, scenario, difficulty, policyMode);
                    }}
                    aria-label="Generate random seed and restart"
                    title="Randomize seed & restart"
                    className="ml-1 rounded p-1 text-[#788196] hover:bg-white/[0.06] hover:text-amber-400"
                  >
                    <Dices className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0b0d12] px-2.5 py-1">
                  <label
                    htmlFor="inject-crisis-select"
                    className="text-[11px] text-[#788196]"
                  >
                    Director Override
                  </label>
                  <select
                    id="inject-crisis-select"
                    value={queuedCrisisId}
                    disabled={state.finished}
                    onChange={(e) =>
                      onQueueCrisis(e.target.value as CrisisId | '')
                    }
                    className="max-w-[180px] rounded bg-[#0b0d12] text-xs font-medium text-[#f4f5f7] focus:outline-none disabled:opacity-40"
                  >
                    <option value="">Auto (RNG)</option>
                    {CRISES.map((c) => {
                      const title =
                        scenario === 'startup'
                          ? STARTUP_CRISIS_COPY[c.id].title
                          : c.title;
                      return (
                        <option key={c.id} value={c.id}>
                          {title}
                        </option>
                      );
                    })}
                  </select>
                  {queuedCrisisTitle && (
                    <span className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                      Next: {queuedCrisisTitle}
                    </span>
                  )}
                </div>
              </div>

              {/* Playback Cluster */}
              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label="Simulation speed"
                  className="flex rounded-lg border border-white/[0.08] bg-[#0b0d12] p-0.5"
                >
                  {(['1x', '2x', 'instant'] as PlaySpeed[]).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => onSpeedChange(sp)}
                      className={`rounded-md px-2 py-1 font-mono-num text-[11px] font-medium transition-colors ${
                        speed === sp
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-[#788196] hover:text-[#b4bac8]'
                      }`}
                    >
                      {sp === 'instant' ? (
                        <span className="flex items-center gap-1">
                          <FastForward className="h-3 w-3" /> Max
                        </span>
                      ) : (
                        sp
                      )}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={state.finished}
                  onClick={onTogglePlay}
                  className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-[#0b0d12] transition-transform hover:bg-amber-400 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />{' '}
                      {state.turn === 0 ? 'Start Auto-Run' : 'Resume Auto-Run'}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={state.finished || isPlaying || isThinking}
                  onClick={onStepDay}
                  aria-label="Advance one day"
                  title="Advance 1 day (Right Arrow)"
                  className="flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#171b26] px-2.5 py-1.5 text-xs font-medium text-[#f4f5f7] hover:bg-[#1e2331] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <StepForward className="h-3.5 w-3.5" /> Step +1d
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onReset(seedInput, scenario, difficulty, policyMode)
                  }
                  aria-label="Reset simulation"
                  title="Reset simulation"
                  className="rounded-lg border border-white/[0.1] bg-[#171b26] p-1.5 text-[#b4bac8] hover:bg-[#1e2331] hover:text-white active:scale-[0.97]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* 15-Day Cue Progress Track */}
            <div className="flex items-center gap-1.5 pb-2.5">
              <span className="mr-1 font-mono-num text-[10px] uppercase tracking-wider text-[#788196]">
                D15
              </span>
              <div
                className="grid flex-1 gap-1"
                style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}
              >
                {Array.from({ length: totalSlots }).map((_, idx) => {
                  const log = state.history[idx];
                  const isEndgame = idx >= (difficulty === 'chaos' ? 9 : 10);
                  const gate = MILESTONE_GATES[idx];
                  const isGateCleared = gate
                    ? activeMilestones.includes(gate.day)
                    : false;
                  let bg = 'bg-white/[0.06]';
                  if (log) {
                    if (log.decision.guardrailReason) {
                      bg = 'bg-amber-400';
                    } else if (log.crisis.isPositive) {
                      bg = 'bg-violet-400';
                    } else if (log.crisis.severity === 'critical') {
                      bg = 'bg-rose-500';
                    } else {
                      bg = 'bg-emerald-500/85';
                    }
                  } else if (idx === state.turn && !state.finished) {
                    bg = 'bg-amber-500/40 ring-1 ring-amber-400';
                  } else if (isEndgame) {
                    bg = 'bg-rose-500/15';
                  }

                  const baseTitle = log
                    ? `Day ${log.dayBefore}: ${log.crisis.title} -> ${log.decision.actionId}`
                    : `Day ${15 - idx}`;
                  const gateTitle = gate
                    ? ` · D${gate.day} Gate ${gate.target}%${isGateCleared ? ' (Cleared)' : ''}`
                    : '';

                  return (
                    <div
                      key={idx}
                      title={`${baseTitle}${gateTitle}`}
                      className="relative flex flex-col items-center"
                    >
                      <div
                        className={`h-1.5 w-full rounded-full transition-colors duration-200 ${bg}`}
                      />
                      {gate && (
                        <div
                          title={`D${gate.day} Gate ${gate.target}%`}
                          className="pointer-events-none absolute top-2 flex flex-col items-center"
                        >
                          <span
                            className={`h-1 w-0.5 rounded-full ${
                              isGateCleared ? 'bg-emerald-400' : 'bg-white/30'
                            }`}
                          />
                          <span
                            className={`font-mono-num text-[8px] font-semibold leading-none ${
                              isGateCleared
                                ? 'text-emerald-400'
                                : 'text-[#788196]'
                            }`}
                          >
                            D{gate.day}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <span className="ml-1 font-mono-num text-[10px] uppercase tracking-wider text-amber-400">
                D0
              </span>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
