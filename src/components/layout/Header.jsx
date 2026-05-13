import { useState, useCallback, memo } from "react";
import { Bell, Menu, Wifi, WifiOff, RefreshCw, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../contexts/AuthContext";
import { useSensor } from "../../contexts/SensorContext";
import { formatRelativeTime } from "../../lib/utils";
import { useNavigate } from "react-router-dom";

// ── Status Pill ──────────────────────────────────────────────
const StatusPill = memo(function StatusPill({ isOnline }) {
  return (
    <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full glass text-xs font-medium">
      <span className={isOnline ? "status-online" : "status-offline"} />
      {isOnline ? (
        <>
          <Wifi className="w-3 h-3 text-emerald-400" />
          <span className="text-emerald-400 font-semibold">Live</span>
        </>
      ) : (
        <>
          <WifiOff className="w-3 h-3 text-red-400" />
          <span className="text-red-400">Offline</span>
        </>
      )}
    </div>
  );
});

// ── Alert Dropdown ──────────────────────────────────────────
const AlertDropdown = memo(function AlertDropdown({ alerts, onViewAll, onClose }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.95 }}
      transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
      className="absolute right-0 top-full mt-2 w-80 glass-card border border-white/10 shadow-2xl z-50 overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.07]">
        <span className="text-sm font-semibold text-white">Notifications</span>
        <button
          onClick={() => { onViewAll(); onClose(); }}
          className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors font-medium"
        >
          View all
        </button>
      </div>

      <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.04]">
        {alerts.slice(0, 5).map(alert => (
          <div
            key={alert.id}
            className={`px-4 py-3 transition-colors hover:bg-white/[0.03] ${
              !alert.acknowledged ? "border-l-2 border-red-500" : ""
            }`}
          >
            <p className="text-xs font-semibold text-white">{alert.title}</p>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{alert.message}</p>
            <p className="text-[10px] text-muted-foreground mt-1.5 font-mono">
              {formatRelativeTime(alert.timestamp)}
            </p>
          </div>
        ))}
        {alerts.length === 0 && (
          <div className="px-4 py-8 text-center">
            <p className="text-sm text-muted-foreground">No notifications</p>
          </div>
        )}
      </div>
    </motion.div>
  );
});

export default function Header({ onMenuClick }) {
  const { userProfile } = useAuth();
  const { sensors, alerts, unacknowledgedCount, devices, selectedDevice } = useSensor();
  const [showAlerts, setShowAlerts] = useState(false);
  const navigate = useNavigate();

  const device = devices.find(d => d.id === selectedDevice);
  const isOnline = device?.status === "online" || sensors?.status === "online";

  const handleCloseAlerts = useCallback(() => setShowAlerts(false), []);
  const handleViewAll = useCallback(() => navigate("/alerts"), [navigate]);

  return (
    <header className="sticky top-0 z-30 h-14 flex items-center gap-3 px-4 lg:px-5 glass-dark border-b border-white/[0.07] flex-shrink-0">
      {/* Mobile menu trigger */}
      <button
        id="btn-mobile-menu"
        onClick={onMenuClick}
        aria-label="Open navigation"
        className="lg:hidden p-2 rounded-lg hover:bg-white/[0.06] transition-colors text-muted-foreground hover:text-white"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Platform name on mobile */}
      <div className="lg:hidden flex items-center gap-2">
        <div className="w-6 h-6 rounded-md bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center">
          <span className="text-[9px] text-white font-bold">TE</span>
        </div>
        <span className="text-sm font-semibold text-white">TeaEstate</span>
      </div>

      <div className="flex-1" />

      {/* Status indicators */}
      <StatusPill isOnline={isOnline} />

      {/* Last updated */}
      <div className="hidden lg:flex items-center gap-1.5 text-[11px] text-muted-foreground font-mono">
        <RefreshCw className="w-3 h-3" />
        <span>{formatRelativeTime(sensors?.lastUpdated)}</span>
      </div>

      {/* Alerts bell */}
      <div className="relative">
        <button
          id="btn-header-alerts"
          onClick={() => setShowAlerts(v => !v)}
          aria-label={`Notifications ${unacknowledgedCount > 0 ? `(${unacknowledgedCount} unread)` : ""}`}
          className="relative p-2 rounded-lg hover:bg-white/[0.06] transition-colors text-muted-foreground hover:text-white"
        >
          <Bell className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
          {unacknowledgedCount > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 text-[9px] font-bold text-white flex items-center justify-center leading-none"
            >
              {unacknowledgedCount > 9 ? "9+" : unacknowledgedCount}
            </motion.span>
          )}
        </button>

        <AnimatePresence>
          {showAlerts && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={handleCloseAlerts}
              />
              <div className="relative z-50">
                <AlertDropdown
                  alerts={alerts}
                  onViewAll={handleViewAll}
                  onClose={handleCloseAlerts}
                />
              </div>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* User Avatar */}
      <div className="flex items-center gap-2 pl-1">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center text-[11px] font-bold text-white cursor-default select-none flex-shrink-0">
          {(userProfile?.displayName || "U")[0].toUpperCase()}
        </div>
        <span className="hidden lg:block text-xs font-medium text-muted-foreground max-w-[100px] truncate">
          {userProfile?.displayName || "Operator"}
        </span>
      </div>
    </header>
  );
}
