import { useState, useCallback, useRef, useEffect, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity, Wifi, Clock, Droplets, Thermometer, Zap,
  Database, RefreshCw, SlidersHorizontal, Leaf,
  AlertTriangle, Loader2, Target, LineChart, Server,
  Scan, FlaskConical, Sprout
} from "lucide-react";
import AppLayout from "../../components/layout/AppLayout";
import toast from "react-hot-toast";
import { useSensorData } from "../../contexts/SensorDataContext";
import ConnectionGateway from "./ConnectionGateway";
import ExportMenu from "../../components/dashboard/ExportMenu";

// ─── Helpers ────────────────────────────────────────────────────────────────
function formatUptime(sec) {
  if (!sec) return "—";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${h > 0 ? h + "h " : ""}${m}m`;
}

// ─── MetricCard ─────────────────────────────────────────────────────────────
const MetricCard = memo(function MetricCard({ icon: Icon, label, value, unit, color, scanning }) {
  return (
    <div className={`telemetry-card group transition-opacity duration-300 ${scanning ? "opacity-40 animate-pulse" : ""}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Icon className="w-4 h-4 flex-shrink-0" style={{ color }} />
          <span className="text-[10px] font-semibold uppercase tracking-wider">{label}</span>
        </div>
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-2xl font-bold font-mono tabular-nums" style={{ color }}>
          {value ?? "—"}
        </span>
        {unit && <span className="text-xs text-muted-foreground">{unit}</span>}
      </div>
    </div>
  );
});

