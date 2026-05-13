import { useState, useMemo, memo, useCallback } from "react";
import { motion } from "framer-motion";
import {
  FileText, BarChart2, Activity, TrendingUp,
  Layers, Calendar
} from "lucide-react";
import AppLayout from "../../components/layout/AppLayout";
import { SensorAreaChart, MultiLineChart, SensorBarChart } from "../../components/ui/Charts";
import ExportMenu from "../../components/ui/ExportMenu";
import { useSensor } from "../../contexts/SensorContext";
import { buildTelemetryHistory } from "../../lib/exportEngine";
import { useExport } from "../../hooks/useExport";
import toast from "react-hot-toast";

// ── Period config ─────────────────────────────────────────────
const PERIODS = [
  { value: 7,  label: "7d",  points: 42 },
  { value: 30, label: "30d", points: 60 },
  { value: 90, label: "90d", points: 90 },
];

// ── Stat Card ─────────────────────────────────────────────────
const StatCard = memo(function StatCard({ label, avg, min, max, unit, color, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      className="glass-card p-4"
    >
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">{label}</p>
      <p className={`text-2xl font-bold font-mono tabular-nums ${color}`}>{avg}<span className="text-xs text-muted-foreground ml-1 font-normal">{unit}</span></p>
      <div className="flex items-center gap-3 mt-2 text-[10px] font-mono text-muted-foreground">
        <span>↓ {min}</span>
        <span className="text-white/20">|</span>
        <span>↑ {max}</span>
      </div>
    </motion.div>
  );
});

// ── Compute aggregated stats ──────────────────────────────────
function computeStats(rows) {
  if (!rows.length) return {};
  const numVals = (key) => rows.map(r => parseFloat(r[key])).filter(v => !isNaN(v));
  const agg = (key) => {
    const vals = numVals(key);
    if (!vals.length) return { avg: "—", min: "—", max: "—" };
    return {
      avg: (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2),
      min: Math.min(...vals).toFixed(2),
      max: Math.max(...vals).toFixed(2),
    };
  };
  return {
    moisture:    agg("moisture"),
    temperature: agg("temperature"),
    ph:          agg("ph"),
    ec:          agg("ec"),
    nitrogen:    agg("nitrogen"),
    phosphorus:  agg("phosphorus"),
    potassium:   agg("potassium"),
  };
}

// ── Table headers ─────────────────────────────────────────────
const TABLE_COLS = [
  { key: "date",        label: "Date",        cls: "text-muted-foreground" },
  { key: "time",        label: "Time",        cls: "text-muted-foreground" },
  { key: "potassium",   label: "K (mg/kg)",   cls: "text-amber-400"       },
  { key: "phosphorus",  label: "P (mg/kg)",   cls: "text-cyan-400"        },
  { key: "nitrogen",    label: "N (mg/kg)",   cls: "text-green-400"       },
  { key: "ph",          label: "pH",          cls: "text-purple-400"      },
  { key: "ec",          label: "EC (µS/cm)",  cls: "text-blue-400"        },
  { key: "temperature", label: "Temp (°C)",   cls: "text-orange-400"      },
  { key: "moisture",    label: "Moisture (%)", cls: "text-emerald-400"    },
];

