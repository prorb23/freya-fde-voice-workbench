import {
  Activity,
  GitBranch,
  PhoneCall,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { CallTraceDebugger } from './components/CallTraceDebugger';
import { KpiBar } from './components/KpiBar';
import { OnPremReadiness } from './components/OnPremReadiness';
import { WorkflowMapper } from './components/WorkflowMapper';
import { INITIAL_CHECKLIST, SCENARIOS } from './data/scenarios';
import { simulateScenario } from './engine/diagnostics';
import { computeReadinessScore } from './engine/readiness';
import type { ChecklistItem, WorkflowSimulationConfig } from './engine/types';

type ActiveTab = 'trace' | 'workflow' | 'readiness';

const DEFAULT_CONFIG: WorkflowSimulationConfig = {
  apiTimeoutMs: 800,
  maxRetries: 2,
  enableStreamingTts: false,
  enableSpeculativePrefetch: false,
  piiRedactionEnabled: true,
  fallbackMode: 'transfer_human',
};

export function App() {
  const [scenarioId, setScenarioId] = useState<string>(SCENARIOS[0].id);
  const [activeTab, setActiveTab] = useState<ActiveTab>('trace');
  const [appliedFixIds, setAppliedFixIds] = useState<string[]>([]);
  const [config, setConfig] = useState<WorkflowSimulationConfig>(DEFAULT_CONFIG);
  const [checklist, setChecklist] =
    useState<ChecklistItem[]>(INITIAL_CHECKLIST);

  const scenario = useMemo(
    () => SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0],
    [scenarioId]
  );

  const [selectedTurnId, setSelectedTurnId] = useState<string>(
    SCENARIOS[0].turns[3]?.id ?? SCENARIOS[0].turns[0].id
  );

  const { turns, metrics } = useMemo(
    () => simulateScenario(scenario, appliedFixIds, config),
    [scenario, appliedFixIds, config]
  );

  const readiness = useMemo(
    () => computeReadinessScore(checklist),
    [checklist]
  );

  const handleSelectScenario = (nextId: string) => {
    setScenarioId(nextId);
    const nextScenario =
      SCENARIOS.find((s) => s.id === nextId) ?? SCENARIOS[0];
    const failingTurn =
      nextScenario.turns.find((t) => t.guardrailStatus !== 'pass') ??
      nextScenario.turns[0];
    setSelectedTurnId(failingTurn.id);
  };

  const handleToggleFix = (fixId: string) => {
    setAppliedFixIds((prev) =>
      prev.includes(fixId)
        ? prev.filter((id) => id !== fixId)
        : [...prev, fixId]
    );
  };

  const handleToggleChecklist = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      )
    );
  };

  const handleReset = () => {
    setAppliedFixIds([]);
    setConfig(DEFAULT_CONFIG);
    setChecklist(INITIAL_CHECKLIST);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600/20 ring-1 ring-indigo-500/40">
              <PhoneCall className="h-4 w-4 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-semibold tracking-tight text-slate-100">
                  Freya FDE Voice Workbench
                </h1>
                <span className="rounded bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium text-indigo-300">
                  On-Prem Banking &amp; Insurance
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Debug TR/EN voice traces, tune core-banking API SLAs, and verify
                KVKK/BDDK on-prem readiness
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select customer scenario"
              value={scenario.id}
              onChange={(e) => handleSelectScenario(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              {SCENARIOS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.customerSegment}: {s.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6">
        <KpiBar
          metrics={metrics}
          slaBudgetMs={scenario.slaBudgetMs}
          readiness={readiness}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-2">
          <nav className="flex gap-1.5" aria-label="Workbench views">
            <button
              type="button"
              onClick={() => setActiveTab('trace')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                activeTab === 'trace'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              Call Trace &amp; Failure Debugger
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('workflow')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                activeTab === 'workflow'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              API &amp; Workflow Mapper
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('readiness')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                activeTab === 'readiness'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              On-Prem Readiness &amp; Spec
            </button>
          </nav>

          <div className="text-xs text-slate-500">
            {scenario.deploymentMode} · {scenario.languageSummary}
          </div>
        </div>

        {activeTab === 'trace' && (
          <CallTraceDebugger
            turns={turns}
            selectedTurnId={selectedTurnId}
            onSelectTurn={setSelectedTurnId}
            slaBudgetMs={scenario.slaBudgetMs}
            appliedFixIds={appliedFixIds}
            onToggleFix={handleToggleFix}
            piiRedactionEnabled={config.piiRedactionEnabled}
            onTogglePiiRedaction={() =>
              setConfig((prev) => ({
                ...prev,
                piiRedactionEnabled: !prev.piiRedactionEnabled,
              }))
            }
          />
        )}

        {activeTab === 'workflow' && (
          <WorkflowMapper
            scenario={scenario}
            config={config}
            onChangeConfig={setConfig}
          />
        )}

        {activeTab === 'readiness' && (
          <OnPremReadiness
            checklist={checklist}
            onToggleItem={handleToggleChecklist}
            scenario={scenario}
            metrics={metrics}
            config={config}
          />
        )}
      </main>
    </div>
  );
}

export default App;
