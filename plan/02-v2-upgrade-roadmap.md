# FestForge v2 — Upgrade & Remediation Plan

## Phase 1: Engine & Multi-Domain Upgrade
1. **Scenario & Difficulty Configuration (`src/engine/scenarios.ts` + `types.ts`):**
   - Add `ScenarioMode = 'fest' | 'startup'` (`College Fest` vs `Early-Stage Startup`).
   - Add `DifficultyMode = 'standard' | 'chaos'` (`Standard` vs `Chaos Crunch` with `1.28×` crisis severity & tighter readiness targets).
   - Provide domain-authentic labels, 10 Startup crises (e.g. `Lead Investor Pulls Term Sheet`, `Production DB Outage`, `AWS Bill Spike`, `Key Engineer Quits`, `Viral Product Hunt Launch`), and 10 adapted action labels/descriptions while sharing one deterministic math kernel.
2. **Crisis-Action Counterplay Matrix (`src/engine/actions.ts`):**
   - Pass `activeCrisis?: CrisisInstance` into `resolveActionEffects`.
   - Award explicit **Counterplay Synergy** bonuses (`+5` to `+8` recovery or `+₹35k` rebate/mitigation) when the agent picks the domain-matched response (e.g., `Emergency Crew` / `Infra Hotfix` during `Equipment Failure` / `Production Outage`; `Sponsor Pitch` / `Bridge Round` after `Sponsor/Investor Pullout`; `Creator Drop` / `PR Blitz` after `Negative Viral Post`).

## Phase 2: AI Intelligence & Benchmark Upgrade
1. **Counterplay-Aware Advisors & Lookahead (`src/agents/advisors.ts`, `lookahead.ts`, `eventLead.ts`):**
   - Advisors explicitly cite counterplay matches for today's crisis.
   - Lookahead simulates Turn 0 *with* counterplay effects and projects endgame optimization cleanly so Hybrid consistently reaches **A/S tier (`72–84` avg score)** in Standard and maintains **85%+ survival** in Chaos Crunch while Rule-Based drops significantly.
   - Clean up guardrail logic: add an explicit **Advisor-Reckless / Unshielded** comparison in benchmarks and trigger real guardrail intercepts cleanly whenever an advisor or LLM proposes a fatal move.
2. **Upgraded Benchmark (`src/agents/benchmark.ts`):**
   - Support switching between `Standard` and `Chaos Crunch` (and `Fest` vs `Startup`) right inside the Benchmark tab!

## Phase 3: Accessibility, Visual & UX Fixes
1. **WCAG 2.2 Accessibility Pass:**
   - Proper `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `Escape` handler, and `overscroll-behavior: contain` on `FinaleModal` and `SettingsModal`.
   - `role="tablist"` / `role="tab"` / `aria-selected` on navigation tabs.
   - `focus-visible` ring token across all buttons/inputs; explicit `<label>` for Seed input; `@media (prefers-reduced-motion: reduce)` around `.danger-pulse`; `aria-live="polite"` region for turn updates; text status badges alongside danger colors.
2. **Dashboard Upgrades:**
   - **Dual-Axis `MetricsChart.tsx`:** Left Y-axis (`0–100%`) for Hype/Energy/Readiness, Right Y-axis (`₹ Lakhs`) for Budget so values > `₹10L` never clip!
   - **10-Action Tactical Deck (`ActionDeck.tsx`):** Compact visual grid under War Room showing all 10 actions, cooldown badges, cost tags, counterplay match indicator (`COUNTER`), advisor endorsements, guardrail blocks, and chosen highlight.
   - **Tactile WebAudio Sound Toggle (`src/utils/sound.ts`):** Lightweight zero-dependency WebAudio synth (muted toggle in top bar) for crisis alerts, guardrail saves, and finale chords.
   - **Keyboard Shortcuts:** `Space` (Play/Pause), `N` or `ArrowRight` (Step +1d), `R` (Reset) when no modal/input is focused.

## Phase 4: Verification
- Expand unit tests to verify both `fest` and `startup` scenarios, counterplay bonuses, `chaos` difficulty benchmark separation, and clean `tsc --noEmit && vite build`.
