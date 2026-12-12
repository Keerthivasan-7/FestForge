import { ACTION_MAP, resolveActionEffects } from './actions';
import { rollCrisis } from './crises';
import { SeededRNG } from './rng';
import {
  ActionId,
  AgentDecision,
  CrisisId,
  DifficultyMode,
  FinaleEvaluation,
  GameState,
  MetricDelta,
  ScenarioMode,
  TurnLog,
} from './types';

export const INITIAL_BUDGET = 1_000_000;
export const TOTAL_DAYS = 15;

const ESCALATING_CRISES: ReadonlySet<CrisisId> = new Set([
  'sudden_rain',
  'permit_delay',
  'stage_equipment_failure',
]);

const MILESTONE_TARGETS: Record<number, number> = {
  10: 42,
  5: 58,
  2: 70,
};

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function createInitialState(
  seed: number,
  scenario: ScenarioMode = 'fest',
  difficulty: DifficultyMode = 'standard'
): GameState {
  return {
    seed,
    scenario,
    difficulty,
    turn: 0,
    daysLeft: TOTAL_DAYS,
    budget: INITIAL_BUDGET,
    hype: 48,
    energy: 82,
    readiness: 32,
    ticketSales: 28,
    sponsorConfidence: 65,
    burnRate: difficulty === 'chaos' ? 31000 : 28000,
    insuranceTurns: 0,
    insuranceClaimReady: false,
    recentCrises: {},
    actionCooldowns: {},
    memoryNotes: [],
    alive: true,
    finished: false,
    pendingAftershock: null,
    clearedMilestones: [],
    history: [],
  };
}

export function cloneState(state: GameState, includeHistory = false): GameState {
  return {
    ...state,
    recentCrises: { ...state.recentCrises },
    actionCooldowns: { ...state.actionCooldowns },
    memoryNotes: [...state.memoryNotes],
    pendingAftershock: state.pendingAftershock
      ? { ...state.pendingAftershock }
      : null,
    clearedMilestones: [...state.clearedMilestones],
    history: includeHistory ? [...state.history] : [],
  };
}

/** Required readiness milestone curve across the 15-day countdown */
export function expectedReadinessForDay(
  daysLeft: number,
  difficulty: DifficultyMode = 'standard'
): number {
  const progress = (TOTAL_DAYS - daysLeft) / TOTAL_DAYS; // 0 -> 1
  if (difficulty === 'chaos') {
    return Math.round(30 + progress * 50); // 30 -> 80
  }
  return Math.round(28 + progress * 44); // 28 -> 72
}

/**
 * Compute passive daily resource drains and ticket revenue before crisis & action.
 */
export function computePassiveTick(state: GameState): {
  delta: MetricDelta;
  passiveRevenue: number;
  milestoneAlert?: string;
} {
  const ticketRevenue = Math.round(state.ticketSales * 560);
  const netBudget = ticketRevenue - state.burnRate;

  // Deadline pressure: falling behind readiness milestone adds extra team fatigue
  const targetReadiness = expectedReadinessForDay(state.daysLeft, state.difficulty);
  const behindSchedule = state.readiness < targetReadiness - 10;
  const endgameStress = state.daysLeft <= 4 ? 1 : 0;
  const chaosDrag = state.difficulty === 'chaos' ? 1 : 0;
  const energyDrain = -(3 + chaosDrag + (behindSchedule ? 2 : 0) + endgameStress);

  // Hype naturally decays slightly, buffered by ticket traction
  const hypeDecay = state.ticketSales >= 45 ? 0 : -1;

  let milestoneAlert: string | undefined;
  if (behindSchedule) {
    milestoneAlert = `Behind Day-${state.daysLeft} readiness target (${state.readiness}% vs ${targetReadiness}%): crunch adds -2% energy drag.`;
  }

  return {
    delta: {
      budget: netBudget,
      hype: hypeDecay,
      energy: energyDrain,
      readiness: 2, // daily routine progress
      ticketSales: 0,
      sponsorConfidence: 0,
    },
    passiveRevenue: ticketRevenue,
    milestoneAlert,
  };
}

