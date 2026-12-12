import { useEffect, useMemo } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle,
  Download,
  FileJson,
  RotateCcw,
  Skull,
  Swords,
  XCircle,
} from 'lucide-react';
import { runSameSeedShowdown } from '../agents/benchmark';
import { evaluateFinale } from '../engine/engine';
import { SCENARIO_LABELS } from '../engine/scenarios';
import { GameState } from '../engine/types';
import { downloadRunJson, downloadRunMarkdown } from '../utils/exportReport';

interface FinaleModalProps {
  state: GameState;
  onDismiss: () => void;
  onReplay: () => void;
  onNewSeed: () => void;
  onOpenBenchmark: () => void;
}

export function FinaleModal({
  state,
  onDismiss,
  onReplay,
  onNewSeed,
  onOpenBenchmark,
}: FinaleModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDismiss]);

  const evaluation = evaluateFinale(state);
  const survived = state.alive;
  const labels = SCENARIO_LABELS[state.scenario];
  const showdown = useMemo(
    () => runSameSeedShowdown(state.seed, state.scenario, state.difficulty),
    [state.seed, state.scenario, state.difficulty]
  );

  const formatShowdownOutcome = (entry: {
    alive: boolean;
    finalScore: number;
    grade: string;
    gameOverReason?: 'bankruptcy' | 'burnout';
    daysLeft: number;
  }) => {
    if (entry.alive) {
      return `Grade ${entry.grade} · ${entry.finalScore}/100`;
    }
    const reason =
      entry.gameOverReason === 'bankruptcy' ? 'Bankruptcy' : 'Burnout';
    return `${reason} on D-${entry.daysLeft}`;
  };

  const gradeColor =
    evaluation.grade === 'S'
      ? 'text-amber-300 border-amber-400/50 bg-amber-500/15'
      : evaluation.grade === 'A'
        ? 'text-emerald-300 border-emerald-400/50 bg-emerald-500/15'
        : evaluation.grade === 'B'
          ? 'text-cyan-300 border-cyan-400/50 bg-cyan-500/15'
          : evaluation.grade === 'C'
            ? 'text-amber-200 border-white/20 bg-white/10'
            : 'text-rose-400 border-rose-500/50 bg-rose-500/15';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="finale-dialog-title"
    >
      <div className="max-h-[90dvh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-2xl border border-white/[0.12] bg-[#12151d] p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl border ${
                survived
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-400'
                  : 'border-rose-500/40 bg-rose-500/15 text-rose-400'
              }`}
            >
              {survived ? <Award className="h-6 w-6" /> : <Skull className="h-6 w-6" />}
            </div>
            <div>
              <div className="font-mono-num text-[11px] font-semibold uppercase tracking-widest text-[#788196]">
                {survived
                  ? `Day 0 Complete · ${labels.title}`
                  : `Simulation Terminated · ${labels.title}`}
              </div>
              <h2 id="finale-dialog-title" className="text-xl font-bold text-white">
                {survived
                  ? labels.eventLabel
                  : state.gameOverReason === 'bankruptcy'
                    ? 'Game Over — Bankruptcy'
                    : 'Game Over — Team Burnout'}
              </h2>
            </div>
          </div>

          <div
            className={`flex h-14 w-14 flex-col items-center justify-center rounded-xl border ${gradeColor}`}
          >
            <span className="font-mono-num text-2xl font-bold leading-none">
              {evaluation.grade}
            </span>
            <span className="mt-0.5 font-mono-num text-[10px] opacity-80">
              {evaluation.finalScore}/100
            </span>
          </div>
        </div>

        {/* Weighted Breakdown */}
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-lg border border-white/[0.06] bg-[#171b26] p-2.5 text-center">
            <div className="text-[10px] text-[#788196]">{labels.hypeLabel} (40%)</div>
            <div className="mt-1 font-mono-num text-sm font-bold text-amber-400">
              {evaluation.breakdown.hypeComponent}
            </div>
          </div>
          <div className="rounded-lg border border-white/[0.06] bg-[#171b26] p-2.5 text-center">
            <div className="text-[10px] text-[#788196]">{labels.energyLabel} (30%)</div>
            <div className="mt-1 font-mono-num text-sm font-bold text-emerald-400">
              {evaluation.breakdown.energyComponent}
            </div>
          </div>
          <div className="rounded-lg border border-white/[0.06] bg-[#171b26] p-2.5 text-center">
            <div className="text-[10px] text-[#788196]">Budget (20%)</div>
            <div className="mt-1 font-mono-num text-sm font-bold text-violet-400">
              {evaluation.breakdown.budgetComponent}
            </div>
          </div>
          <div className="rounded-lg border border-white/[0.06] bg-[#171b26] p-2.5 text-center">
            <div className="text-[10px] text-[#788196]">Readiness (10%)</div>
            <div className="mt-1 font-mono-num text-sm font-bold text-cyan-400">
              {evaluation.breakdown.readinessComponent}
            </div>
          </div>
        </div>

        {/* Autopsy */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
              <CheckCircle className="h-3.5 w-3.5" /> What Went Right
            </div>
            <ul className="space-y-1 text-xs text-[#b4bac8]">
              {evaluation.wentRight.length > 0 ? (
                evaluation.wentRight.map((item, i) => <li key={i}>• {item}</li>)
              ) : (
                <li>• Survived early rounds before collapse.</li>
              )}
            </ul>
          </div>

          <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-rose-400">
              <XCircle className="h-3.5 w-3.5" /> Pressure Points
            </div>
            <ul className="space-y-1 text-xs text-[#b4bac8]">
              {evaluation.wentWrong.length > 0 ? (
                evaluation.wentWrong.map((item, i) => <li key={i}>• {item}</li>)
              ) : (
                <li>• Zero major shortfalls across all 4 metrics.</li>
              )}
            </ul>
          </div>
        </div>

        {/* Same-Seed Showdown */}
        <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#171b26] p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <Swords className="h-3.5 w-3.5 text-amber-400" />
              Same-Seed Showdown (Seed #{state.seed})
            </div>
            <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#788196]">
              Identical Crisis Sequence
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="rounded-lg border border-amber-500/35 bg-[#12151d] p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-amber-300">
                  Current Run
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase ${
                    survived
                      ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                      : 'border-rose-500/35 bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {survived ? 'SURVIVED' : 'HALTED'}
                </span>
              </div>
              <div className="mt-1 font-mono-num text-xs font-bold text-white">
                {formatShowdownOutcome({
                  alive: survived,
                  finalScore: evaluation.finalScore,
                  grade: evaluation.grade,
                  gameOverReason: state.gameOverReason,
                  daysLeft: state.daysLeft,
                })}
              </div>
              <div className="mt-0.5 font-mono-num text-[10px] text-[#788196]">
                Hype {state.hype}% · Energy {state.energy}%
              </div>
            </div>

            <div className="rounded-lg border border-white/[0.07] bg-[#12151d] p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#f4f5f7]">
                  Rule-Based
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase ${
                    showdown.rule.alive
                      ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                      : 'border-rose-500/35 bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {showdown.rule.alive ? 'SURVIVED' : 'FAILED'}
                </span>
              </div>
              <div className="mt-1 font-mono-num text-xs font-bold text-[#f4f5f7]">
                {formatShowdownOutcome(showdown.rule)}
              </div>
              <div className="mt-0.5 font-mono-num text-[10px] text-[#788196]">
                Hype {showdown.rule.hype}% · Energy {showdown.rule.energy}%
              </div>
            </div>

            <div className="rounded-lg border border-white/[0.07] bg-[#12151d] p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#f4f5f7]">
                  Greedy
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase ${
                    showdown.greedy.alive
                      ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                      : 'border-rose-500/35 bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {showdown.greedy.alive ? 'SURVIVED' : 'FAILED'}
                </span>
              </div>
              <div className="mt-1 font-mono-num text-xs font-bold text-[#f4f5f7]">
                {formatShowdownOutcome(showdown.greedy)}
              </div>
              <div className="mt-0.5 font-mono-num text-[10px] text-[#788196]">
                Hype {showdown.greedy.hype}% · Energy {showdown.greedy.energy}%
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs font-medium text-[#b4bac8] hover:bg-white/[0.06] hover:text-white"
            >
              Inspect Logs
            </button>
            <button
              type="button"
              onClick={() => downloadRunMarkdown(state)}
              className="flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#171b26] px-2.5 py-1.5 text-xs font-medium text-[#b4bac8] hover:bg-[#1e2331] hover:text-white"
            >
              <Download className="h-3.5 w-3.5 text-cyan-400" />
              Export .MD
            </button>
            <button
              type="button"
              onClick={() => downloadRunJson(state)}
              className="flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#171b26] px-2.5 py-1.5 text-xs font-medium text-[#b4bac8] hover:bg-[#1e2331] hover:text-white"
            >
              <FileJson className="h-3.5 w-3.5 text-violet-400" />
              Export .JSON
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenBenchmark}
              className="flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#171b26] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1e2331]"
            >
              <BarChart3 className="h-3.5 w-3.5 text-amber-400" />
              Open Benchmark
            </button>
            <button
              type="button"
              onClick={onReplay}
              className="flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#171b26] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1e2331]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay Seed #{state.seed}
            </button>
            <button
              type="button"
              onClick={onNewSeed}
              className="rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-[#0b0d12] hover:bg-amber-400"
            >
              Run New Seed
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
