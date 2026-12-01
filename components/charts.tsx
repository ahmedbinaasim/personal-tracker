"use client";

/** Small, dependency-free SVG charts in the app's palette. */

export function DayBars({
  days,
  values,
  goal,
  format,
  labels,
}: {
  days: string[];
  values: number[];
  goal: number;
  format: (v: number) => string;
  labels: string[];
}) {
  const max = Math.max(goal * 1.15, ...values, 1);
  const H = 110;
  const goalY = H - (goal / max) * H;
  return (
    <figure>
      <div className="relative" style={{ height: H }}>
        <div className="absolute inset-x-0 border-t border-dashed border-glow/35" style={{ top: goalY }} aria-hidden />
        <div className="absolute inset-0 flex items-end gap-2">
          {values.map((v, i) => {
            const met = v >= goal && goal > 0;
            return (
              <div key={days[i]} className="flex h-full flex-1 flex-col justify-end" title={`${labels[i]}: ${format(v)}`}>
                <div
                  className={`rounded-t-[6px] transition-[height] duration-500 ${met ? "bg-gold" : "bg-glow/70"}`}
                  style={{ height: `${Math.max(v > 0 ? 3 : 0, (v / max) * 100)}%` }}
                />
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-2 flex gap-2">
        {labels.map((l, i) => (
          <span key={days[i]} className="flex-1 text-center text-[11.5px] text-faint">
            {l}
          </span>
        ))}
      </div>
      <figcaption className="sr-only">
        {labels.map((l, i) => `${l} ${format(values[i])}`).join(", ")}. Goal {format(goal)}.
      </figcaption>
    </figure>
  );
}

export function TrendLine({ points, unit }: { points: { label: string; value: number }[]; unit: string }) {
  if (points.length < 2) return null;
  const W = 320;
  const H = 120;
  const pad = 8;
  const vals = points.map((p) => p.value);
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const span = Math.max(hi - lo, 1);
  const xy = points.map((p, i) => [pad + (i / (points.length - 1)) * (W - pad * 2), pad + (1 - (p.value - lo) / span) * (H - pad * 2)] as const);
  const d = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = `${d} L${xy[xy.length - 1][0].toFixed(1)} ${H} L${xy[0][0].toFixed(1)} ${H} Z`;
  const last = xy[xy.length - 1];
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[120px] w-full overflow-visible" role="img" aria-label={`Trend from ${points[0].value} to ${points[points.length - 1].value} ${unit}`}>
        <defs>
          <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: "var(--glow)", stopOpacity: 0.28 }} />
            <stop offset="100%" style={{ stopColor: "var(--glow)", stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#trend-fill)" />
        <path d={d} fill="none" style={{ stroke: "var(--glow)" }} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={last[0]} cy={last[1]} r="4" style={{ fill: "var(--glow)", filter: "drop-shadow(0 0 6px rgba(137,207,240,.8))" }} />
      </svg>
      <figcaption className="mt-1 flex justify-between text-[12px] text-faint">
        <span>
          {points[0].label} · {points[0].value} {unit}
        </span>
        <span>
          {points[points.length - 1].label} · {points[points.length - 1].value} {unit}
        </span>
      </figcaption>
    </figure>
  );
}
