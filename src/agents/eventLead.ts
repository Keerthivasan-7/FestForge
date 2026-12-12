import {
  getActionDisplay,
  getLegalActions,
  resolveActionEffects,
} from '../engine/actions';
import { clamp, expectedReadinessForDay } from '../engine/engine';
import { COUNTERPLAY_MAP } from '../engine/scenarios';
import {
  ActionId,
  AgentDecision,
  AgentPolicyMode,
  AdvisorOpinion,
  CrisisId,
  CrisisInstance,
  GameState,
  LookaheadScore,
} from '../engine/types';
import { generateAdvisorOpinions } from './advisors';
import { applyGuardrail } from './guardrail';
import { runLookaheadAnalysis } from './lookahead';
import {
  describeRuleActionReason,
  selectGreedyAction,
  selectRuleBasedAction,
} from './policies';

const ESCALATING_CRISES: ReadonlySet<CrisisId> = new Set([
  'sudden_rain',
  'permit_delay',
  'stage_equipment_failure',
]);

// When state.daysLeft is 11, 6, or 3, resolving today triggers Day 10, 5, or 2 milestone gates.
const UPCOMING_MILESTONE_GATES: Record<number, number> = {
  11: 42,
  6: 58,
  3: 70,
};

export interface LLMConfig {
  provider: 'none' | 'anthropic' | 'gemini';
  apiKey: string;
}

function deriveMemoryNote(
  state: GameState,
  chosen: ActionId,
  crisis: CrisisInstance
): string {
  const chosenLabel = getActionDisplay(chosen, state.scenario).shortLabel;
  if (state.energy <= 34) {
    return `Crew stamina fragile (${state.energy}%); protect energy buffer for 1–2 turns.`;
  }
  if (state.budget < 220_000) {
    return `Cash runway tight (₹${Math.round(state.budget / 1000)}k); prioritize liquidity & low-burn ops.`;
  }
  if (crisis.id === 'title_sponsor_pullout' || crisis.id === 'headliner_cancels') {
    return `Rebuild partner trust (${state.sponsorConfidence}/100) after "${crisis.title}".`;
  }
  if (state.daysLeft <= 5 && state.hype < 75) {
    return `Final 5-day sprint: maximize hype & energy for Day 0 scoring.`;
  }
  return `Executed ${chosenLabel}; tracking Day-${Math.max(0, state.daysLeft - 1)} milestone.`;
}

