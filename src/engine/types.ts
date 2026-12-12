export type ScenarioMode = 'fest' | 'startup';
export type DifficultyMode = 'standard' | 'chaos';
export type CrisisSeverity = 'minor' | 'major' | 'critical' | 'opportunity';
export type AgentPolicyMode = 'hybrid' | 'rule' | 'greedy';

export type CrisisId =
  | 'title_sponsor_pullout'
  | 'stage_equipment_failure'
  | 'sudden_rain'
  | 'ticket_sales_stall'
  | 'key_lead_quits'
  | 'negative_viral_post'
  | 'vendor_price_hike'
  | 'permit_delay'
  | 'headliner_cancels'
  | 'reel_goes_viral';

export type ActionId =
  | 'social_campaign'
  | 'flash_ticket_sale'
  | 'emergency_vendor'
  | 'team_rest_day'
  | 'negotiate_sponsor'
  | 'cut_costs'
  | 'recruit_volunteers'
  | 'influencer_collab'
  | 'insurance_claim'
  | 'hold_cash';

export interface MetricDelta {
  budget: number;
  hype: number;
  energy: number;
  readiness: number;
  ticketSales: number;
  sponsorConfidence: number;
}

export interface CrisisDefinition {
  id: CrisisId;
  title: string;
  description: string;
  isPositive?: boolean;
  category: 'financial' | 'operations' | 'pr' | 'team' | 'opportunity';
  baseImpact: MetricDelta;
  burnRateDelta?: number;
  cooldownDays: number;
  minDayFromEnd?: number;
}

export interface CrisisInstance {
  id: CrisisId;
  title: string;
  description: string;
  severity: CrisisSeverity;
  category: CrisisDefinition['category'];
  isPositive: boolean;
  appliedImpact: MetricDelta;
  burnRateDelta: number;
  insuredMitigationApplied: boolean;
}

export interface ActionDefinition {
  id: ActionId;
  name: string;
  shortLabel: string;
  category: 'hype' | 'budget' | 'energy' | 'ops' | 'defense';
  summary: string;
  tradeoffNote: string;
  cooldownDays: number;
  upfrontCost: number;
}

export interface AdvisorOpinion {
  role: string;
  recommendedAction: ActionId;
  stance: string;
  urgency: 'low' | 'medium' | 'high' | 'critical';
}

export interface LookaheadScore {
  actionId: ActionId;
  survivalRate: number; // 0..1
  expectedFinalScore: number;
  avgMinBudget: number;
  avgMinEnergy: number;
  expectedHype: number;
  isFatalRisk: boolean;
}

export interface AgentDecision {
  actionId: ActionId;
  reasoning: string;
  riskLevel: 'low' | 'medium' | 'high';
  memoryNote: string;
  source: 'llm' | 'hybrid-lookahead' | 'rule-fallback';
  advisors: AdvisorOpinion[];
  lookahead: LookaheadScore[];
  guardrailBlocked: ActionId[];
  guardrailReason?: string;
  promptSnapshot?: string;
}

export interface TurnLog {
  turnNumber: number; // 1..15
  dayBefore: number; // 15..1
  dayAfter: number; // 14..0
  passiveDelta: MetricDelta;
  passiveRevenue: number;
  crisis: CrisisInstance;
  decision: AgentDecision;
  actionDelta: MetricDelta;
  actionNote: string;
  counterplayNote?: string;
  stateAfter: {
    budget: number;
    hype: number;
    energy: number;
    readiness: number;
    ticketSales: number;
    sponsorConfidence: number;
    burnRate: number;
    insuranceTurns: number;
  };
  milestoneAlert?: string;
  aftershockNote?: string;
  milestoneGateNote?: string;
}

export interface GameState {
  seed: number;
  scenario: ScenarioMode;
  difficulty: DifficultyMode;
  turn: number; // 0..15
  daysLeft: number; // 15..0
  budget: number; // INR
  hype: number; // 0..100
  energy: number; // 0..100
  readiness: number; // 0..100 (Deadlines proxy)
  ticketSales: number; // 0..100
  sponsorConfidence: number; // 0..100
  burnRate: number; // INR/day passive burn
  insuranceTurns: number; // active shield turns remaining
  insuranceClaimReady: boolean; // true if hit by major/critical crisis while insured
  recentCrises: Record<string, number>; // crisisId -> last turn triggered
  actionCooldowns: Record<string, number>; // actionId -> turns remaining
  memoryNotes: string[];
  alive: boolean;
  finished: boolean;
  gameOverReason?: 'bankruptcy' | 'burnout';
  pendingAftershock?: { crisisId: CrisisId; title: string } | null;
  clearedMilestones: number[];
  history: TurnLog[];
}

export interface FinaleEvaluation {
  finalScore: number; // 0..100
  grade: 'S' | 'A' | 'B' | 'C' | 'F';
  breakdown: {
    hypeComponent: number; // 40%
    energyComponent: number; // 30%
    budgetComponent: number; // 20%
    readinessComponent: number; // 10%
  };
  wentRight: string[];
  wentWrong: string[];
}
