# Benchmark Credibility Design

## Intent

Make FestForge's policy comparisons credible and responsive enough for a hackathon judge to inspect. The benchmark should compare policies on identical deterministic seeds, communicate sampling uncertainty honestly, and keep the dashboard usable while simulations run.

## Goals

- Preserve the existing five policies and simulation rules; do not tune the game to manufacture a larger Hybrid advantage.
- Compare policies on the same seed set for each scenario and difficulty.
- Report sample size and uncertainty alongside survival and score metrics.
- Keep the dashboard interactive during benchmark execution and show progress and errors explicitly.
- Exercise all scenario/difficulty combinations in focused automated tests.
- Correct benchmark claims and policy counts in directly related documentation.

## Non-goals

- Adding policies, game mechanics, or a judge-mode flow.
- Reframing correlation or benchmark differences as proof that one isolated feature caused the result.
- Introducing a server, third-party analytics, or new runtime dependencies.
- Reworking the full product specification or historical roadmap.

## Current Context

At design time, the benchmark ran five policies using the same generated seed sequence, but returned only aggregate metrics. The UI offered 50, 100, and 200 runs and performed the suite synchronously, including on initial render. Existing tests checked selected 50-seed results, not every scenario/difficulty combination. The README's policy count and the progress ledger's initial JavaScript bundle size also needed attention.

## Approaches

1. **Web Worker benchmark runner — recommended.** Move CPU-heavy runs into a Vite-compatible worker, send progress and completion messages, and keep the existing engine/policies as the source of truth. This isolates computation from rendering and provides a clear path for cancellation and error reporting. The worker boundary adds message types and browser verification.
2. **Chunked main-thread execution.** Split runs into small batches and yield to the browser between them. This avoids a worker boundary but makes responsiveness dependent on chunk sizing and scheduling, and remains easier to regress into a blocking run.
3. **Server-side benchmark service.** Run comparisons remotely and stream results. This adds deployment, network, and reliability requirements that are unnecessary for deterministic, local simulations.

The Web Worker approach is the best fit for a self-contained hackathon demo: no server dependency, responsive UI, and reproducible local execution.

## Proposed Behavior

- Keep the 50, 100, and 200 seed choices; add 500 as a high-confidence option. Keep 100 as the default so the initial experience remains bounded.
- Run all five policies over the same seed list for the selected scenario and difficulty. Include the seed-generation rule and completed sample count in results.
- Report a 95% Wilson interval for each policy's survival rate. For mean score comparisons, report a deterministic paired-bootstrap 95% interval for the per-seed score difference versus Rule-Based and Unshielded Hybrid. Use fixed bootstrap resampling so identical inputs produce identical output.
- Report a deterministic bootstrap 95% interval for each policy's mean score.
- Show those intervals as observed uncertainty, not as a guarantee or causal proof. Retain the current raw averages, grades, and guardrail-saves count.
- Start the benchmark through the existing controls and provide progress, a cancel action, and visible error/retry feedback. Do not silently substitute stale or partial results after a worker failure or cancellation.
- Keep the benchmark inputs and output serializable; the worker should call the existing deterministic benchmark logic rather than duplicate simulation rules.
- Update the README's policy count and document the seed protocol and what the intervals do and do not mean.

## Validation

- Unit-test interval calculations, including edge cases such as zero/all survival and deterministic bootstrap output.
- Verify identical seeds produce identical per-policy outcomes and paired comparisons use the same seed identities.
- Add small deterministic smoke coverage for Fest/Startup × Standard/Chaos; avoid expensive large-seed assertions in the normal test suite.
- Verify worker progress, completion, cancellation, and surfaced errors; confirm the main UI remains interactive during a representative benchmark.
- Run the repository's required `npm test` and `npm run build`.

## Builder Decisions

- Keep the default benchmark at 100 runs; expose 500 as an explicit longer run.
- Use a worker instead of chunking main-thread work or adding a service.
- Choose and document a small dependency-free deterministic bootstrap method unless repository constraints show a sound reason not to.
- Keep the existing benchmark visual hierarchy; add uncertainty and run-status information where it fits without a broad redesign.
