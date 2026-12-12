import { CrisisDefinition, CrisisId, CrisisInstance, CrisisSeverity, GameState } from './types';
import { SeededRNG } from './rng';
import { STARTUP_CRISIS_COPY } from './scenarios';

export const CRISES: CrisisDefinition[] = [
  {
    id: 'title_sponsor_pullout',
    title: 'Title Sponsor Backs Out',
    description:
      'Lead corporate partner cites budget freeze and pulls funding mid-campaign.',
    category: 'financial',
    baseImpact: {
      budget: -105000,
      hype: -4,
      energy: -3,
      readiness: -3,
      ticketSales: -3,
      sponsorConfidence: -14,
    },
    cooldownDays: 4,
  },
  {
    id: 'stage_equipment_failure',
    title: 'Main Stage Equipment Failure',
    description:
      'Line-array amps and DMX controller blew during rigging test; rush replacement required.',
    category: 'operations',
    baseImpact: {
      budget: -65000,
      hype: -3,
      energy: -4,
      readiness: -11,
      ticketSales: 0,
      sponsorConfidence: -3,
    },
    cooldownDays: 3,
    minDayFromEnd: 13,
  },
  {
    id: 'sudden_rain',
    title: 'Sudden Monsoon Squall',
    description:
      'Unexpected downpour floods ground cabling; weatherproof trussing & tarps needed fast.',
    category: 'operations',
    baseImpact: {
      budget: -45000,
      hype: -6,
      energy: -4,
      readiness: -7,
      ticketSales: -4,
      sponsorConfidence: -2,
    },
    cooldownDays: 3,
  },
  {
    id: 'ticket_sales_stall',
    title: 'Ticket Sales Stall',
    description:
      'Mid-week conversion plateau hits early-bird passes across campus ambassadors.',
    category: 'financial',
    baseImpact: {
      budget: -20000,
      hype: -7,
      energy: -2,
      readiness: 0,
      ticketSales: -8,
      sponsorConfidence: -4,
    },
    cooldownDays: 2,
  },
  {
    id: 'key_lead_quits',
    title: 'Key Operations Lead Quits',
    description:
      'Logistics coordinator steps down citing exam clash; core team absorbs the shift.',
    category: 'team',
    baseImpact: {
      budget: -10000,
      hype: -2,
      energy: -13,
      readiness: -6,
      ticketSales: 0,
      sponsorConfidence: -2,
    },
    cooldownDays: 4,
  },
  {
    id: 'negative_viral_post',
    title: 'Negative Viral Thread',
    description:
      'Out-of-context clip about queue delays trends on campus socials; PR firestorm.',
    category: 'pr',
    baseImpact: {
      budget: -15000,
      hype: -11,
      energy: -3,
      readiness: 0,
      ticketSales: -6,
      sponsorConfidence: -7,
    },
    cooldownDays: 3,
  },
  {
    id: 'vendor_price_hike',
    title: 'Vendor Cartel Price Hike',
    description:
      'Audio, barricade, and power-gen vendors raise rates ahead of peak festival weekend.',
    category: 'financial',
    baseImpact: {
      budget: -55000,
      hype: 0,
      energy: -2,
      readiness: -2,
      ticketSales: 0,
      sponsorConfidence: 0,
    },
    burnRateDelta: 3500,
    cooldownDays: 4,
  },
  {
    id: 'permit_delay',
    title: 'Municipal Permit Delay',
    description:
      'Fire & sound NOC stalled at desk review; deadline window tightens sharply.',
    category: 'operations',
    baseImpact: {
      budget: -20000,
      hype: -2,
      energy: -5,
      readiness: -11,
      ticketSales: 0,
      sponsorConfidence: -3,
    },
    cooldownDays: 3,
  },
  {
    id: 'headliner_cancels',
    title: 'Headliner Threatens Cancel',
    description:
      'Artist management demands upgraded backline & hospitality or walks before Day 0.',
    category: 'pr',
    baseImpact: {
      budget: -50000,
      hype: -10,
      energy: -4,
      readiness: -3,
      ticketSales: -6,
      sponsorConfidence: -9,
    },
    cooldownDays: 5,
    minDayFromEnd: 11,
  },
  {
    id: 'reel_goes_viral',
    title: 'Teaser Reel Goes Viral',
    description:
      'Behind-the-scenes stage reveal explodes organically across college feeds!',
    isPositive: true,
    category: 'opportunity',
    baseImpact: {
      budget: 55000,
      hype: 14,
      energy: 5,
      readiness: 3,
      ticketSales: 12,
      sponsorConfidence: 9,
    },
    cooldownDays: 4,
  },
];

