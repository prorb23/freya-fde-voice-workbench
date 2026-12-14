import { Check, Copy, ServerCrash, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { generateHandoffSpec } from '../engine/readiness';
import type {
  ChecklistItem,
  Scenario,
  SimulationMetrics,
  WorkflowSimulationConfig,
} from '../engine/types';

interface OnPremReadinessProps {
  checklist: ChecklistItem[];
  onToggleItem: (id: string) => void;
  scenario: Scenario;
  metrics: SimulationMetrics;
  config: WorkflowSimulationConfig;
}

export function OnPremReadiness({
  checklist,
  onToggleItem,
  scenario,
  metrics,
  config,
}: OnPremReadinessProps) {
  const [copied, setCopied] = useState(false);

  const specMarkdown = generateHandoffSpec(
    scenario,
    metrics,
    config,
    checklist
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(specMarkdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-7">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Bank On-Prem Pre-Flight Checklist ({checklist.length} gates)
          </h2>
          <span className="text-xs text-slate-500">
            Toggle gates to update readiness
          </span>
        </div>

        <div className="space-y-2">
          {checklist.map((item) => (
            <label
              key={item.id}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                item.checked
                  ? 'border-slate-800 bg-slate-900/50'
                  : item.critical
                    ? 'border-rose-500/40 bg-rose-950/15'
                    : 'border-amber-500/30 bg-amber-950/10'
              }`}
            >
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() => onToggleItem(item.id)}
                className="mt-1 h-4 w-4 accent-indigo-500"
              />
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-100">
                    {item.title}
                  </span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                    {item.category}
                  </span>
                  <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] text-indigo-300">
                    {item.owner}
                  </span>
                  {item.critical && (
                    <span className="inline-flex items-center gap-1 rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300">
                      <ServerCrash className="h-2.5 w-2.5" />
                      CRITICAL
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {item.detail}
                </p>
              </div>
            </label>
          ))}
        </div>
      </div>

      <div className="flex flex-col rounded-xl border border-slate-800 bg-slate-900/60 p-4 lg:col-span-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              FDE Deployment Handoff Spec
            </h3>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Markdown
              </>
            )}
          </button>
        </div>

        <pre className="flex-1 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-300">
          {specMarkdown}
        </pre>
      </div>
    </div>
  );
}
