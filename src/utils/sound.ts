let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function tone(
  freq: number,
  durationMs: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.04,
  delaySec = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationMs / 1000 + 0.02);
}

export function playTurnCue(
  kind: 'normal' | 'critical' | 'opportunity' | 'guardrail'
): void {
  if (kind === 'guardrail') {
    tone(523.25, 110, 'triangle', 0.05, 0);
    tone(659.25, 140, 'triangle', 0.05, 0.08);
    return;
  }
  if (kind === 'critical') {
    tone(220, 140, 'sawtooth', 0.03, 0);
    tone(196, 170, 'sawtooth', 0.03, 0.11);
    return;
  }
  if (kind === 'opportunity') {
    tone(587.33, 100, 'sine', 0.04, 0);
    tone(880, 150, 'sine', 0.04, 0.08);
    return;
  }
  tone(440, 70, 'sine', 0.025, 0);
}

export function playFinaleCue(survived: boolean): void {
  if (survived) {
    tone(523.25, 130, 'triangle', 0.05, 0);
    tone(659.25, 130, 'triangle', 0.05, 0.1);
    tone(783.99, 220, 'triangle', 0.05, 0.2);
  } else {
    tone(196, 220, 'sawtooth', 0.04, 0);
    tone(146.83, 300, 'sawtooth', 0.04, 0.18);
  }
}