// ─────────────────────────────────────────────────────────────
export default function ReportsPage() {
  const { sensors, devices, selectedDevice } = useSensor();
  const [periodIdx, setPeriodIdx] = useState(1); // default 30d
  const [activeTab, setActiveTab] = useState("overview");

  const period   = PERIODS[periodIdx];
  const device   = devices.find(d => d.id === selectedDevice);

  // Build history using the canonical export engine builder
  const history = useMemo(() => buildTelemetryHistory(
    period.value,
    {
      moisture:    sensors.moisture    ?? 52,
      temperature: sensors.temperature ?? 24,
      ph:          sensors.ph          ?? 5.0,
      ec:          sensors.ec          ?? 1.8,
      nitrogen:    sensors.nitrogen    ?? 55,
      phosphorus:  sensors.phosphorus  ?? 28,
      potassium:   sensors.potassium   ?? 120,
    },
    period.points
  ), [period.value, period.points, sensors.moisture, sensors.temperature, sensors.ph,
      sensors.ec, sensors.nitrogen, sensors.phosphorus, sensors.potassium]);

  const stats = useMemo(() => computeStats(history), [history]);

  // Export hook — passes full history with all 9 fields
  const { exportCSV, exportPDF, isExporting } = useExport({
    data:       history,
    label:      period.label,
    deviceName: device?.name || "All Devices",
    period:     `Last ${period.value} days`,
  });

  const statCards = [
    { key: "moisture",    label: "Moisture",    unit: "%",     color: "text-emerald-400", delay: 0     },
    { key: "temperature", label: "Temperature", unit: "°C",    color: "text-amber-400",   delay: 0.05  },
    { key: "ph",          label: "pH Level",    unit: "pH",    color: "text-purple-400",  delay: 0.1   },
    { key: "ec",          label: "EC",          unit: "µS/cm", color: "text-blue-400",    delay: 0.15  },
    { key: "nitrogen",    label: "Nitrogen",    unit: "mg/kg", color: "text-green-400",   delay: 0.2   },
    { key: "phosphorus",  label: "Phosphorus",  unit: "mg/kg", color: "text-cyan-400",    delay: 0.25  },
    { key: "potassium",   label: "Potassium",   unit: "mg/kg", color: "text-yellow-400",  delay: 0.3   },
  ];

  const tabs = [
    { id: "overview",   label: "Overview",   icon: Activity  },
    { id: "climate",    label: "Climate",    icon: TrendingUp },
    { id: "nutrients",  label: "Nutrients",  icon: Layers    },
    { id: "table",      label: "Data Table", icon: BarChart2  },
  ];

  return (
    <AppLayout>
      {/* ── Header ── */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-purple-400" />
            Telemetry Reports
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {device?.name || "All Devices"} · {history.length} records · {period.label} window
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Period selector */}
          <div className="flex items-center gap-1 glass rounded-xl p-1">
            {PERIODS.map((p, i) => (
              <button
                key={p.label}
                onClick={() => setPeriodIdx(i)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  periodIdx === i
                    ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25"
                    : "text-muted-foreground hover:text-white"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Export dropdown — uses ExportMenu for bulletproof UX */}
          <ExportMenu
            onExportCSV={exportCSV}
            onExportPDF={exportPDF}
            isExporting={isExporting}
            align="right"
            id="btn-export-menu"
          />
        </div>
      </motion.div>

      {/* ── Report Identity Card ── */}
      <div className="glass-card p-4 border border-purple-500/15 bg-purple-500/5 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-purple-500/50 to-transparent" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-purple-400">Soil Telemetry Report</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Idalgashinna Bio Tea Garden · {device?.name || "All Devices"} · Last {period.value} days
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono flex-shrink-0">
            <Calendar className="w-3.5 h-3.5" />
            {new Date().toLocaleDateString("en-CA")} {new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
          </div>
        </div>
      </div>

      {/* ── Statistics Grid ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        {statCards.map(({ key, label, unit, color, delay }) => (
          <StatCard
            key={key}
            label={label}
            unit={unit}
            color={color}
            delay={delay}
            avg={stats[key]?.avg ?? "—"}
            min={stats[key]?.min ?? "—"}
            max={stats[key]?.max ?? "—"}
          />
        ))}
      </div>

      {/* ── Tab Bar ── */}
      <div className="flex gap-1 glass rounded-xl p-1 w-fit overflow-x-auto">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              activeTab === id
                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25"
                : "text-muted-foreground hover:text-white"
            }`}
          >
            <Icon className="w-3.5 h-3.5" />{label}
          </button>
        ))}
      </div>

      {/* ── Tab Content ── */}
      {activeTab === "overview" && (
        <motion.div key="overview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div className="chart-container">
            <h3 className="text-sm font-semibold text-white mb-1">Moisture &amp; Temperature</h3>
            <p className="text-xs text-muted-foreground mb-4">Combined environmental sensors · {period.label}</p>
            <MultiLineChart data={history} height={260} lines={[
              { key: "moisture",    name: "Moisture %" },
              { key: "temperature", name: "Temp °C"    },
            ]} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="chart-container">
              <h3 className="text-sm font-semibold text-white mb-4">Soil pH Trend</h3>
              <SensorAreaChart data={history} dataKey="ph" color="#a855f7" name="pH" height={200} optimalMin={4.5} optimalMax={5.5} />
            </div>
            <div className="chart-container">
              <h3 className="text-sm font-semibold text-white mb-4">EC Level Trend</h3>
              <SensorAreaChart data={history} dataKey="ec" color="#3b82f6" name="EC µS/cm" height={200} optimalMin={1.0} optimalMax={2.5} />
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === "climate" && (
        <motion.div key="climate" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="chart-container">
            <h3 className="text-sm font-semibold text-white mb-4">Moisture Distribution</h3>
            <SensorBarChart data={history} dataKey="moisture" color="#10b981" name="Moisture %" height={220} />
          </div>
          <div className="chart-container">
            <h3 className="text-sm font-semibold text-white mb-4">Temperature History</h3>
            <SensorAreaChart data={history} dataKey="temperature" color="#f59e0b" name="Temp °C" height={220} />
          </div>
        </motion.div>
      )}

      {activeTab === "nutrients" && (
        <motion.div key="nutrients" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div className="chart-container">
            <h3 className="text-sm font-semibold text-white mb-1">NPK Macronutrient Trends</h3>
            <p className="text-xs text-muted-foreground mb-4">Nitrogen · Phosphorus · Potassium — all in mg/kg</p>
            <MultiLineChart data={history} height={260} lines={[
              { key: "nitrogen",   name: "N mg/kg" },
              { key: "phosphorus", name: "P mg/kg" },
              { key: "potassium",  name: "K mg/kg" },
            ]} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {[
              { key: "nitrogen",   label: "Nitrogen",   color: "#10b981" },
              { key: "phosphorus", label: "Phosphorus", color: "#06b6d4" },
              { key: "potassium",  label: "Potassium",  color: "#f59e0b" },
            ].map(({ key, label, color }) => (
              <div key={key} className="chart-container">
                <h3 className="text-sm font-semibold text-white mb-4">{label} (N)</h3>
                <SensorBarChart data={history} dataKey={key} color={color} name={`${label} mg/kg`} height={180} />
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {activeTab === "table" && (
        <motion.div key="table" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.06] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Raw Telemetry Records</h3>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-mono">{history.length} rows</span>
              <button
                onClick={exportCSV}
                disabled={isExporting}
                className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors disabled:opacity-50"
              >
                <Download className="w-3 h-3" /> Export CSV
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table min-w-[700px]">
              <thead>
                <tr>
                  {TABLE_COLS.map(c => <th key={c.key}>{c.label}</th>)}
                </tr>
              </thead>
              <tbody>
                {history.slice(-25).map((row, i) => (
                  <tr key={i}>
                    {TABLE_COLS.map(c => (
                      <td key={c.key} className={`font-mono text-xs ${c.cls}`}>
                        {row[c.key] ?? "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 border-t border-white/[0.05] text-[10px] text-muted-foreground">
            Showing last 25 of {history.length} records. Export CSV for full dataset.
          </div>
        </motion.div>
      )}
    </AppLayout>
  );
}
