import { ArrowRight, Cpu, Lock, Network, ShieldAlert } from 'lucide-react';
import type {
  FallbackAction,
  Scenario,
  WorkflowSimulationConfig,
} from '../engine/types';

interface WorkflowMapperProps {
  scenario: Scenario;
  config: WorkflowSimulationConfig;
  onChangeConfig: (next: WorkflowSimulationConfig) => void;
}

export function WorkflowMapper({
  scenario,
  config,
  onChangeConfig,
}: WorkflowMapperProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Customer API &amp; Voice Pipeline ({scenario.title})
            </h2>
            <p className="text-xs text-slate-400">
              End-to-end execution graph inside {scenario.deploymentMode}
            </p>
          </div>
          <span className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 font-mono text-xs text-indigo-300">
            SLA Budget: {scenario.slaBudgetMs}ms
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          {scenario.workflowNodes.map((node, index) => (
            <div key={node.id} className="relative flex items-stretch gap-2">
              <div className="flex-1 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                    {node.stage}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {node.timeoutMs}ms
                  </span>
                </div>

                <div className="mt-2 text-xs font-semibold text-slate-100">
                  {node.label}
                </div>

                {node.endpoint && (
                  <div className="mt-1.5 truncate rounded bg-slate-900 px-2 py-1 font-mono text-[10px] text-amber-300">
                    {node.endpoint}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
                  <span className="rounded border border-slate-800 px-1.5 py-0.5">
                    Retries: {node.retries}
                  </span>
                  <span className="rounded border border-slate-800 px-1.5 py-0.5">
                    Fallback: {node.fallbackAction}
                  </span>
                </div>

                {node.piiFields.length > 0 && (
                  <div className="mt-2 flex items-center gap-1 text-[10px] text-emerald-400">
                    <Lock className="h-3 w-3" />
                    <span>PII: {node.piiFields.join(', ')}</span>
                  </div>
                )}
              </div>

              {index < scenario.workflowNodes.length - 1 && (
                <div className="hidden items-center text-slate-600 md:flex">
                  <ArrowRight className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Network className="h-4 w-4 text-indigo-400" />
            <span>Core Banking Integration SLA Controls</span>
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs">
              <span className="text-slate-300">API Timeout Threshold</span>
              <span className="font-mono text-indigo-300 tabular-nums">
                {config.apiTimeoutMs} ms
              </span>
            </div>
            <input
              type="range"
              min={150}
              max={1500}
              step={50}
              value={config.apiTimeoutMs}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  apiTimeoutMs: Number(e.target.value),
                })
              }
              className="w-full accent-indigo-500"
            />
            <div className="mt-1 flex justify-between text-[10px] text-slate-500">
              <span>150ms (Strict)</span>
              <span>800ms (Recommended)</span>
              <span>1500ms (Mainframe)</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Max API Retries
              </label>
              <select
                value={config.maxRetries}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    maxRetries: Number(e.target.value),
                  })
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200"
              >
                <option value={0}>0 (Fail fast)</option>
                <option value={1}>1 retry</option>
                <option value={2}>2 retries</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Timeout Fallback Policy
              </label>
              <select
                value={config.fallbackMode}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    fallbackMode: e.target.value as FallbackAction,
                  })
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200"
              >
                <option value="transfer_human">
                  Warm SIP Transfer to Agent
                </option>
                <option value="retry_cached">Use Cached Snapshot</option>
                <option value="deterministic_script">
                  Deterministic Policy Script
                </option>
              </select>
            </div>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Cpu className="h-4 w-4 text-emerald-400" />
            <span>Runtime &amp; Compliance Optimization Flags</span>
          </div>

          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <div>
              <div className="text-xs font-semibold text-slate-200">
                Streaming TTS Chunking
              </div>
              <div className="text-[11px] text-slate-400">
                Stream first audio frame at ~42% lower TTS latency on TR/EN
                models.
              </div>
            </div>
            <input
              type="checkbox"
              checked={config.enableStreamingTts}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  enableStreamingTts: e.target.checked,
                })
              }
              className="mt-1 h-4 w-4 accent-indigo-500"
            />
          </label>

          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <div>
              <div className="text-xs font-semibold text-slate-200">
                Speculative Core-Banking Pre-fetch
              </div>
              <div className="text-[11px] text-slate-400">
                Warm up read-only ledger/policy lookups during customer KYC turn.
              </div>
            </div>
            <input
              type="checkbox"
              checked={config.enableSpeculativePrefetch}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  enableSpeculativePrefetch: e.target.checked,
                })
              }
              className="mt-1 h-4 w-4 accent-indigo-500"
            />
          </label>

          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <ShieldAlert className="h-3.5 w-3.5 text-emerald-400" />
                <span>KVKK / PCI-DSS Log Redaction</span>
              </div>
              <div className="text-[11px] text-slate-400">
                Mask TCKN, PAN, IBAN, and phone numbers in telemetry &amp; SIEM
                sinks.
              </div>
            </div>
            <input
              type="checkbox"
              checked={config.piiRedactionEnabled}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  piiRedactionEnabled: e.target.checked,
                })
              }
              className="mt-1 h-4 w-4 accent-emerald-500"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
