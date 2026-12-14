import type {
  ChecklistItem,
  Scenario,
  SimulationMetrics,
  WorkflowSimulationConfig,
} from './types';

export interface ReadinessSummary {
  total: number;
  completed: number;
  criticalTotal: number;
  criticalCompleted: number;
  scorePct: number;
  status: 'READY' | 'BLOCKED' | 'IN_PROGRESS';
}

export function computeReadinessScore(
  items: ChecklistItem[]
): ReadinessSummary {
  const total = items.length;
  const completed = items.filter((i) => i.checked).length;
  const criticalItems = items.filter((i) => i.critical);
  const criticalTotal = criticalItems.length;
  const criticalCompleted = criticalItems.filter((i) => i.checked).length;

  const scorePct = total > 0 ? Math.round((completed / total) * 100) : 0;

  let status: ReadinessSummary['status'] = 'IN_PROGRESS';
  if (criticalCompleted < criticalTotal) {
    status = 'BLOCKED';
  } else if (completed === total && total > 0) {
    status = 'READY';
  }

  return {
    total,
    completed,
    criticalTotal,
    criticalCompleted,
    scorePct,
    status,
  };
}

export function generateHandoffSpec(
  scenario: Scenario,
  metrics: SimulationMetrics,
  config: WorkflowSimulationConfig,
  checklist: ChecklistItem[]
): string {
  const readiness = computeReadinessScore(checklist);
  const unresolvedCritical = checklist.filter((i) => i.critical && !i.checked);

  const lines = [
    `# Freya FDE Deployment Handoff Spec`,
    ``,
    `- **Scenario**: ${scenario.title} (${scenario.customerSegment})`,
    `- **Deployment Topology**: ${scenario.deploymentMode}`,
    `- **Languages**: ${scenario.languageSummary}`,
    `- **Voice Turn SLA Budget**: ${scenario.slaBudgetMs} ms`,
    ``,
    `## Simulated Production KPIs`,
    `- **P95 Turn Latency**: ${metrics.p95LatencyMs} ms (Avg: ${metrics.avgLatencyMs} ms)`,
    `- **Containment Rate**: ${metrics.containmentRatePct}%`,
    `- **Compliance Score**: ${metrics.complianceScorePct}%`,
    `- **SLA Breaches / Failed Turns**: ${metrics.slaBreachCount} / ${metrics.failedTurnsCount}`,
    ``,
    `## Integration & Guardrail Policy`,
    `- **Core Banking API Timeout**: ${config.apiTimeoutMs} ms (Max Retries: ${config.maxRetries})`,
    `- **Fallback Strategy**: ${config.fallbackMode}`,
    `- **Streaming TTS Chunking**: ${config.enableStreamingTts ? 'Enabled' : 'Disabled'}`,
    `- **Speculative API Pre-fetch**: ${config.enableSpeculativePrefetch ? 'Enabled' : 'Disabled'}`,
    `- **KVKK / PCI-DSS Log Redaction**: ${config.piiRedactionEnabled ? 'Enforced' : 'Disabled (Warning)'}`,
    ``,
    `## On-Prem Readiness: ${readiness.status} (${readiness.completed}/${readiness.total} checks, ${readiness.scorePct}%)`,
  ];

  if (unresolvedCritical.length > 0) {
    lines.push(``, `### Blocking Critical Items`);
    for (const item of unresolvedCritical) {
      lines.push(`- [ ] **${item.title}** (${item.owner}) — ${item.detail}`);
    }
  } else {
    lines.push(``, `All critical on-prem, SIP, mTLS, and KVKK checks verified.`);
  }

  return lines.join('\n');
}
