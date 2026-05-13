import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "../../lib/utils";

const SEVERITY_COLORS = {
  good: { bg: "bg-emerald-500/10", border: "border-emerald-500/20", text: "text-emerald-400", glow: "glow-green" },
  warning: { bg: "bg-amber-500/10", border: "border-amber-500/20", text: "text-amber-400", glow: "glow-amber" },
  critical: { bg: "bg-red-500/10", border: "border-red-500/20", text: "text-red-400", glow: "glow-red" },
  info: { bg: "bg-cyan-500/10", border: "border-cyan-500/20", text: "text-cyan-400", glow: "glow-cyan" },
};

/**
 * SensorCard - displays a single sensor metric with animated value, trend, and glow.
 */
export default function SensorCard({
  icon: Icon,
  label,
  value,
  unit = "",
  severity = "good",
  trend = 0,     // positive = up, negative = down
  subtitle = "",
  delay = 0,
  onClick,
}) {
  const colors = SEVERITY_COLORS[severity] || SEVERITY_COLORS.good;
  const TrendIcon = trend > 0 ? TrendingUp : trend < 0 ? TrendingDown : Minus;
  const trendColor = trend > 0 ? "text-emerald-400" : trend < 0 ? "text-red-400" : "text-muted-foreground";

  const displayVal = value === null || value === undefined ? "—" : typeof value === "number" ? value.toFixed(value % 1 !== 0 ? 1 : 0) : value;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      onClick={onClick}
      className={cn(
        "metric-card border rounded-2xl relative overflow-hidden group",
        colors.bg, colors.border,
        onClick && "cursor-pointer"
      )}
    >
      {/* Background glow on hover */}
      <div className={cn("absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500", colors.glow, "blur-2xl -z-10")} />

      {/* Live pulse dot */}
      <div className="absolute top-3 right-3 flex items-center gap-1.5">
        <div className={cn("w-1.5 h-1.5 rounded-full animate-pulse",
          severity === "critical" ? "bg-red-400" : severity === "warning" ? "bg-amber-400" : "bg-emerald-400")} />
      </div>

      {/* Icon */}
      <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-4", colors.bg, "border", colors.border)}>
        <Icon className={cn("w-5 h-5", colors.text)} />
      </div>

      {/* Value */}
      <div className="space-y-1">
        <p className="metric-label">{label}</p>
        <div className="flex items-end gap-1.5">
          <motion.p
            key={displayVal}
            initial={{ opacity: 0.6, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn("metric-value", colors.text)}
          >
            {displayVal}
          </motion.p>
          {unit && <span className="text-sm text-muted-foreground mb-1 font-mono">{unit}</span>}
        </div>
      </div>

      {/* Trend + subtitle */}
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/5">
        <span className="text-[11px] text-muted-foreground">{subtitle}</span>
        <div className={cn("flex items-center gap-0.5 text-[11px] font-medium", trendColor)}>
          <TrendIcon className="w-3 h-3" />
          <span>{Math.abs(trend).toFixed(1)}</span>
        </div>
      </div>
    </motion.div>
  );
}
