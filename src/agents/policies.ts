import { getActionDisplay, getLegalActions, resolveActionEffects } from '../engine/actions';
import { expectedReadinessForDay } from '../engine/engine';
import { SeededRNG } from '../engine/rng';
import { ActionId, GameState } from '../engine/types';

export function selectRandomAction(state: GameState, rng: SeededRNG): ActionId {
  const legal = getLegalActions(state);
  return rng.pick(legal);
}

/**
 * Intentionally short-sighted baseline: chases highest immediate Crowd Hype
 * with minimal regard for cash runway or crew exhaustion.
 */
export function selectGreedyAction(state: GameState): ActionId {
  const legal = getLegalActions(state);
  let best = legal[0];
  let bestHypeScore = -Infinity;

  for (const id of legal) {
    const res = resolveActionEffects(state, id);
    const immediateScore = res.delta.hype * 2 + res.delta.ticketSales * 0.5;
    if (immediateScore > bestHypeScore) {
      bestHypeScore = immediateScore;
      best = id;
    }
  }
  return best;
}

/**
 * Clean heuristic baseline without Monte Carlo lookahead or war-room debate.
 */
export function selectRuleBasedAction(state: GameState): ActionId {
  const legal = new Set(getLegalActions(state));
  const pick = (ids: ActionId[]): ActionId => {
    for (const id of ids) {
      if (legal.has(id)) return id;
    }
    return Array.from(legal)[0];
  };

  if (state.insuranceClaimReady && legal.has('insurance_claim')) {
    return 'insurance_claim';
  }
  if (state.energy <= 28) {
    return pick(['team_rest_day', 'recruit_volunteers', 'hold_cash']);
  }
  if (state.budget < 210_000) {
    return pick(['negotiate_sponsor', 'flash_ticket_sale', 'cut_costs', 'hold_cash']);
  }
  const targetReadiness = expectedReadinessForDay(state.daysLeft, state.difficulty);
  if (state.readiness < targetReadiness - 14 && state.budget >= 260_000) {
    return pick(['emergency_vendor', 'recruit_volunteers', 'hold_cash']);
  }
  if (state.energy <= 42) {
    return pick(['recruit_volunteers', 'team_rest_day', 'hold_cash']);
  }
  if (state.hype < 74 && state.budget >= 220_000) {
    return pick(['influencer_collab', 'social_campaign', 'flash_ticket_sale']);
  }
  if (state.budget >= 240_000 && state.daysLeft <= 4 && state.energy >= 35) {
    return pick(['influencer_collab', 'social_campaign', 'hold_cash']);
  }
  return pick(['social_campaign', 'recruit_volunteers', 'hold_cash']);
}

/**
 * Generates deterministic heuristic reasoning matching selectRuleBasedAction thresholds.
 */
export function describeRuleActionReason(
  state: GameState,
  actionId: ActionId
): string {
  const name = getActionDisplay(actionId, state.scenario).name;
  const targetReadiness = expectedReadinessForDay(state.daysLeft, state.difficulty);

  if (state.insuranceClaimReady && actionId === 'insurance_claim') {
    return `Rule-Based policy claimed ready insurance payout via ${name} to recover cash immediately.`;
  }
  if (state.energy <= 28) {
    return `Rule-Based policy triggered low-energy threshold (${state.energy}% <= 28%) and chose ${name} to prevent burnout.`;
  }
  if (state.budget < 210_000) {
    return `Rule-Based policy triggered low-runway threshold (₹${state.budget.toLocaleString('en-IN')} < ₹2,10,000) and chose ${name}.`;
  }
  if (state.readiness < targetReadiness - 14 && state.budget >= 260_000) {
    return `Rule-Based policy saw Readiness lag (${state.readiness}% vs ${targetReadiness}% target) and selected ${name}.`;
  }
  if (state.energy <= 42) {
    return `Rule-Based policy triggered mid-energy caution (${state.energy}% <= 42%) and picked ${name}.`;
  }
  if (state.hype < 74 && state.budget >= 220_000) {
    return `Rule-Based policy saw Hype below 74 (${state.hype}) with healthy cash and pushed ${name}.`;
  }
  return `Rule-Based policy selected default balanced heuristic ${name} at Day ${state.daysLeft}.`;
}
