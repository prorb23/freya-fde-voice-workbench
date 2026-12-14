import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Eye,
  EyeOff,
  Sparkles,
  User,
  Wrench,
  XCircle,
} from 'lucide-react';
import { computeTurnTotalMs, redactPiiPayload } from '../engine/diagnostics';
import type { CallTurn } from '../engine/types';
import { LatencyWaterfallSvg } from './LatencyWaterfallSvg';

interface CallTraceDebuggerProps {
  turns: CallTurn[];
  selectedTurnId: string;
  onSelectTurn: (id: string) => void;
  slaBudgetMs: number;
  appliedFixIds: string[];
  onToggleFix: (fixId: string) => void;
  piiRedactionEnabled: boolean;
  onTogglePiiRedaction: () => void;
}

export function CallTraceDebugger({
  turns,
  selectedTurnId,
  onSelectTurn,
  slaBudgetMs,
  appliedFixIds,
  onToggleFix,
  piiRedactionEnabled,
  onTogglePiiRedaction,
}: CallTraceDebuggerProps) {
  const activeTurn =
    turns.find((t) => t.id === selectedTurnId) ?? turns[0] ?? null;

  if (!activeTurn) return null;

  const isFixApplied = activeTurn.recommendedFix
    ? appliedFixIds.includes(activeTurn.recommendedFix.id)
    : false;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="space-y-2.5 lg:col-span-5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Recorded Call Turns ({turns.length})
          </h2>
          <span className="text-xs text-slate-500">Click turn to inspect</span>
        </div>

        <div className="space-y-2">
          {turns.map((turn) => {
            const totalMs = computeTurnTotalMs(turn.timings);
            const selected = turn.id === activeTurn.id;

            return (
              <button
                key={turn.id}
                type="button"
                onClick={() => onSelectTurn(turn.id)}
                className={`w-full rounded-xl border p-3.5 text-left transition ${
                  selected
                    ? 'border-indigo-500/70 bg-indigo-950/30 shadow-sm'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {turn.speaker === 'customer' ? (
                      <User className="h-3.5 w-3.5 text-sky-400" />
                    ) : (
                      <Bot className="h-3.5 w-3.5 text-indigo-400" />
                    )}
                    <span className="text-xs font-semibold text-slate-200">
                      Turn {turn.turnNumber} ·{' '}
                      {turn.speaker === 'customer' ? 'Customer' : 'Freya Agent'}
                    </span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                      {turn.language}
                    </span>
                    {turn.bargeIn && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                        Barge-in
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {totalMs}ms
                    </span>
                    {turn.guardrailStatus === 'pass' && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    )}
                    {turn.guardrailStatus === 'warn' && (
                      <AlertTriangle className="h-4 w-4 text-amber-400" />
                    )}
                    {turn.guardrailStatus === 'fail' && (
                      <XCircle className="h-4 w-4 text-rose-400" />
                    )}
                  </div>
                </div>

                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-300">
                  {turn.transcript}
                </p>

                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-mono">{turn.intent}</span>
                  <span className="tabular-nums">
                    ASR {Math.round(turn.asrConfidence * 100)}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-100">
                Turn {activeTurn.turnNumber} Diagnostics
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs text-indigo-300">
                {activeTurn.intent}
              </span>
            </div>
            {activeTurn.guardrailNote && (
              <p className="mt-1 text-xs text-slate-400">
                {activeTurn.guardrailNote}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onTogglePiiRedaction}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              piiRedactionEnabled
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
            }`}
          >
            {piiRedactionEnabled ? (
              <EyeOff className="h-3.5 w-3.5" />
            ) : (
              <Eye className="h-3.5 w-3.5" />
            )}
            KVKK PII Masking: {piiRedactionEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        <LatencyWaterfallSvg
          timings={activeTurn.timings}
          slaBudgetMs={slaBudgetMs}
        />

        {(activeTurn.rootCause || activeTurn.recommendedFix) && (
          <div
            className={`rounded-lg border p-3.5 ${
              isFixApplied
                ? 'border-emerald-500/40 bg-emerald-950/20'
                : 'border-amber-500/40 bg-amber-950/20'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                  <Wrench className="h-3.5 w-3.5 text-amber-400" />
                  <span>
                    {isFixApplied
                      ? 'FDE Fix Applied in Simulation'
                      : 'Root Cause Identified'}
                  </span>
                </div>
                {activeTurn.rootCause && (
                  <p className="text-xs leading-relaxed text-slate-300">
                    {activeTurn.rootCause}
                  </p>
                )}
                {activeTurn.recommendedFix && (
                  <p className="text-xs text-slate-400">
                    {activeTurn.recommendedFix.description}
                  </p>
                )}
              </div>

              {activeTurn.recommendedFix && (
                <button
                  type="button"
                  onClick={() => onToggleFix(activeTurn.recommendedFix!.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    isFixApplied
                      ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                      : 'bg-indigo-600 text-white hover:bg-indigo-500'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {isFixApplied
                    ? 'Revert Fix'
                    : `Apply: ${activeTurn.recommendedFix.label}`}
                </button>
              )}
            </div>
          </div>
        )}

        {activeTurn.toolCall && (
          <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono font-semibold text-slate-200">
                {activeTurn.toolCall.endpoint}
              </span>
              <span
                className={`rounded px-2 py-0.5 font-mono text-[11px] tabular-nums ${
                  activeTurn.toolCall.status >= 400
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                HTTP {activeTurn.toolCall.status} ·{' '}
                {activeTurn.toolCall.durationMs}ms
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              <div>
                <div className="mb-1 text-[11px] font-medium text-slate-400">
                  Request Payload
                </div>
                <pre className="overflow-x-auto rounded border border-slate-800/80 bg-slate-900 p-2.5 font-mono text-[11px] text-slate-300">
                  {JSON.stringify(
                    redactPiiPayload(
                      activeTurn.toolCall.requestPayload,
                      piiRedactionEnabled
                    ),
                    null,
                    2
                  )}
                </pre>
              </div>
              <div>
                <div className="mb-1 text-[11px] font-medium text-slate-400">
                  Response Payload
                </div>
                <pre className="overflow-x-auto rounded border border-slate-800/80 bg-slate-900 p-2.5 font-mono text-[11px] text-slate-300">
                  {JSON.stringify(
                    redactPiiPayload(
                      activeTurn.toolCall.responsePayload,
                      piiRedactionEnabled
                    ),
                    null,
                    2
                  )}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
