# AGENTS.md — FestForge Multi-Agent Coordination Guide

Welcome, agent. Read this file and `plan/task_plan.md` + `plan/progress.md` before modifying code.

## 1. Repository Map & Module Ownership
- **`src/engine/`** (*Simulation Kernel — Pure TypeScript, Zero React imports*)
  - `types.ts` — Shared state, crisis, action, advisor, and turn log schemas
  - `rng.ts` — Deterministic `SeededRNG` (Mulberry32)
  - `scenarios.ts` — `fest` vs `startup` copy, `COUNTERPLAY_MAP`, milestone gates
  - `crises.ts` — 10 crises with severity rolls & endgame/chaos scaling
  - `actions.ts` — 10 strategic actions + counterplay resolution
  - `engine.ts` — `createInitialState`, `prepareDayPhase`, `resolveDayWithDecision`, `evaluateFinale`
- **`src/agents/`** (*Autonomous Decision Policies & Benchmarks*)
  - `advisors.ts` — 3 War-Room advisors
  - `lookahead.ts` — 3-day Monte Carlo world-model lookahead
  - `guardrail.ts` — Fatal-action safety interceptor
  - `policies.ts` — `random`, `greedy`, `rule` baselines
  - `eventLead.ts` — Hybrid War-Room synthesizer + optional Gemini/Claude JSON caller
  - `benchmark.ts` — Multi-seed benchmark runner across all policies
- **`src/components/`** (*Mission-Control Dashboard*)
  - `TopCueBar.tsx`, `MetricsStrip.tsx`, `WarRoomStage.tsx`, `ActionDeck.tsx`, `MetricsChart.tsx`, `ActivityTimeline.tsx`, `BenchmarkView.tsx`, `FinaleModal.tsx`, `SettingsModal.tsx`
- **`problem/`, `plan/`, `conversations/`** — Persistent specs, task boards, findings, and agent handoff logs.

## 2. Hard Invariants (Do Not Break)
1. **Engine Purity:** `src/engine/` must stay deterministic for any `(seed, scenario, difficulty, policy)` tuple and must never import React or DOM APIs.
2. **Terminal Conditions:** `budget <= 0` → `bankruptcy`; `energy <= 0` → `burnout`; `daysLeft === 0` → finale scoring (`40% Hype + 30% Energy + 20% Budget + 10% Readiness`).
3. **Accessibility:** All modals use `role="dialog"`, `aria-modal="true"`, and `Escape` close; status states pair color with text pills.
4. **Verification Gate:** Every wave must pass `npm test` and `npm run build` (`tsc --noEmit && vite build`).

## 3. Handoff Protocol for Agents
1. Read `plan/task_plan.md` and `plan/progress.md` to confirm your assigned Wave/Task ID and owned files.
2. Only edit files assigned to your role (no concurrent edits to shared files across parallel workers).
3. After completing your task, append a dated entry to `conversations/02-agent-handoff-log.md` and update `plan/progress.md` + `plan/task_plan.md`.
