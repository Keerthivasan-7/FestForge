import { getCounterplayBonus, STARTUP_ACTION_COPY } from './scenarios';
import {
  ActionDefinition,
  ActionId,
  CrisisId,
  GameState,
  MetricDelta,
  ScenarioMode,
} from './types';

export const ACTIONS: ActionDefinition[] = [
  {
    id: 'social_campaign',
    name: 'Run Social Campaign',
    shortLabel: 'Social Blitz',
    category: 'hype',
    summary: 'Paid reels, campus memes, and countdown drops.',
    tradeoffNote: 'Big hype & ticket boost, drains ₹45k and team energy.',
    cooldownDays: 0,
    upfrontCost: 35000,
  },
  {
    id: 'flash_ticket_sale',
    name: 'Flash Ticket Sale',
    shortLabel: 'Flash Sale',
    category: 'budget',
    summary: '48-hour discounted pass drop to inject liquid cash.',
    tradeoffNote: 'Immediate ₹ inflow & ticket volume, trims hype & sponsor prestige.',
    cooldownDays: 1,
    upfrontCost: 0,
  },
  {
    id: 'emergency_vendor',
    name: 'Hire Emergency Vendor',
    shortLabel: 'Emergency Crew',
    category: 'ops',
    summary: 'Bring in standby AV & rigging specialists overnight.',
    tradeoffNote: 'Major readiness jump & light energy relief, expensive (₹85k).',
    cooldownDays: 0,
    upfrontCost: 85000,
  },
  {
    id: 'team_rest_day',
    name: 'Team Rest & Reset Day',
    shortLabel: 'Rest Day',
    category: 'energy',
    summary: 'Mandatory greenroom reset, catered meals, zero late-night shifts.',
    tradeoffNote: 'Restores +16% energy for free, slightly slows readiness & hype.',
    cooldownDays: 0,
    upfrontCost: 0,
  },
  {
    id: 'negotiate_sponsor',
    name: 'Negotiate With Sponsor',
    shortLabel: 'Sponsor Pitch',
    category: 'budget',
    summary: 'Pitch stage branding packages & VIP hospitality to local partners.',
    tradeoffNote: 'High ₹ payout scaled by Sponsor Confidence; costs energy.',
    cooldownDays: 1,
    upfrontCost: 15000,
  },
  {
    id: 'cut_costs',
    name: 'Cut Non-Essential Costs',
    shortLabel: 'Trim Burn',
    category: 'budget',
    summary: 'Renegotiate decor, trim redundant rentals, lower daily burn.',
    tradeoffNote: 'Saves ₹25k now + cuts daily burn ₹6k/day; minor hype & morale dip.',
    cooldownDays: 2,
    upfrontCost: 0,
  },
  {
    id: 'recruit_volunteers',
    name: 'Recruit Campus Volunteers',
    shortLabel: 'Volunteers',
    category: 'energy',
    summary: 'Onboard 30 student marshals to absorb logistics load.',
    tradeoffNote: 'Boosts both Energy (+9%) and Readiness (+8%) cheaply (₹20k).',
    cooldownDays: 1,
    upfrontCost: 20000,
  },
  {
    id: 'influencer_collab',
    name: 'Influencer Collab',
    shortLabel: 'Creator Drop',
    category: 'hype',
    summary: 'Co-host backstage preview with top regional creators.',
    tradeoffNote: 'Highest hype (+14) & sponsor boost, steep ₹70k spend.',
    cooldownDays: 1,
    upfrontCost: 55000,
  },
  {
    id: 'insurance_claim',
    name: 'Buy Insurance / Claim',
    shortLabel: 'Shield / Claim',
    category: 'defense',
    summary:
      'File payout claim if covered after a crisis, or buy a 4-day event shield.',
    tradeoffNote: 'Mitigates crisis damage by 45% or unlocks ₹1.05L claim payout.',
    cooldownDays: 1,
    upfrontCost: 40000,
  },
  {
    id: 'hold_cash',
    name: 'Hold & Tighten Ops',
    shortLabel: 'Hold & Focus',
    category: 'defense',
    summary: 'Zero discretionary spend; quiet internal execution on permits & run-sheet.',
    tradeoffNote: 'Protects ₹ runway, steady readiness (+5) & light energy recovery (+3).',
    cooldownDays: 0,
    upfrontCost: 0,
  },
];

export const ACTION_MAP: Record<ActionId, ActionDefinition> = ACTIONS.reduce(
  (acc, a) => {
    acc[a.id] = a;
    return acc;
  },
  {} as Record<ActionId, ActionDefinition>
);

export function getActionDisplay(
  actionId: ActionId,
  scenario: ScenarioMode
): { name: string; shortLabel: string; summary: string } {
  const def = ACTION_MAP[actionId];
  if (scenario === 'startup') {
    return STARTUP_ACTION_COPY[actionId];
  }
  return {
    name: def.name,
    shortLabel: def.shortLabel,
    summary: def.summary,
  };
}

export function getLegalActions(state: GameState): ActionId[] {
  return ACTIONS.filter((a) => {
    if ((state.actionCooldowns[a.id] ?? 0) > 0) return false;
    // Allow insurance claim without upfront cost if a claim is ready
    if (a.id === 'insurance_claim' && state.insuranceClaimReady) return true;
    // Don't allow spending beyond current cash (except zero-cost actions)
    if (a.upfrontCost > 0 && state.budget <= a.upfrontCost) return false;
    return true;
  }).map((a) => a.id);
}

export interface ActionResolution {
  delta: MetricDelta;
  burnRateDelta: number;
  newInsuranceTurns?: number;
  consumeClaim?: boolean;
  note: string;
  counterplayNote?: string;
}