function applyMetricDelta(state: GameState, d: MetricDelta): void {
  state.budget = Math.round(state.budget + d.budget);
  state.hype = clamp(Math.round(state.hype + d.hype), 0, 100);
  state.energy = clamp(Math.round(state.energy + d.energy), 0, 100);
  state.readiness = clamp(Math.round(state.readiness + d.readiness), 0, 100);
  state.ticketSales = clamp(Math.round(state.ticketSales + d.ticketSales), 0, 100);
  state.sponsorConfidence = clamp(
    Math.round(state.sponsorConfidence + d.sponsorConfidence),
    0,
    100
  );
}

/**
 * Preview today's passive tick + crisis without mutating the original state.
 * Used so the agent sees the incoming crisis before picking its response action.
 */
export function prepareDayPhase(
  state: GameState,
  rng: SeededRNG,
  forcedCrisisId?: CrisisId
): {
  afterCrisisState: GameState;
  passiveDelta: MetricDelta;
  passiveRevenue: number;
  milestoneAlert?: string;
  aftershockNote?: string;
  crisis: ReturnType<typeof rollCrisis>;
} {
  const next = cloneState(state, true);
  const passive = computePassiveTick(next);
  applyMetricDelta(next, passive.delta);

  let aftershockNote: string | undefined;
  if (next.pendingAftershock) {
    applyMetricDelta(next, {
      budget: -20000,
      hype: -3,
      energy: -2,
      readiness: -5,
      ticketSales: 0,
      sponsorConfidence: 0,
    });
    aftershockNote = `Aftershock (${next.pendingAftershock.title}): uncountered fallout dragged -₹20k budget, -5% readiness, -3 hype, -2% energy.`;
  }

  const crisis = rollCrisis(next, rng, forcedCrisisId);
  applyMetricDelta(next, crisis.appliedImpact);
  next.burnRate = Math.max(18000, next.burnRate + crisis.burnRateDelta);
  next.recentCrises[crisis.id] = next.turn + 1;

  if (
    !crisis.isPositive &&
    crisis.insuredMitigationApplied &&
    (crisis.severity === 'major' || crisis.severity === 'critical')
  ) {
    next.insuranceClaimReady = true;
  }

  return {
    afterCrisisState: next,
    passiveDelta: passive.delta,
    passiveRevenue: passive.passiveRevenue,
    milestoneAlert: passive.milestoneAlert,
    aftershockNote,
    crisis,
  };
}

/**
 * Finalize the current day after the agent selects one action.
 */
