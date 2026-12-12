import { Lock, ShieldAlert, Sparkles, Check } from 'lucide-react';
import { ACTIONS, getActionDisplay } from '../engine/actions';
import { COUNTERPLAY_MAP } from '../engine/scenarios';
import { ScenarioMode, TurnLog } from '../engine/types';

interface ActionDeckProps {
  turnLog: TurnLog;
  scenario: ScenarioMode;
  cooldowns: Record<string, number>;
  budget: number;
}

export function ActionDeck({
  turnLog,
  scenario,
  cooldowns,
  budget,
}: ActionDeckProps) {
  const { decision, crisis } = turnLog;
  const counterActions = new Set(COUNTERPLAY_MAP[crisis.id].actions);
  const blockedSet = new Set(decision.guardrailBlocked);
  const lookaheadMap = new Map(decision.lookahead.map((l) => [l.actionId, l]));

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#12151d] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#b4bac8]">
          10-Action Tactical Deck (Turn {turnLog.turnNumber} Evaluation)
        </h3>
        <div className="flex flex-wrap items-center gap-3 text-[10px] text-[#788196]">
          <span className="flex items-center gap-1 text-amber-300">
            <Check className="h-3 w-3" /> Selected
          </span>
          <span className="flex items-center gap-1 text-cyan-300">
            <Sparkles className="h-3 w-3" /> Crisis Counterplay
          </span>
          <span className="flex items-center gap-1 text-rose-300">
            <ShieldAlert className="h-3 w-3" /> Guardrail Risk
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {ACTIONS.map((action) => {
          const display = getActionDisplay(action.id, scenario);
          const isChosen = decision.actionId === action.id;
          const isCounter = counterActions.has(action.id);
          const isBlocked = blockedSet.has(action.id);
          const look = lookaheadMap.get(action.id);
          const cd = cooldowns[action.id] ?? 0;
          const tooExpensive =
            action.upfrontCost > 0 && budget <= action.upfrontCost && !isChosen;

          return (
            <div
              key={action.id}
              title={`${display.name}: ${action.tradeoffNote}`}
              className={`flex flex-col justify-between rounded-lg border p-2.5 text-xs transition-colors ${
                isChosen
                  ? 'border-amber-400/70 bg-amber-500/15'
                  : isBlocked
                    ? 'border-rose-500/30 bg-rose-500/5 opacity-80'
                    : isCounter
                      ? 'border-cyan-500/30 bg-cyan-500/5'
                      : 'border-white/[0.06] bg-[#171b26]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`truncate font-semibold ${
                      isChosen ? 'text-amber-300' : 'text-white'
                    }`}
                  >
                    {display.shortLabel}
                  </span>
                  {isChosen && <Check className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
                  {!isChosen && isBlocked && (
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                  )}
                  {!isChosen && !isBlocked && (cd > 0 || tooExpensive) && (
                    <Lock className="h-3 w-3 shrink-0 text-[#788196]" />
                  )}
                </div>

                <div className="mt-1 flex flex-wrap gap-1">
                  {isCounter && (
                    <span className="rounded bg-cyan-500/15 px-1 py-0.5 font-mono-num text-[9px] font-semibold text-cyan-300">
                      COUNTER
                    </span>
                  )}
                  {action.upfrontCost > 0 && (
                    <span className="rounded bg-white/[0.06] px-1 py-0.5 font-mono-num text-[9px] text-[#b4bac8]">
                      ₹{action.upfrontCost / 1000}k
                    </span>
                  )}
                  {cd > 0 && !isChosen && (
                    <span className="rounded bg-white/[0.06] px-1 py-0.5 font-mono-num text-[9px] text-[#788196]">
                      CD {cd}d
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-2 border-t border-white/[0.06] pt-1.5 font-mono-num text-[10px]">
                {look ? (
                  <div className="flex items-center justify-between">
                    <span
                      className={
                        look.survivalRate >= 0.85
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                      }
                    >
                      {Math.round(look.survivalRate * 100)}%
                    </span>
                    <span className="text-[#b4bac8]">{look.expectedFinalScore}pt</span>
                  </div>
                ) : (
                  <span className="text-[#788196]">
                    {tooExpensive ? 'Low ₹' : 'Cooldown'}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
