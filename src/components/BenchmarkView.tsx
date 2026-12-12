import { useState } from 'react';
import { BarChart3, Play, ShieldCheck } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AgentBenchmarkSummary,
  BenchmarkAgentType,
  runBenchmarkSuite,
} from '../agents/benchmark';
import { DifficultyMode, ScenarioMode } from '../engine/types';

interface BenchmarkViewProps {
  initialScenario?: ScenarioMode;
  initialDifficulty?: DifficultyMode;
}

const CHART_LABELS: Record<BenchmarkAgentType, string> = {
  random: 'Random',
  greedy: 'Greedy',
  rule: 'Rule-Based',
  hybrid_unshielded: 'Unshielded Hybrid',
  hybrid: 'Hybrid + Guardrail',
};

function formatSignedDelta(value: number): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
}

export function BenchmarkView({
  initialScenario = 'fest',
  initialDifficulty = 'standard',
}: BenchmarkViewProps) {
  const [scenario, setScenario] = useState<ScenarioMode>(initialScenario);
  const [difficulty, setDifficulty] =
    useState<DifficultyMode>(initialDifficulty);
  const [seedCount, setSeedCount] = useState(100);
  const [results, setResults] = useState<AgentBenchmarkSummary[]>(() =>
    runBenchmarkSuite(100, initialScenario, initialDifficulty)
  );
  const [runtimeMs, setRuntimeMs] = useState<number | null>(null);

  const handleRun = (
    count = seedCount,
    nextScenario = scenario,
    nextDifficulty = difficulty
  ) => {
    setSeedCount(count);
    setScenario(nextScenario);
    setDifficulty(nextDifficulty);
    const t0 = performance.now();
    const out = runBenchmarkSuite(count, nextScenario, nextDifficulty);
    const t1 = performance.now();
    setRuntimeMs(Math.round(t1 - t0));
    setResults(out);
  };

  const chartData = results.map((r) => ({
    name: CHART_LABELS[r.agentType],
    fullLabel: r.label,
    'Survival %': r.survivalRatePct,
    'Avg Score': r.avgFinalScore,
    'Avg Hype': r.avgHype,
  }));

  const hybrid = results.find((r) => r.agentType === 'hybrid');
  const unshielded = results.find((r) => r.agentType === 'hybrid_unshielded');
  const rule = results.find((r) => r.agentType === 'rule');

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#12151d] p-4">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
              Multi-Agent Monte Carlo Benchmark ({seedCount} Seeded Runs Each)
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#b4bac8]">
            Compares Random, Greedy, Rule-Based, Unshielded Hybrid, and Hybrid
            War-Room + 3-Day Lookahead across{' '}
            {scenario === 'fest' ? 'College Fest' : 'Seed Startup'} (
            {difficulty === 'chaos' ? 'Chaos Crunch' : 'Standard'}).
            {runtimeMs !== null && (
              <span className="ml-2 font-mono-num text-emerald-400">
                Completed {seedCount * 5} full 15-day games in {runtimeMs}ms.
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex rounded-lg border border-white/[0.08] bg-[#0b0d12] p-0.5"
            role="group"
            aria-label="Benchmark scenario"
          >
            {(['fest', 'startup'] as ScenarioMode[]).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={scenario === m}
                onClick={() => handleRun(seedCount, m, difficulty)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  scenario === m
                    ? 'bg-[#1e2331] text-white'
                    : 'text-[#9aa3b5] hover:text-white'
                }`}
              >
                {m === 'fest' ? 'Fest' : 'Startup'}
              </button>
            ))}
          </div>

          <div
            className="flex rounded-lg border border-white/[0.08] bg-[#0b0d12] p-0.5"
            role="group"
            aria-label="Benchmark difficulty"
          >
            {(['standard', 'chaos'] as DifficultyMode[]).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={difficulty === d}
                onClick={() => handleRun(seedCount, scenario, d)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  difficulty === d
                    ? d === 'chaos'
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-[#1e2331] text-white'
                    : 'text-[#9aa3b5] hover:text-white'
                }`}
              >
                {d === 'standard' ? 'Standard' : 'Chaos Crunch'}
              </button>
            ))}
          </div>

          {[50, 100, 200].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={seedCount === n}
              onClick={() => handleRun(n, scenario, difficulty)}
              className={`flex items-center gap-1 rounded-lg px-3 py-1.5 font-mono-num text-xs font-semibold transition-colors ${
                seedCount === n
                  ? 'bg-amber-500 text-[#0b0d12]'
                  : 'border border-white/[0.1] bg-[#171b26] text-white hover:bg-[#1e2331]'
              }`}
            >
              <Play className="h-3 w-3" aria-hidden="true" /> {n} Seeds
            </button>
          ))}
        </div>
      </div>

      {/* Headline Comparison */}
      {hybrid && unshielded && rule && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-amber-500/30 bg-[#171b26] p-4">
            <div className="text-xs font-medium text-[#9aa3b5]">
              Hybrid Survival Rate
            </div>
            <div className="mt-1 font-mono-num text-2xl font-bold text-emerald-400">
              {hybrid.survivalRatePct}%
            </div>
            <div className="mt-1 text-xs font-medium text-amber-300">
              {formatSignedDelta(
                hybrid.survivalRatePct - unshielded.survivalRatePct
              )}{' '}
              Guardrail + Lookahead lift vs Unshielded ({unshielded.survivalRatePct}%)
            </div>
            <div className="mt-0.5 text-xs text-[#b4bac8]">
              vs {rule.survivalRatePct}% Rule-Based (
              {formatSignedDelta(hybrid.survivalRatePct - rule.survivalRatePct)}{' '}
              delta)
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#171b26] p-4">
            <div className="text-xs font-medium text-[#9aa3b5]">
              Hybrid Avg Finale Score
            </div>
            <div className="mt-1 font-mono-num text-2xl font-bold text-amber-400">
              {hybrid.avgFinalScore} / 100
            </div>
            <div className="mt-1 text-xs text-[#b4bac8]">
              vs {rule.avgFinalScore} Rule-Based (
              {hybrid.avgFinalScore - rule.avgFinalScore >= 0 ? '+' : ''}
              {(hybrid.avgFinalScore - rule.avgFinalScore).toFixed(1)} pts)
            </div>
            <div className="mt-0.5 text-xs text-[#b4bac8]">
              vs {unshielded.avgFinalScore} Unshielded · Avg Hype{' '}
              {hybrid.avgHype}
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#171b26] p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#9aa3b5]">
              <ShieldCheck
                className="h-3.5 w-3.5 text-amber-400"
                aria-hidden="true"
              />{' '}
              Guardrail Saves
            </div>
            <div className="mt-1 font-mono-num text-2xl font-bold text-white">
              {hybrid.guardrailSaves}
            </div>
            <div className="mt-1 text-xs text-[#b4bac8]">
              Fatal moves intercepted across {seedCount} runs
            </div>
          </div>
        </div>
      )}

      {/* Bar Chart */}
      <div className="rounded-xl border border-white/[0.08] bg-[#12151d] p-4">
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
            >
              <CartesianGrid
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="3 3"
              />
              <XAxis
                dataKey="name"
                interval={0}
                stroke="#9aa3b5"
                tick={{ fill: '#b4bac8', fontSize: 11 }}
              />
              <YAxis
                domain={[0, 100]}
                stroke="#9aa3b5"
                tick={{ fill: '#9aa3b5', fontSize: 11 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#171b26',
                  border: '1px solid rgba(255,255,255,0.14)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#f8fafc',
                }}
                labelFormatter={(_label, payload) => {
                  const first = payload?.[0]?.payload as
                    | { fullLabel?: string }
                    | undefined;
                  return first?.fullLabel ?? String(_label);
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', color: '#b4bac8' }} />
              <Bar dataKey="Survival %" fill="#34d399" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Avg Score" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Avg Hype" fill="#a78bfa" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Detailed Table */}
      <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#12151d]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/[0.08] bg-[#171b26] text-[11px] uppercase tracking-wider text-[#9aa3b5]">
            <tr>
              <th className="px-4 py-3">Agent Policy</th>
              <th className="px-4 py-3 text-right">Survival</th>
              <th className="px-4 py-3 text-right">Avg Score</th>
              <th className="px-4 py-3 text-right">Avg Hype</th>
              <th className="px-4 py-3 text-right">Avg Energy</th>
              <th className="px-4 py-3 text-right">Avg Cash</th>
              <th className="px-4 py-3 text-right">Saves</th>
              <th className="px-4 py-3 text-right">Grades (S/A/B/C/F)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {results.map((r) => (
              <tr
                key={r.agentType}
                className={
                  r.agentType === 'hybrid'
                    ? 'bg-amber-500/[0.08] font-medium text-white'
                    : r.agentType === 'hybrid_unshielded'
                      ? 'bg-white/[0.02] text-[#d0d5e0]'
                      : 'text-[#b4bac8]'
                }
              >
                <td className="px-4 py-3 font-semibold text-white">
                  <span>{r.label}</span>
                  {r.agentType === 'hybrid' && (
                    <span className="ml-2 rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                      Protected
                    </span>
                  )}
                  {r.agentType === 'hybrid_unshielded' && (
                    <span className="ml-2 rounded border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-300">
                      Ablation
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right font-mono-num text-emerald-400">
                  {r.survivalRatePct}%
                </td>
                <td className="px-4 py-3 text-right font-mono-num text-amber-400">
                  {r.avgFinalScore}
                </td>
                <td className="px-4 py-3 text-right font-mono-num">
                  {r.avgHype}
                </td>
                <td className="px-4 py-3 text-right font-mono-num">
                  {r.avgEnergy}%
                </td>
                <td className="px-4 py-3 text-right font-mono-num">
                  ₹{r.avgBudget.toLocaleString('en-IN')}
                </td>
                <td className="px-4 py-3 text-right font-mono-num text-[#d0d5e0]">
                  {r.agentType === 'hybrid' ? r.guardrailSaves : '—'}
                </td>
                <td className="px-4 py-3 text-right font-mono-num text-[11px]">
                  {r.grades.S}/{r.grades.A}/{r.grades.B}/{r.grades.C}/
                  {r.grades.F}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default BenchmarkView;
