import { AlertTriangle, Flame, IndianRupee, ShieldCheck, Users, Wrench } from 'lucide-react';
import { expectedReadinessForDay } from '../engine/engine';
import { SCENARIO_LABELS } from '../engine/scenarios';
import { GameState } from '../engine/types';

interface MetricsStripProps {
  state: GameState;
}

function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

function DeltaBadge({
  value,
  suffix = '',
  isCurrency = false,
}: {
  value: number;
  suffix?: string;
  isCurrency?: boolean;
}) {
  if (value === 0) {
    return (
      <span className="font-mono-num text-[11px] font-medium text-[#788196]">
        ±0{suffix}
      </span>
    );
  }
  const positive = value > 0;
  const formatted = isCurrency
    ? `${positive ? '+' : '-'}₹${Math.abs(Math.round(value)).toLocaleString('en-IN')}`
    : `${positive ? '+' : ''}${Math.round(value)}${suffix}`;

  return (
    <span
      className={`rounded px-1.5 py-0.5 font-mono-num text-[11px] font-semibold ${
        positive
          ? 'bg-emerald-500/15 text-emerald-400'
          : 'bg-rose-500/15 text-rose-400'
      }`}
    >
      {formatted}
    </span>
  );
}

function StatusPill({
  label,
  tone,
}: {
  label: string;
  tone: 'critical' | 'warn' | 'nominal';
}) {
  const cls =
    tone === 'critical'
      ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
      : tone === 'warn'
        ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
        : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';
  return (
    <span className={`rounded border px-1.5 py-0.5 font-mono-num text-[9px] font-bold ${cls}`}>
      {label}
    </span>
  );
}

