export type GuardrailStatus = 'pass' | 'warn' | 'fail';

export type FailureCategory =
  | 'latency_sla'
  | 'asr_phonetic'
  | 'api_timeout'
  | 'policy_hallucination'
  | 'barge_in_race';

export type FallbackAction =
  | 'transfer_human'
  | 'retry_cached'
  | 'deterministic_script';

export interface StageTiming {
  sttMs: number;
  policyRagMs: number;
  llmMs: number;
  toolApiMs: number;
  ttsMs: number;
}

export interface ToolCallTrace {
  endpoint: string;
  method: 'GET' | 'POST';
  status: number;
  durationMs: number;
  requestPayload: Record<string, unknown>;
  responsePayload: Record<string, unknown>;
  errorCode?: string;
}

export interface RecommendedFix {
  id: string;
  label: string;
  latencyDeltaMs: number;
  fixesFailure: boolean;
  description: string;
}

export interface CallTurn {
  id: string;
  turnNumber: number;
  speaker: 'customer' | 'agent';
  language: 'TR' | 'EN';
  transcript: string;
  correctedTranscript?: string;
  asrConfidence: number;
  bargeIn: boolean;
  intent: string;
  timings: StageTiming;
  toolCall?: ToolCallTrace;
  guardrailStatus: GuardrailStatus;
  guardrailNote?: string;
  failureCategory?: FailureCategory;
  rootCause?: string;
  recommendedFix?: RecommendedFix;
}

export interface WorkflowNode {
  id: string;
  stage: 'Intent' | 'Guardrail' | 'Bank API' | 'Fallback' | 'TTS';
  label: string;
  endpoint?: string;
  timeoutMs: number;
  retries: number;
  fallbackAction: FallbackAction;
  piiFields: string[];
}

export interface Scenario {
  id: string;
  title: string;
  customerSegment: 'Retail Banking' | 'Auto Insurance' | 'Mortgage & Lending';
  deploymentMode: 'On-Prem Bank DC (Air-Gapped)' | 'VPC Dedicated';
  languageSummary: string;
  slaBudgetMs: number;
  turns: CallTurn[];
  workflowNodes: WorkflowNode[];
}

export interface WorkflowSimulationConfig {
  apiTimeoutMs: number;
  maxRetries: number;
  enableStreamingTts: boolean;
  enableSpeculativePrefetch: boolean;
  piiRedactionEnabled: boolean;
  fallbackMode: FallbackAction;
}

export interface SimulationMetrics {
  totalTurns: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  slaBreachCount: number;
  failedTurnsCount: number;
  containmentRatePct: number;
  complianceScorePct: number;
  avgAsrConfidence: number;
}

export interface ChecklistItem {
  id: string;
  category:
    | 'Infrastructure'
    | 'Telephony & Audio'
    | 'Core Banking API'
    | 'Compliance (KVKK/BDDK)';
  title: string;
  detail: string;
  owner: 'Freya FDE' | 'Bank Infra' | 'Joint';
  critical: boolean;
  checked: boolean;
}