function synthesizeHybridChoice(
  state: GameState,
  crisis: CrisisInstance,
  advisors: AdvisorOpinion[],
  lookahead: LookaheadScore[]
): {
  proposedAction: ActionId;
  reasoning: string;
  riskLevel: 'low' | 'medium' | 'high';
} {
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

  const targetReadiness = expectedReadinessForDay(state.daysLeft, state.difficulty);
  const counterplay = COUNTERPLAY_MAP[crisis.id];
  const safePool = lookahead.filter((l) => !l.isFatalRisk);
  const nonZeroSurvivalPool = lookahead.filter((l) => l.survivalRate > 0);
  const pool =
    safePool.length > 0
      ? safePool
      : nonZeroSurvivalPool.length > 0
        ? nonZeroSurvivalPool
        : lookahead;

  const isEscalating =
    ESCALATING_CRISES.has(crisis.id) && !crisis.insuredMitigationApplied;
  const milestoneTarget = UPCOMING_MILESTONE_GATES[state.daysLeft];

  let best = pool[0];
  let bestComposite = -Infinity;
  let clearedMilestoneHint = false;

  for (const item of pool) {
    const voteBonus = (advisorVotes.get(item.actionId) ?? 0) * 0.75;
    let phaseBonus = 0;

    if (counterplay.actions.includes(item.actionId)) {
      phaseBonus += isEscalating ? 5.8 : 2.6;
    }

    if (milestoneTarget !== undefined) {
      const actionRes = resolveActionEffects(state, item.actionId, crisis.id);
      const projectedReadiness = clamp(
        state.readiness + actionRes.delta.readiness,
        0,
        100
      );
      if (state.readiness < milestoneTarget && projectedReadiness >= milestoneTarget) {
        phaseBonus += 6.5;
      } else if (
        state.readiness >= milestoneTarget &&
        projectedReadiness < milestoneTarget
      ) {
        phaseBonus -= 5.5;
      } else if (
        state.readiness < milestoneTarget &&
        actionRes.delta.readiness >= 5
      ) {
        phaseBonus += 1.5;
      }
    }

    if (state.daysLeft > 5) {
      if (item.actionId === 'influencer_collab' || item.actionId === 'social_campaign') {
        phaseBonus += state.difficulty === 'chaos' && state.budget < 300_000 ? 0.8 : 2.4;
      }
      if (
        item.actionId === 'insurance_claim' &&
        state.insuranceTurns === 0 &&
        state.budget >= 360_000
      ) {
        phaseBonus += 3.0;
      }
      if (
        state.difficulty === 'chaos' &&
        item.actionId === 'cut_costs' &&
        state.burnRate >= 28_000 &&
        state.budget < 450_000
      ) {
        phaseBonus += 3.2;
      }
    }

    if (state.daysLeft <= 5) {
      if (
        state.hype < 84 &&
        state.energy >= 45 &&
        state.budget >= 240_000 &&
        item.expectedHype > state.hype
      ) {
        phaseBonus += (item.expectedHype - state.hype) * 0.5;
      }
      if (item.actionId === 'team_rest_day' && state.energy < 65) {
        phaseBonus += 6.2;
      }
      if (item.actionId === 'negotiate_sponsor' && state.budget < 380_000) {
        phaseBonus += 4.8;
      }
    }

    if (
      state.readiness < targetReadiness - 8 &&
      (item.actionId === 'emergency_vendor' || item.actionId === 'recruit_volunteers')
    ) {
      phaseBonus += 2.5;
    }
    if (
      state.energy <= 42 &&
      (item.actionId === 'team_rest_day' || item.actionId === 'recruit_volunteers')
    ) {
      phaseBonus += state.difficulty === 'chaos' ? 6.8 : 4.5;
    }
    if (state.energy <= 28 && item.actionId === 'team_rest_day') {
      phaseBonus += 6.0;
    }
    if (
      state.budget < (state.difficulty === 'chaos' ? 260_000 : 220_000) &&
      (item.actionId === 'negotiate_sponsor' ||
        item.actionId === 'flash_ticket_sale' ||
        item.actionId === 'cut_costs')
    ) {
      phaseBonus += 4.5;
    }
    if (state.insuranceClaimReady && item.actionId === 'insurance_claim') {
      phaseBonus += 6.5;
    }

    const composite =
      item.survivalRate * 38 +
      item.expectedFinalScore * 1.15 +
      voteBonus +
      phaseBonus;

    if (composite > bestComposite) {
      bestComposite = composite;
      best = item;
      if (milestoneTarget !== undefined) {
        const res = resolveActionEffects(state, item.actionId, crisis.id);
        clearedMilestoneHint =
          state.readiness < milestoneTarget &&
          clamp(state.readiness + res.delta.readiness, 0, 100) >= milestoneTarget;
      }
    }
  }

  // If the growth advisor urgently pushed an option that Lookahead flagged as fatal,
  // send that reckless proposal through the Guardrail only when a safe option exists to catch it.
  const growthAdv = advisors[1];
  const growthLookahead = growthAdv
    ? lookahead.find((l) => l.actionId === growthAdv.recommendedAction)
    : undefined;
  const proposedAction =
    safePool.length > 0 &&
    growthLookahead?.isFatalRisk &&
    best.actionId !== growthLookahead.actionId &&
    (state.energy < 26 || state.budget < 150_000)
      ? growthLookahead.actionId
      : best.actionId;

  const chosenDef = getActionDisplay(best.actionId, state.scenario);
  const supportingAdvisors = advisors
    .filter((a) => a.recommendedAction === best.actionId)
    .map((a) => a.role);

  const supportText =
    supportingAdvisors.length > 0
      ? `Backed by ${supportingAdvisors.join(' & ')}.`
      : 'Synthesized across split advisor priorities.';

  const counterText = counterplay.actions.includes(best.actionId)
    ? isEscalating
      ? ` Direct counterplay bonus: ${counterplay.label} (prevents next-day aftershock).`
      : ` Direct counterplay bonus: ${counterplay.label}.`
    : '';
  const milestoneText = clearedMilestoneHint
    ? ` Clears Day-${state.daysLeft - 1} ${milestoneTarget}% milestone gate.`
    : '';

  const riskLevel: 'low' | 'medium' | 'high' =
    best.survivalRate < 0.85 || state.budget < 160_000 || state.energy < 28
      ? 'high'
      : best.survivalRate < 0.98 || state.budget < 280_000 || state.energy < 45
        ? 'medium'
        : 'low';

  const reasoning = `Facing "${crisis.title}" (${crisis.severity}), 3-day lookahead projects ${Math.round(best.survivalRate * 100)}% survival and ${best.expectedFinalScore} score for ${chosenDef.name} (expected Hype ${best.expectedHype}, min ₹${best.avgMinBudget.toLocaleString('en-IN')}). ${supportText}${counterText}${milestoneText}`;

  return {
    proposedAction,
    reasoning,
    riskLevel,
  };
}

