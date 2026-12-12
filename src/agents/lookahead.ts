import { getLegalActions, resolveActionEffects } from '../engine/actions';
import {
  clamp,
  cloneState,
  evaluateFinale,
  prepareDayPhase,
  resolveDayWithDecision,
} from '../engine/engine';
import { SeededRNG } from '../engine/rng';
import { CrisisInstance, GameState, LookaheadScore } from '../engine/types';
import { selectRuleBasedAction } from './policies';

function projectStateValue(s: GameState): number {
  if (!s.alive) return -100;
  if (s.daysLeft === 0) {
    return evaluateFinale(s).finalScore;
  }
  const budgetHealth = clamp((s.budget / 400_000) * 100, 0, 100);
  const earlyFlywheel =
    s.daysLeft > 4 ? s.ticketSales * 0.16 + s.sponsorConfidence * 0.08 : 0;
  const shieldBonus = s.insuranceTurns > 0 ? 2.5 : 0;
  const milestoneBonus = s.clearedMilestones.length * 2.5;
  const aftershockPenalty = s.pendingAftershock ? -4.5 : 0;
  return (
    s.hype * 0.4 +
    s.energy * 0.3 +
    budgetHealth * 0.2 +
    s.readiness * 0.1 +
    earlyFlywheel +
    shieldBonus +
    milestoneBonus +
    aftershockPenalty
  );
}

/**
 * Uses the game engine itself as a world model.
 * Clones current post-crisis state and simulates each candidate action over 2-3 days
 * across N seeded rollouts to estimate survival probability & projected score.
 */
export function runLookaheadAnalysis(
  afterCrisisState: GameState,
  baseSeed: number,
  rollouts = 8,
  horizonDays = 3,
  activeCrisis?: CrisisInstance
): LookaheadScore[] {
  const legal = getLegalActions(afterCrisisState);
  const actualHorizon = Math.min(horizonDays, Math.max(1, afterCrisisState.daysLeft));
  const fallbackCrisis: CrisisInstance = activeCrisis ?? {
    id: 'ticket_sales_stall',
    title: 'Simulated',
    description: '',
    severity: 'minor',
    category: 'financial',
    isPositive: false,
    appliedImpact: {
      budget: 0,
      hype: 0,
      energy: 0,
      readiness: 0,
      ticketSales: 0,
      sponsorConfidence: 0,
    },
    burnRateDelta: 0,
    insuredMitigationApplied: false,
  };

  const results: LookaheadScore[] = legal.map((actionId, actionIdx) => {
    const immediateRes = resolveActionEffects(
      afterCrisisState,
      actionId,
      activeCrisis?.id
    );
    const immediateBudget = afterCrisisState.budget + immediateRes.delta.budget;
    const immediateEnergy = afterCrisisState.energy + immediateRes.delta.energy;

    if (immediateBudget <= 0 || immediateEnergy <= 0) {
      return {
        actionId,
        survivalRate: 0,
        expectedFinalScore: 0,
        avgMinBudget: Math.max(0, immediateBudget),
        avgMinEnergy: Math.max(0, immediateEnergy),
        expectedHype: clamp(afterCrisisState.hype + immediateRes.delta.hype, 0, 100),
        isFatalRisk: true,
      };
    }

    let survived = 0;
    let totalScore = 0;
    let totalMinBudget = 0;
    let totalMinEnergy = 0;
    let totalEndHype = 0;

    for (let r = 0; r < rollouts; r++) {
      const simRng = new SeededRNG(
        baseSeed * 1009 + afterCrisisState.turn * 97 + actionIdx * 31 + r * 13 + 7
      );
      let simState = cloneState(afterCrisisState, false);

      const fakePrepared = {
        afterCrisisState: simState,
        passiveDelta: {
          budget: 0,
          hype: 0,
          energy: 0,
          readiness: 0,
          ticketSales: 0,
          sponsorConfidence: 0,
        },
        passiveRevenue: 0,
        crisis: fallbackCrisis,
      };

      simState = resolveDayWithDecision(simState, fakePrepared, {
        actionId,
        reasoning: '',
        riskLevel: 'low',
        memoryNote: '',
        source: 'rule-fallback',
        advisors: [],
        lookahead: [],
        guardrailBlocked: [],
      });

      let minB = simState.budget;
      let minE = simState.energy;

      for (let step = 1; step < actualHorizon && !simState.finished; step++) {
        const dayPrep = prepareDayPhase(simState, simRng);
        const followUp = selectRuleBasedAction(dayPrep.afterCrisisState);
        simState = resolveDayWithDecision(simState, dayPrep, {
          actionId: followUp,
          reasoning: '',
          riskLevel: 'low',
          memoryNote: '',
          source: 'rule-fallback',
          advisors: [],
          lookahead: [],
          guardrailBlocked: [],
        });
        minB = Math.min(minB, simState.budget);
        minE = Math.min(minE, simState.energy);
      }

      if (simState.alive) {
        survived += 1;
        totalScore += projectStateValue(simState);
      }
      totalMinBudget += minB;
      totalMinEnergy += minE;
      totalEndHype += simState.hype;
    }

    const survivalRate = survived / rollouts;
    const expectedFinalScore = survived > 0 ? totalScore / rollouts : 0;
    const avgMinBudget = Math.round(totalMinBudget / rollouts);
    const avgMinEnergy = Math.round(totalMinEnergy / rollouts);
    const expectedHype = Math.round(totalEndHype / rollouts);

    const isFatalRisk =
      survivalRate < 0.75 || avgMinBudget < 35_000 || avgMinEnergy < 10;

    return {
      actionId,
      survivalRate,
      expectedFinalScore: Math.round(expectedFinalScore * 10) / 10,
      avgMinBudget,
      avgMinEnergy,
      expectedHype,
      isFatalRisk,
    };
  });

  return results.sort((a, b) => {
    if (a.survivalRate !== b.survivalRate) return b.survivalRate - a.survivalRate;
    return b.expectedFinalScore - a.expectedFinalScore;
  });
}
