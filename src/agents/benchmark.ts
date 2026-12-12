import { getLegalActions, resolveActionEffects } from '../engine/actions';
import {
  createInitialState,
  evaluateFinale,
  prepareDayPhase,
  resolveDayWithDecision,
} from '../engine/engine';
import { SeededRNG } from '../engine/rng';
import { COUNTERPLAY_MAP } from '../engine/scenarios';
import {
  ActionId,
  AgentDecision,
  CrisisInstance,
  DifficultyMode,
  FinaleEvaluation,
  GameState,
  ScenarioMode,
} from '../engine/types';
import { generateAdvisorOpinions } from './advisors';
import { decideTurnHybridSync } from './eventLead';
import {
  selectGreedyAction,
  selectRandomAction,
  selectRuleBasedAction,
} from './policies';

export type BenchmarkAgentType =
  | 'random'
  | 'greedy'
  | 'rule'
  | 'hybrid_unshielded'
  | 'hybrid';

export interface AgentBenchmarkSummary {
  agentType: BenchmarkAgentType;
  label: string;
  runs: number;
  survivalRatePct: number;
  survivalInterval95Pct: { lower: number; upper: number };
  avgFinalScore: number;
  avgFinalScoreInterval95: { lower: number; upper: number };
  scoreDeltaVsRuleInterval95: { lower: number; upper: number };
  scoreDeltaVsUnshieldedInterval95: { lower: number; upper: number };
  avgHype: number;
  avgEnergy: number;
  avgBudget: number;
  avgReadiness: number;
  guardrailSaves: number;
  grades: Record<FinaleEvaluation['grade'], number>;
}

export interface BenchmarkProgress {
  completedRuns: number;
  totalRuns: number;
  agentType: BenchmarkAgentType;
}

export interface SameSeedShowdownEntry {
  alive: boolean;
  finalScore: number;
  grade: FinaleEvaluation['grade'];
  gameOverReason?: 'bankruptcy' | 'burnout';
  daysLeft: number;
  hype: number;
  energy: number;
}

export interface SameSeedShowdownResult {
  greedy: SameSeedShowdownEntry;
  rule: SameSeedShowdownEntry;
}

const AGENT_LABELS: Record<BenchmarkAgentType, string> = {
  random: 'Random Policy',
  greedy: 'Greedy Hype-Chaser',
  rule: 'Rule-Based Heuristic',
  hybrid_unshielded: 'Hybrid Unshielded (No Guardrail)',
  hybrid: 'Hybrid War-Room + Lookahead',
};

const BOOTSTRAP_RESAMPLES = 2000;

export function wilsonInterval95(
  successes: number,
  total: number
): { lower: number; upper: number } {
  if (
    !Number.isInteger(successes) ||
    !Number.isInteger(total) ||
    total <= 0 ||
    successes < 0 ||
    successes > total
  ) {
    throw new RangeError('Wilson interval requires 0 <= successes <= total.');
  }

  const z = 1.959963984540054;
  const proportion = successes / total;
  const zSquared = z * z;
  const denominator = 1 + zSquared / total;
  const center =
    (proportion + zSquared / (2 * total)) / denominator;
  const margin =
    (z *
      Math.sqrt(
        (proportion * (1 - proportion)) / total +
          zSquared / (4 * total * total)
      )) /
    denominator;

  return {
    lower: Math.max(0, (center - margin) * 100),
    upper: Math.min(100, (center + margin) * 100),
  };
}

export function pairedBootstrapInterval95(
  differences: readonly number[],
  seed = 0x5eed
): { lower: number; upper: number } {
  if (differences.length === 0 || differences.some((value) => !Number.isFinite(value))) {
    throw new RangeError('Bootstrap interval requires finite paired observations.');
  }

  return bootstrapMeanInterval95(differences, seed);
}

export function bootstrapMeanInterval95(
  values: readonly number[],
  seed = 0x5eed
): { lower: number; upper: number } {
  if (values.length === 0 || values.some((value) => !Number.isFinite(value))) {
    throw new RangeError('Bootstrap interval requires finite observations.');
  }

  const rng = new SeededRNG(seed);
  const means = new Array<number>(BOOTSTRAP_RESAMPLES);

  for (let sample = 0; sample < BOOTSTRAP_RESAMPLES; sample += 1) {
    let sum = 0;
    for (let index = 0; index < values.length; index += 1) {
      sum += values[rng.int(0, values.length - 1)];
    }
    means[sample] = sum / values.length;
  }

  means.sort((a, b) => a - b);
  return {
    lower: percentile(means, 0.025),
    upper: percentile(means, 0.975),
  };
}

