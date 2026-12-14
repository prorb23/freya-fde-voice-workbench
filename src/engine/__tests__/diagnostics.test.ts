import { describe, expect, it } from 'vitest';
import { SCENARIOS } from '../../data/scenarios';
import {
  computeP95,
  computeTurnTotalMs,
  redactPiiPayload,
  simulateScenario,
} from '../diagnostics';
import type { WorkflowSimulationConfig } from '../types';

const baseConfig: WorkflowSimulationConfig = {
  apiTimeoutMs: 800,
  maxRetries: 2,
  enableStreamingTts: false,
  enableSpeculativePrefetch: false,
  piiRedactionEnabled: true,
  fallbackMode: 'transfer_human',
};

describe('diagnostics engine', () => {
  it('computes turn total milliseconds across all pipeline stages', () => {
    expect(
      computeTurnTotalMs({
        sttMs: 120,
        policyRagMs: 40,
        llmMs: 160,
        toolApiMs: 200,
        ttsMs: 130,
      })
    ).toBe(650);
  });

  it('computes P95 latency accurately', () => {
    expect(computeP95([100, 200, 300, 400, 900])).toBe(900);
    expect(computeP95([])).toBe(0);
  });

  it('resolves latency SLA breach when streaming TTS + recommended fix are applied', () => {
    const fraudScenario = SCENARIOS[0];
    const baseline = simulateScenario(fraudScenario, [], baseConfig);
    expect(baseline.metrics.slaBreachCount).toBeGreaterThan(0);

    const fixed = simulateScenario(fraudScenario, ['fix-cf-4'], {
      ...baseConfig,
      enableStreamingTts: true,
      enableSpeculativePrefetch: true,
    });
    expect(fixed.metrics.slaBreachCount).toBe(0);
    expect(fixed.metrics.p95LatencyMs).toBeLessThanOrEqual(
      fraudScenario.slaBudgetMs
    );
    expect(fixed.metrics.containmentRatePct).toBeGreaterThan(
      baseline.metrics.containmentRatePct
    );
  });

  it('flags API timeout when toolApiMs exceeds configured apiTimeoutMs', () => {
    const fraudScenario = SCENARIOS[0];
    const strictTimeout = simulateScenario(fraudScenario, [], {
      ...baseConfig,
      apiTimeoutMs: 150,
    });
    expect(strictTimeout.metrics.failedTurnsCount).toBeGreaterThan(0);
  });

  it('redacts TCKN, card PAN, IBAN, and Turkish phone numbers when enabled', () => {
    const raw = {
      tckn: '28491034912',
      cardPan: '4543601122334821',
      iban: 'TR330006100519786457841326',
      phone: '+905324418812',
      merchant: 'LON-E-COMMERCE-LTD',
    };

    const redacted = redactPiiPayload(raw, true) as Record<string, string>;
    expect(redacted.tckn).toBe('284*****912');
    expect(redacted.cardPan).toBe('****-****-****-4821');
    expect(redacted.iban).toBe('TR** **** **** **** **26');
    expect(redacted.phone).toBe('+90 5** *** **12');
    expect(redacted.merchant).toBe('LON-E-COMMERCE-LTD');

    const unredacted = redactPiiPayload(raw, false) as Record<string, string>;
    expect(unredacted.tckn).toBe(raw.tckn);
  });
});
