# FestForge v1 Quality Audit (All Dimensions)

This audit scores the initial v1 implementation critically across 6 dimensions using `better-accessibility`, `better-layout`, `better-ui`, `better-writing`, and simulation-design criteria.

---

## 1. Engine & Simulation Mechanics — Score: 6.5 / 10
- **Defect E1 (Missing Startup Mode):** Challenge explicitly frames *Startup / Fest Budget AI*, yet only College Fest is implemented.
- **Defect E2 (No Crisis-Action Counterplay):** `emergency_vendor` gives identical output whether a `stage_equipment_failure` or `negative_viral_post` just occurred. There is no tactical bonus for matching the right fix to the crisis (`sudden_rain` -> `emergency_vendor` / `insurance_claim`, `negative_viral_post` -> `influencer_collab` / `social_campaign`, `title_sponsor_pullout` -> `negotiate_sponsor`).
- **Defect E3 (Too Easy in Standard / No Chaos Difficulty):** `Rule-Based` and `Hybrid` both hit `100%` survival in v1, hiding why 3-day lookahead is crucial under volatile compounding crises.
- **Defect E4 (Action Cooldown/Affordability Opacity):** Users cannot inspect the 10-action deck on the dashboard to see *why* certain options were ineligible or on cooldown.

## 2. AI Agent & Lookahead Intelligence — Score: 7.0 / 10
- **Defect A1 (Synthetic Guardrail Trigger):** `eventLead.ts` forced `proposedAction` to Hype Manager's fatal choice only when `state.energy < 24` so the guardrail would fire, rather than naturally modeling an **Unshielded / Reckless** proposal vs **Guardrail**, AND advisors didn't reference **crisis counterplay** opportunities.
- **Defect A2 (Lookahead Blind to Counterplay):** `lookahead.ts` didn't factor counterplay bonuses on Turn 0 or run a smarter late-game optimization curve—leading to an average score of `63.0` (Grade B) instead of `74–82` (Grade A/S) on survivable runs.
- **Defect A3 (Benchmark Missing Unshielded Policy & Chaos Toggle):** Judges want to see *LLM/Greedy without Guardrail* vs *Rule-Based* vs *Hybrid War-Room + Lookahead + Guardrail*, especially under `Chaos Crunch` difficulty.

## 3. Accessibility (`better-accessibility` / WCAG 2.2) — Score: 5.5 / 10
- **Defect X1 [HIGH — `FinaleModal.tsx`, `SettingsModal.tsx`]:** Custom modal overlays lack `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `Escape` key dismissal, and `overscroll-behavior: contain`.
- **Defect X2 [HIGH — `TopCueBar.tsx`]:** Navigation tabs (`Mission Control`, `100-Seed Benchmark`) do not use `role="tablist"`, `role="tab"`, and `aria-selected`.
- **Defect X3 [HIGH — `TopCueBar.tsx`, `SettingsModal.tsx`]:** Seed `<input>` and API key `<input>` use `outline-none` without a `focus-visible` ring (WCAG 2.4.7 / 2.4.11). Also Seed input lacks a `<label>`.
- **Defect X4 [MEDIUM — `App.tsx`, `index.css`]:** `.danger-pulse` animation does not honor `@media (prefers-reduced-motion: reduce)` (WCAG 2.3.3). No `aria-live="polite"` status announcer for turn progression.
- **Defect X5 [MEDIUM — `MetricsStrip.tsx`]:** Warning state relies heavily on red borders/text; needs explicit status badges (`CRITICAL`, `LOW`, `ON TRACK`) so status is never color-only (WCAG 1.4.1).

## 4. Layout & Data Visualization (`better-layout`) — Score: 6.5 / 10
- **Defect L1 [HIGH — `MetricsChart.tsx`]:** `YAxis domain={[0, 100]}` clips `Budget (₹10k)` whenever Budget exceeds `₹10,00,000` (which happens after viral reels + sponsor closes!). Needs dynamic upper domain or dedicated dual Y-axis (`%` left, `₹ Lakhs` right!).
- **Defect L2 [MEDIUM — `TopCueBar.tsx`]:** Control bar wraps awkwardly at tablet widths because Scenario/Difficulty, Seed, Speed, Play, Step, Reset, and Settings share one dense flex container. Grouping into logical clusters fixes visual rhythm.
- **Defect L3 [MEDIUM — `WarRoomStage.tsx`]:** Users cannot see the full 10-action Tactical Deck or which actions were blocked/on cooldown.

## 5. UI Polish & Copy (`better-ui`, `better-writing`) — Score: 6.8 / 10
- **Defect U1:** Inconsistent domain terminology (`Deadlines & Ops` vs `Ops (10%)` vs `Readiness`; `Start Auto-Run` vs `Resume`).
- **Defect U2:** Interactive buttons lack consistent `focus-visible:ring-2 focus-visible:ring-amber-400` and `:active` feedback across modals/timeline items.
- **Defect U3:** Missing optional subtle WebAudio tactical cues (muted by default or cleanly toggleable with 1 click) for crises, guardrail saves, and Day-0 finale.
