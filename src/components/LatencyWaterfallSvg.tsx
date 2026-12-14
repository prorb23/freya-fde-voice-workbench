import { computeTurnTotalMs } from '../engine/diagnostics';
import type { StageTiming } from '../engine/types';

interface LatencyWaterfallSvgProps {
  timings: StageTiming;
  slaBudgetMs: number;
}

const STAGES: Array<{
  key: keyof StageTiming;
  label: string;
  color: string;
}> = [
  { key: 'sttMs', label: 'STT', color: '#38bdf8' },
  { key: 'policyRagMs', label: 'Policy RAG', color: '#a78bfa' },
  { key: 'llmMs', label: 'LLM', color: '#818cf8' },
  { key: 'toolApiMs', label: 'Bank API', color: '#f59e0b' },
  { key: 'ttsMs', label: 'TTS', color: '#34d399' },
];

export function LatencyWaterfallSvg({
  timings,
  slaBudgetMs,
}: LatencyWaterfallSvgProps) {
  const totalMs = computeTurnTotalMs(timings);
  const maxAxis = Math.max(slaBudgetMs * 1.25, totalMs * 1.1, 400);
  const width = 520;
  const height = 148;
  const labelWidth = 84;
  const barAreaWidth = width - labelWidth - 56;
  const slaX = labelWidth + (slaBudgetMs / maxAxis) * barAreaWidth;

  let runningOffset = 0;

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-medium text-slate-300">
          Turn Pipeline Waterfall
        </span>
        <span
          className={`font-mono tabular-nums ${
            totalMs > slaBudgetMs ? 'text-amber-400' : 'text-emerald-400'
          }`}
        >
          Total: {totalMs} ms (SLA {slaBudgetMs} ms)
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="Turn latency waterfall"
      >
        <line
          x1={slaX}
          y1={6}
          x2={slaX}
          y2={height - 14}
          stroke="#f43f5e"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <text
          x={slaX}
          y={height - 2}
          textAnchor="middle"
          fill="#fb7185"
          fontSize="10"
          fontFamily="monospace"
        >
          SLA {slaBudgetMs}ms
        </text>

        {STAGES.map((stage, idx) => {
          const ms = timings[stage.key];
          const y = 12 + idx * 24;
          const x = labelWidth + (runningOffset / maxAxis) * barAreaWidth;
          const barW = Math.max(ms > 0 ? 4 : 0, (ms / maxAxis) * barAreaWidth);
          runningOffset += ms;

          return (
            <g key={stage.key}>
              <text
                x={0}
                y={y + 12}
                fill="#94a3b8"
                fontSize="11"
                fontFamily="sans-serif"
              >
                {stage.label}
              </text>
              <rect
                x={labelWidth}
                y={y + 2}
                width={barAreaWidth}
                height={14}
                rx={3}
                fill="#0f172a"
              />
              {barW > 0 && (
                <rect
                  x={x}
                  y={y + 2}
                  width={barW}
                  height={14}
                  rx={3}
                  fill={stage.color}
                />
              )}
              <text
                x={labelWidth + barAreaWidth + 8}
                y={y + 12}
                fill={ms > 0 ? '#e2e8f0' : '#475569'}
                fontSize="11"
                fontFamily="monospace"
              >
                {ms}ms
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
