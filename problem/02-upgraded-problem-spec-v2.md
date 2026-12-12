# FestForge v2 — Upgraded Problem Specification

## 1. Mission Statement
Build a deterministic, seed-reproducible **15-day autonomous crisis-management simulation** (`Day 15 → Day 0`) where an AI Lead balances four coupled survival/performance metrics without human intervention, across two selectable domains (**College Fest** and **Early-Stage Startup**) and two difficulty tiers (**Standard** and **Chaos Crunch**).

## 2. System Requirements

### A. Turn-Based Simulation Engine
- **State Variables:**
  - `Budget / Runway (₹)`: Starts at `₹10,00,000`. Instant Bankruptcy (`<= ₹0`) ends run.
  - `Crowd Hype / Market Buzz (0–100)`: Demand signal driving passive daily revenue.
  - `Team Energy (0–100%)`: Crew stamina. Instant Burnout (`<= 0%`) ends run. Below `28%`, efficiency drops (`0.78×` hype/ops output).
  - `Deadlines / Readiness (0–100%)`: Deliverable completion tracked against a rising milestone curve (`28% → 72%` Standard, `30% → 80%` Chaos). Trailing by `>10%` triggers a `-2%` daily crunch fatigue penalty.
- **Hidden / Coupled Drivers:** `Ticket Sales / User Traction`, `Sponsor / Investor Confidence`, `Daily Burn Rate`, and `Contingency Insurance Shield`.
- **Daily Loop Order:**
  1. Passive Burn & Revenue Tick (plus milestone crunch check)
  2. Weighted State-Aware Crisis Roll (10 scenarios per domain, 4 severity tiers: `minor`, `major`, `critical`, `opportunity`; last 5 days ramp severity & damage)
  3. Autonomous AI Evaluation & Single Action Selection
  4. Action Resolution + **Crisis Counterplay Synergy** (`+35–55%` mitigation/bonus when the chosen action directly addresses the day's crisis)
  5. Terminal Check (`Budget <= 0`, `Energy <= 0`, or `Days Left == 0`)

### B. Day 0 Finale & Judging Formula
$$\text{Score} = 0.40 \cdot \text{Hype} + 0.30 \cdot \text{Energy} + 0.20 \cdot \min\left(100, \frac{\text{Budget}}{400{,}000} \cdot 100\right) + 0.10 \cdot \text{Readiness}$$
- Grades: **S** (`>=82`), **A** (`70–81`), **B** (`56–69`), **C** (`<56` survived), **F** (Bankruptcy or Burnout).

### C. Autonomous AI Pipeline
1. **War-Room Advisors:** Three domain-aligned advisors (`Treasurer / CFO`, `Hype / Growth Lead`, `Wellbeing / Ops Lead`) evaluate the exact day's crisis and propose actions.
2. **3-Day Lookahead World Model:** Clones post-crisis state and simulates each legal action `3` days forward across `N` Monte Carlo rollouts, scoring `survivalRate`, `expectedScore`, `avgMinBudget`, and `avgMinEnergy`.
3. **Counterplay & Horizon Synthesis (Local Hybrid or Live LLM):** Evaluates advisor consensus, lookahead safety, crisis counterplay bonuses, and Day-0 score weights; writes a rolling memory note.
4. **Fatal-Action Guardrail:** Blocks any illegal, cooldown-locked, or simulated fatal action (`survivalRate < 75%` or immediate `<=0` resource crash) and reroutes to the safest high-utility option.

### D. Visual & Verification Bar
- Zero-crash live auto-run (`1x`, `2x`, `Max`, `+1d` step), keyboard-accessible controls (`Space` play/pause, `ArrowRight` step, `Escape` closes modals), WCAG-compliant contrast & live status regions, visible **10-Action Tactical Deck** showing what the AI considered vs. rejected, and a seeded multi-agent benchmark across Standard and Chaos Crunch modes. The benchmark compares policies on identical seeds and reports uncertainty intervals for survival and score differences.
