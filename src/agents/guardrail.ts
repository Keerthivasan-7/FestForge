import { ACTION_MAP, getLegalActions, resolveActionEffects } from '../engine/actions';
import { ActionId, GameState, LookaheadScore } from '../engine/types';

export interface GuardrailResult {
  finalAction: ActionId;
  blockedActions: ActionId[];
  guardrailReason?: string;
}

/**
 * Safety net: validates candidate choice against legality and lookahead fatal risk.
 * Blocks actions that cause immediate bankruptcy/burnout or high-probability multi-day collapse.
 */
export function applyGuardrail(
  afterCrisisState: GameState,
  proposedAction: ActionId,
  lookahead: LookaheadScore[]
): GuardrailResult {
  const legal = new Set(getLegalActions(afterCrisisState));
  const scoreMap = new Map(lookahead.map((l) => [l.actionId, l]));

  const isImmediateDeath = (id: ActionId): boolean => {
    if (!legal.has(id)) return true;
    const res = resolveActionEffects(afterCrisisState, id);
    return (
      afterCrisisState.budget + res.delta.budget <= 0 ||
      afterCrisisState.energy + res.delta.energy <= 0
    );
  };

  const blockedActions: ActionId[] = [];
  for (const item of lookahead) {
    if (item.isFatalRisk || isImmediateDeath(item.actionId)) {
      blockedActions.push(item.actionId);
    }
  }

  const proposedScore = scoreMap.get(proposedAction);
  const proposedFatal =
    !legal.has(proposedAction) ||
    isImmediateDeath(proposedAction) ||
    Boolean(proposedScore?.isFatalRisk);

  // Check if there exists at least one non-fatal alternative
  const safeOptions = lookahead.filter(
    (l) => !l.isFatalRisk && !isImmediateDeath(l.actionId) && legal.has(l.actionId)
  );

  if (proposedFatal && safeOptions.length > 0) {
    const safest = safeOptions[0];
    return {
      finalAction: safest.actionId,
      blockedActions,
      guardrailReason: `Guardrail blocked "${ACTION_MAP[proposedAction].name}" (projected survival ${Math.round((proposedScore?.survivalRate ?? 0) * 100)}%, min ₹${(proposedScore?.avgMinBudget ?? 0).toLocaleString('en-IN')}); rerouted to "${ACTION_MAP[safest.actionId].name}".`,
    };
  }

  if (!legal.has(proposedAction)) {
    const fallback = lookahead[0]?.actionId ?? Array.from(legal)[0];
    return {
      finalAction: fallback,
      blockedActions,
      guardrailReason: `Guardrail rejected illegal/cooldown action "${proposedAction}"; fell back to "${ACTION_MAP[fallback].name}".`,
    };
  }

  return {
    finalAction: proposedAction,
    blockedActions: blockedActions.filter((id) => id !== proposedAction),
  };
}
