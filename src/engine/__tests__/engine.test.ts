import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cloneState,
  createInitialState,
  evaluateFinale,
  prepareDayPhase,
  resolveDayWithDecision,
  stepSimulation,
} from '../engine';
import { SeededRNG } from '../rng';
import { CRISES } from '../crises';
import { ACTIONS, getActionDisplay, getLegalActions, resolveActionEffects } from '../actions';
import { ActionId, AgentDecision } from '../types';

test('engine initializes with ₹10L budget and 15 days left', () => {
  const state = createInitialState(42);
  assert.equal(state.budget, 1_000_000);
  assert.equal(state.daysLeft, 15);
  assert.equal(state.alive, true);
  assert.equal(state.finished, false);
});

test('has at least 10 distinct crises and 10 actions', () => {
  assert.ok(CRISES.length >= 10);
  assert.equal(ACTIONS.length, 10);
});

test('same seed and actions produce bit-identical replays', () => {
  const run = (seed: number) => {
    let s = createInitialState(seed);
    const rng = new SeededRNG(seed);
    while (!s.finished) {
      s = stepSimulation(
        s,
        (after) => {
          const legal = getLegalActions(after);
          return legal[0];
        },
        rng
      );
    }
    return s;
  };

  const a = run(101);
  const b = run(101);
  assert.equal(a.budget, b.budget);
  assert.equal(a.hype, b.hype);
  assert.equal(a.energy, b.energy);
  assert.equal(a.history.length, b.history.length);
});

test('bankruptcy triggers immediate game over when budget hits <= 0', () => {
  let state = createInitialState(7);
  state.budget = 5000;
  const rng = new SeededRNG(7);
  const prepared = prepareDayPhase(state, rng);
  const finalState = resolveDayWithDecision(state, prepared, {
    actionId: 'hold_cash',
    reasoning: 'test',
    riskLevel: 'high',
    memoryNote: '',
    source: 'rule-fallback',
    advisors: [],
    lookahead: [],
    guardrailBlocked: [],
  });
  assert.equal(finalState.alive, false);
  assert.equal(finalState.finished, true);
  assert.equal(finalState.gameOverReason, 'bankruptcy');
  const finale = evaluateFinale(finalState);
  assert.equal(finale.grade, 'F');
});

test('burnout triggers immediate game over when energy hits <= 0', () => {
  let state = createInitialState(7);
  state.energy = 2;
  const rng = new SeededRNG(7);
  const prepared = prepareDayPhase(state, rng);
  const finalState = resolveDayWithDecision(state, prepared, {
    actionId: 'social_campaign',
    reasoning: 'test',
    riskLevel: 'high',
    memoryNote: '',
    source: 'rule-fallback',
    advisors: [],
    lookahead: [],
    guardrailBlocked: [],
  });
  assert.equal(finalState.alive, false);
  assert.equal(finalState.finished, true);
  assert.equal(finalState.gameOverReason, 'burnout');
});

test('startup scenario mode uses startup domain crisis and action copy', () => {
  const state = createInitialState(42, 'startup', 'standard');
  const rng = new SeededRNG(42);
  const prepared = prepareDayPhase(state, rng);
  assert.ok(prepared.crisis.title.length > 0);
  const display = getActionDisplay('emergency_vendor', 'startup');
  assert.equal(display.shortLabel, 'SRE Hotfix');
});

test('crisis-action counterplay awards explicit recovery synergy', () => {
  const state = createInitialState(42, 'fest', 'standard');
  const withoutCounter = resolveActionEffects(state, 'emergency_vendor');
  const withCounter = resolveActionEffects(
    state,
    'emergency_vendor',
    'stage_equipment_failure'
  );
  assert.ok(withCounter.counterplayNote);
  assert.ok(withCounter.delta.readiness > withoutCounter.delta.readiness);
});

function makeTestDecision(actionId: ActionId): AgentDecision {
  return {
    actionId,
    reasoning: 'unit test',
    riskLevel: 'low',
    memoryNote: '',
    source: 'rule-fallback',
    advisors: [],
    lookahead: [],
    guardrailBlocked: [],
  };
}

test('forcedCrisisId deterministically instantiates exact crisis with scenario copy', () => {
  const festState = createInitialState(12, 'fest', 'standard');
  const startupState = createInitialState(12, 'startup', 'standard');
  const festPrep = prepareDayPhase(festState, new SeededRNG(12), 'permit_delay');
  const startupPrep = prepareDayPhase(
    startupState,
    new SeededRNG(12),
    'permit_delay'
  );

  assert.equal(festPrep.crisis.id, 'permit_delay');
  assert.equal(festPrep.crisis.title, 'Municipal Permit Delay');
  assert.equal(startupPrep.crisis.id, 'permit_delay');
  assert.equal(startupPrep.crisis.title, 'App Store & SOC2 Review Hold');
  assert.equal(festPrep.crisis.severity, startupPrep.crisis.severity);
});