function percentile(sortedValues: readonly number[], probability: number): number {
  const position = (sortedValues.length - 1) * probability;
  const lowerIndex = Math.floor(position);
  const upperIndex = Math.ceil(position);
  const fraction = position - lowerIndex;
  return (
    sortedValues[lowerIndex] * (1 - fraction) +
    sortedValues[upperIndex] * fraction
  );
}

function roundedInterval(
  interval: { lower: number; upper: number }
): { lower: number; upper: number } {
  return {
    lower: Math.round(interval.lower * 10) / 10,
    upper: Math.round(interval.upper * 10) / 10,
  };
}

/**
 * War-Room advisor consensus + hype-weighted choice without Lookahead survival
 * filtering or Guardrail interception, isolating the Guardrail's survival lift.
 */
function selectHybridUnshieldedAction(
  state: GameState,
  crisis: CrisisInstance
): ActionId {
  const legal = getLegalActions(state);
  const advisors = generateAdvisorOpinions(state, crisis);
  const advisorVotes = new Map<ActionId, number>();

  for (const adv of advisors) {
    const weight =
      adv.urgency === 'critical'
        ? 3.0
        : adv.urgency === 'high'
          ? 2.0
          : adv.urgency === 'medium'
            ? 1.2
            : 0.7;
    advisorVotes.set(
      adv.recommendedAction,
      (advisorVotes.get(adv.recommendedAction) ?? 0) + weight
    );
  }

  const counterplay = COUNTERPLAY_MAP[crisis.id];
  let best = legal[0];
  let bestScore = -Infinity;

  for (const id of legal) {
    const res = resolveActionEffects(state, id, crisis.id);
    const voteScore = (advisorVotes.get(id) ?? 0) * 4.0;
    const hypeAppeal = res.delta.hype * 0.25 + res.delta.ticketSales * 0.1;
    const counterBonus = counterplay.actions.includes(id) ? 2.0 : 0;
    const score = voteScore + hypeAppeal + counterBonus;

    if (score > bestScore) {
      bestScore = score;
      best = id;
    }
  }

  return best;
}

function runSingleSeed(
  agentType: BenchmarkAgentType,
  seed: number,
  scenario: ScenarioMode,
  difficulty: DifficultyMode
) {
  let state = createInitialState(seed, scenario, difficulty);
  const rng = new SeededRNG(seed);
  let guardrailSaves = 0;

  while (!state.finished) {
    const prepared = prepareDayPhase(state, rng);
    let decision: AgentDecision;

    if (agentType === 'hybrid') {
      decision = decideTurnHybridSync(prepared.afterCrisisState, prepared.crisis, 4);
      if (decision.guardrailReason) guardrailSaves += 1;
    } else if (agentType === 'hybrid_unshielded') {
      const actionId = selectHybridUnshieldedAction(
        prepared.afterCrisisState,
        prepared.crisis
      );
      decision = {
        actionId,
        reasoning: '',
        riskLevel: 'medium',
        memoryNote: '',
        source: 'rule-fallback',
        advisors: [],
        lookahead: [],
        guardrailBlocked: [],
      };
    } else {
      const actionId =
        agentType === 'random'
          ? selectRandomAction(prepared.afterCrisisState, rng)
          : agentType === 'greedy'
            ? selectGreedyAction(prepared.afterCrisisState)
            : selectRuleBasedAction(prepared.afterCrisisState);

      decision = {
        actionId,
        reasoning: '',
        riskLevel: 'medium',
        memoryNote: '',
        source: 'rule-fallback',
        advisors: [],
        lookahead: [],
        guardrailBlocked: [],
      };
    }

    state = resolveDayWithDecision(state, prepared, decision);
  }

  return {
    state,
    finale: evaluateFinale(state),
    guardrailSaves,
  };
}

