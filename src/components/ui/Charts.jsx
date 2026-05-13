import { memo, useMemo } from "react";
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceArea
} from "recharts";

const CHART_COLORS = ["#10b981", "#06b6d4", "#f59e0b", "#a855f7", "#ef4444", "#3b82f6"];

// ── Custom Tooltip ──────────────────────────────────────────
const CustomTooltip = memo(function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card px-3 py-2.5 border border-white/10 shadow-2xl text-xs space-y-1.5 min-w-[120px]">
      <p className="text-muted-foreground font-medium font-mono text-[10px] uppercase tracking-wider">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color }} />
            <span className="text-muted-foreground">{p.name}</span>
          </div>
          <span className="font-bold font-mono" style={{ color: p.color }}>
            {typeof p.value === "number" ? p.value.toFixed(1) : p.value}
          </span>
        </div>
      ))}
    </div>
  );
});

// ── Area Chart ──────────────────────────────────────────────
export const SensorAreaChart = memo(function SensorAreaChart({
  data, dataKey = "value", color = "#10b981", name = "Value",
  height = 220, optimalMin, optimalMax
}) {
  const gradId = `grad-${dataKey}-${color.replace("#", "")}`;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.25} />
            <stop offset="95%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 6" vertical={false} />
        <XAxis dataKey="time" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={36} />
        <Tooltip content={<CustomTooltip />} />
        {optimalMin !== undefined && optimalMax !== undefined && (
          <ReferenceArea y1={optimalMin} y2={optimalMax} strokeOpacity={0} fill={color} fillOpacity={0.07} />
        )}
        <Area
          type="monotone" dataKey={dataKey} name={name} stroke={color}
          strokeWidth={2} fill={`url(#${gradId})`} dot={false}
          activeDot={{ r: 4, strokeWidth: 0 }}
          animationDuration={600}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
});

// ── Multi-Line Chart ────────────────────────────────────────
export const MultiLineChart = memo(function MultiLineChart({ data, lines = [], height = 240 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
        <CartesianGrid strokeDasharray="3 6" vertical={false} />
        <XAxis dataKey="time" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={36} />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 12 }} />
        {lines.map((line, i) => (
          <Line
            key={line.key} type="monotone" dataKey={line.key} name={line.name}
            stroke={CHART_COLORS[i % CHART_COLORS.length]} strokeWidth={2}
            dot={false} activeDot={{ r: 4, strokeWidth: 0 }}
            animationDuration={600}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
});

// ── Bar Chart ───────────────────────────────────────────────
export const SensorBarChart = memo(function SensorBarChart({
  data, dataKey = "value", color = "#10b981", name = "Value", height = 200
}) {
  const gradId = `bar-${dataKey}-${color.replace("#", "")}`;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.9} />
            <stop offset="95%" stopColor={color} stopOpacity={0.3} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 6" vertical={false} />
        <XAxis dataKey="time" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={36} />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey={dataKey} name={name} fill={`url(#${gradId})`} radius={[3, 3, 0, 0]} maxBarSize={24} animationDuration={600} />
      </BarChart>
    </ResponsiveContainer>
  );
});

// ── NPK Radial Gauge ────────────────────────────────────────
export const NPKRadialChart = memo(function NPKRadialChart({ n = 0, p = 0, k = 0 }) {
  const nutrients = useMemo(() => [
    { label: "N", value: n, color: "#10b981", max: 200 },
    { label: "P", value: p, color: "#06b6d4", max: 100 },
    { label: "K", value: k, color: "#f59e0b", max: 300 },
  ], [n, p, k]);

  return (
    <div className="flex items-center justify-center gap-6">
      {nutrients.map(({ label, value, color, max }) => {
        const pct = Math.min(100, Math.max(0, (value / max) * 100));
        const r = 36, size = 88, sw = 7;
        const circ = 2 * Math.PI * r;
        return (
          <div key={label} className="flex flex-col items-center gap-2">
            <div className="relative" style={{ width: size, height: size }}>
              <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
                <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={sw} />
                <circle
                  cx={size/2} cy={size/2} r={r} fill="none" stroke={color}
                  strokeWidth={sw} strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={circ * (1 - pct / 100)}
                  style={{ transition: "stroke-dashoffset 0.8s ease-out" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-bold font-mono" style={{ color }}>{value}</span>
              </div>
            </div>
            <div className="text-center">
              <p className="text-xs font-bold tracking-widest" style={{ color }}>{label}</p>
              <p className="text-[9px] text-muted-foreground font-mono">mg/kg</p>
            </div>
          </div>
        );
      })}
    </div>
  );
});
