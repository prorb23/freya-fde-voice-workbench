import { describe, expect, it } from 'vitest';
import { INITIAL_CHECKLIST, SCENARIOS } from '../../data/scenarios';
import { simulateScenario } from '../diagnostics';
import { computeReadinessScore, generateHandoffSpec } from '../readiness';

describe('readiness engine', () => {
  it('reports BLOCKED when critical checklist items remain unchecked', () => {
    const summary = computeReadinessScore(INITIAL_CHECKLIST);
    expect(summary.status).toBe('BLOCKED');
    expect(summary.criticalCompleted).toBeLessThan(summary.criticalTotal);
  });

  it('reports READY when all checklist items are checked', () => {
    const allDone = INITIAL_CHECKLIST.map((item) => ({
      ...item,
      checked: true,
    }));
    const summary = computeReadinessScore(allDone);
    expect(summary.status).toBe('READY');
    expect(summary.scorePct).toBe(100);
  });

  it('generates a markdown handoff spec with scenario KPIs and blockers', () => {
    const scenario = SCENARIOS[0];
    const config = {
      apiTimeoutMs: 800,
      maxRetries: 2,
      enableStreamingTts: true,
      enableSpeculativePrefetch: false,
      piiRedactionEnabled: true,
      fallbackMode: 'transfer_human' as const,
    };
    const { metrics } = simulateScenario(scenario, [], config);
    const spec = generateHandoffSpec(
      scenario,
      metrics,
      config,
      INITIAL_CHECKLIST
    );

    expect(spec).toContain('Freya FDE Deployment Handoff Spec');
    expect(spec).toContain(scenario.title);
    expect(spec).toContain('Blocking Critical Items');
  });
});
