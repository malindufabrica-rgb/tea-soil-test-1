import { motion } from "framer-motion";
import { cn } from "../../lib/utils";

/**
 * Animated gauge ring for sensor values.
 * @param {number} value  - 0 to 100
 * @param {string} color  - Tailwind CSS stroke color class or hex
 */
export default function GaugeRing({ value = 0, size = 80, strokeWidth = 6, color = "#10b981", label = "", unit = "" }) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const clampedValue = Math.min(100, Math.max(0, value));
  const offset = circ - (clampedValue / 100) * circ;

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          {/* Track */}
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={strokeWidth} />
          {/* Progress */}
          <motion.circle
            cx={size / 2} cy={size / 2} r={r} fill="none"
            stroke={color} strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circ}
            initial={{ strokeDashoffset: circ }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-sm font-bold mono leading-none" style={{ color }}>
            {clampedValue.toFixed(0)}{unit}
          </span>
        </div>
      </div>
      {label && <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</span>}
    </div>
  );
}
