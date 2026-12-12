import { useState } from 'react';
import {
  AlertOctagon,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Flame,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { getActionDisplay } from '../engine/actions';
import { CrisisSeverity, ScenarioMode, TurnLog } from '../engine/types';
import { ActionDeck } from './ActionDeck';

interface WarRoomStageProps {
  turnLog: TurnLog | null;
  memoryNotes: string[];
  isThinking: boolean;
  scenario: ScenarioMode;
  cooldowns: Record<string, number>;
  budget: number;
}

const SEVERITY_STYLES: Record<
  CrisisSeverity,
  { badge: string; border: string; label: string }
> = {
  minor: {
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    border: 'border-sky-500/25',
    label: 'MINOR',
  },
  major: {
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    border: 'border-amber-500/30',
    label: 'MAJOR',
  },
  critical: {
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    border: 'border-rose-500/35',
    label: 'CRITICAL',
  },
  opportunity: {
    badge: 'bg-violet-500/15 text-violet-300 border-violet-500/35',
    border: 'border-violet-500/35',
    label: 'OPPORTUNITY',
  },
};

function ImpactTag({
  label,
  value,
  currency = false,
}: {
  label: string;
  value: number;
  currency?: boolean;
}) {
  if (value === 0) return null;
  const pos = value > 0;
  const text = currency
    ? `${pos ? '+' : '-'}₹${Math.abs(value).toLocaleString('en-IN')}`
    : `${pos ? '+' : ''}${value}`;
  return (
    <span
      className={`rounded border px-2 py-0.5 font-mono-num text-[11px] font-medium ${
        pos
          ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
          : 'border-rose-500/25 bg-rose-500/10 text-rose-300'
      }`}
    >
      {label} {text}
    </span>
  );
}

export function WarRoomStage({
  turnLog,
  memoryNotes,
  isThinking,
  scenario,
  cooldowns,
  budget,
}: WarRoomStageProps) {
  const [showTrace, setShowTrace] = useState(false);

  if (!turnLog) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-white/[0.08] bg-[#12151d] p-8 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
          <Brain className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-semibold text-white">
          War Room Ready · Day 15 Briefing
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-[#b4bac8]">
          Select <span className="font-semibold text-amber-400">Start Auto-Run</span>{' '}
          (or press <kbd className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono-num text-xs">Space</kbd>) to watch the Autonomous Lead evaluate crises, debate advisors, and run 3-day lookahead simulations.
        </p>
        <div className="mt-5 grid max-w-lg grid-cols-1 gap-2 text-left text-xs sm:grid-cols-3">
          <div className="rounded-lg border border-white/[0.06] bg-[#171b26] p-2.5">
            <div className="font-semibold text-amber-400">1. War-Room</div>
            <div className="mt-0.5 text-[#788196]">
              Three domain advisors debate the best response.
            </div>
          </div>
          <div className="rounded-lg border border-white/[0.06] bg-[#171b26] p-2.5">
            <div className="font-semibold text-cyan-400">2. Lookahead</div>
            <div className="mt-0.5 text-[#788196]">
              Clones state &amp; simulates 3 days forward.
            </div>
          </div>
          <div className="rounded-lg border border-white/[0.06] bg-[#171b26] p-2.5">
            <div className="font-semibold text-emerald-400">3. Guardrail</div>
            <div className="mt-0.5 text-[#788196]">
              Intercepts fatal moves before execution.
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { crisis, decision } = turnLog;
  const sev = SEVERITY_STYLES[crisis.severity];
  const chosenDisplay = getActionDisplay(decision.actionId, scenario);

  return (
    <div className="flex flex-col gap-3">
      {/* 1. Incoming Daily Crisis Card */}
      <div className={`rounded-xl border bg-[#12151d] p-4 ${sev.border}`}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-lg border ${sev.badge}`}
            >
              {crisis.isPositive ? (
                <Sparkles className="h-4 w-4" />
              ) : (
                <AlertOctagon className="h-4 w-4" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#788196]">
                  Day {turnLog.dayBefore} Event
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono-num text-[10px] font-bold ${sev.badge}`}
                >
                  {sev.label}
                </span>
                {crisis.insuredMitigationApplied && (
                  <span className="flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-emerald-300">
                    <ShieldCheck className="h-3 w-3" /> SHIELDED -45%
                  </span>
                )}
              </div>
              <h3 className="mt-0.5 text-base font-semibold text-white">
                {crisis.title}
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <ImpactTag label="Budget" value={crisis.appliedImpact.budget} currency />
            <ImpactTag label="Hype" value={crisis.appliedImpact.hype} />
            <ImpactTag label="Energy" value={crisis.appliedImpact.energy} />
            <ImpactTag label="Readiness" value={crisis.appliedImpact.readiness} />
          </div>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#b4bac8]">
          {crisis.description}
        </p>
        {turnLog.aftershockNote && (
          <div className="mt-2 flex items-start gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-200">
            <Flame className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
            <div>
              <span className="mr-1.5 rounded border border-rose-500/40 bg-rose-500/20 px-1 py-0.5 font-mono-num text-[9px] font-bold uppercase text-rose-300">
                Aftershock
              </span>
              <span>{turnLog.aftershockNote}</span>
            </div>
          </div>
        )}
        {turnLog.milestoneGateNote && (
          <div
            className={`mt-2 flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
              turnLog.milestoneGateNote.includes('Cleared')
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
            }`}
          >
            {turnLog.milestoneGateNote.includes('Cleared') ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            ) : (
              <AlertOctagon className="h-3.5 w-3.5 shrink-0 text-rose-400" />
            )}
            <span
              className={`rounded border px-1 py-0.5 font-mono-num text-[9px] font-bold uppercase ${
                turnLog.milestoneGateNote.includes('Cleared')
                  ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                  : 'border-rose-500/40 bg-rose-500/20 text-rose-300'
              }`}
            >
              {turnLog.milestoneGateNote.includes('Cleared')
                ? 'Gate Cleared'
                : 'Gate Missed'}
            </span>
            <span>{turnLog.milestoneGateNote}</span>
          </div>
        )}
        {turnLog.milestoneAlert && (
          <div className="mt-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
            {turnLog.milestoneAlert}
          </div>
        )}
      </div>

      {/* 2. War-Room Debate: 3 Internal Advisors */}
      <div className="rounded-xl border border-white/[0.08] bg-[#12151d] p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#b4bac8]">
              Internal War-Room Debate
            </h3>
          </div>
          {isThinking && (
            <span className="font-mono-num text-[11px] text-amber-400">
              Evaluating lookahead...
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
          {decision.advisors.map((adv) => {
            const isPicked = adv.recommendedAction === decision.actionId;
            const advAction = getActionDisplay(adv.recommendedAction, scenario);
            const urgencyColor =
              adv.urgency === 'critical'
                ? 'text-rose-400 bg-rose-500/15 border-rose-500/30'
                : adv.urgency === 'high'
                  ? 'text-amber-300 bg-amber-500/15 border-amber-500/30'
                  : 'text-[#b4bac8] bg-white/[0.06] border-white/[0.08]';

            return (
              <div
                key={adv.role}
                className={`flex flex-col justify-between rounded-lg border p-3 ${
                  isPicked
                    ? 'border-amber-500/45 bg-[#1e2331]'
                    : 'border-white/[0.07] bg-[#171b26]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-white">
                      {adv.role}
                    </span>
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase ${urgencyColor}`}
                    >
                      {adv.urgency}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#b4bac8]">
                    &ldquo;{adv.stance}&rdquo;
                  </p>
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.06] pt-2">
                  <span className="text-[10px] text-[#788196]">Urges:</span>
                  <span
                    className={`font-mono-num text-[11px] font-semibold ${
                      isPicked ? 'text-amber-400' : 'text-[#f4f5f7]'
                    }`}
                  >
                    {advAction.shortLabel}
                    {isPicked ? ' ✓' : ''}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Lookahead World-Model Matrix + Final Decision */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="rounded-xl border border-white/[0.08] bg-[#12151d] p-4 lg:col-span-5">
          <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#b4bac8]">
            3-Day Lookahead Rollouts
          </h4>
          <div className="space-y-1.5">
            {decision.lookahead.slice(0, 5).map((item) => {
              const selected = item.actionId === decision.actionId;
              const itemDisplay = getActionDisplay(item.actionId, scenario);
              return (
                <div
                  key={item.actionId}
                  className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs ${
                    selected
                      ? 'border-amber-500/45 bg-amber-500/10'
                      : item.isFatalRisk
                        ? 'border-rose-500/20 bg-rose-500/5 opacity-75'
                        : 'border-white/[0.06] bg-[#171b26]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <span
                      className={`font-medium ${
                        selected ? 'text-amber-300' : 'text-[#f4f5f7]'
                      }`}
                    >
                      {itemDisplay.shortLabel}
                    </span>
                    {item.isFatalRisk && (
                      <span className="rounded bg-rose-500/20 px-1 py-0.5 font-mono-num text-[9px] font-bold text-rose-300">
                        FATAL
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 font-mono-num text-[11px]">
                    <span
                      className={
                        item.survivalRate >= 0.9
                          ? 'text-emerald-400'
                          : item.survivalRate >= 0.75
                            ? 'text-amber-300'
                            : 'text-rose-400'
                      }
                    >
                      {Math.round(item.survivalRate * 100)}% surv
                    </span>
                    <span className="w-10 text-right text-[#b4bac8]">
                      {item.expectedFinalScore}pt
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Final Decision & Guardrail */}
        <div className="flex flex-col justify-between rounded-xl border border-amber-500/30 bg-[#171b26] p-4 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                  Autonomous Decision
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="rounded border border-white/[0.1] bg-[#0b0d12] px-2 py-0.5 font-mono-num text-[10px] uppercase text-[#b4bac8]">
                  {decision.source}
                </span>
                <span
                  className={`rounded border px-2 py-0.5 font-mono-num text-[10px] font-semibold uppercase ${
                    decision.riskLevel === 'high'
                      ? 'border-rose-500/35 bg-rose-500/15 text-rose-300'
                      : decision.riskLevel === 'medium'
                        ? 'border-amber-500/35 bg-amber-500/15 text-amber-300'
                        : 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                  }`}
                >
                  {decision.riskLevel} risk
                </span>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="text-lg font-bold text-white">{chosenDisplay.name}</h4>
              <span className="text-xs text-emerald-300">{turnLog.actionNote}</span>
            </div>

            {turnLog.counterplayNote && (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-1 text-[11px] font-medium text-cyan-300">
                <Sparkles className="h-3.5 w-3.5" />
                Counterplay Synergy: {turnLog.counterplayNote}
              </div>
            )}

            <p className="mt-2 text-xs leading-relaxed text-[#b4bac8]">
              {decision.reasoning}
            </p>

            {decision.guardrailReason && (
              <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-400/40 bg-amber-500/15 p-2.5 text-xs text-amber-200">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>{decision.guardrailReason}</span>
              </div>
            )}
          </div>

          {memoryNotes.length > 0 && (
            <div className="mt-3 border-t border-white/[0.07] pt-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#788196]">
                Agent Rolling Strategy Memory
              </div>
              <div className="mt-1 font-mono-num text-[11px] text-[#b4bac8]">
                {memoryNotes[memoryNotes.length - 1]}
              </div>
            </div>
          )}

          <div className="mt-3 border-t border-white/[0.07] pt-2.5">
            <button
              type="button"
              aria-expanded={showTrace}
              onClick={() => setShowTrace((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-lg border border-white/[0.08] bg-[#12151d] px-2.5 py-1.5 text-[11px] font-medium text-[#b4bac8] transition-colors hover:border-amber-500/35 hover:text-white"
            >
              <span className="flex items-center gap-1.5">
                <Code2 className="h-3.5 w-3.5 text-amber-400" />
                Inspect AI Prompt &amp; JSON Trace
              </span>
              {showTrace ? (
                <ChevronUp className="h-3.5 w-3.5 text-[#788196]" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-[#788196]" />
              )}
            </button>
            {showTrace && (
              <pre className="mt-2 max-h-60 overflow-auto rounded-lg border border-white/[0.08] bg-[#0b0d12] p-3 font-mono-num text-[11px] leading-relaxed text-[#b4bac8]">
                {`${JSON.stringify(
                  {
                    action: decision.actionId,
                    riskLevel: decision.riskLevel,
                    source: decision.source,
                    memoryNote: decision.memoryNote,
                  },
                  null,
                  2
                )}\n\n--- Prompt Snapshot ---\n${decision.promptSnapshot ?? 'No prompt snapshot captured for this turn.'}`}
              </pre>
            )}
          </div>
        </div>
      </div>

      {/* 4. Full 10-Action Tactical Deck */}
      <ActionDeck
        turnLog={turnLog}
        scenario={scenario}
        cooldowns={cooldowns}
        budget={budget}
      />
    </div>
  );
}
