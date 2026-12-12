import test from 'node:test';
import assert from 'node:assert/strict';
import { getLegalActions } from '../../engine/actions';
import { createInitialState, prepareDayPhase } from '../../engine/engine';
import { SeededRNG } from '../../engine/rng';
import { decideTurnAsync } from '../eventLead';
import { applyGuardrail } from '../guardrail';
import { runLookaheadAnalysis } from '../lookahead';
import {
  bootstrapMeanInterval95,
  pairedBootstrapInterval95,
  runBenchmarkSuite,
  runSameSeedShowdown,
  wilsonInterval95,
} from '../benchmark';
import { selectGreedyAction, selectRuleBasedAction } from '../policies';

test('benchmark confidence intervals cover boundary rates and are deterministic', () => {
  assert.equal(wilsonInterval95(0, 20).lower, 0);
  assert.equal(wilsonInterval95(20, 20).upper, 100);
  assert.throws(() => wilsonInterval95(21, 20), RangeError);

  const interval = pairedBootstrapInterval95([2, 2, 2], 17);
  assert.deepEqual(interval, { lower: 2, upper: 2 });
  assert.deepEqual(interval, pairedBootstrapInterval95([2, 2, 2], 17));
  const paired = pairedBootstrapInterval95([0, 2], 17);
  const shifted = pairedBootstrapInterval95([2, 4], 17);
  assert.deepEqual(shifted, {
    lower: paired.lower + 2,
    upper: paired.upper + 2,
  });
  assert.deepEqual(bootstrapMeanInterval95([2, 2], 17), {
    lower: 2,
    upper: 2,
  });
  assert.throws(() => pairedBootstrapInterval95([]), RangeError);
});

test('benchmark reports paired-seed intervals in every scenario and difficulty', () => {
  for (const scenario of ['fest', 'startup'] as const) {
    for (const difficulty of ['standard', 'chaos'] as const) {
      let completedRuns = 0;
      const results = runBenchmarkSuite(3, scenario, difficulty, (progress) => {
        completedRuns = progress.completedRuns;
        assert.equal(progress.totalRuns, 15);
      });

      assert.equal(results.length, 5);
      assert.equal(completedRuns, 15);
      if (scenario === 'fest' && difficulty === 'standard') {
        assert.deepEqual(
          runBenchmarkSuite(3, scenario, difficulty),
          results
        );
      }
      for (const result of results) {
        assert.equal(result.runs, 3);
        assert.ok(result.survivalInterval95Pct.lower <= result.survivalRatePct);
        assert.ok(result.survivalInterval95Pct.upper >= result.survivalRatePct);
        assert.ok(result.avgFinalScoreInterval95.lower <= result.avgFinalScore);
        assert.ok(result.avgFinalScoreInterval95.upper >= result.avgFinalScore);
        assert.ok(result.scoreDeltaVsRuleInterval95);
        assert.ok(result.scoreDeltaVsUnshieldedInterval95);
      }
    }
  }
});

test('guardrail blocks fatal action and selects safe alternative', () => {
  const state = createInitialState(12);
  state.budget = 60_000; // social_campaign costs 45k + passive risk, hold_cash / flash_ticket_sale is safer
  state.energy = 10; // social_campaign costs -6 energy (4 left) -> risky in lookahead
  const lookahead = runLookaheadAnalysis(state, 12, 6, 3);
  const res = applyGuardrail(state, 'emergency_vendor', lookahead); // illegal/fatal (costs 85k > 60k)
  assert.notEqual(res.finalAction, 'emergency_vendor');
  assert.ok(res.guardrailReason);
});

test('50-seed benchmark verifies all 5 policies and Guardrail lift over unshielded Hybrid', () => {
  const results = runBenchmarkSuite(50);
  assert.deepEqual(
    results.map((r) => r.agentType),
    ['random', 'greedy', 'rule', 'hybrid_unshielded', 'hybrid']
  );

  const random = results.find((r) => r.agentType === 'random')!;
  const greedy = results.find((r) => r.agentType === 'greedy')!;
  const unshielded = results.find((r) => r.agentType === 'hybrid_unshielded')!;
  const hybrid = results.find((r) => r.agentType === 'hybrid')!;

  console.log('50-seed benchmark summary:', results.map((r) => ({
    agent: r.agentType,
    survival: r.survivalRatePct,
    score: r.avgFinalScore,
    hype: r.avgHype,
    energy: r.avgEnergy,
    saves: r.guardrailSaves,
  })));

  assert.ok(hybrid.survivalRatePct >= 85, `Expected hybrid survival >= 85%, got ${hybrid.survivalRatePct}%`);
  assert.ok(hybrid.survivalRatePct >= unshielded.survivalRatePct, 'Hybrid should meet or exceed Hybrid Unshielded survival');
  assert.ok(hybrid.avgFinalScore > unshielded.avgFinalScore, 'Hybrid should beat Hybrid Unshielded score');
  assert.ok(hybrid.avgFinalScore > greedy.avgFinalScore, 'Hybrid should beat Greedy');
  assert.ok(hybrid.avgFinalScore > random.avgFinalScore, 'Hybrid should beat Random');
});