export function resolveDayWithDecision(
  originalState: GameState,
  prepared: ReturnType<typeof prepareDayPhase>,
  decision: AgentDecision
): GameState {
  const next = cloneState(prepared.afterCrisisState, true);

  // Apply chosen action (with crisis counterplay synergy if matched!)
  const actionRes = resolveActionEffects(
    next,
    decision.actionId,
    prepared.crisis.id
  );
  applyMetricDelta(next, actionRes.delta);
  next.burnRate = Math.max(18000, next.burnRate + actionRes.burnRateDelta);

  if (actionRes.newInsuranceTurns) {
    next.insuranceTurns = actionRes.newInsuranceTurns;
  } else if (next.insuranceTurns > 0) {
    next.insuranceTurns -= 1;
  }
  if (actionRes.consumeClaim) {
    next.insuranceClaimReady = false;
  }

  // Subtle coupled hype alignment from hidden helpers (tickets, sponsor, readiness)
  const structuralMomentum =
    next.ticketSales * 0.4 + next.sponsorConfidence * 0.35 + next.readiness * 0.25;
  const momentumPull = Math.round((structuralMomentum - next.hype) * 0.08);
  next.hype = clamp(next.hype + momentumPull, 0, 100);

  // Decrement existing cooldowns & set cooldown for chosen action
  for (const key of Object.keys(next.actionCooldowns)) {
    if (next.actionCooldowns[key] > 0) {
      next.actionCooldowns[key] -= 1;
    }
  }
  const def = ACTION_MAP[decision.actionId];
  if (def.cooldownDays > 0) {
    next.actionCooldowns[decision.actionId] = def.cooldownDays;
  }

  // Advance clock
  const dayBefore = originalState.daysLeft;
  next.turn += 1;
  next.daysLeft = Math.max(0, originalState.daysLeft - 1);

  // Escalating Crisis Aftershocks
  if (
    ESCALATING_CRISES.has(prepared.crisis.id) &&
    !actionRes.counterplayNote &&
    !prepared.crisis.insuredMitigationApplied
  ) {
    next.pendingAftershock = {
      crisisId: prepared.crisis.id,
      title: prepared.crisis.title,
    };
  } else {
    next.pendingAftershock = null;
  }

  // Hard Milestone Checkpoints (Day 10, Day 5, Day 2)
  let milestoneGateNote: string | undefined;
  const milestoneTarget = MILESTONE_TARGETS[next.daysLeft];
  if (milestoneTarget !== undefined) {
    if (next.readiness >= milestoneTarget) {
      if (!next.clearedMilestones.includes(next.daysLeft)) {
        next.clearedMilestones.push(next.daysLeft);
      }
      applyMetricDelta(next, {
        budget: 35000,
        hype: 0,
        energy: 0,
        readiness: 0,
        ticketSales: 0,
        sponsorConfidence: 4,
      });
      milestoneGateNote = `Day-${next.daysLeft} Milestone Cleared (+₹35k partner bonus)`;
    } else {
      applyMetricDelta(next, {
        budget: -25000,
        hype: 0,
        energy: 0,
        readiness: 0,
        ticketSales: 0,
        sponsorConfidence: 0,
      });
      milestoneGateNote = `Day-${next.daysLeft} Milestone Missed (-₹25k rush fee)`;
    }
  }

  if (decision.memoryNote) {
    next.memoryNotes.push(`D${dayBefore}: ${decision.memoryNote}`);
    if (next.memoryNotes.length > 5) {
      next.memoryNotes.shift();
    }
  }

  // Check terminal conditions
  if (next.budget <= 0) {
    next.budget = 0;
    next.alive = false;
    next.finished = true;
    next.gameOverReason = 'bankruptcy';
  } else if (next.energy <= 0) {
    next.energy = 0;
    next.alive = false;
    next.finished = true;
    next.gameOverReason = 'burnout';
  } else if (next.daysLeft === 0) {
    next.finished = true;
  }

  const logEntry: TurnLog = {
    turnNumber: next.turn,
    dayBefore,
    dayAfter: next.daysLeft,
    passiveDelta: prepared.passiveDelta,
    passiveRevenue: prepared.passiveRevenue,
    crisis: prepared.crisis,
    decision,
    actionDelta: actionRes.delta,
    actionNote: actionRes.note,
    counterplayNote: actionRes.counterplayNote,
    stateAfter: {
      budget: next.budget,
      hype: next.hype,
      energy: next.energy,
      readiness: next.readiness,
      ticketSales: next.ticketSales,
      sponsorConfidence: next.sponsorConfidence,
      burnRate: next.burnRate,
      insuranceTurns: next.insuranceTurns,
    },
    milestoneAlert: prepared.milestoneAlert,
    aftershockNote: prepared.aftershockNote,
    milestoneGateNote,
  };

  next.history.push(logEntry);
  return next;
}

/**
 * Convenience single-step execution when policy returns just an ActionId (e.g. inside lookahead or baselines).
 */