const SEVERITY_MULTIPLIER: Record<CrisisSeverity, number> = {
  minor: 0.72,
  major: 1.0,
  critical: 1.32,
  opportunity: 1.0,
};

export function rollCrisis(
  state: GameState,
  rng: SeededRNG,
  forcedCrisisId?: CrisisId
): CrisisInstance {
  const isChaos = state.difficulty === 'chaos';
  const isEndgame = state.daysLeft <= (isChaos ? 6 : 5);
  const forcedDef = forcedCrisisId
    ? CRISES.find((c) => c.id === forcedCrisisId)
    : undefined;

  let chosen: CrisisDefinition;
  if (forcedDef) {
    chosen = forcedDef;
  } else {
    const eligible = CRISES.filter((c) => {
      const lastTurn = state.recentCrises[c.id];
      if (lastTurn !== undefined && state.turn - lastTurn < c.cooldownDays) {
        return false;
      }
      if (c.minDayFromEnd !== undefined && state.daysLeft > c.minDayFromEnd) {
        return false;
      }
      return true;
    });

    const pool = eligible.length > 0 ? eligible : CRISES;

    // Weight crises lightly by state vulnerability so it feels responsive, not arbitrary
    const weights = pool.map((c) => {
      if (c.isPositive) {
        return state.hype >= 55 ? 1.4 : 0.85;
      }
      if (c.id === 'ticket_sales_stall' && state.hype < 45) return 1.5;
      if (c.id === 'permit_delay' && state.readiness < 50) return 1.4;
      if (c.id === 'key_lead_quits' && state.energy < 45) return 1.35;
      return 1.0;
    });

    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let r = rng.next() * totalWeight;
    chosen = pool[0];
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        chosen = pool[i];
        break;
      }
    }
  }

  let severity: CrisisSeverity = 'major';
  if (chosen.isPositive) {
    severity = 'opportunity';
  } else {
    const roll = rng.next();
    if (isChaos) {
      severity = roll < 0.15 ? 'minor' : roll < 0.55 ? 'major' : 'critical';
    } else if (isEndgame) {
      severity = roll < 0.2 ? 'minor' : roll < 0.7 ? 'major' : 'critical';
    } else {
      severity = roll < 0.45 ? 'minor' : roll < 0.85 ? 'major' : 'critical';
    }
  }

  const chaosMult = !chosen.isPositive && isChaos ? 1.18 : 1.0;
  const endgameMult = !chosen.isPositive && isEndgame ? 1.18 : 1.0;
  const sevMult = SEVERITY_MULTIPLIER[severity] * endgameMult * chaosMult;
  const insuredMitigationApplied =
    !chosen.isPositive && state.insuranceTurns > 0;
  const shieldBudgetMult = insuredMitigationApplied ? 0.55 : 1.0;
  const shieldOpsMult = insuredMitigationApplied ? 0.7 : 1.0;

  const scale = (val: number, mult: number) => Math.round(val * mult);

  const appliedImpact = chosen.isPositive
    ? {
        budget: scale(chosen.baseImpact.budget, rng.range(0.9, 1.25)),
        hype: scale(chosen.baseImpact.hype, rng.range(0.85, 1.2)),
        energy: chosen.baseImpact.energy,
        readiness: chosen.baseImpact.readiness,
        ticketSales: chosen.baseImpact.ticketSales,
        sponsorConfidence: chosen.baseImpact.sponsorConfidence,
      }
    : {
        budget: scale(chosen.baseImpact.budget, sevMult * shieldBudgetMult),
        hype: scale(chosen.baseImpact.hype, sevMult),
        energy: scale(chosen.baseImpact.energy, sevMult),
        readiness: scale(chosen.baseImpact.readiness, sevMult * shieldOpsMult),
        ticketSales: scale(chosen.baseImpact.ticketSales, sevMult),
        sponsorConfidence: scale(chosen.baseImpact.sponsorConfidence, sevMult),
      };

  const burnRateDelta = chosen.burnRateDelta
    ? Math.round(chosen.burnRateDelta * (severity === 'critical' ? 1.3 : 1.0))
    : 0;

  const copy =
    state.scenario === 'startup'
      ? STARTUP_CRISIS_COPY[chosen.id]
      : { title: chosen.title, description: chosen.description };

  return {
    id: chosen.id,
    title: copy.title,
    description: copy.description,
    severity,
    category: chosen.category,
    isPositive: Boolean(chosen.isPositive),
    appliedImpact,
    burnRateDelta,
    insuredMitigationApplied,
  };
}