/**
 * Fast synchronous War-Room + Lookahead + Guardrail decision.
 */
export function decideTurnHybridSync(
  afterCrisisState: GameState,
  crisis: CrisisInstance,
  rollouts = 8
): AgentDecision {
  const advisors = generateAdvisorOpinions(afterCrisisState, crisis);
  const lookahead = runLookaheadAnalysis(
    afterCrisisState,
    afterCrisisState.seed,
    rollouts,
    3,
    crisis
  );
  const synth = synthesizeHybridChoice(
    afterCrisisState,
    crisis,
    advisors,
    lookahead
  );
  const guarded = applyGuardrail(
    afterCrisisState,
    synth.proposedAction,
    lookahead
  );

  return {
    actionId: guarded.finalAction,
    reasoning: guarded.guardrailReason
      ? `${synth.reasoning} [${guarded.guardrailReason}]`
      : synth.reasoning,
    riskLevel: synth.riskLevel,
    memoryNote: deriveMemoryNote(afterCrisisState, guarded.finalAction, crisis),
    source: 'hybrid-lookahead',
    advisors,
    lookahead,
    guardrailBlocked: guarded.blockedActions,
    guardrailReason: guarded.guardrailReason,
    promptSnapshot: buildLLMPrompt(afterCrisisState, crisis, advisors, lookahead),
  };
}

function buildLLMPrompt(
  state: GameState,
  crisis: CrisisInstance,
  advisors: AdvisorOpinion[],
  lookahead: LookaheadScore[]
): string {
  const legal = getLegalActions(state);
  return JSON.stringify(
    {
      role: 'FestForge Autonomous Lead',
      scenario: state.scenario,
      difficulty: state.difficulty,
      goal: 'Survive to Day 0 without Bankruptcy (Budget<=0) or Burnout (Energy<=0), maximizing Finale Score (40% Hype + 30% Energy + 20% Budget + 10% Readiness).',
      state: {
        daysLeft: state.daysLeft,
        budgetINR: state.budget,
        hype: state.hype,
        energy: state.energy,
        readiness: state.readiness,
        ticketSales: state.ticketSales,
        sponsorConfidence: state.sponsorConfidence,
        burnRatePerDay: state.burnRate,
        insuranceTurns: state.insuranceTurns,
        insuranceClaimReady: state.insuranceClaimReady,
        pendingAftershock: state.pendingAftershock?.title ?? null,
        clearedMilestones: state.clearedMilestones,
      },
      crisis: {
        title: crisis.title,
        severity: crisis.severity,
        impact: crisis.appliedImpact,
        recommendedCounterplay: COUNTERPLAY_MAP[crisis.id],
      },
      rollingMemory: state.memoryNotes,
      advisors,
      lookahead3Day: lookahead.map((l) => ({
        action: l.actionId,
        survivalPct: Math.round(l.survivalRate * 100),
        projectedScore: l.expectedFinalScore,
        avgMinBudgetINR: l.avgMinBudget,
        avgMinEnergy: l.avgMinEnergy,
        fatalRisk: l.isFatalRisk,
      })),
      allowedActions: legal,
      outputSchema: {
        action: 'one of allowedActions',
        reasoning: '2 concise sentences grounded in numbers',
        risk_level: 'low | medium | high',
        memory_note: 'short strategic reminder for future turns',
      },
    },
    null,
    2
  );
}

