import { ActionId, CrisisId, MetricDelta, ScenarioMode } from './types';

export interface ScenarioLabels {
  title: string;
  subtitle: string;
  eventLabel: string;
  budgetLabel: string;
  hypeLabel: string;
  energyLabel: string;
  readinessLabel: string;
  tractionLabel: string;
  partnerLabel: string;
  advisorRoles: {
    finance: string;
    growth: string;
    wellbeing: string;
  };
}

export const SCENARIO_LABELS: Record<ScenarioMode, ScenarioLabels> = {
  fest: {
    title: 'College Fest',
    subtitle: '15-Day Campus Festival Countdown',
    eventLabel: 'Fest Gates Opened Successfully!',
    budgetLabel: 'Budget Runway',
    hypeLabel: 'Crowd Hype',
    energyLabel: 'Team Energy',
    readinessLabel: 'Deadlines & Readiness',
    tractionLabel: 'Ticket Momentum',
    partnerLabel: 'Sponsor Confidence',
    advisorRoles: {
      finance: 'Treasurer',
      growth: 'Hype Manager',
      wellbeing: 'Team Wellbeing Lead',
    },
  },
  startup: {
    title: 'Seed Startup',
    subtitle: '15-Day Public Launch Countdown',
    eventLabel: 'Product Launch Shipped Cleanly!',
    budgetLabel: 'Cash Runway',
    hypeLabel: 'Market Buzz',
    energyLabel: 'Team Stamina',
    readinessLabel: 'Launch Readiness',
    tractionLabel: 'Waitlist Velocity',
    partnerLabel: 'Investor Trust',
    advisorRoles: {
      finance: 'Fractional CFO',
      growth: 'Growth Lead',
      wellbeing: 'Engineering Ops Lead',
    },
  },
};

export const STARTUP_CRISIS_COPY: Record<
  CrisisId,
  { title: string; description: string }
> = {
  title_sponsor_pullout: {
    title: 'Lead Angel Pulls Term Sheet',
    description:
      'Bridge investor pauses commitment amid macro uncertainty; cash cushion shrinks.',
  },
  stage_equipment_failure: {
    title: 'Production DB Outage',
    description:
      'Primary cluster failover tripped during load test; urgent infra recovery needed.',
  },
  sudden_rain: {
    title: 'Payment Gateway Downtime',
    description:
      'Checkout webhook outage stalls pre-orders; emergency fallback integration required.',
  },
  ticket_sales_stall: {
    title: 'Waitlist Signups Plateau',
    description:
      'Mid-sprint acquisition funnel stalls; organic referrals dip sharply.',
  },
  key_lead_quits: {
    title: 'Founding Engineer Resigns',
    description:
      'Backend lead exits before launch freeze; remaining team absorbs pager load.',
  },
  negative_viral_post: {
    title: 'Viral Bug Critique Thread',
    description:
      'Skeptical teardown post gains traction on X/HN; brand sentiment takes a hit.',
  },
  vendor_price_hike: {
    title: 'Cloud & API Bill Spike',
    description:
      'Unoptimized inference retries and egress fees push daily infrastructure burn up.',
  },
  permit_delay: {
    title: 'App Store & SOC2 Review Hold',
    description:
      'Compliance checklist flagged missing disclosures; release deadline tightens.',
  },
  headliner_cancels: {
    title: 'Enterprise Design Partner Pauses',
    description:
      'Anchor beta customer threatens to delay case study unless SLA upgrades land.',
  },
  reel_goes_viral: {
    title: 'Demo Video Hits Front Page',
    description:
      'Founder walkthrough clip surges organically—waitlist & inbound investor interest jump!',
  },
};

export const STARTUP_ACTION_COPY: Record<
  ActionId,
  { name: string; shortLabel: string; summary: string }
> = {
  social_campaign: {
    name: 'Ship Launch Thread & Video',
    shortLabel: 'Launch Blitz',
    summary: 'Targeted founder demos, community posts, and waitlist drops.',
  },
  flash_ticket_sale: {
    name: 'Annual Lifetime-Deal Drop',
    shortLabel: 'LTD Drop',
    summary: '48-hour discounted annual plan to inject immediate cashflow.',
  },
  emergency_vendor: {
    name: 'Hire Fractional SRE Crew',
    shortLabel: 'SRE Hotfix',
    summary: 'Bring in specialist DevOps contractors to clear launch blockers.',
  },
  team_rest_day: {
    name: 'No-Meeting Recovery Day',
    shortLabel: 'Crew Reset',
    summary: 'Mandatory recharge day to halt engineer burnout.',
  },
  negotiate_sponsor: {
    name: 'Close Bridge / Partner Tranche',
    shortLabel: 'Bridge Pitch',
    summary: 'Pitch strategic B2B/angel tranche scaled by Investor Trust.',
  },
  cut_costs: {
    name: 'Prune Cloud & SaaS Burn',
    shortLabel: 'Trim Burn',
    summary: 'Downsize idle clusters and trim daily infrastructure burn.',
  },
  recruit_volunteers: {
    name: 'Onboard Beta Ambassadors',
    shortLabel: 'Ambassadors',
    summary: 'Activate community power-users for QA & support triage.',
  },
  influencer_collab: {
    name: 'Creator / Newsletter Collab',
    shortLabel: 'Creator Drop',
    summary: 'Co-launch interactive demo with top tech creators.',
  },
  insurance_claim: {
    name: 'SLA Reserve / Credit Claim',
    shortLabel: 'Shield / Claim',
    summary: 'Claim cloud credits after outages or activate 4-day incident buffer.',
  },
  hold_cash: {
    name: 'Heads-Down Bug Bash',
    shortLabel: 'Hold & Ship',
    summary: 'Zero discretionary spend; quiet internal execution on launch checklist.',
  },
};

