import { useState, useMemo, memo } from "react";
import { motion } from "framer-motion";
import {
  Download, TrendingUp, BarChart2,
  Activity, CheckCircle2, AlertTriangle
} from "lucide-react";
import AppLayout from "../../components/layout/AppLayout";
import { SensorAreaChart, MultiLineChart, SensorBarChart } from "../../components/ui/Charts";
import { useSensor } from "../../contexts/SensorContext";
import { buildTelemetryHistory } from "../../lib/exportEngine";
import { useExport } from "../../hooks/useExport";
import toast from "react-hot-toast";

const PERIODS = [
  { value: 1,  label: "24h", points: 48 },
  { value: 7,  label: "7d",  points: 84 },
  { value: 30, label: "30d", points: 60 },
  { value: 90, label: "90d", points: 90 },
];
const TABS = [
  { id: "overview",  label: "Overview",  icon: Activity   },
  { id: "moisture",  label: "Moisture",  icon: TrendingUp },
  { id: "climate",   label: "Climate",   icon: BarChart2  },
  { id: "nutrients", label: "Nutrients", icon: BarChart2  },
];

// ── Stat Cards Row ──────────────────────────────────────────
const StatCard = memo(function StatCard({ label, value, color, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      className="glass-card p-4 text-center"
    >
      <p className={`text-2xl font-bold font-mono tabular-nums ${color}`}>{value}</p>
      <p className="text-xs text-muted-foreground mt-1">{label}</p>
    </motion.div>
  );
});