async function callExternalLLM(
  prompt: string,
  config: LLMConfig
): Promise<{
  action: string;
  reasoning: string;
  risk_level: 'low' | 'medium' | 'high';
  memory_note: string;
} | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    if (config.provider === 'gemini') {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(config.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Return ONLY valid JSON matching outputSchema. No markdown fences.\n\n${prompt}`,
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.25,
            },
          }),
        }
      );
      if (!res.ok) return null;
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) return null;
      return JSON.parse(text);
    }

    if (config.provider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': config.apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: 'claude-3-5-haiku-latest',
          max_tokens: 350,
          temperature: 0.2,
          system:
            'You are the Autonomous Lead AI. Respond with ONLY a valid JSON object matching outputSchema.',
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const text = data?.content?.[0]?.text;
      if (!text) return null;
      const cleaned = text.replace(/```json|```/g, '').trim();
      return JSON.parse(cleaned);
    }

    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function decideTurnAsync(
  afterCrisisState: GameState,
  crisis: CrisisInstance,
  llmConfig?: LLMConfig,
  policyMode: AgentPolicyMode = 'hybrid'
): Promise<AgentDecision> {
  const advisors = generateAdvisorOpinions(afterCrisisState, crisis);
  const lookahead = runLookaheadAnalysis(
    afterCrisisState,
    afterCrisisState.seed,
    8,
    3,
    crisis
  );
  const promptSnapshot = buildLLMPrompt(
    afterCrisisState,
    crisis,
    advisors,
    lookahead
  );

  if (policyMode === 'greedy') {
    const actionId = selectGreedyAction(afterCrisisState);
    const chosenDef = getActionDisplay(actionId, afterCrisisState.scenario);
    const score = lookahead.find((l) => l.actionId === actionId);
    const riskLevel: 'low' | 'medium' | 'high' = score?.isFatalRisk
      ? 'high'
      : score && score.survivalRate < 0.95
        ? 'medium'
        : 'low';
    const fatalWarning = score?.isFatalRisk
      ? ` Lookahead warns of fatal risk (${Math.round(score.survivalRate * 100)}% survival, min ₹${score.avgMinBudget.toLocaleString('en-IN')}, min ${score.avgMinEnergy}% energy), ignored by Greedy policy.`
      : '';

    return {
      actionId,
      reasoning: `Greedy policy selected ${chosenDef.name} to maximize immediate Hype & Traction without Lookahead or Guardrail checks.${fatalWarning}`,
      riskLevel,
      memoryNote: deriveMemoryNote(afterCrisisState, actionId, crisis),
      source: 'rule-fallback',
      advisors,
      lookahead,
      guardrailBlocked: [],
      promptSnapshot,
    };
  }

  if (policyMode === 'rule') {
    const actionId = selectRuleBasedAction(afterCrisisState);
    const score = lookahead.find((l) => l.actionId === actionId);
    const riskLevel: 'low' | 'medium' | 'high' = score?.isFatalRisk
      ? 'high'
      : score && score.survivalRate < 0.95
        ? 'medium'
        : 'low';

    return {
      actionId,
      reasoning: describeRuleActionReason(afterCrisisState, actionId),
      riskLevel,
      memoryNote: deriveMemoryNote(afterCrisisState, actionId, crisis),
      source: 'rule-fallback',
      advisors,
      lookahead,
      guardrailBlocked: [],
      promptSnapshot,
    };
  }

  if (llmConfig && llmConfig.provider !== 'none' && llmConfig.apiKey.trim()) {
    const parsed = await callExternalLLM(promptSnapshot, llmConfig);
    const legal = new Set(getLegalActions(afterCrisisState));

    if (
      parsed &&
      typeof parsed.action === 'string' &&
      legal.has(parsed.action as ActionId) &&
      typeof parsed.reasoning === 'string'
    ) {
      const proposed = parsed.action as ActionId;
      const guarded = applyGuardrail(afterCrisisState, proposed, lookahead);
      const riskLevel =
        parsed.risk_level === 'low' ||
        parsed.risk_level === 'medium' ||
        parsed.risk_level === 'high'
          ? parsed.risk_level
          : 'medium';

      return {
        actionId: guarded.finalAction,
        reasoning: guarded.guardrailReason
          ? `${parsed.reasoning} [${guarded.guardrailReason}]`
          : parsed.reasoning,
        riskLevel,
        memoryNote:
          typeof parsed.memory_note === 'string' && parsed.memory_note.trim()
            ? parsed.memory_note.slice(0, 120)
            : deriveMemoryNote(afterCrisisState, guarded.finalAction, crisis),
        source: 'llm',
        advisors,
        lookahead,
        guardrailBlocked: guarded.blockedActions,
        guardrailReason: guarded.guardrailReason,
        promptSnapshot,
      };
    }
  }

  const synth = synthesizeHybridChoice(
    afterCrisisState,
    crisis,
    advisors,
    lookahead
  );
  const guarded = applyGuardrail(
    afterCrisisState,
    synth.proposedAction,
    lookahead
  );
  const llmAttempted =
    Boolean(llmConfig && llmConfig.provider !== 'none' && llmConfig.apiKey.trim());

  const baseReasoning = guarded.guardrailReason
    ? `${synth.reasoning} [${guarded.guardrailReason}]`
    : synth.reasoning;

  return {
    actionId: guarded.finalAction,
    reasoning: llmAttempted
      ? `[LLM fallback activated] ${baseReasoning}`
      : baseReasoning,
    riskLevel: synth.riskLevel,
    memoryNote: deriveMemoryNote(afterCrisisState, guarded.finalAction, crisis),
    source: llmAttempted ? 'rule-fallback' : 'hybrid-lookahead',
    advisors,
    lookahead,
    guardrailBlocked: guarded.blockedActions,
    guardrailReason: guarded.guardrailReason,
    promptSnapshot,
  };
}