export function resolveActionEffects(
  state: GameState,
  actionId: ActionId,
  activeCrisisId?: CrisisId
): ActionResolution {
  const base = resolveBaseActionEffects(state, actionId);
  const counterplay = getCounterplayBonus(activeCrisisId, actionId);
  if (!counterplay.label) return base;

  return {
    ...base,
    delta: {
      budget: base.delta.budget + counterplay.delta.budget,
      hype: base.delta.hype + counterplay.delta.hype,
      energy: base.delta.energy + counterplay.delta.energy,
      readiness: base.delta.readiness + counterplay.delta.readiness,
      ticketSales: base.delta.ticketSales + counterplay.delta.ticketSales,
      sponsorConfidence:
        base.delta.sponsorConfidence + counterplay.delta.sponsorConfidence,
    },
    counterplayNote: counterplay.label,
  };
}

function resolveBaseActionEffects(
  state: GameState,
  actionId: ActionId
): ActionResolution {
  // Fatigue penalty: when energy < 28, hype/ops execution efficiency dips
  const fatiguePenalty = state.energy < 28 ? 0.78 : 1.0;

  switch (actionId) {
    case 'social_campaign': {
      const hypeGain = Math.round(14 * fatiguePenalty);
      return {
        delta: {
          budget: -35000,
          hype: hypeGain,
          energy: -5,
          readiness: 1,
          ticketSales: 9,
          sponsorConfidence: 3,
        },
        burnRateDelta: 0,
        note: `Launched campus blitz (+${hypeGain} Hype, +9 Ticket momentum).`,
      };
    }

    case 'flash_ticket_sale': {
      const cashIn = Math.round(58000 + state.hype * 500);
      return {
        delta: {
          budget: cashIn,
          hype: -2,
          energy: -4,
          readiness: 0,
          ticketSales: 11,
          sponsorConfidence: -3,
        },
        burnRateDelta: 0,
        note: `Flash drop cleared ₹${cashIn.toLocaleString('en-IN')} in liquid ticket revenue.`,
      };
    }

    case 'emergency_vendor': {
      return {
        delta: {
          budget: -85000,
          hype: 2,
          energy: 4,
          readiness: 15,
          ticketSales: 0,
          sponsorConfidence: 3,
        },
        burnRateDelta: 0,
        note: 'Standby AV & rigging crew stabilized stage readiness (+15).',
      };
    }

    case 'team_rest_day': {
      return {
        delta: {
          budget: 0,
          hype: -1,
          energy: 18,
          readiness: -2,
          ticketSales: 0,
          sponsorConfidence: 0,
        },
        burnRateDelta: 0,
        note: 'Full crew recovery day (+18% Energy) prevented burnout spiral.',
      };
    }

    case 'negotiate_sponsor': {
      const payout =
        state.sponsorConfidence >= 55
          ? 125000
          : state.sponsorConfidence >= 35
            ? 90000
            : 60000;
      const netCash = payout - 12000;
      return {
        delta: {
          budget: netCash,
          hype: 2,
          energy: -5,
          readiness: 1,
          ticketSales: 1,
          sponsorConfidence: 12,
        },
        burnRateDelta: 0,
        note: `Closed co-sponsor tranche (+₹${netCash.toLocaleString('en-IN')} net, +12 Sponsor Confidence).`,
      };
    }

    case 'cut_costs': {
      return {
        delta: {
          budget: 28000,
          hype: -4,
          energy: -4,
          readiness: -1,
          ticketSales: -2,
          sponsorConfidence: -2,
        },
        burnRateDelta: -6000,
        note: 'Trimmed non-core rentals (+₹28k rebate, -₹6k/day burn rate).',
      };
    }

    case 'recruit_volunteers': {
      return {
        delta: {
          budget: -20000,
          hype: 0,
          energy: 9,
          readiness: 9,
          ticketSales: 1,
          sponsorConfidence: 1,
        },
        burnRateDelta: 0,
        note: '30 student marshals absorbed ops load (+9% Energy, +9 Readiness).',
      };
    }

    case 'influencer_collab': {
      const hypeGain = Math.round(18 * fatiguePenalty);
      return {
        delta: {
          budget: -55000,
          hype: hypeGain,
          energy: -4,
          readiness: 1,
          ticketSales: 12,
          sponsorConfidence: 6,
        },
        burnRateDelta: 0,
        note: `Creator drop drove organic buzz (+${hypeGain} Hype, +6 Sponsor Confidence).`,
      };
    }

    case 'insurance_claim': {
      if (state.insuranceClaimReady) {
        return {
          delta: {
            budget: 105000,
            hype: 1,
            energy: 2,
            readiness: 4,
            ticketSales: 0,
            sponsorConfidence: 4,
          },
          burnRateDelta: 0,
          consumeClaim: true,
          note: 'Settled contingency insurance claim (+₹1,05,000 payout).',
        };
      }
      return {
        delta: {
          budget: -40000,
          hype: 0,
          energy: 1,
          readiness: 4,
          ticketSales: 0,
          sponsorConfidence: 5,
        },
        burnRateDelta: 0,
        newInsuranceTurns: 4,
        note: 'Activated 4-day event risk shield (45% crisis cost reduction).',
      };
    }

    case 'hold_cash': {
      return {
        delta: {
          budget: 0,
          hype: -1,
          energy: 4,
          readiness: 5,
          ticketSales: 0,
          sponsorConfidence: 1,
        },
        burnRateDelta: 0,
        note: 'Held cash reserves while crew closed internal run-sheet tasks.',
      };
    }
  }
}
