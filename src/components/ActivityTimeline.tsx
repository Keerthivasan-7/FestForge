import { ShieldAlert, Sparkles } from 'lucide-react';
import { getActionDisplay } from '../engine/actions';
import { ScenarioMode, TurnLog } from '../engine/types';

interface ActivityTimelineProps {
  history: TurnLog[];
  scenario: ScenarioMode;
  selectedTurn: number | null;
  onSelectTurn: (turnNumber: number) => void;
}

export function ActivityTimeline({
  history,
  scenario,
  selectedTurn,
  onSelectTurn,
}: ActivityTimelineProps) {
  const reversed = [...history].reverse();

  return (
    <div className="flex h-full flex-col rounded-xl border border-white/[0.08] bg-[#12151d] p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#b4bac8]">
          Round-by-Round Log
        </h3>
        <span className="font-mono-num text-[11px] text-[#788196]">
          {history.length} / 15 turns
        </span>
      </div>

      {reversed.length === 0 ? (
        <div className="flex flex-1 items-center justify-center text-xs text-[#788196]">
          Waiting for Day 15 kickoff...
        </div>
      ) : (
        <div className="max-h-[580px] space-y-2 overflow-y-auto pr-1">
          {reversed.map((log) => {
            const isSelected = selectedTurn === log.turnNumber;
            const dotColor = log.crisis.isPositive
              ? 'bg-violet-400'
              : log.crisis.severity === 'critical'
                ? 'bg-rose-500'
                : log.crisis.severity === 'major'
                  ? 'bg-amber-400'
                  : 'bg-sky-400';

            const actionLabel = getActionDisplay(
              log.decision.actionId,
              scenario
            ).shortLabel;

            return (
              <button
                key={log.turnNumber}
                type="button"
                onClick={() => onSelectTurn(log.turnNumber)}
                className={`w-full rounded-lg border p-2.5 text-left transition-colors ${
                  isSelected
                    ? 'border-amber-500/45 bg-[#1e2331]'
                    : 'border-white/[0.06] bg-[#171b26] hover:border-white/[0.14]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${dotColor}`} />
                    <span className="font-mono-num text-[11px] font-bold text-white">
                      Day {log.dayBefore} → {log.dayAfter}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {log.counterplayNote && (
                      <span
                        title="Direct Crisis Counterplay"
                        className="text-cyan-400"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                      </span>
                    )}
                    {log.decision.guardrailReason && (
                      <span
                        title="Guardrail blocked fatal move"
                        className="text-amber-400"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" />
                      </span>
                    )}
                    <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono-num text-[10px] font-medium text-amber-300">
                      {actionLabel}
                    </span>
                  </div>
                </div>

                <div className="mt-1 truncate text-[11px] text-[#b4bac8]">
                  {log.crisis.title}
                </div>

                <div className="mt-1.5 flex flex-wrap gap-2 font-mono-num text-[10px] text-[#788196]">
                  <span>₹{Math.round(log.stateAfter.budget / 1000)}k</span>
                  <span>Hype {log.stateAfter.hype}</span>
                  <span>Energy {log.stateAfter.energy}%</span>
                  <span>Ready {log.stateAfter.readiness}%</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
