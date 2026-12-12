# FestForge — Autonomous Event-Lead AI Simulator

A self-running mission-control simulation for a 15-day fest countdown (`Day 15 → Day 0`). An autonomous AI Event Lead evaluates daily crises, holds an internal War-Room debate across three specialized advisors, runs a 3-day Monte Carlo lookahead using the engine as a world model, and enforces a fatal-action guardrail—without any human intervention during the run.

## Architecture

- **`src/engine/`** — Deterministic, seed-reproducible 15-day turn-based engine:
  - **Core Metrics:** Budget (₹10,00,000 start), Crowd Hype (0–100), Team Energy (0–100%), and Deadlines/Ops Readiness (0–100%), plus coupled Ticket Sales, Sponsor Confidence, Burn Rate, and Contingency Insurance Shield.
  - **10 Distinct Crises** (`src/engine/crises.ts`) with `minor`, `major`, `critical`, and `opportunity` severity rolls plus a last-5-day endgame difficulty ramp.
  - **10 Strategic Actions** (`src/engine/actions.ts`) with real cost/benefit/fatigue trade-offs and cooldowns.
  - **Day 0 Finale Scoring:** `40% Hype + 30% Energy + 20% Budget Health + 10% Readiness` → Grades `S / A / B / C / F`.

- **`src/agents/`** — Autonomous War-Room & Lookahead AI:
  - **Internal War Room** (`advisors.ts`): Treasurer, Hype Manager, and Team Wellbeing Lead each propose an action with urgency and rationale.
  - **3-Day Lookahead World Model** (`lookahead.ts`): Clones post-crisis state and simulates each candidate action over 3 future days across seeded Monte Carlo rollouts.
  - **Safety Guardrail** (`guardrail.ts`): Intercepts actions that lead to immediate or simulated bankruptcy/burnout and reroutes to the safest high-score alternative.
  - **Event Lead + Optional Live LLM** (`eventLead.ts`): Runs locally out-of-the-box with zero API keys, or connects to Gemini / Claude with strict JSON validation and automatic fallback.
  - **Seeded Benchmark** (`benchmark.ts`): Compares Random, Greedy Hype-Chaser, Rule-Based, Unshielded Hybrid, and protected Hybrid policies on the same deterministic seeds (seed `i` = `37 × i + 11`). Runs 50–500 seeds in a Web Worker and reports 95% survival and score intervals. Intervals describe seed-sample uncertainty, not guarantees or proof of causation.

- **`src/components/`** — Mission Control Dashboard (React + TypeScript + Tailwind + Recharts).

## Running Locally

```bash
npm install
npm run dev
```

## Verification

```bash
npm test
npm run build
```

## v2 Features & Documentation Folders

- **Dual Domains:** Toggle between **College Fest** and **Seed Startup** in the top bar or Benchmark tab.
- **Difficulty Modes:** **Standard** vs **Chaos Crunch** (`1.26×` crisis severity & tighter milestone targets).
- **Crisis-Action Counterplay:** Matching the right operational response triggers explicit recovery synergies.
- **Keyboard Shortcuts:** `Space` (Play/Pause), `ArrowRight` (Step +1d), `Escape` (Close modals).
- **Project Docs:**
  - `problem/` — Original problem critique, upgraded v2 spec, and behavioral invariants
  - `plan/` — Multi-dimension quality audit and v2 upgrade roadmap
  - `conversations/` — Session decisions, calibration findings, and installed skills log
