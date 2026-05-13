import { useState, memo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell, CheckCheck, Trash2, AlertTriangle,
  Info, AlertCircle, CheckCircle2, Filter
} from "lucide-react";
import AppLayout from "../../components/layout/AppLayout";
import { formatRelativeTime } from "../../lib/utils";
import toast from "react-hot-toast";

const SEVERITY_CONFIG = {
  critical: { icon: AlertCircle,   color: "text-red-400",    bg: "bg-red-500/8",     border: "border-red-500/20"     },
  warning:  { icon: AlertTriangle, color: "text-amber-400",  bg: "bg-amber-500/8",   border: "border-amber-500/20"   },
  info:     { icon: Info,          color: "text-blue-400",   bg: "bg-blue-500/8",    border: "border-blue-500/20"    },
  success:  { icon: CheckCircle2,  color: "text-emerald-400",bg: "bg-emerald-500/8", border: "border-emerald-500/20" },
};

const INITIAL_ALERTS = [
  { id: "a1", severity: "critical", title: "Low Soil Moisture",   message: "Field Alpha moisture at 22% — below critical threshold (30%)",          timestamp: Date.now() - 180000,  acknowledged: false, device: "Field Sensor Alpha" },
  { id: "a2", severity: "warning",  title: "High Temperature",    message: "Ambient temperature reached 38°C — optimal range 20–30°C",              timestamp: Date.now() - 540000,  acknowledged: false, device: "Field Sensor Alpha" },
  { id: "a3", severity: "critical", title: "Battery Critical",    message: "Device battery at 12% — charge or replace immediately",                  timestamp: Date.now() - 900000,  acknowledged: false, device: "South Field Gamma"  },
  { id: "a4", severity: "info",     title: "pH Optimal",          message: "Soil pH stable at 5.1 — within ideal range for Camellia sinensis",        timestamp: Date.now() - 3600000, acknowledged: true,  device: "Field Sensor Alpha" },
  { id: "a5", severity: "warning",  title: "EC Level Rising",     message: "Electrical conductivity increased to 3.8 dS/m — monitor closely",         timestamp: Date.now() - 7200000, acknowledged: true,  device: "Greenhouse Beta"    },
  { id: "a6", severity: "success",  title: "OTA Update Complete", message: "Firmware updated to v2.5.0 successfully on Field Sensor Alpha",           timestamp: Date.now() - 86400000,acknowledged: true,  device: "Field Sensor Alpha" },
];

const FILTERS = ["all", "unread", "critical", "warning", "info", "success"];

const AlertRow = memo(function AlertRow({ alert, onAck, onRemove }) {
  const cfg = SEVERITY_CONFIG[alert.severity] || SEVERITY_CONFIG.info;
  const Icon = cfg.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20, height: 0 }}
      transition={{ duration: 0.2 }}
      className={`glass-card p-4 border flex items-start gap-3 ${cfg.border} ${!alert.acknowledged ? "border-l-[3px]" : "opacity-60"}`}
    >
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${cfg.bg}`}>
        <Icon className={`w-4.5 h-4.5 ${cfg.color}`} style={{ width: 18, height: 18 }} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{alert.title}</p>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{alert.message}</p>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0 mt-0.5">
            {!alert.acknowledged && (
              <button
                onClick={() => onAck(alert.id)}
                title="Acknowledge"
                className="p-1.5 rounded-lg hover:bg-white/8 text-muted-foreground hover:text-emerald-400 transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={() => onRemove(alert.id)}
              title="Dismiss"
              className="p-1.5 rounded-lg hover:bg-white/8 text-muted-foreground hover:text-red-400 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="flex items-center gap-3 mt-2.5 flex-wrap">
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase border ${cfg.bg} ${cfg.color} ${cfg.border}`}>
            {alert.severity}
          </span>
          <span className="text-[10px] text-muted-foreground">{alert.device}</span>
          <span className="text-[10px] text-muted-foreground font-mono ml-auto">
            {formatRelativeTime(alert.timestamp)}
          </span>
        </div>
      </div>
    </motion.div>
  );
});

export default function AlertsPage() {
  const [alerts, setAlerts] = useState(INITIAL_ALERTS);
  const [filter, setFilter] = useState("all");

  const acknowledge = useCallback((id) => {
    setAlerts(a => a.map(x => x.id === id ? { ...x, acknowledged: true } : x));
    toast.success("Alert acknowledged");
  }, []);

  const remove = useCallback((id) => {
    setAlerts(a => a.filter(x => x.id !== id));
    toast.success("Alert dismissed");
  }, []);

  const acknowledgeAll = useCallback(() => {
    setAlerts(a => a.map(x => ({ ...x, acknowledged: true })));
    toast.success("All alerts acknowledged");
  }, []);

  const filtered = alerts.filter(a => {
    if (filter === "all")    return true;
    if (filter === "unread") return !a.acknowledged;
    return a.severity === filter;
  });
  const unread = alerts.filter(a => !a.acknowledged).length;

  return (
    <AppLayout>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-amber-400" />
            Alerts
            {unread > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/25 text-xs font-bold">
                {unread}
              </span>
            )}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {alerts.length} total · {unread} unacknowledged
          </p>
        </div>
        {unread > 0 && (
          <button onClick={acknowledgeAll} className="btn-ghost text-emerald-400 border-emerald-500/25">
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
        )}
      </motion.div>

      {/* Filter Bar */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
        {FILTERS.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
              filter === f
                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25"
                : "glass text-muted-foreground hover:text-white"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Alerts List */}
      <div className="space-y-2.5">
        <AnimatePresence mode="popLayout">
          {filtered.map(alert => (
            <AlertRow
              key={alert.id}
              alert={alert}
              onAck={acknowledge}
              onRemove={remove}
            />
          ))}
        </AnimatePresence>

        {filtered.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass-card p-12 text-center"
          >
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-3 opacity-40" />
            <p className="text-sm font-medium text-white">No alerts</p>
            <p className="text-xs text-muted-foreground mt-1">All systems operating normally</p>
          </motion.div>
        )}
      </div>
    </AppLayout>
  );
}
