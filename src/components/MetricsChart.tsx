import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SCENARIO_LABELS } from '../engine/scenarios';
import { GameState } from '../engine/types';

interface MetricsChartProps {
  state: GameState;
}

export function MetricsChart({ state }: MetricsChartProps) {
  const labels = SCENARIO_LABELS[state.scenario];
  const data = [
    {
      day: 'D15',
      Hype: 48,
      Energy: 82,
      Readiness: 32,
      'Budget (₹L)': 10,
    },
    ...state.history.map((h) => ({
      day: `D${h.dayAfter}`,
      Hype: h.stateAfter.hype,
      Energy: h.stateAfter.energy,
      Readiness: h.stateAfter.readiness,
      'Budget (₹L)': Math.round((h.stateAfter.budget / 100000) * 100) / 100,
    })),
  ];

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#12151d] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#b4bac8]">
          Trajectory Sparklines (Day 15 → Day 0)
        </h3>
        <span className="font-mono-num text-[11px] text-[#788196]">
          Left axis: 0–100 · Right axis: ₹ Lakhs
        </span>
      </div>
      <div className="h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 6, left: -16, bottom: 0 }}>
            <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
            <XAxis
              dataKey="day"
              stroke="#788196"
              tick={{ fill: '#788196', fontSize: 11 }}
            />
            <YAxis
              yAxisId="pct"
              domain={[0, 100]}
              stroke="#788196"
              tick={{ fill: '#788196', fontSize: 11 }}
            />
            <YAxis
              yAxisId="inr"
              orientation="right"
              domain={[0, 'auto']}
              stroke="#a78bfa"
              tick={{ fill: '#a78bfa', fontSize: 11 }}
              tickFormatter={(v) => `₹${v}L`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#171b26',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: '8px',
                fontSize: '12px',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Line
              yAxisId="pct"
              type="monotone"
              dataKey="Hype"
              name={labels.hypeLabel}
              stroke="#f59e0b"
              strokeWidth={2}
              dot={false}
            />
            <Line
              yAxisId="pct"
              type="monotone"
              dataKey="Energy"
              name={labels.energyLabel}
              stroke="#34d399"
              strokeWidth={2}
              dot={false}
            />
            <Line
              yAxisId="pct"
              type="monotone"
              dataKey="Readiness"
              name={labels.readinessLabel}
              stroke="#22d3ee"
              strokeWidth={2}
              dot={false}
            />
            <Line
              yAxisId="inr"
              type="monotone"
              dataKey="Budget (₹L)"
              name="Budget (₹L)"
              stroke="#a78bfa"
              strokeWidth={2}
              strokeDasharray="4 3"
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
