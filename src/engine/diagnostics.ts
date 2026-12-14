import type {
  CallTurn,
  Scenario,
  SimulationMetrics,
  StageTiming,
  WorkflowSimulationConfig,
} from './types';

export function computeTurnTotalMs(timings: StageTiming): number {
  return (
    timings.sttMs +
    timings.policyRagMs +
    timings.llmMs +
    timings.toolApiMs +
    timings.ttsMs
  );
}

export function computeP95(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(
    sorted.length - 1,
    Math.ceil(0.95 * sorted.length) - 1
  );
  return sorted[idx];
}

export function simulateScenario(
  scenario: Scenario,
  appliedFixIds: string[],
  config: WorkflowSimulationConfig
): { turns: CallTurn[]; metrics: SimulationMetrics } {
  const fixSet = new Set(appliedFixIds);

  const simulatedTurns: CallTurn[] = scenario.turns.map((turn) => {
    const timings: StageTiming = { ...turn.timings };
    let guardrailStatus = turn.guardrailStatus;
    let failureCategory = turn.failureCategory;
    let asrConfidence = turn.asrConfidence;

    if (config.enableStreamingTts && timings.ttsMs > 0) {
      timings.ttsMs = Math.max(45, Math.round(timings.ttsMs * 0.58));
    }

    if (config.enableSpeculativePrefetch && timings.toolApiMs > 0) {
      timings.toolApiMs = Math.max(40, Math.round(timings.toolApiMs * 0.65));
    }

    if (turn.recommendedFix && fixSet.has(turn.recommendedFix.id)) {
      const reduction = Math.abs(turn.recommendedFix.latencyDeltaMs);
      if (timings.toolApiMs >= reduction) {
        timings.toolApiMs -= reduction;
      } else if (timings.llmMs >= reduction) {
        timings.llmMs -= reduction;
      } else {
        timings.sttMs = Math.max(40, timings.sttMs - Math.round(reduction / 2));
        timings.ttsMs = Math.max(45, timings.ttsMs - Math.round(reduction / 2));
      }

      if (turn.recommendedFix.fixesFailure) {
        guardrailStatus = 'pass';
        failureCategory = undefined;
        asrConfidence = Math.max(asrConfidence, 0.96);
      }
    }

    if (turn.toolCall && timings.toolApiMs > config.apiTimeoutMs) {
      guardrailStatus = 'fail';
      failureCategory = 'api_timeout';
    }

    const totalMs = computeTurnTotalMs(timings);
    if (
      totalMs > scenario.slaBudgetMs &&
      guardrailStatus === 'pass' &&
      turn.speaker === 'agent'
    ) {
      guardrailStatus = 'warn';
      failureCategory = 'latency_sla';
    }

    return {
      ...turn,
      timings,
      guardrailStatus,
      failureCategory,
      asrConfidence,
    };
  });

  const agentTurns = simulatedTurns.filter((t) => t.speaker === 'agent');
  const agentLatencies = agentTurns.map((t) => computeTurnTotalMs(t.timings));
  const avgLatencyMs =
    agentLatencies.length > 0
      ? Math.round(
          agentLatencies.reduce((acc, v) => acc + v, 0) / agentLatencies.length
        )
      : 0;
  const p95LatencyMs = computeP95(agentLatencies);

  const slaBreachCount = agentTurns.filter(
    (t) => computeTurnTotalMs(t.timings) > scenario.slaBudgetMs
  ).length;
  const failedTurnsCount = simulatedTurns.filter(
    (t) => t.guardrailStatus === 'fail'
  ).length;
  const warnTurnsCount = simulatedTurns.filter(
    (t) => t.guardrailStatus === 'warn'
  ).length;

  const baseContainment = 96;
  const containmentPenalty =
    failedTurnsCount * 18 +
    warnTurnsCount * 5 +
    (config.fallbackMode === 'transfer_human' ? failedTurnsCount * 6 : 0);
  const containmentRatePct = Math.max(
    42,
    Math.min(99, baseContainment - containmentPenalty)
  );

  const piiBonus = config.piiRedactionEnabled ? 0 : -22;
  const compliancePenalty = failedTurnsCount * 12;
  const complianceScorePct = Math.max(
    50,
    Math.min(100, 100 + piiBonus - compliancePenalty)
  );

  const avgAsrConfidence =
    simulatedTurns.length > 0
      ? Number(
          (
            simulatedTurns.reduce((sum, t) => sum + t.asrConfidence, 0) /
            simulatedTurns.length
          ).toFixed(2)
        )
      : 0;

  return {
    turns: simulatedTurns,
    metrics: {
      totalTurns: simulatedTurns.length,
      avgLatencyMs,
      p95LatencyMs,
      slaBreachCount,
      failedTurnsCount,
      containmentRatePct,
      complianceScorePct,
      avgAsrConfidence,
    },
  };
}

function maskStringValue(key: string, val: string): string {
  const lowerKey = key.toLowerCase();
  if (lowerKey.includes('tckn') || /^\d{11}$/.test(val)) {
    return `${val.slice(0, 3)}*****${val.slice(-3)}`;
  }
  if (lowerKey.includes('pan') || lowerKey.includes('card')) {
    return `****-****-****-${val.slice(-4)}`;
  }
  if (lowerKey.includes('iban') || val.startsWith('TR')) {
    return `TR** **** **** **** **${val.slice(-2)}`;
  }
  if (lowerKey.includes('phone') || val.startsWith('+90')) {
    return `+90 5** *** **${val.slice(-2)}`;
  }
  return val;
}

export function redactPiiPayload(payload: unknown, enabled: boolean): unknown {
  if (!enabled || payload === null || payload === undefined) {
    return payload;
  }
  if (Array.isArray(payload)) {
    return payload.map((item) => redactPiiPayload(item, enabled));
  }
  if (typeof payload === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(payload as Record<string, unknown>)) {
      if (typeof v === 'string') {
        out[k] = maskStringValue(k, v);
      } else {
        out[k] = redactPiiPayload(v, enabled);
      }
    }
    return out;
  }
  return payload;
}
