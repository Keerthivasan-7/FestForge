import { getActionDisplay, getLegalActions } from '../engine/actions';
import { expectedReadinessForDay } from '../engine/engine';
import { COUNTERPLAY_MAP, SCENARIO_LABELS } from '../engine/scenarios';
import { ActionId, AdvisorOpinion, CrisisInstance, GameState } from '../engine/types';

export function generateAdvisorOpinions(
  state: GameState,
  crisis: CrisisInstance
): AdvisorOpinion[] {
  const legal = new Set(getLegalActions(state));
  const pickLegal = (preferred: ActionId[], fallback: ActionId): ActionId => {
    for (const id of preferred) {
      if (legal.has(id)) return id;
    }
    return legal.has(fallback) ? fallback : Array.from(legal)[0];
  };

  const labels = SCENARIO_LABELS[state.scenario];
  const counterplay = COUNTERPLAY_MAP[crisis.id];
  const legalCounters = counterplay.actions.filter((id) => legal.has(id));

  const netDailyBurn = Math.max(5000, state.burnRate - Math.round(state.ticketSales * 560));
  const runwayDays = Math.round(state.budget / netDailyBurn);
  const targetReadiness = expectedReadinessForDay(state.daysLeft, state.difficulty);

  // 1. Treasurer / Fractional CFO
  let treasurerAction: ActionId;
  let treasurerUrgency: AdvisorOpinion['urgency'] = 'low';
  let treasurerStance = '';

  if (state.insuranceClaimReady && legal.has('insurance_claim')) {
    treasurerAction = 'insurance_claim';
    treasurerUrgency = 'high';
    treasurerStance = `Claim unlocked! Settle +₹1.05L payout immediately to offset "${crisis.title}".`;
  } else if (state.budget < 220_000 || runwayDays <= state.daysLeft * 0.7) {
    treasurerAction = pickLegal(
      ['negotiate_sponsor', 'flash_ticket_sale', 'cut_costs', 'hold_cash'],
      'hold_cash'
    );
    treasurerUrgency = state.budget < 140_000 ? 'critical' : 'high';
    treasurerStance = `Runway tight (${runwayDays}d at ₹${Math.round(netDailyBurn / 1000)}k/d net burn). Prioritize cash inflow now.`;
  } else if (
    legalCounters.some((id) =>
      ['negotiate_sponsor', 'cut_costs', 'flash_ticket_sale', 'insurance_claim'].includes(id)
    )
  ) {
    treasurerAction = legalCounters.find((id) =>
      ['negotiate_sponsor', 'cut_costs', 'flash_ticket_sale', 'insurance_claim'].includes(id)
    )!;
    treasurerUrgency = 'high';
    treasurerStance = `Direct financial counterplay available: ${getActionDisplay(treasurerAction, state.scenario).shortLabel} neutralizes "${crisis.title}".`;
  } else if (state.insuranceTurns === 0 && state.daysLeft >= 5 && state.budget >= 380_000 && legal.has('insurance_claim')) {
    treasurerAction = 'insurance_claim';
    treasurerUrgency = 'medium';
    treasurerStance = `Runway healthy at ₹${(state.budget / 100000).toFixed(2)}L; a 4-day shield halves late-game shock costs.`;
  } else {
    treasurerAction = pickLegal(['hold_cash', 'negotiate_sponsor', 'cut_costs'], 'hold_cash');
    treasurerUrgency = 'low';
    treasurerStance = `Cash position steady (₹${(state.budget / 100000).toFixed(2)}L). Keep discretionary burn disciplined.`;
  }

  // 2. Hype Manager / Growth Lead
  let hypeAction: ActionId;
  let hypeUrgency: AdvisorOpinion['urgency'] = 'medium';
  let hypeStance = '';

  if (crisis.isPositive && state.budget >= 200_000) {
    hypeAction = pickLegal(['influencer_collab', 'social_campaign', 'flash_ticket_sale'], 'social_campaign');
    hypeUrgency = 'high';
    hypeStance = `Viral multiplier active! Stack ${getActionDisplay(hypeAction, state.scenario).shortLabel} to compound ${labels.tractionLabel.toLowerCase()}.`;
  } else if (
    legalCounters.some((id) => ['influencer_collab', 'social_campaign', 'flash_ticket_sale'].includes(id))
  ) {
    hypeAction = legalCounters.find((id) =>
      ['influencer_collab', 'social_campaign', 'flash_ticket_sale'].includes(id)
    )!;
    hypeUrgency = state.hype < 45 ? 'critical' : 'high';
    hypeStance = `Counter "${crisis.title}" head-on with ${getActionDisplay(hypeAction, state.scenario).shortLabel} (${counterplay.label}).`;
  } else if (state.hype < 55 || (state.daysLeft <= 5 && state.hype < 78)) {
    hypeAction = pickLegal(['influencer_collab', 'social_campaign', 'flash_ticket_sale'], 'hold_cash');
    hypeUrgency = state.hype < 35 ? 'critical' : 'high';
    hypeStance = `${labels.hypeLabel} at ${state.hype}/100 (40% finale weight). Push reach before Day 0.`;
  } else {
    hypeAction = pickLegal(['social_campaign', 'flash_ticket_sale', 'hold_cash'], 'hold_cash');
    hypeUrgency = 'low';
    hypeStance = `${labels.hypeLabel} strong (${state.hype}/100). Maintain steady funnel momentum.`;
  }

  // 3. Team Wellbeing / Engineering Ops Lead
  let wellAction: ActionId;
  let wellUrgency: AdvisorOpinion['urgency'] = 'low';
  let wellStance = '';

  if (state.energy <= 28) {
    wellAction = pickLegal(['team_rest_day', 'recruit_volunteers'], 'team_rest_day');
    wellUrgency = 'critical';
    wellStance = `Burnout alert! ${labels.energyLabel} at ${state.energy}%—another heavy push risks collapse.`;
  } else if (
    legalCounters.some((id) => ['emergency_vendor', 'recruit_volunteers', 'team_rest_day'].includes(id))
  ) {
    wellAction = legalCounters.find((id) =>
      ['emergency_vendor', 'recruit_volunteers', 'team_rest_day'].includes(id)
    )!;
    wellUrgency = 'high';
    wellStance = `Use ${getActionDisplay(wellAction, state.scenario).shortLabel} as tactical counterplay for "${crisis.title}".`;
  } else if (state.readiness < targetReadiness - 8) {
    wellAction = pickLegal(['emergency_vendor', 'recruit_volunteers', 'hold_cash'], 'hold_cash');
    wellUrgency = 'high';
    wellStance = `${labels.readinessLabel} (${state.readiness}%) trails Day-${state.daysLeft} target (${targetReadiness}%). Reinforce ops now.`;
  } else if (state.energy <= 52) {
    wellAction = pickLegal(['recruit_volunteers', 'team_rest_day'], 'team_rest_day');
    wellUrgency = 'medium';
    wellStance = `${labels.energyLabel} at ${state.energy}%. Adding support or resting protects the 30% finale energy score.`;
  } else {
    wellAction = pickLegal(['recruit_volunteers', 'hold_cash'], 'hold_cash');
    wellUrgency = 'low';
    wellStance = `Crew stamina (${state.energy}%) and readiness (${state.readiness}%) are healthy.`;
  }

  return [
    {
      role: labels.advisorRoles.finance,
      recommendedAction: treasurerAction,
      stance: treasurerStance,
      urgency: treasurerUrgency,
    },
    {
      role: labels.advisorRoles.growth,
      recommendedAction: hypeAction,
      stance: hypeStance,
      urgency: hypeUrgency,
    },
    {
      role: labels.advisorRoles.wellbeing,
      recommendedAction: wellAction,
      stance: wellStance,
      urgency: wellUrgency,
    },
  ];
}