export function stepSimulation(
  state: GameState,
  actionSelector: (
    afterCrisisState: GameState,
    crisis: ReturnType<typeof rollCrisis>
  ) => AgentDecision | ActionId,
  rng: SeededRNG
): GameState {
  if (state.finished) return state;
  const prepared = prepareDayPhase(state, rng);
  const chosen = actionSelector(prepared.afterCrisisState, prepared.crisis);
  const decision: AgentDecision =
    typeof chosen === 'string'
      ? {
          actionId: chosen,
          reasoning: '',
          riskLevel: 'medium',
          memoryNote: '',
          source: 'rule-fallback',
          advisors: [],
          lookahead: [],
          guardrailBlocked: [],
        }
      : chosen;
  return resolveDayWithDecision(state, prepared, decision);
}

/**
 * Day 0 finale scoring formula:
 * 40% Hype + 30% Energy + 20% Budget Health + 10% Readiness
 */
export function evaluateFinale(state: GameState): FinaleEvaluation {
  if (!state.alive) {
    return {
      finalScore: 0,
      grade: 'F',
      breakdown: {
        hypeComponent: 0,
        energyComponent: 0,
        budgetComponent: 0,
        readinessComponent: 0,
      },
      wentRight:
        state.turn >= 8
          ? [`Survived ${state.turn} days under escalating pressure.`]
          : [],
      wentWrong: [
        state.gameOverReason === 'bankruptcy'
          ? `Bankruptcy on Day ${state.daysLeft} (cash reserves hit ₹0).`
          : `Team burnout on Day ${state.daysLeft} (Team Energy dropped to 0%).`,
      ],
    };
  }

  // Budget health: ₹4,00,000+ is 100% healthy score, scales linearly below
  const budgetHealth = clamp((state.budget / 400_000) * 100, 0, 100);
  const hypeComponent = Math.round(state.hype * 0.4 * 10) / 10;
  const energyComponent = Math.round(state.energy * 0.3 * 10) / 10;
  const budgetComponent = Math.round(budgetHealth * 0.2 * 10) / 10;
  const readinessComponent = Math.round(state.readiness * 0.1 * 10) / 10;

  const finalScore = Math.round(
    hypeComponent + energyComponent + budgetComponent + readinessComponent
  );

  let grade: FinaleEvaluation['grade'] = 'C';
  if (finalScore >= 82) grade = 'S';
  else if (finalScore >= 70) grade = 'A';
  else if (finalScore >= 56) grade = 'B';

  const wentRight: string[] = [];
  const wentWrong: string[] = [];

  if (state.hype >= 70) wentRight.push(`Packed house momentum (${state.hype}/100 Crowd Hype).`);
  else if (state.hype < 50) wentWrong.push(`Under-promoted gates (${state.hype}/100 Crowd Hype).`);

  if (state.energy >= 60) wentRight.push(`Healthy crew morale at showtime (${state.energy}% Energy).`);
  else if (state.energy < 35) wentWrong.push(`Team crossed finish line near exhaustion (${state.energy}% Energy).`);

  if (state.budget >= 250000)
    wentRight.push(`Strong ₹${state.budget.toLocaleString('en-IN')} cash cushion left at Day 0.`);
  else if (state.budget < 100000)
    wentWrong.push(`Razor-thin ₹${state.budget.toLocaleString('en-IN')} final cash buffer.`);

  if (state.readiness >= 75) wentRight.push(`Stage & permits cleared cleanly (${state.readiness}% Readiness).`);
  else if (state.readiness < 60) wentWrong.push(`Last-minute prep gaps (${state.readiness}% Readiness).`);

  const blockedCount = state.history.filter(
    (h) => h.decision.guardrailBlocked.length > 0
  ).length;
  if (blockedCount > 0) {
    wentRight.push(`Guardrail intercepted ${blockedCount} high-risk fatal move(s).`);
  }

  return {
    finalScore,
    grade,
    breakdown: {
      hypeComponent,
      energyComponent,
      budgetComponent,
      readinessComponent,
    },
    wentRight,
    wentWrong,
  };
}
