"use client";

import type { HealthPoint } from "@/lib/types";

interface SparklineProps {
  points: HealthPoint[];
  accentColor?: string;
  height?: number;
  showBars?: boolean;
}

export function Sparkline({
  points,
  accentColor = "#2dd4bf",
  height = 36,
  showBars = false,
}: SparklineProps) {
  if (!points || points.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-white/5 bg-white/[0.02] text-[11px] font-mono text-slate-500"
        style={{ height }}
      >
        —
      </div>
    );
  }

  if (showBars) {
    return (
      <div className="flex items-end gap-1" style={{ height }}>
        {points.slice(-16).map((pt) => {
          const barColor =
            pt.status === "online"
              ? "bg-emerald-400/85 hover:bg-emerald-300"
              : pt.status === "degraded"
                ? "bg-amber-400/85 hover:bg-amber-300"
                : "bg-rose-500/85 hover:bg-rose-400";
          return (
            <div
              key={pt.id}
              title={`${pt.status.toUpperCase()} • ${pt.latencyMs}ms • ${new Date(pt.checkedAt).toLocaleTimeString()}`}
              className={`flex-1 rounded-sm transition-all ${barColor}`}
              style={{
                height: `${Math.max(28, Math.min(100, 100 - Math.min(pt.latencyMs, 600) / 10))}%`,
              }}
            />
          );
        })}
      </div>
    );
  }

  const width = 180;
  const pad = 4;
  const latencies = points.map((p) => p.latencyMs);
  const minVal = Math.min(...latencies);
  const maxVal = Math.max(...latencies, minVal + 20);
  const span = maxVal - minVal || 1;

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : pad + (idx / (points.length - 1)) * (width - pad * 2);
    const norm = (p.latencyMs - minVal) / span;
    const y = height - pad - norm * (height - pad * 2);
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x} ${c.y}`)
    .join(" ");
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height} L ${coords[0].x} ${height} Z`;
  const gradId = `spark-${accentColor.replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full overflow-visible"
      style={{ height }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accentColor} stopOpacity="0.32" />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={accentColor}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={coords[coords.length - 1].x}
        cy={coords[coords.length - 1].y}
        r="2.6"
        fill="#ecfdf5"
        stroke={accentColor}
        strokeWidth="1.5"
      />
    </svg>
  );
}