test('escalating aftershock triggers next day when uncountered and clears when countered', () => {
  // Uncountered sudden_rain -> triggers pendingAftershock -> drags next prepareDayPhase
  const s0 = createInitialState(25, 'fest', 'standard');
  const rng = new SeededRNG(25);
  const prep1 = prepareDayPhase(s0, rng, 'sudden_rain');
  const s1 = resolveDayWithDecision(s0, prep1, makeTestDecision('hold_cash'));

  assert.ok(s1.pendingAftershock);
  assert.equal(s1.pendingAftershock?.crisisId, 'sudden_rain');

  // Compare next prepareDayPhase with pendingAftershock vs without pendingAftershock
  const s1NoAftershock = cloneState(s1, true);
  s1NoAftershock.pendingAftershock = null;

  const prepWithAftershock = prepareDayPhase(
    s1,
    new SeededRNG(99),
    'ticket_sales_stall'
  );
  const prepWithoutAftershock = prepareDayPhase(
    s1NoAftershock,
    new SeededRNG(99),
    'ticket_sales_stall'
  );

  assert.ok(prepWithAftershock.aftershockNote);
  assert.equal(prepWithoutAftershock.aftershockNote, undefined);
  assert.equal(
    prepWithAftershock.afterCrisisState.budget -
      prepWithoutAftershock.afterCrisisState.budget,
    -20000
  );
  assert.equal(
    prepWithAftershock.afterCrisisState.readiness -
      prepWithoutAftershock.afterCrisisState.readiness,
    -5
  );
  assert.equal(
    prepWithAftershock.afterCrisisState.hype -
      prepWithoutAftershock.afterCrisisState.hype,
    -3
  );
  assert.equal(
    prepWithAftershock.afterCrisisState.energy -
      prepWithoutAftershock.afterCrisisState.energy,
    -2
  );

  const s2 = resolveDayWithDecision(
    s1,
    prepWithAftershock,
    makeTestDecision('hold_cash')
  );
  assert.equal(s2.pendingAftershock, null);
  assert.equal(s2.history[s2.history.length - 1].aftershockNote, prepWithAftershock.aftershockNote);

  // Countered sudden_rain -> no pendingAftershock
  const c0 = createInitialState(25, 'fest', 'standard');
  const cPrep1 = prepareDayPhase(c0, new SeededRNG(25), 'sudden_rain');
  const c1 = resolveDayWithDecision(
    c0,
    cPrep1,
    makeTestDecision('emergency_vendor')
  );
  assert.equal(c1.pendingAftershock, null);

  // Insured mitigation -> no pendingAftershock even if action isn't a counterplay
  const i0 = createInitialState(25, 'fest', 'standard');
  i0.insuranceTurns = 2;
  const iPrep1 = prepareDayPhase(i0, new SeededRNG(25), 'permit_delay');
  assert.equal(iPrep1.crisis.insuredMitigationApplied, true);
  const i1 = resolveDayWithDecision(i0, iPrep1, makeTestDecision('team_rest_day'));
  assert.equal(i1.pendingAftershock, null);
});

test('milestone gate awards partner bonus when readiness meets target and rush fee when missed', () => {
  // Set state at daysLeft = 11 so next.daysLeft hits 10 after resolveDayWithDecision
  const passState = createInitialState(50, 'fest', 'standard');
  passState.daysLeft = 11;
  passState.turn = 4;
  passState.readiness = 70; // stays >= 42 even after crisis

  const prepPass = prepareDayPhase(
    passState,
    new SeededRNG(50),
    'ticket_sales_stall'
  );
  const afterPass = resolveDayWithDecision(
    passState,
    prepPass,
    makeTestDecision('hold_cash')
  );

  assert.equal(afterPass.daysLeft, 10);
  assert.deepEqual(afterPass.clearedMilestones, [10]);
  const passLog = afterPass.history[afterPass.history.length - 1];
  assert.equal(
    passLog.milestoneGateNote,
    'Day-10 Milestone Cleared (+₹35k partner bonus)'
  );
  assert.equal(
    afterPass.budget,
    prepPass.afterCrisisState.budget + passLog.actionDelta.budget + 35000
  );
  assert.equal(
    afterPass.sponsorConfidence,
    Math.min(
      100,
      prepPass.afterCrisisState.sponsorConfidence +
        passLog.actionDelta.sponsorConfidence +
        4
    )
  );

  // Missed milestone at Day 10
  const missState = createInitialState(50, 'fest', 'standard');
  missState.daysLeft = 11;
  missState.turn = 4;
  missState.readiness = 20; // below 42 target

  const prepMiss = prepareDayPhase(
    missState,
    new SeededRNG(50),
    'ticket_sales_stall'
  );
  const afterMiss = resolveDayWithDecision(
    missState,
    prepMiss,
    makeTestDecision('hold_cash')
  );

  assert.equal(afterMiss.daysLeft, 10);
  assert.deepEqual(afterMiss.clearedMilestones, []);
  const missLog = afterMiss.history[afterMiss.history.length - 1];
  assert.equal(
    missLog.milestoneGateNote,
    'Day-10 Milestone Missed (-₹25k rush fee)'
  );
  assert.equal(
    afterMiss.budget,
    prepMiss.afterCrisisState.budget + missLog.actionDelta.budget - 25000
  );
});