// ─── NPK Profiler ────────────────────────────────────────────────────────────
const NPKProfiler = memo(function NPKProfiler({ n, p, k, saturated, scanning }) {
  const nutrients = [
    { key: "N", label: "Nitrogen",   value: n, color: "#10b981", max: 200, unit: "mg/kg" },
    { key: "P", label: "Phosphorus", value: p, color: "#06b6d4", max: 100, unit: "mg/kg" },
    { key: "K", label: "Potassium",  value: k, color: "#f59e0b", max: 300, unit: "mg/kg" },
  ];
  return (
    <div className={`glass-card p-5 relative overflow-hidden transition-opacity duration-300 ${scanning ? "opacity-40 animate-pulse" : ""}`}>
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-purple-500/40 to-transparent" />
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <LineChart className="w-4 h-4 text-purple-400" />
          Macronutrient Profiler (NPK)
        </h3>
        {saturated && (
          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-red-500/15 border border-red-500/30 text-red-400 animate-pulse">
            Sensor Saturated
          </span>
        )}
      </div>
      <div className="grid grid-cols-3 gap-4">
        {nutrients.map(({ key, label, value, color, max, unit }) => {
          const pct = Math.min(100, ((value || 0) / max) * 100);
          return (
            <div key={key}>
              <p className="text-[10px] font-medium text-muted-foreground mb-1">{label} ({key})</p>
              <div className="flex items-baseline gap-1.5 mb-2">
                <span className="text-2xl font-bold font-mono tabular-nums" style={{ color: saturated ? "#ef4444" : color }}>
                  {value || 0}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono">{unit}</span>
              </div>
              <div className="npk-bar">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out"
                  style={{
                    width: `${pct}%`,
                    background: saturated ? "#ef4444" : color,
                    boxShadow: saturated ? "none" : `0 0 8px ${color}60`
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});

// ─── Soil Health Gauge ───────────────────────────────────────────────────────
function computeHealthScore(d) {
  if (!d) return { score: 0, status: "No Data", color: "#64748b" };
  let score = 0, weight = 0;
  if (d.moisture !== undefined) {
    score += (d.moisture >= 45 && d.moisture <= 60 ? 100 : d.moisture >= 35 && d.moisture <= 75 ? 60 : 20) * 1.5;
    weight += 1.5;
  }
  if (d.ph !== undefined) {
    score += (d.ph >= 4.5 && d.ph <= 5.5 ? 100 : d.ph >= 4.0 && d.ph <= 5.8 ? 60 : 10) * 2;
    weight += 2;
  }
  if (d.nitrogen !== undefined) {
    score += (d.nitrogen >= 35 && d.nitrogen <= 80 ? 100 : d.nitrogen >= 20 ? 60 : 20) * 1.5;
    weight += 1.5;
  }
  if (d.ec !== undefined) {
    score += (d.ec >= 1.0 && d.ec <= 2.5 ? 100 : d.ec >= 0.5 && d.ec <= 3.0 ? 60 : 20);
    weight += 1;
  }
  const final = weight > 0 ? Math.round(score / weight) : 0;
  const status = final >= 85 ? "Excellent" : final >= 70 ? "Stable" : final >= 50 ? "Warning" : "Critical";
  const color  = final >= 85 ? "#10b981"  : final >= 70 ? "#06b6d4" : final >= 50 ? "#f59e0b" : "#ef4444";
  return { score: final, status, color };
}

const SoilHealthGauge = memo(function SoilHealthGauge({ data }) {
  const { score, status, color } = computeHealthScore(data);
  const r = 70, circ = 2 * Math.PI * r;
  const offset = circ - (circ * score) / 100;
  return (
    <div className="glass-card p-5 relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent" />
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <Target className="w-4 h-4 text-emerald-400" />
          Soil Health Index
        </h3>
        <span
          className="text-[10px] font-bold uppercase px-2 py-0.5 rounded border"
          style={{ color, backgroundColor: `${color}15`, borderColor: `${color}40` }}
        >
          {status}
        </span>
      </div>
      <div className="flex items-center justify-center py-2">
        <div className="relative">
          <svg width={160} height={160} style={{ transform: "rotate(-90deg)" }}>
            <circle cx={80} cy={80} r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={10} />
            <circle
              cx={80} cy={80} r={r} fill="none" stroke={color}
              strokeWidth={10} strokeLinecap="round"
              strokeDasharray={circ} strokeDashoffset={offset}
              style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.4,0,0.2,1)", filter: `drop-shadow(0 0 8px ${color}60)` }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-bold tabular-nums" style={{ color }}>{score}</span>
            <span className="text-[10px] text-muted-foreground font-mono">/ 100</span>
          </div>
        </div>
      </div>
    </div>
  );
});

// ─── Scanning Banner ─────────────────────────────────────────────────────────
function ScanningBanner({ countdown }) {
  return (
    <AnimatePresence>
      <motion.div
        key="scanning-banner"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.25 }}
        className="glass-card p-4 border border-cyan-500/30 bg-cyan-500/5 flex items-center gap-3 relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />
        {/* Animated scan line */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
          <div className="animate-scan absolute left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
        </div>
        <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center flex-shrink-0">
          <Scan className="w-5 h-5 text-cyan-400 animate-pulse" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-cyan-300">Soil Analysis In Progress</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Hardware is scanning the sensor array. Live values will update on completion.
          </p>
        </div>
        {countdown > 0 && (
          <div className="flex-shrink-0 text-right">
            <span className="text-2xl font-bold font-mono tabular-nums text-cyan-400">{countdown}</span>
            <span className="block text-[10px] text-muted-foreground font-mono">seconds</span>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

// ─── Hardware Control Panel ───────────────────────────────────────────────────
const HardwareControl = memo(function HardwareControl({ data, sendCommand, forceSyncData }) {
  const [isUpdatingMode, setIsUpdatingMode] = useState(false);
  const [calibInput, setCalibInput]         = useState({ n: "", p: "", k: "" });
  const [isCalibrating, setIsCalibrating]   = useState(false);

  // Strict boolean evaluation — never default to wrong visual state
  const isScientific = data.enable_science === true && data.dilution_factor !== 10;
  const isCompost    = data.dilution_factor === 10;
  const isOrganic    = data.estimate_organic === true;
  const isNormal     = !isScientific && !isCompost;

  /**
   * handleModeChange — wraps sendCommand (which uses no-cors internally,
   * the real iframe-equivalent for ESP32 hardware redirects).
   */
  const handleModeChange = useCallback(async (modeType, isOrganicToggle = false) => {
    setIsUpdatingMode(true);
    try {
      const payload = { command: "SET_MODE" };
      if (isOrganicToggle) {
        payload.organic = !data.estimate_organic;
      } else {
        payload.mode = modeType;
      }
      await sendCommand(payload);
      await forceSyncData();
      toast.success("Hardware mode updated", {
        iconTheme: { primary: "#10b981", secondary: "#0f172a" }
      });
    } catch {
      toast.error("Command failed — check connection");
    } finally {
      setIsUpdatingMode(false);
    }
  }, [data.estimate_organic, sendCommand, forceSyncData]);

  const submitCalibration = useCallback(async (e) => {
    e.preventDefault();
    setIsCalibrating(true);
    try {
      const payload = { command: "CALIBRATE" };
      if (calibInput.n) payload.targetN = calibInput.n;
      if (calibInput.p) payload.targetP = calibInput.p;
      if (calibInput.k) payload.targetK = calibInput.k;
      await sendCommand(payload);
      toast.success("Calibration applied");
      setCalibInput({ n: "", p: "", k: "" });
    } catch {
      toast.error("Calibration failed");
    } finally {
      setIsCalibrating(false);
    }
  }, [calibInput, sendCommand]);

  // Mode button definitions — active state strictly from booleans
  const modeBtns = [
    {
      key: "normal",
      label: "Raw Telemetry",
      icon: Database,
      active: isNormal,
      color: "cyan",
      colorHex: "#06b6d4",
      onClick: () => handleModeChange("normal"),
    },
    {
      key: "science",
      label: "Bio-Model Analysis",
      icon: FlaskConical,
      active: isScientific,
      color: "purple",
      colorHex: "#a855f7",
      onClick: () => handleModeChange("science"),
    },
    {
      key: "compost",
      label: "Compost Mode (×10)",
      icon: Sprout,
      active: isCompost,
      color: "amber",
      colorHex: "#f59e0b",
      onClick: () => handleModeChange("compost"),
    },
  ];

  return (
    <div className="glass-card p-5 relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-500/30 to-transparent" />
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2 mb-5">
        <SlidersHorizontal className="w-4 h-4" />
        Hardware Control &amp; Calibration
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Mode Selection */}
        <div>
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-3">
            Calculation Engine
          </p>
          <div className={`space-y-2 transition-opacity ${isUpdatingMode ? "opacity-50 pointer-events-none" : ""}`}>
            {modeBtns.map(({ key, label, icon: Icon, active, colorHex, onClick }) => (
              <button
                key={key}
                onClick={onClick}
                disabled={isUpdatingMode}
                className="w-full px-4 py-2.5 rounded-xl border text-xs text-left transition-all flex items-center justify-between font-medium"
                style={active ? {
                  backgroundColor: `${colorHex}18`,
                  borderColor: `${colorHex}50`,
                  color: colorHex,
                } : {
                  backgroundColor: "rgba(255,255,255,0.03)",
                  borderColor: "rgba(255,255,255,0.08)",
                  color: "hsl(215 20% 55%)",
                }}
              >
                <span className="flex items-center gap-2">
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </span>
                {isUpdatingMode && active
                  ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  : active
                  ? <span className="text-[9px] font-bold uppercase opacity-70">Active</span>
                  : null
                }
              </button>
            ))}

            {/* Organic Toggle */}
            <div className={`flex items-center justify-between px-4 py-2.5 rounded-xl border transition-all ${
              isOrganic ? "bg-emerald-500/10 border-emerald-500/30" : "bg-white/[0.03] border-white/[0.08]"
            }`}>
              <span className={`text-xs font-medium ${isOrganic ? "text-emerald-400" : "text-muted-foreground"}`}>
                Organic Extrapolation (×5)
              </span>
              <button
                onClick={() => handleModeChange(null, true)}
                disabled={isUpdatingMode}
                className={`relative w-9 h-5 rounded-full transition-colors duration-200 ${isOrganic ? "bg-emerald-500" : "bg-white/10"} disabled:opacity-50`}
              >
                <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all duration-200 ${isOrganic ? "right-0.5" : "left-0.5"}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Calibration */}
        <div>
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-3">
            Hardware Calibration (mg/kg)
          </p>
          <form onSubmit={submitCalibration} className={`space-y-2 transition-opacity ${isCalibrating ? "opacity-50 pointer-events-none" : ""}`}>
            <input
              type="number" placeholder="Target N (Nitrogen)"
              value={calibInput.n}
              onChange={e => setCalibInput(p => ({ ...p, n: e.target.value }))}
              className="form-input"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number" placeholder="Target P"
                value={calibInput.p}
                onChange={e => setCalibInput(p => ({ ...p, p: e.target.value }))}
                className="form-input"
              />
              <input
                type="number" placeholder="Target K"
                value={calibInput.k}
                onChange={e => setCalibInput(p => ({ ...p, k: e.target.value }))}
                className="form-input"
              />
            </div>
            <button type="submit" className="btn-ghost w-full justify-center" disabled={isCalibrating}>
              {isCalibrating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isCalibrating ? "Applying…" : "Push Calibration"}
            </button>
          </form>
          <p className="text-[10px] text-muted-foreground mt-3 font-mono text-center">
            Multipliers: N×{data.calib_n || 1.0} · P×{data.calib_p || 1.0} · K×{data.calib_k || 1.0}
          </p>
        </div>
      </div>
    </div>
  );
});

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function LiveSensorHub() {
  const {
    sensorData,
    connectionStatus,
    strategy,
    refreshData,
    forceSyncData,
    sendCommand,
    isSyncing,
    syncTime,
  } = useSensorData();

  if (connectionStatus !== "CONNECTED" || !sensorData) {
    return <AppLayout><ConnectionGateway /></AppLayout>;
  }

  const d         = sensorData;
  const isCloud   = strategy?.type === "CLOUD";
  const deviceIp  = strategy?.config?.ipAddress || "192.168.4.1";
  const isScanning = d.scanning === true;

  // Active mode badge
  const isScientific = d.enable_science === true && d.dilution_factor !== 10;
  const isCompost    = d.dilution_factor === 10;
  const isOrganic    = d.estimate_organic === true;
  const modeLabel = isScientific ? "Bio-Model" : isCompost ? "Compost ×10" : isOrganic ? "Organic Ext." : "Raw Telemetry";
  const modeColor = isScientific ? "#a855f7" : isCompost ? "#f59e0b" : isOrganic ? "#10b981" : "#06b6d4";

  const envMetrics = [
    { icon: Droplets,    label: "Moisture",    value: d.moisture?.toFixed(1),    unit: "%",     color: "#10b981" },
    { icon: Thermometer, label: "Temperature", value: d.temperature?.toFixed(1), unit: "°C",    color: "#f59e0b" },
    { icon: Zap,         label: "EC",          value: d.ec?.toFixed(2),          unit: "µS/cm", color: "#06b6d4" },
    { icon: Database,    label: "pH Level",    value: d.ph?.toFixed(2),          unit: "",      color: d.ph >= 4.5 && d.ph <= 5.5 ? "#10b981" : "#f59e0b" },
  ];

  return (
    <AppLayout>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-5 pb-8"
      >
        {/* ── Mission Header ── */}
        <div className="glass-card p-5 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-emerald-500 via-cyan-500 to-purple-500" />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
                <Server className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white tracking-tight">Live Sensor Hub</h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-muted-foreground font-mono">
                  <span className="flex items-center gap-1.5">
                    <Wifi className="w-3 h-3 text-cyan-400" />
                    <span className="text-cyan-400 font-semibold">
                      {isCloud ? "CLOUD SYNC" : `AP: ${deviceIp}`}
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3 h-3" />
                    UPTIME: {formatUptime(d.uptime)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <RefreshCw className="w-3 h-3" />
                    SYNC: {syncTime || d.local_timestamp || "–"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Active Mode Badge */}
              <span
                className="px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border flex items-center gap-1.5"
                style={{ color: modeColor, backgroundColor: `${modeColor}15`, borderColor: `${modeColor}40` }}
              >
                <Activity className="w-3.5 h-3.5" />
                {modeLabel}
              </span>

              <button
                id="btn-force-sync"
                onClick={forceSyncData}
                disabled={isSyncing}
                className="btn-ghost text-cyan-400 border-cyan-500/30 hover:border-cyan-500/50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
                {isSyncing ? "Syncing…" : "Force Sync"}
              </button>

              {/* ExportMenu — z-[100] absolute dropdown, no onBlur trap */}
              <ExportMenu sensorData={d} label="realtime" period="Current Reading" />
            </div>
          </div>
        </div>

        {/* ── Scanning Banner (animated, shown when hardware is actively scanning) ── */}
        {isScanning && <ScanningBanner countdown={d.countdown ?? 0} />}

        {/* ── NPK Saturation Warning ── */}
        {d.npk_saturated && (
          <div className="glass-card p-4 border border-red-500/30 bg-red-500/5 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-red-400">Sensor Saturation Detected</p>
              <p className="text-xs text-muted-foreground">NPK readings may be unreliable. High salinity or soil contamination possible.</p>
            </div>
          </div>
        )}

        {/* ── Main Grid ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

          {/* LEFT — Health Gauge + Diagnostics */}
          <div className="lg:col-span-4 space-y-5">
            <SoilHealthGauge data={d} />

            <div className="glass-card p-5">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                <Leaf className="w-4 h-4 text-emerald-400" />
                System Diagnostics
              </h3>
              <div className="space-y-3">
                {[
                  { label: "Scanning",  value: d.scanning ? "Active" : "Idle",           ok: !d.scanning },
                  { label: "Countdown", value: d.countdown > 0 ? `${d.countdown}s` : "Ready", ok: d.countdown === 0 },
                  { label: "Mode",      value: d.mode || "normal",                        ok: true },
                  { label: "Dilution",  value: `×${d.dilution_factor || 1}`,              ok: d.dilution_factor === 1 },
                ].map(({ label, value, ok }) => (
                  <div key={label} className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground font-medium">{label}</span>
                    <span className={`font-mono font-semibold ${ok ? "text-emerald-400" : "text-amber-400"}`}>{value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT — Metrics + NPK + Control */}
          <div className="lg:col-span-8 space-y-5">
            {/* Environmental Metrics — pulse + dim when scanning */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {envMetrics.map(metric => (
                <MetricCard key={metric.label} {...metric} scanning={isScanning} />
              ))}
            </div>

            <NPKProfiler
              n={d.nitrogen}
              p={d.phosphorus}
              k={d.potassium}
              saturated={d.npk_saturated}
              scanning={isScanning}
            />

            <HardwareControl
              data={d}
              sendCommand={sendCommand}
              forceSyncData={forceSyncData}
            />
          </div>
        </div>
      </motion.div>
    </AppLayout>
  );
}
