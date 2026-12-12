# FestForge v3 — Multi-Agent Task Plan

## Goal
Ship FestForge v3 with: (1) Escalating Crisis Aftershocks & Hard Milestone Gates, (2) Live Policy Switcher + Same-Seed Showdown + 5th Benchmark Baseline (`Hybrid Unshielded`), (3) Judge "Inject Crisis" Director Control, (4) Prompt/JSON Trace Inspector & Exportable Run Report, and (5) `React.lazy` code-splitting + full QA verification.

## Wave Ownership & Status

### Phase 1: Coordination Hub
**Status:** complete
- [x] Create `AGENTS.md`, `plan/task_plan.md`, `plan/findings.md`, `plan/progress.md`, `conversations/02-agent-handoff-log.md`.

### Phase 2: Wave 1 — Engine Architect (`src/engine/*`)
**Status:** complete
**Owned files:** `src/engine/types.ts`, `src/engine/scenarios.ts`, `src/engine/crises.ts`, `src/engine/engine.ts`, `src/engine/__tests__/engine.test.ts`
- [x] Add `AgentPolicyMode = 'hybrid' | 'rule' | 'greedy'` and `pendingAftershock` + `clearedMilestones` / `aftershockNote` / `milestoneGateNote` / `promptSnapshot` fields to `types.ts` / `GameState`.
- [x] Implement **Escalating Aftershocks**: if `sudden_rain`, `permit_delay`, or `stage_equipment_failure` is not countered (nor insured), apply an aftershock drag on the next turn (`-₹20k budget, -5% readiness, -3 hype, -2% energy`) and log `aftershockNote`.
- [x] Implement **Milestone Checkpoints** at Day 10 (`>= 42%`), Day 5 (`>= 58%`), and Day 2 (`>= 70%`) with `+₹35,000` sponsor bonus (`+4` sponsorConfidence) when cleared on time or `-₹25,000` rush penalty when missed.
- [x] Support `forcedCrisisId?: CrisisId` in `prepareDayPhase(state, rng, forcedCrisisId?)` for the Judge "Inject Crisis" control.
- [x] Add unit tests for aftershocks, milestone bonus/penalty, and `forcedCrisisId`.

### Phase 3: Wave 2 — AI Policy & Benchmark Engineer (`src/agents/*`)
**Status:** complete
**Owned files:** `src/agents/policies.ts`, `src/agents/lookahead.ts`, `src/agents/eventLead.ts`, `src/agents/benchmark.ts`, `src/agents/__tests__/agent.test.ts`
- [x] Support `policyMode` (`'hybrid' | 'rule' | 'greedy'`) in `eventLead.ts` and `benchmark.ts` so Mission Control can run `Hybrid`, `Rule-Based`, or `Greedy` live!
- [x] Add `hybrid_unshielded` (5th benchmark baseline: Hybrid War-Room without Lookahead/Guardrail safety intercept) to `benchmark.ts` to prove the Guardrail's quantitative lift, plus `runSameSeedShowdown`.
- [x] Store sanitized `promptSnapshot` on `AgentDecision` so UI can render the Prompt & JSON Trace Inspector.
- [x] Make Lookahead & Hybrid AI aware of escalating aftershocks and Day-10/5/2 milestone gates (Chaos Crunch 50-seed Hybrid survival `96%`).
- [x] Update `agent.test.ts` verifying 5-policy benchmark, `runSameSeedShowdown`, `promptSnapshot`, and policy switcher parity.

### Phase 4: Wave 3A — Dashboard Controls & WarRoom UI (`TopCueBar`, `WarRoomStage`, `FinaleModal`, `App`)
**Status:** complete
**Owned files:** `src/components/TopCueBar.tsx`, `src/components/WarRoomStage.tsx`, `src/components/FinaleModal.tsx`, `src/App.tsx`
- [x] Add **Active Policy Switcher** (`Hybrid`, `Rule`, `Greedy`) and **Director Inject Crisis** dropdown/control in `TopCueBar.tsx`.
- [x] Pin **D10 / D5 / D2 Milestone Markers** on the 15-day cue track.
- [x] Show **Aftershock** & **Milestone Gate** alerts + **Prompt & JSON Trace Drawer** in `WarRoomStage.tsx`.
- [x] Add **Same-Seed Showdown** comparison (comparing current run vs `Greedy` & `Rule-Based` on the exact same seed!) + **Export Run JSON / Markdown** in `FinaleModal.tsx`.
- [x] Lazy-load `BenchmarkView` with `React.lazy` + `Suspense` in `App.tsx`.

### Phase 5: Wave 3B — Benchmark UI & Export Utility (`BenchmarkView`, `exportReport`)
**Status:** complete
**Owned files:** `src/components/BenchmarkView.tsx`, `src/utils/exportReport.ts`
- [x] Create `src/utils/exportReport.ts` to format and download a run's 15-day Markdown/JSON autopsy report.
- [x] Update `BenchmarkView.tsx` to display all 5 policies (including `Unshielded Hybrid`) with clear Guardrail delta callout.

### Phase 6: Wave 4 — QA Verification & Handoff
**Status:** complete
- [x] Run `npm test` and `npm run build` (verify zero TypeScript errors, all tests passing, smaller initial JS chunk).
- [x] Verify `plan/progress.md` and `conversations/02-agent-handoff-log.md` are fully updated.

### Phase 7: Benchmark Credibility
**Status:** complete
**Owned files:** `src/agents/benchmark.ts`, `src/agents/benchmark.worker.ts`, `src/agents/__tests__/agent.test.ts`, `src/components/BenchmarkView.tsx`, `src/components/TopCueBar.tsx`, `README.md`, `problem/02-upgraded-problem-spec-v2.md`
- [x] Add Wilson survival intervals and deterministic paired-bootstrap score intervals over shared seed sets.
- [x] Move benchmark execution into a Vite Web Worker with progress, cancellation, and explicit error/retry feedback; add a 500-seed option.
- [x] Test interval edge cases and benchmark output across Fest/Startup × Standard/Chaos.
- [x] Update current benchmark labels and documentation; verify via full tests, build, and browser run.

## Next Step
All v3 phases and the benchmark credibility pass are verified and complete.
