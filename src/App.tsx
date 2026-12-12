import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { decideTurnAsync, LLMConfig } from './agents/eventLead';
import { ActivityTimeline } from './components/ActivityTimeline';
import { FinaleModal } from './components/FinaleModal';
import { MetricsChart } from './components/MetricsChart';
import { MetricsStrip } from './components/MetricsStrip';
import { SettingsModal } from './components/SettingsModal';
import { ActiveTab, PlaySpeed, TopCueBar } from './components/TopCueBar';
import { WarRoomStage } from './components/WarRoomStage';
import {
  createInitialState,
  prepareDayPhase,
  resolveDayWithDecision,
} from './engine/engine';
import { SeededRNG } from './engine/rng';
import {
  AgentPolicyMode,
  CrisisId,
  DifficultyMode,
  GameState,
  ScenarioMode,
} from './engine/types';
import { playFinaleCue, playTurnCue } from './utils/sound';

const BenchmarkView = lazy(() =>
  import('./components/BenchmarkView').then((m) => ({
    default: m.BenchmarkView,
  }))
);

export function App() {
  const [seedInput, setSeedInput] = useState(42);
  const [scenario, setScenario] = useState<ScenarioMode>('fest');
  const [difficulty, setDifficulty] = useState<DifficultyMode>('standard');
  const [policyMode, setPolicyMode] = useState<AgentPolicyMode>('hybrid');
  const [queuedCrisisId, setQueuedCrisisId] = useState<CrisisId | ''>('');
  const [soundEnabled, setSoundEnabled] = useState(false);

  const [state, setState] = useState<GameState>(() =>
    createInitialState(42, 'fest', 'standard')
  );
  const rngRef = useRef<SeededRNG>(new SeededRNG(42));

  const [isPlaying, setIsPlaying] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [speed, setSpeed] = useState<PlaySpeed>('1x');
  const [activeTab, setActiveTab] = useState<ActiveTab>('mission');
  const [selectedTurn, setSelectedTurn] = useState<number | null>(null);
  const [showFinaleModal, setShowFinaleModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [llmConfig, setLlmConfig] = useState<LLMConfig>({
    provider: 'none',
    apiKey: '',
  });

  const stateRef = useRef(state);
  stateRef.current = state;
  const thinkingRef = useRef(false);
  const queuedCrisisRef = useRef<CrisisId | ''>('');
  queuedCrisisRef.current = queuedCrisisId;

  const resetSimulation = useCallback(
    (
      newSeed?: number,
      newScenario: ScenarioMode = scenario,
      newDifficulty: DifficultyMode = difficulty,
      newPolicy: AgentPolicyMode = policyMode
    ) => {
      const targetSeed = newSeed ?? seedInput;
      setPolicyMode(newPolicy);
      setIsPlaying(false);
      setIsThinking(false);
      thinkingRef.current = false;
      setSelectedTurn(null);
      setShowFinaleModal(false);
      queuedCrisisRef.current = '';
      setQueuedCrisisId('');
      rngRef.current = new SeededRNG(targetSeed);
      setState(createInitialState(targetSeed, newScenario, newDifficulty));
    },
    [seedInput, scenario, difficulty, policyMode]
  );

  const advanceOneDay = useCallback(async () => {
    const current = stateRef.current;
    if (current.finished || thinkingRef.current) return;

    thinkingRef.current = true;
    setIsThinking(true);
    try {
      const forcedCrisis = queuedCrisisRef.current || undefined;
      if (forcedCrisis) {
        queuedCrisisRef.current = '';
        setQueuedCrisisId('');
      }
      const prepared = prepareDayPhase(current, rngRef.current, forcedCrisis);
      const decision = await decideTurnAsync(
        prepared.afterCrisisState,
        prepared.crisis,
        llmConfig,
        policyMode
      );
      const nextState = resolveDayWithDecision(current, prepared, decision);
      setState(nextState);
      setSelectedTurn(nextState.turn);

      if (soundEnabled) {
        if (nextState.finished) {
          playFinaleCue(nextState.alive);
        } else if (decision.guardrailReason) {
          playTurnCue('guardrail');
        } else if (prepared.crisis.isPositive) {
          playTurnCue('opportunity');
        } else if (prepared.crisis.severity === 'critical') {
          playTurnCue('critical');
        } else {
          playTurnCue('normal');
        }
      }

      if (nextState.finished) {
        setIsPlaying(false);
        setShowFinaleModal(true);
      }
    } finally {
      thinkingRef.current = false;
      setIsThinking(false);
    }
  }, [llmConfig, policyMode, soundEnabled]);

  useEffect(() => {
    if (!isPlaying || state.finished) return;
    const delay = speed === '1x' ? 1100 : speed === '2x' ? 450 : 60;
    const timer = window.setTimeout(() => {
      void advanceOneDay();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [isPlaying, state.turn, state.finished, speed, advanceOneDay]);

  // Keyboard shortcuts when no input or modal is open
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showFinaleModal || showSettings || activeTab !== 'mission') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space' && !stateRef.current.finished) {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === 'ArrowRight' && !stateRef.current.finished && !isPlaying) {
        e.preventDefault();
        void advanceOneDay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showFinaleModal, showSettings, activeTab, isPlaying, advanceOneDay]);

  const activeTurnLog =
    selectedTurn !== null
      ? state.history.find((h) => h.turnNumber === selectedTurn) ??
        state.history[state.history.length - 1] ??
        null
      : state.history[state.history.length - 1] ?? null;

  const liveStatusText = activeTurnLog
    ? `Day ${activeTurnLog.dayBefore}: ${activeTurnLog.crisis.title}. Chosen action: ${activeTurnLog.decision.actionId}. Budget ₹${activeTurnLog.stateAfter.budget}, Energy ${activeTurnLog.stateAfter.energy}%.`
    : 'Ready at Day 15.';

  return (
    <div className="min-h-screen bg-[#0b0d12] text-[#f4f5f7]">
      <div className="sr-only" role="status" aria-live="polite">
        {liveStatusText}
      </div>

      <TopCueBar
        state={state}
        isPlaying={isPlaying}
        isThinking={isThinking}
        speed={speed}
        activeTab={activeTab}
        seedInput={seedInput}
        scenario={scenario}
        difficulty={difficulty}
        policyMode={policyMode}
        queuedCrisisId={queuedCrisisId}
        clearedMilestones={state.clearedMilestones}
        soundEnabled={soundEnabled}
        hasLiveLLM={llmConfig.provider !== 'none' && Boolean(llmConfig.apiKey.trim())}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        onStepDay={() => void advanceOneDay()}
        onReset={resetSimulation}
        onSpeedChange={setSpeed}
        onTabChange={setActiveTab}
        onSeedChange={(s) => setSeedInput(s)}
        onScenarioChange={setScenario}
        onDifficultyChange={setDifficulty}
        onPolicyChange={setPolicyMode}
        onQueueCrisis={setQueuedCrisisId}
        onToggleSound={() => setSoundEnabled((s) => !s)}
        onOpenSettings={() => setShowSettings(true)}
      />

      <main className="mx-auto max-w-[1440px] space-y-4 p-4 sm:p-6">
        {activeTab === 'mission' ? (
          <>
            <MetricsStrip state={state} />

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              <div className="space-y-4 xl:col-span-8">
                <WarRoomStage
                  turnLog={activeTurnLog}
                  memoryNotes={state.memoryNotes}
                  isThinking={isThinking}
                  scenario={state.scenario}
                  cooldowns={state.actionCooldowns}
                  budget={state.budget}
                />
                <MetricsChart state={state} />
              </div>

              <div className="xl:col-span-4">
                <ActivityTimeline
                  history={state.history}
                  scenario={state.scenario}
                  selectedTurn={activeTurnLog?.turnNumber ?? null}
                  onSelectTurn={(t) => setSelectedTurn(t)}
                />
              </div>
            </div>
          </>
        ) : (
          <Suspense
            fallback={
              <div className="rounded-xl border border-white/[0.08] bg-[#12151d] p-8 text-center text-xs text-[#b4bac8]">
                Running 100-seed Monte Carlo benchmark...
              </div>
            }
          >
            <BenchmarkView
              initialScenario={scenario}
              initialDifficulty={difficulty}
            />
          </Suspense>
        )}
      </main>

      {showFinaleModal && state.finished && (
        <FinaleModal
          state={state}
          onDismiss={() => setShowFinaleModal(false)}
          onReplay={() =>
            resetSimulation(
              state.seed,
              state.scenario,
              state.difficulty,
              policyMode
            )
          }
          onNewSeed={() => {
            const nextSeed = Math.floor(Math.random() * 900) + 100;
            setSeedInput(nextSeed);
            resetSimulation(nextSeed, scenario, difficulty, policyMode);
          }}
          onOpenBenchmark={() => {
            setShowFinaleModal(false);
            setActiveTab('benchmark');
          }}
        />
      )}

      {showSettings && (
        <SettingsModal
          config={llmConfig}
          onSave={setLlmConfig}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}

export default App;