export interface CounterplayBonus {
  actions: ActionId[];
  bonusDelta: Partial<MetricDelta>;
  label: string;
}

/**
 * Rewards domain-smart responses that directly counter the active crisis.
 */
export const COUNTERPLAY_MAP: Record<CrisisId, CounterplayBonus> = {
  title_sponsor_pullout: {
    actions: ['negotiate_sponsor', 'flash_ticket_sale'],
    bonusDelta: { budget: 35000, sponsorConfidence: 6, hype: 2 },
    label: 'Gap-Filler Deal (+₹35k, +6 Partner Trust)',
  },
  stage_equipment_failure: {
    actions: ['emergency_vendor'],
    bonusDelta: { readiness: 8, energy: 4, budget: 20000 },
    label: 'Direct Rigging Counter (+8 Readiness, +₹20k saved)',
  },
  sudden_rain: {
    actions: ['emergency_vendor', 'insurance_claim'],
    bonusDelta: { readiness: 6, hype: 5, budget: 20000 },
    label: 'Weatherproof Contingency (+6 Readiness, +5 Hype)',
  },
  ticket_sales_stall: {
    actions: ['flash_ticket_sale', 'social_campaign'],
    bonusDelta: { ticketSales: 5, hype: 4, budget: 18000 },
    label: 'Conversion Rebound (+5 Traction, +4 Hype)',
  },
  key_lead_quits: {
    actions: ['recruit_volunteers', 'team_rest_day'],
    bonusDelta: { energy: 7, readiness: 5 },
    label: 'Shift Absorption (+7% Energy, +5 Readiness)',
  },
  negative_viral_post: {
    actions: ['influencer_collab', 'social_campaign'],
    bonusDelta: { hype: 7, sponsorConfidence: 4 },
    label: 'Narrative Flip (+7 Hype, +4 Trust)',
  },
  vendor_price_hike: {
    actions: ['cut_costs', 'negotiate_sponsor'],
    bonusDelta: { budget: 28000, energy: 2 },
    label: 'Rate Renegotiation (+₹28k rebate)',
  },
  permit_delay: {
    actions: ['hold_cash', 'emergency_vendor'],
    bonusDelta: { readiness: 7, energy: 3 },
    label: 'Fast-Track Compliance (+7 Readiness)',
  },
  headliner_cancels: {
    actions: ['influencer_collab', 'negotiate_sponsor'],
    bonusDelta: { hype: 6, sponsorConfidence: 6 },
    label: 'Co-Headliner Save (+6 Hype, +6 Trust)',
  },
  reel_goes_viral: {
    actions: ['influencer_collab', 'social_campaign', 'flash_ticket_sale'],
    bonusDelta: { hype: 5, ticketSales: 5, budget: 25000 },
    label: 'Viral Amplifier (+5 Hype, +₹25k boost)',
  },
};

export function getCounterplayBonus(
  crisisId: CrisisId | undefined,
  actionId: ActionId
): { delta: MetricDelta; label?: string } {
  const zero: MetricDelta = {
    budget: 0,
    hype: 0,
    energy: 0,
    readiness: 0,
    ticketSales: 0,
    sponsorConfidence: 0,
  };
  if (!crisisId) return { delta: zero };
  const rule = COUNTERPLAY_MAP[crisisId];
  if (!rule || !rule.actions.includes(actionId)) return { delta: zero };

  return {
    delta: {
      budget: rule.bonusDelta.budget ?? 0,
      hype: rule.bonusDelta.hype ?? 0,
      energy: rule.bonusDelta.energy ?? 0,
      readiness: rule.bonusDelta.readiness ?? 0,
      ticketSales: rule.bonusDelta.ticketSales ?? 0,
      sponsorConfidence: rule.bonusDelta.sponsorConfidence ?? 0,
    },
    label: rule.label,
  };
}
