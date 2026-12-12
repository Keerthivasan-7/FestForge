# FestForge Development & Brainstorming Log

## Session 1 — Problem Deconstruction & v1 Build
- **Insight 1 (The "Deadlines" Trap):** Treating Deadlines purely as a countdown (`15 → 0`) wastes strategic depth. Modeling Deadlines as a **Readiness Curve** (`28% → 72%`) with crunch fatigue penalties when trailing forces early operational investment.
- **Insight 2 (Economy Calibration Discovery):**
  - *Attempt 1:* `₹36k/day` burn + unbuffered crisis costs caused `0%` survival for Random/Greedy/Rule and `46%` for Hybrid.
  - *Attempt 2:* Lowering base burn to `₹28k/day` and scaling ticket revenue (`ticketSales × ₹560/day`) created a realistic cashflow flywheel: Random (`32%`), Greedy (`0%` survival — burned out at `97.7` Hype!), Rule-Based (`100%` survival, `56.6` score), Hybrid (`100%` survival, `63.0` score, `46` guardrail saves across 50 seeds).

## Session 2 — Critical Quality Audit & Skill Integration
- **Skills Installed via `skills.sh`:**
  - `warpdotdev/common-skills@write-product-spec` (problem definition & product spec)
  - `obra/superpowers@brainstorming` (structured ideation & trade-off exploration)
  - `addyosmani/agent-skills@planning-and-task-breakdown` (task sequencing)
  - `othmanadi/planning-with-files@planning-with-files` (persistent file-based planning)
  - `samber/dev-event-organizer-skills@hackathon-judging` (hackathon judge rubric)
  - `neolabhq/context-engineering-kit@judge-with-debate` (multi-perspective judging)
- **Key Judge Findings Driving v2:**
  1. The challenge explicitly asks for *"Startup / Fest Budget AI"* — adding a full **Startup Launch** mode beside **College Fest** fulfills the prompt completely.
  2. In Standard mode, Rule-Based achieved 100% survival, making it harder to visually prove why Lookahead + Guardrails are indispensable. Adding **Chaos Crunch** difficulty + **Crisis-Action Counterplay Synergies** will separate strategic lookahead AI from static heuristics cleanly.
  3. Fixing modal focus/Escape handling, chart clipping above ₹10L, and surfacing the full 10-action Tactical Deck will bring the UI to production craft.

## Session 2 Execution Summary (v2 Improvements Shipped)
- Added dual scenario support (`fest` vs `startup`) and difficulty modes (`standard` vs `chaos`) in `src/engine/scenarios.ts` and `src/engine/engine.ts`.
- Added explicit **Crisis-Action Counterplay Matrix** (`COUNTERPLAY_MAP`) wired into both live action resolution and 3-day lookahead rollouts.
- Upgraded UI accessibility (`role="dialog"`, `Escape` key closing, `tablist`/`tab`/`aria-selected`, `prefers-reduced-motion`, `aria-live="polite"`, explicit status pills, `focus-visible` outlines).
- Added **10-Action Tactical Deck** (`ActionDeck.tsx`), dual-axis unclipped `MetricsChart.tsx`, WebAudio sound cues (`src/utils/sound.ts`), and keyboard shortcuts (`Space` / `ArrowRight`).
