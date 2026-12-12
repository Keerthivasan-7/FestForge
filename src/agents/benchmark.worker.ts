import { runBenchmarkSuite } from './benchmark';
import type {
  AgentBenchmarkSummary,
  BenchmarkProgress,
} from './benchmark';
import type { DifficultyMode, ScenarioMode } from '../engine/types';

export type BenchmarkWorkerRequest = {
  runId: number;
  seedCount: number;
  scenario: ScenarioMode;
  difficulty: DifficultyMode;
};

export type BenchmarkWorkerResponse =
  | { type: 'progress'; runId: number; progress: BenchmarkProgress }
  | {
      type: 'complete';
      runId: number;
      results: AgentBenchmarkSummary[];
      runtimeMs: number;
    }
  | { type: 'error'; runId: number; message: string };

self.addEventListener(
  'message',
  (event: MessageEvent<BenchmarkWorkerRequest>) => {
    const request = event.data;
    const startedAt = performance.now();

    try {
      const progressInterval = Math.max(1, Math.ceil((request.seedCount * 5) / 100));
      const results = runBenchmarkSuite(
        request.seedCount,
        request.scenario,
        request.difficulty,
        (progress) => {
          if (
            progress.completedRuns % progressInterval === 0 ||
            progress.completedRuns === progress.totalRuns
          ) {
            const response: BenchmarkWorkerResponse = {
              type: 'progress',
              runId: request.runId,
              progress,
            };
            self.postMessage(response);
          }
        }
      );
      const response: BenchmarkWorkerResponse = {
        type: 'complete',
        runId: request.runId,
        results,
        runtimeMs: Math.round(performance.now() - startedAt),
      };
      self.postMessage(response);
    } catch (error) {
      const response: BenchmarkWorkerResponse = {
        type: 'error',
        runId: request.runId,
        message:
          error instanceof Error
            ? error.message
            : `Benchmark failed: ${String(error)}`,
      };
      self.postMessage(response);
    }
  }
);
