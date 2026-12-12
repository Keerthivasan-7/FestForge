# FestForge v2 — Product Behavior Invariants

## Summary
FestForge is an autonomous 15-day crisis-simulation dashboard supporting **College Fest** and **Early-Stage Startup** scenarios across **Standard** and **Chaos Crunch** difficulties. An AI Lead evaluates daily resource drains and crises, debates three advisors, runs 3-day Monte Carlo lookahead simulations, and selects one legal action per day until Day 0 or terminal failure.

## Behavior Invariants
1. **Zero-Intervention Auto-Run:** Pressing `Start Auto-Run` (or `Space`) runs Turn 1 through Turn 15 automatically without human prompts.
2. **Deterministic Replayability:** For any `(seed, scenario, difficulty, policy)` tuple, replaying the same seed produces identical crises, numbers, and turn logs.
3. **Terminal Failure Rules:** Reaching `Budget <= ₹0` immediately ends the run as `Bankruptcy`; reaching `Team Energy <= 0%` immediately ends the run as `Burnout`. Both receive Finale Grade `F`.
4. **Crisis-Action Counterplay:** Selecting an action mapped in `COUNTERPLAY_MAP` for the active day's crisis applies an explicit recovery bonus and surfaces a `Counterplay` badge in the War Room.
5. **Guardrail Safety Net:** No candidate action that causes immediate collapse or fails lookahead survival thresholds (`<75%` simulated 3-day survival) may execute when a safer legal action exists; any interception is logged with `guardrailReason`.
6. **External LLM Resilience:** When Gemini or Claude is configured, malformed JSON, timeouts (>8s), or illegal actions fall back transparently to the local Hybrid Lookahead policy without halting the run.
7. **Accessible Controls & Modals:** All tabs expose `tablist`/`tab`/`aria-selected`; all modals expose `role="dialog"`, `aria-modal="true"`, and close on `Escape`; status changes never rely on color alone.
8. **Unclipped Trajectory Visualization:** Budget is plotted on a dedicated `₹ Lakhs` axis independent of `0–100%` metrics so cash surges above `₹10,00,000` remain visible.