test('Chaos Crunch 50-seed benchmark demonstrates Hybrid resilience under pressure', () => {
  const chaosResults = runBenchmarkSuite(50, 'startup', 'chaos');
  const greedy = chaosResults.find((r) => r.agentType === 'greedy')!;
  const rule = chaosResults.find((r) => r.agentType === 'rule')!;
  const unshielded = chaosResults.find((r) => r.agentType === 'hybrid_unshielded')!;
  const hybrid = chaosResults.find((r) => r.agentType === 'hybrid')!;

  console.log('50-seed Chaos Crunch (Startup) benchmark:', chaosResults.map((r) => ({
    agent: r.agentType,
    survival: r.survivalRatePct,
    score: r.avgFinalScore,
    hype: r.avgHype,
    energy: r.avgEnergy,
    saves: r.guardrailSaves,
  })));

  assert.ok(hybrid.survivalRatePct >= 80, `Expected hybrid Chaos survival >= 80%, got ${hybrid.survivalRatePct}%`);
  assert.ok(hybrid.survivalRatePct > unshielded.survivalRatePct, 'Hybrid should significantly out-survive Unshielded Hybrid in Chaos Crunch');
  assert.ok(hybrid.avgFinalScore >= rule.avgFinalScore, 'Hybrid should beat or match Rule-Based in Chaos Crunch');
  assert.ok(hybrid.avgFinalScore > greedy.avgFinalScore, 'Hybrid should beat Greedy in Chaos Crunch');
});

test('decideTurnAsync supports live policy switching and populates promptSnapshot', async () => {
  const initial = createInitialState(42, 'fest', 'standard');
  const prep = prepareDayPhase(initial, new SeededRNG(42));
  const legal = new Set(getLegalActions(prep.afterCrisisState));

  const hybridDec = await decideTurnAsync(prep.afterCrisisState, prep.crisis, undefined, 'hybrid');
  assert.ok(legal.has(hybridDec.actionId));
  assert.equal(hybridDec.source, 'hybrid-lookahead');
  assert.equal(hybridDec.advisors.length, 3);
  assert.ok(hybridDec.lookahead.length > 0);
  assert.ok(hybridDec.promptSnapshot && hybridDec.promptSnapshot.length > 50);
  const parsedSnapshot = JSON.parse(hybridDec.promptSnapshot!);
  assert.equal(parsedSnapshot.scenario, 'fest');
  assert.equal(parsedSnapshot.state.daysLeft, prep.afterCrisisState.daysLeft);
  assert.ok(Array.isArray(parsedSnapshot.lookahead3Day));

  const greedyDec = await decideTurnAsync(prep.afterCrisisState, prep.crisis, undefined, 'greedy');
  assert.equal(greedyDec.actionId, selectGreedyAction(prep.afterCrisisState));
  assert.match(greedyDec.reasoning, /Greedy policy/i);
  assert.deepEqual(greedyDec.guardrailBlocked, []);
  assert.ok(greedyDec.promptSnapshot && JSON.parse(greedyDec.promptSnapshot).crisis);

  const ruleDec = await decideTurnAsync(prep.afterCrisisState, prep.crisis, undefined, 'rule');
  assert.equal(ruleDec.actionId, selectRuleBasedAction(prep.afterCrisisState));
  assert.match(ruleDec.reasoning, /Rule-Based policy/i);
  assert.deepEqual(ruleDec.guardrailBlocked, []);
  assert.ok(ruleDec.promptSnapshot && JSON.parse(ruleDec.promptSnapshot).allowedActions);
});

test('runSameSeedShowdown deterministically evaluates greedy and rule on the exact seed', () => {
  const runA = runSameSeedShowdown(777, 'startup', 'chaos');
  const runB = runSameSeedShowdown(777, 'startup', 'chaos');
  assert.deepEqual(runA, runB);

  for (const entry of [runA.greedy, runA.rule]) {
    assert.equal(typeof entry.alive, 'boolean');
    assert.equal(typeof entry.finalScore, 'number');
    assert.ok(['S', 'A', 'B', 'C', 'F'].includes(entry.grade));
    assert.equal(typeof entry.daysLeft, 'number');
    assert.equal(typeof entry.hype, 'number');
    assert.equal(typeof entry.energy, 'number');
    if (!entry.alive) {
      assert.ok(entry.gameOverReason === 'bankruptcy' || entry.gameOverReason === 'burnout');
    }
  }
});