export function runSameSeedShowdown(
  seed: number,
  scenario: ScenarioMode,
  difficulty: DifficultyMode
): SameSeedShowdownResult {
  const greedyRun = runSingleSeed('greedy', seed, scenario, difficulty);
  const ruleRun = runSingleSeed('rule', seed, scenario, difficulty);

  return {
    greedy: {
      alive: greedyRun.state.alive,
      finalScore: greedyRun.finale.finalScore,
      grade: greedyRun.finale.grade,
      gameOverReason: greedyRun.state.gameOverReason,
      daysLeft: greedyRun.state.daysLeft,
      hype: greedyRun.state.hype,
      energy: greedyRun.state.energy,
    },
    rule: {
      alive: ruleRun.state.alive,
      finalScore: ruleRun.finale.finalScore,
      grade: ruleRun.finale.grade,
      gameOverReason: ruleRun.state.gameOverReason,
      daysLeft: ruleRun.state.daysLeft,
      hype: ruleRun.state.hype,
      energy: ruleRun.state.energy,
    },
  };
}

export function runBenchmarkSuite(
  numSeeds = 100,
  scenario: ScenarioMode = 'fest',
  difficulty: DifficultyMode = 'standard',
  onProgress?: (progress: BenchmarkProgress) => void
): AgentBenchmarkSummary[] {
  const agents: BenchmarkAgentType[] = [
    'random',
    'greedy',
    'rule',
    'hybrid_unshielded',
    'hybrid',
  ];
  if (!Number.isInteger(numSeeds) || numSeeds <= 0) {
    throw new RangeError('Benchmark seed count must be a positive integer.');
  }

  const outcomes = new Map<
    BenchmarkAgentType,
    ReturnType<typeof runSingleSeed>[]
  >(agents.map((agentType) => [agentType, []]));
  const totalRuns = agents.length * numSeeds;
  let completedRuns = 0;

  for (let i = 1; i <= numSeeds; i += 1) {
    const seed = i * 37 + 11;
    for (const agentType of agents) {
      outcomes.get(agentType)!.push(
        runSingleSeed(agentType, seed, scenario, difficulty)
      );
      completedRuns += 1;
      onProgress?.({ completedRuns, totalRuns, agentType });
    }
  }

  const ruleScores = outcomes.get('rule')!.map((result) => result.finale.finalScore);
  const unshieldedScores = outcomes
    .get('hybrid_unshielded')!
    .map((result) => result.finale.finalScore);

  return agents.map((agentType, agentIndex) => {
    const runs = outcomes.get(agentType)!;
    const survived = runs.filter((result) => result.state.alive).length;
    const scores = runs.map((result) => result.finale.finalScore);
    const scoreDifferencesVsRule = scores.map(
      (score, index) => score - ruleScores[index]
    );
    const scoreDifferencesVsUnshielded = scores.map(
      (score, index) => score - unshieldedScores[index]
    );
    const grades: Record<FinaleEvaluation['grade'], number> = {
      S: 0,
      A: 0,
      B: 0,
      C: 0,
      F: 0,
    };

    for (const result of runs) {
      grades[result.finale.grade] += 1;
    }

    const mean = (values: readonly number[]) =>
      values.reduce((sum, value) => sum + value, 0) / numSeeds;
    const scoreIntervalSeed = 0x5eed + agentIndex;

    return {
      agentType,
      label: AGENT_LABELS[agentType],
      runs: numSeeds,
      survivalRatePct: Math.round((survived / numSeeds) * 1000) / 10,
      survivalInterval95Pct: roundedInterval(wilsonInterval95(survived, numSeeds)),
      avgFinalScore: Math.round(mean(scores) * 10) / 10,
      avgFinalScoreInterval95: roundedInterval(
        bootstrapMeanInterval95(scores, scoreIntervalSeed)
      ),
      scoreDeltaVsRuleInterval95: roundedInterval(
        pairedBootstrapInterval95(scoreDifferencesVsRule, scoreIntervalSeed + 10)
      ),
      scoreDeltaVsUnshieldedInterval95: roundedInterval(
        pairedBootstrapInterval95(
          scoreDifferencesVsUnshielded,
          scoreIntervalSeed + 20
        )
      ),
      avgHype: Math.round(mean(runs.map((result) => result.state.hype)) * 10) / 10,
      avgEnergy:
        Math.round(mean(runs.map((result) => result.state.energy)) * 10) / 10,
      avgBudget: Math.round(mean(runs.map((result) => result.state.budget))),
      avgReadiness:
        Math.round(mean(runs.map((result) => result.state.readiness)) * 10) / 10,
      guardrailSaves: runs.reduce(
        (sum, result) => sum + result.guardrailSaves,
        0
      ),
      grades,
    };
  });
}
