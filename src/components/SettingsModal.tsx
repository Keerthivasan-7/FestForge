import { useEffect } from 'react';
import { KeyRound, ShieldCheck, X } from 'lucide-react';
import { LLMConfig } from '../agents/eventLead';

interface SettingsModalProps {
  config: LLMConfig;
  onSave: (next: LLMConfig) => void;
  onClose: () => void;
}

export function SettingsModal({ config, onSave, onClose }: SettingsModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-dialog-title"
    >
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-white/[0.12] bg-[#12151d] p-5">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-amber-400" />
            <h3 id="settings-dialog-title" className="text-sm font-semibold text-white">
              Event Lead AI Mode
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI settings dialog"
            className="rounded p-1 text-[#788196] hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs">
          <p className="leading-relaxed text-[#b4bac8]">
            By default, FestForge runs 100% locally with the{' '}
            <strong className="text-white">
              Hybrid War-Room + 3-Day Lookahead Engine
            </strong>
            . Optionally connect a live Gemini or Claude API key below for
            real-time LLM reasoning with strict JSON validation and automatic
            guardrail fallback.
          </p>

          <div>
            <span className="mb-1 block font-medium text-[#b4bac8]">
              Decision Engine Provider
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'none', label: 'Local Hybrid' },
                  { id: 'gemini', label: 'Gemini 2.5' },
                  { id: 'anthropic', label: 'Claude Haiku' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSave({ ...config, provider: opt.id })}
                  className={`rounded-lg border px-2.5 py-2 font-medium transition-colors ${
                    config.provider === opt.id
                      ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                      : 'border-white/[0.08] bg-[#171b26] text-[#b4bac8] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {config.provider !== 'none' && (
            <div>
              <label
                htmlFor="llm-api-key"
                className="mb-1 block font-medium text-[#b4bac8]"
              >
                API Key (kept in memory only)
              </label>
              <input
                id="llm-api-key"
                type="password"
                value={config.apiKey}
                onChange={(e) => onSave({ ...config, apiKey: e.target.value })}
                placeholder={
                  config.provider === 'gemini' ? 'AIza...' : 'sk-ant-...'
                }
                className="w-full rounded-lg border border-white/[0.1] bg-[#0b0d12] px-3 py-2 font-mono-num text-xs text-white focus:border-amber-500/60"
              />
            </div>
          )}

          <div className="flex items-start gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2.5 text-[11px] text-emerald-300">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Guardrail and rule-based fallback stay active at all times—invalid
              JSON or fatal LLM actions are automatically intercepted.
            </span>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-semibold text-[#0b0d12] hover:bg-amber-400"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
