import { formatDistance, formatDuration, formatPace } from "@/lib/format";

export function BarChart({
  values,
  labels,
  color = "#12624f",
  unit = "m",
}: {
  values: number[];
  labels: string[];
  color?: string;
  unit?: string;
}) {
  const max = Math.max(1, ...values);
  const width = 620;
  const height = 190;
  const barWidth = Math.min(38, (width - 40) / Math.max(values.length, 1) - 6);
  const gap = (width - 40 - barWidth * values.length) / Math.max(values.length + 1, 1);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-48 w-full" role="img" aria-label={`Bar chart of ${unit} over ${values.length} periods`}>
      {[0, 0.5, 1].map((fraction) => (
        <line
          key={fraction}
          x1={20}
          x2={width - 20}
          y1={height - 30 - fraction * (height - 60)}
          y2={height - 30 - fraction * (height - 60)}
          stroke="#dde3dc"
          strokeWidth="1"
        />
      ))}
      {values.map((value, index) => {
        const barHeight = Math.max(2, (value / max) * (height - 65));
        const x = 20 + gap + index * (barWidth + gap);
        return (
          <g key={index}>
            <rect x={x} y={height - 30 - barHeight} width={barWidth} height={barHeight} rx="3" fill={color} opacity={index === values.length - 1 ? 1 : 0.65} />
            <text x={x + barWidth / 2} y={height - 12} textAnchor="middle" className="fill-muted text-[10px]">
              {labels[index]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function AreaChart({ values, color = "#bd5730" }: { values: number[]; color?: string }) {
  if (values.length < 2) {
    return <p className="py-10 text-center text-sm text-muted">No elevation data for this route.</p>;
  }
  const width = 640;
  const height = 120;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(1, max - min);
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * (width - 8) + 4;
    const y = height - 12 - ((value - min) / range) * (height - 30);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-28 w-full" role="img" aria-label="Elevation profile">
      <polygon points={`4,${height - 8} ${points.join(" ")} ${width - 4},${height - 8}`} fill={color} opacity="0.14" />
      <polyline points={points.join(" ")} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <text x="6" y="14" className="fill-muted text-[10px]">{Math.round(max)} m high</text>
      <text x="6" y={height - 18} className="fill-muted text-[10px]">{Math.round(min)} m low</text>
    </svg>
  );
}

export function ProgressBar({ percent, color = "#12624f" }: { percent: number; color?: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-mist" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, Math.max(0, percent))}%`, backgroundColor: color }} />
    </div>
  );
}

export function MetricTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-mist bg-card p-4">
      <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">{label}</p>
      <p className="num mt-2 text-2xl font-semibold text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="topo rounded-xl border border-dashed border-mist bg-card px-6 py-12 text-center">
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function formatWeekLabel(key: string) {
  return key.slice(-2);
}

export { formatDistance, formatDuration, formatPace };