// ── Telemetry Insight Card ──────────────────────────────────
function InsightCard({ type, title, text }) {
  const cfg = {
    critical: { icon: AlertTriangle, color: "text-red-400",    border: "border-red-500/20",    bg: "bg-red-500/5"    },
    warning:  { icon: AlertTriangle, color: "text-amber-400",  border: "border-amber-500/20",  bg: "bg-amber-500/5"  },
    good:     { icon: CheckCircle2,  color: "text-emerald-400",border: "border-emerald-500/20",bg: "bg-emerald-500/5"},
  }[type] || {};

  const Icon = cfg.icon;

  return (
    <div className={`p-4 rounded-xl border flex gap-3 ${cfg.border} ${cfg.bg}`}>
      <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${cfg.color}`} />
      <div>
        <p className={`text-xs font-bold uppercase tracking-wider mb-1 ${cfg.color}`}>{title}</p>
        <p className="text-sm text-white/80 leading-relaxed">{text}</p>
      </div>
    </div>
  );
}

function buildInsights(stats) {
  const insights = [];
  const avg = parseFloat(stats.avgMoisture);
  const ph  = parseFloat(stats.avgPH);
  const temp = parseFloat(stats.maxTemp);

  if (avg < 40)
    insights.push({ type: "critical", title: "Moisture Deficit",  text: "Severe soil moisture deficit. Immediate irrigation required to prevent bush wilting." });
  else if (avg > 70)
    insights.push({ type: "warning",  title: "Waterlogging Risk", text: "High average moisture detected. Elevated root rot risk. Improve field drainage." });
  else
    insights.push({ type: "good",     title: "Optimal Moisture",  text: "Soil moisture is well maintained. Ideal for active shoot development." });

  if (ph > 5.8)
    insights.push({ type: "warning",  title: "Alkaline Drift",    text: `pH ${ph} is above optimal for tea (4.5–5.5). Plan a targeted sulfur intervention.` });
  else if (ph < 4.2)
    insights.push({ type: "warning",  title: "Severe Acidity",    text: `Extreme acidity (${ph}) increases aluminium toxicity risk. Dolomite application advised.` });
  else
    insights.push({ type: "good",     title: "Ideal Acidity",     text: `pH ${ph} is within the optimal acidic range — maximising tea nutrient absorption.` });

  if (temp > 30)
    insights.push({ type: "critical", title: "Heat Stress",       text: `Peak temp ${temp}°C exceeds threshold. Review shade management (e.g. Grevillea robusta).` });

  return insights;
}

export default function AnalyticsPage() {
  const { sensors, selectedDevice, devices } = useSensor();
  const [periodIdx, setPeriodIdx] = useState(1); // default 7d
  const [activeTab, setActiveTab] = useState("overview");

  const period = PERIODS[periodIdx];
  const device = devices.find(d => d.id === selectedDevice);

  const data = useMemo(
    () => buildTelemetryHistory(period.value, {
      moisture:    sensors.moisture    ?? 52,
      temperature: sensors.temperature ?? 24,
      ph:          sensors.ph          ?? 5.0,
      ec:          sensors.ec          ?? 1.8,
      nitrogen:    sensors.nitrogen    ?? 55,
      phosphorus:  sensors.phosphorus  ?? 28,
      potassium:   sensors.potassium   ?? 120,
    }, period.points),
    [period.value, period.points, sensors.moisture, sensors.temperature,
     sensors.ph, sensors.ec, sensors.nitrogen, sensors.phosphorus, sensors.potassium]
  );

  const { exportCSV } = useExport({
    data,
    label:      period.label,
    deviceName: device?.name || "All Devices",
    period:     `Last ${period.value} days`,
  });

  const stats = useMemo(() => {
    const mVals = data.map(d => d.moisture);
    const tVals = data.map(d => d.temperature);
    return {
      avgMoisture: (mVals.reduce((a, b) => a + b, 0) / mVals.length).toFixed(1),
      maxTemp:     Math.max(...tVals).toFixed(1),
      minTemp:     Math.min(...tVals).toFixed(1),
      avgPH:       (data.reduce((a, b) => a + b.ph, 0) / data.length).toFixed(2),
    };
  }, [data]);

  const insights = useMemo(() => buildInsights(stats), [stats]);

  return (
    <AppLayout>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-xl font-bold text-white">Analytics</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Historical telemetry · {device?.name || "All Devices"}
          </p>
        </div>
        <div className="flex items-center gap-2">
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
          <button onClick={exportCSV} className="btn-ghost text-sm">
            <Download className="w-4 h-4" /> Export
          </button>
        </div>
      </motion.div>

      {/* Telemetry Pattern Insights */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-card p-5"
      >
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
            <Activity className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="flex-1">
            <h2 className="text-sm font-semibold text-white">Telemetry Pattern Analysis</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Automated threshold analysis for the {period.label} dataset · {data.length} data points
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {insights.map((ins, i) => (
            <InsightCard key={i} {...ins} />
          ))}
        </div>
      </motion.div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Avg Moisture", value: `${stats.avgMoisture}%`, color: "text-emerald-400", delay: 0    },
          { label: "Max Temp",     value: `${stats.maxTemp}°C`,    color: "text-red-400",     delay: 0.06 },
          { label: "Min Temp",     value: `${stats.minTemp}°C`,    color: "text-cyan-400",    delay: 0.12 },
          { label: "Avg pH",       value: stats.avgPH,             color: "text-amber-400",   delay: 0.18 },
        ].map(props => <StatCard key={props.label} {...props} />)}
      </div>

      {/* Tab Bar */}
      <div className="flex gap-1 glass rounded-xl p-1 w-fit overflow-x-auto">
        {TABS.map(({ id, label, icon: Icon }) => (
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

      {/* Charts */}
      {activeTab === "overview" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="chart-container">
          <h3 className="text-sm font-semibold text-white mb-1">All Sensors — {period.label} Overview</h3>
          <p className="text-xs text-muted-foreground mb-4">Moisture · Temperature</p>
          <MultiLineChart data={data} height={260} lines={[
            { key: "moisture",    name: "Moisture %" },
            { key: "temperature", name: "Temp °C"    },
          ]} />
        </motion.div>
      )}

      {activeTab === "moisture" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="chart-container">
            <h3 className="text-sm font-semibold text-white mb-4">Soil Moisture Trend</h3>
            <SensorAreaChart data={data} dataKey="moisture" color="#10b981" name="Moisture %" height={220} optimalMin={40} optimalMax={60} />
          </div>
          <div className="chart-container">
            <h3 className="text-sm font-semibold text-white mb-4">Moisture Distribution</h3>
            <SensorBarChart data={data.slice(-24)} dataKey="moisture" color="#10b981" name="Moisture %" height={220} />
          </div>
        </motion.div>
      )}

      {activeTab === "climate" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="chart-container">
            <h3 className="text-sm font-semibold text-white mb-4">Temperature Trend</h3>
            <SensorAreaChart data={data} dataKey="temperature" color="#f59e0b" name="Temp °C" height={220} />
          </div>
          <div className="chart-container">
            <h3 className="text-sm font-semibold text-white mb-4">Temperature Distribution</h3>
            <SensorBarChart data={data.slice(-24)} dataKey="temperature" color="#f59e0b" name="Temp °C" height={220} />
          </div>
        </motion.div>
      )}

      {activeTab === "nutrients" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="chart-container">
            <h3 className="text-sm font-semibold text-white mb-4">Soil pH History</h3>
            <SensorAreaChart data={data} dataKey="ph" color="#a855f7" name="pH" height={220} optimalMin={4.5} optimalMax={5.5} />
          </div>
          <div className="chart-container">
            <h3 className="text-sm font-semibold text-white mb-4">EC Level History</h3>
            <SensorAreaChart data={data} dataKey="ec" color="#06b6d4" name="EC dS/m" height={220} optimalMin={1.0} optimalMax={2.5} />
          </div>
        </motion.div>
      )}
    </AppLayout>
  );
}
