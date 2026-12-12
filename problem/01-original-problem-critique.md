# Original Problem Statement Critique & Gap Analysis

**Source:** MVP Rush Challenge — *Startup / Fest Budget AI*

## 1. Where the Original Problem Statement Is Weak or Ambiguous

| Dimension | Original Framing | Why It Is Weak / Incomplete | Impact on Implementation |
|---|---|---|---|
| **Dual Domain Mismatch** | Title says *"Startup / Fest Budget AI"* and mentions *"massive college fest or an early-stage startup"*, but examples only cover a fest (`title sponsor`, `main stage`, `sudden rain`, `ticket sales`). | Teams either ignore the startup angle completely or hardcode fest strings everywhere. | Missed opportunity to prove the engine is a generalizable crisis-budget optimizer across two distinct domains. |
| **Vague "Deadlines" Metric** | Lists `Budget (₹)`, `Crowd Hype`, `Team Energy`, and `Deadlines` as 4 equal metrics. | `Deadlines` is treated implicitly as the 15-day timer rather than an actionable, penalized variable. Without milestone targets, an agent has no reason to invest in operational readiness early. | 25% of the state space becomes decorative unless tied to scheduled checkpoints and crunch penalties. |
| **Flat Crisis-Action Causality** | Lists crises like *"sudden rain → needs a tent or reschedule"* and *"main stage equipment failure"*. | Without explicit **crisis-to-action counterplay**, any crisis just subtracts flat HP/cash and any action just adds flat HP/cash. A dumb optimizer picks generic cash/energy loops and ignores *what* broke. | AI reasoning looks superficial because it doesn't react contextually to the specific crisis type. |
| **No Quantitative Judging Standard** | *"Finishes with the highest possible crowd hype and team stability"* | Unweighted goals allow degenerate exploits (e.g., finishing Day 0 with ₹1 left, 0% readiness, and 90% hype—or 100% energy and dead crowd). | Impossible to objectively compare agents or prove an AI is better than a 10-line `if/else` script. |
| **No Difficulty / Stress Separation** | Single 15-day difficulty curve. | In an easy economy, naive rule-based heuristics survive 100% of seeds, making Lookahead and War-Room AI look redundant. | Judges cannot see the survival gap between simple bots and strategic AI unless a harder stress tier (`Chaos Crunch`) separates them. |
| **Unbounded AI Reliability Risk** | *"completely on its own without any human intervention"* | Raw LLM-per-turn loops fail live demos due to rate limits, latency spikes, or invalid JSON actions. | Requires explicit schema validation, deterministic fallback, and fatal-move guardrails as first-class requirements. |

## 2. Strategic Takeaways for FestForge v2
1. **Formalize both domains** (`College Fest` and `Early-Stage Startup`) on the same pure-TypeScript simulation kernel.
2. **Enforce Crisis-Specific Counterplay Bonuses** so `Sudden Rain` / `Equipment Failure` / `Server Outage` actually reward matching operational responses.
3. **Introduce `Chaos Crunch` Difficulty Mode** alongside `Standard` so the 100-seed benchmark clearly demonstrates where naive rules crack and Lookahead + Guardrails save runs.
4. **Upgrade Finale & Judge Metrics** to evaluate not only Day-0 survival, but balanced `S/A/B/C/F` performance, milestone compliance, and guardrail save efficiency.