export function MetricsStrip({ state }: MetricsStripProps) {
  const labels = SCENARIO_LABELS[state.scenario];
  const latest = state.history[state.history.length - 1];
  const prev = state.history.length >= 2 ? state.history[state.history.length - 2] : null;

  const netBudgetDelta = latest
    ? latest.stateAfter.budget - (prev ? prev.stateAfter.budget : 1_000_000)
    : 0;
  const netHypeDelta = latest
    ? latest.stateAfter.hype - (prev ? prev.stateAfter.hype : 48)
    : 0;
  const netEnergyDelta = latest
    ? latest.stateAfter.energy - (prev ? prev.stateAfter.energy : 82)
    : 0;
  const netReadinessDelta = latest
    ? latest.stateAfter.readiness - (prev ? prev.stateAfter.readiness : 32)
    : 0;

  const budgetPct = Math.min(100, Math.max(0, (state.budget / 1_000_000) * 100));
  const budgetDanger = state.budget < 180_000;
  const energyDanger = state.energy < 25;
  const hypeDanger = state.hype < 35;
  const targetReadiness = expectedReadinessForDay(state.daysLeft, state.difficulty);
  const readinessBehind = state.readiness < targetReadiness - 10;

  return (
    <section
      aria-label="Live simulation metrics"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {/* 1. Budget */}
      <div
        className={`rounded-xl border bg-[#12151d] p-4 transition-colors ${
          budgetDanger ? 'danger-pulse border-rose-500/50' : 'border-white/[0.08]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#b4bac8]">
            <IndianRupee className="h-3.5 w-3.5 text-amber-400" />
            {labels.budgetLabel}
          </div>
          <div className="flex items-center gap-1.5">
            <StatusPill
              label={budgetDanger ? 'CRITICAL' : state.budget < 320_000 ? 'TIGHT' : 'NOMINAL'}
              tone={budgetDanger ? 'critical' : state.budget < 320_000 ? 'warn' : 'nominal'}
            />
            <DeltaBadge value={netBudgetDelta} isCurrency />
          </div>
        </div>
        <div className="mt-2 flex items-baseline justify-between">
          <span
            className={`font-mono-num text-2xl font-bold tracking-tight ${
              budgetDanger ? 'text-rose-400' : 'text-white'
            }`}
          >
            {formatINR(state.budget)}
          </span>
          <span className="font-mono-num text-[11px] text-[#788196]">
            Burn ₹{Math.round(state.burnRate / 1000)}k/d
          </span>
        </div>
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              budgetDanger ? 'bg-rose-500' : 'bg-amber-400'
            }`}
            style={{ width: `${budgetPct}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-[#788196]">
          <span>Rev +₹{Math.round((state.ticketSales * 560) / 1000)}k/d</span>
          {state.insuranceTurns > 0 ? (
            <span className="flex items-center gap-1 text-emerald-400">
              <ShieldCheck className="h-3 w-3" /> Shield {state.insuranceTurns}d
            </span>
          ) : (
            <span>Uninsured</span>
          )}
        </div>
      </div>

      {/* 2. Crowd Hype / Market Buzz */}
      <div
        className={`rounded-xl border bg-[#12151d] p-4 ${
          hypeDanger ? 'border-amber-500/40' : 'border-white/[0.08]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#b4bac8]">
            <Flame className="h-3.5 w-3.5 text-amber-400" />
            {labels.hypeLabel}
          </div>
          <div className="flex items-center gap-1.5">
            <StatusPill
              label={hypeDanger ? 'LOW' : state.hype >= 70 ? 'STRONG' : 'STEADY'}
              tone={hypeDanger ? 'warn' : 'nominal'}
            />
            <DeltaBadge value={netHypeDelta} />
          </div>
        </div>
        <div className="mt-2 flex items-baseline justify-between">
          <span className="font-mono-num text-2xl font-bold tracking-tight text-white">
            {state.hype}
            <span className="text-sm font-normal text-[#788196]">/100</span>
          </span>
          <span className="font-mono-num text-[11px] text-[#788196]">
            40% Finale Weight
          </span>
        </div>
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              hypeDanger ? 'bg-rose-500' : 'bg-amber-400'
            }`}
            style={{ width: `${state.hype}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-[#788196]">
          <span>
            {labels.tractionLabel}: {state.ticketSales}/100
          </span>
          <span>
            {labels.partnerLabel.split(' ')[0]}: {state.sponsorConfidence}/100
          </span>
        </div>
      </div>

      {/* 3. Team Energy */}
      <div
        className={`rounded-xl border bg-[#12151d] p-4 transition-colors ${
          energyDanger ? 'danger-pulse border-rose-500/50' : 'border-white/[0.08]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#b4bac8]">
            <Users className="h-3.5 w-3.5 text-emerald-400" />
            {labels.energyLabel}
          </div>
          <div className="flex items-center gap-1.5">
            <StatusPill
              label={energyDanger ? 'CRITICAL' : state.energy < 45 ? 'FATIGUED' : 'NOMINAL'}
              tone={energyDanger ? 'critical' : state.energy < 45 ? 'warn' : 'nominal'}
            />
            <DeltaBadge value={netEnergyDelta} suffix="%" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline justify-between">
          <span
            className={`font-mono-num text-2xl font-bold tracking-tight ${
              energyDanger ? 'text-rose-400' : 'text-white'
            }`}
          >
            {state.energy}%
          </span>
          <span className="font-mono-num text-[11px] text-[#788196]">
            30% Finale Weight
          </span>
        </div>
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              energyDanger
                ? 'bg-rose-500'
                : state.energy < 45
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'
            }`}
            style={{ width: `${state.energy}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-[#788196]">
          {energyDanger ? (
            <span className="flex items-center gap-1 font-medium text-rose-400">
              <AlertTriangle className="h-3 w-3" /> Burnout danger (&le;0% ends run)
            </span>
          ) : (
            <span>Crew stability nominal</span>
          )}
        </div>
      </div>

      {/* 4. Deadlines / Readiness */}
      <div
        className={`rounded-xl border bg-[#12151d] p-4 ${
          readinessBehind ? 'border-amber-500/40' : 'border-white/[0.08]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#b4bac8]">
            <Wrench className="h-3.5 w-3.5 text-cyan-400" />
            {labels.readinessLabel}
          </div>
          <div className="flex items-center gap-1.5">
            <StatusPill
              label={readinessBehind ? 'BEHIND' : 'ON TRACK'}
              tone={readinessBehind ? 'warn' : 'nominal'}
            />
            <DeltaBadge value={netReadinessDelta} suffix="%" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline justify-between">
          <span className="font-mono-num text-2xl font-bold tracking-tight text-white">
            {state.readiness}%
          </span>
          <span className="font-mono-num text-[11px] text-[#788196]">
            Target {targetReadiness}%
          </span>
        </div>
        <div className="relative mt-2.5 h-2 overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              readinessBehind ? 'bg-amber-400' : 'bg-cyan-400'
            }`}
            style={{ width: `${state.readiness}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-[#788196]">
          <span>
            {readinessBehind
              ? 'Trailing milestone (-2% energy drag)'
              : 'On schedule for Day 0'}
          </span>
        </div>
      </div>
    </section>
  );
}
