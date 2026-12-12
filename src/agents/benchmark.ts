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
  avgFinalScore: number;
  avgHype: number;
  avgEnergy: number;
  avgBudget: number;
  avgReadiness: number;
  guardrailSaves: number;
  grades: Record<FinaleEvaluation['grade'], number>;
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
  difficulty: DifficultyMode = 'standard'
): AgentBenchmarkSummary[] {
  const agents: BenchmarkAgentType[] = [
    'random',
    'greedy',
    'rule',
    'hybrid_unshielded',
    'hybrid',
  ];

  return agents.map((agentType) => {
    let survived = 0;
    let totalScore = 0;
    let totalHype = 0;
    let totalEnergy = 0;
    let totalBudget = 0;
    let totalReadiness = 0;
    let guardrailSaves = 0;
    const grades: Record<FinaleEvaluation['grade'], number> = {
      S: 0,
      A: 0,
      B: 0,
      C: 0,
      F: 0,
    };

    for (let i = 1; i <= numSeeds; i++) {
      const seed = i * 37 + 11;
      const result = runSingleSeed(agentType, seed, scenario, difficulty);
      if (result.state.alive) survived += 1;
      totalScore += result.finale.finalScore;
      totalHype += result.state.hype;
      totalEnergy += result.state.energy;
      totalBudget += result.state.budget;
      totalReadiness += result.state.readiness;
      guardrailSaves += result.guardrailSaves;
      grades[result.finale.grade] += 1;
    }

    return {
      agentType,
      label: AGENT_LABELS[agentType],
      runs: numSeeds,
      survivalRatePct: Math.round((survived / numSeeds) * 1000) / 10,
      avgFinalScore: Math.round((totalScore / numSeeds) * 10) / 10,
      avgHype: Math.round((totalHype / numSeeds) * 10) / 10,
      avgEnergy: Math.round((totalEnergy / numSeeds) * 10) / 10,
      avgBudget: Math.round(totalBudget / numSeeds),
      avgReadiness: Math.round((totalReadiness / numSeeds) * 10) / 10,
      guardrailSaves,
      grades,
    };
  });
}
