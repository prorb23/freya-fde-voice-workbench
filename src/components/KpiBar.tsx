import { Activity, CheckCircle2, ShieldCheck, Timer } from 'lucide-react';
import type { ReadinessSummary } from '../engine/readiness';
import type { SimulationMetrics } from '../engine/types';

interface KpiBarProps {
  metrics: SimulationMetrics;
  slaBudgetMs: number;
  readiness: ReadinessSummary;
}

export function KpiBar({ metrics, slaBudgetMs, readiness }: KpiBarProps) {
  const latencyOk = metrics.p95LatencyMs <= slaBudgetMs;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>P95 Turn Latency</span>
          <Timer className="h-4 w-4 text-indigo-400" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span
            className={`text-2xl font-semibold tabular-nums ${
              latencyOk ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {metrics.p95LatencyMs} ms
          </span>
          <span className="text-xs text-slate-500 tabular-nums">
            / {slaBudgetMs} ms SLA
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-400 tabular-nums">
          Avg {metrics.avgLatencyMs} ms · {metrics.slaBreachCount} SLA breach(es)
        </p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>Est. Call Containment</span>
          <Activity className="h-4 w-4 text-cyan-400" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-semibold text-slate-100 tabular-nums">
            {metrics.containmentRatePct}%
          </span>
          <span className="text-xs text-slate-500 tabular-nums">
            ASR {Math.round(metrics.avgAsrConfidence * 100)}% conf
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-400 tabular-nums">
          {metrics.failedTurnsCount} blocking failure(s) in trace
        </p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>KVKK / BDDK Compliance</span>
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span
            className={`text-2xl font-semibold tabular-nums ${
              metrics.complianceScorePct >= 95
                ? 'text-emerald-400'
                : 'text-amber-400'
            }`}
          >
            {metrics.complianceScorePct}%
          </span>
          <span className="text-xs text-slate-500">On-Prem Audit</span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Zero-hallucination &amp; PII log masking
        </p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>Bank On-Prem Readiness</span>
          <CheckCircle2 className="h-4 w-4 text-violet-400" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span
            className={`text-2xl font-semibold tabular-nums ${
              readiness.status === 'READY'
                ? 'text-emerald-400'
                : readiness.status === 'BLOCKED'
                  ? 'text-rose-400'
                  : 'text-amber-400'
            }`}
          >
            {readiness.scorePct}%
          </span>
          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] font-medium text-slate-300">
            {readiness.status}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-400 tabular-nums">
          {readiness.criticalCompleted}/{readiness.criticalTotal} critical checks
          verified
        </p>
      </div>
    </div>
  );
}
