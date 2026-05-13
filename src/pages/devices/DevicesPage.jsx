import { useState, memo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Cpu, Plus, Wifi, WifiOff, Battery, Signal,
  Upload, MapPin, Trash2, Edit3, X, RefreshCw
} from "lucide-react";
import AppLayout from "../../components/layout/AppLayout";
import { formatRelativeTime, getBatteryColor } from "../../lib/utils";
import toast from "react-hot-toast";

const DEMO_DEVICES = [
  {
    id: "device_001", name: "Field Sensor Alpha", location: "North Field",
    firmware: "v2.4.1", model: "ESP32-SOIL-PRO", wifiSSID: "FarmNet_5G",
    status: "online", battery: 87, lastSeen: Date.now() - 5000,
    ota: { available: true, version: "v2.5.0" }, rssi: -52,
  },
  {
    id: "device_002", name: "Greenhouse Beta", location: "Greenhouse A",
    firmware: "v2.3.0", model: "ESP32-SOIL-PRO", wifiSSID: "Farm_Indoor",
    status: "online", battery: 54, lastSeen: Date.now() - 12000,
    ota: { available: false, version: "v2.3.0" }, rssi: -61,
  },
  {
    id: "device_003", name: "South Field Gamma", location: "South Field",
    firmware: "v2.2.1", model: "ESP32-LITE", wifiSSID: "FarmNet_2.4",
    status: "offline", battery: 12, lastSeen: Date.now() - 7200000,
    ota: { available: true, version: "v2.5.0" }, rssi: null,
  },
];

function rssiLabel(rssi) {
  if (!rssi) return "—";
  if (rssi > -60) return "Excellent";
  if (rssi > -75) return "Good";
  return "Weak";
}

const DeviceCard = memo(function DeviceCard({ device, onOTA, onDelete }) {
  const isOnline = device.status === "online";
  const battColor = getBatteryColor(device.battery);
  const signalColor = !device.rssi ? "text-muted-foreground"
    : device.rssi > -60 ? "text-emerald-400"
    : device.rssi > -75 ? "text-amber-400" : "text-red-400";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`glass-card p-5 border transition-all hover:border-white/15 ${
        isOnline ? "border-emerald-500/15" : "border-red-500/10"
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
            isOnline ? "bg-emerald-500/10" : "bg-red-500/10"
          }`}>
            <Cpu className={`w-5 h-5 ${isOnline ? "text-emerald-400" : "text-red-400"}`} />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm text-white truncate">{device.name}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className={isOnline ? "status-online" : "status-offline"} />
              <span className={`text-xs ${isOnline ? "text-emerald-400" : "text-red-400"}`}>
                {device.status}
              </span>
            </div>
          </div>
        </div>
        <button
          onClick={() => onDelete(device.id)}
          className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-all flex-shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-2 gap-2 mb-4 text-xs">
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <MapPin className="w-3 h-3 flex-shrink-0" />{device.location}
        </div>
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Wifi className="w-3 h-3 flex-shrink-0" />{device.wifiSSID}
        </div>
        <div className="flex items-center gap-1.5">
          <Battery className={`w-3 h-3 flex-shrink-0 ${battColor}`} />
          <span className={battColor}>{device.battery}%</span>
        </div>
        <div className={`flex items-center gap-1.5 ${signalColor}`}>
          <Signal className="w-3 h-3 flex-shrink-0" />
          {rssiLabel(device.rssi)}
          {device.rssi && <span className="text-[10px] font-mono">({device.rssi}dBm)</span>}
        </div>
      </div>

      {/* Battery Progress */}
      <div className="mb-4">
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{
              width: `${device.battery}%`,
              background: device.battery > 60 ? "#10b981" : device.battery > 20 ? "#f59e0b" : "#ef4444",
            }}
          />
        </div>
      </div>

      {/* Firmware */}
      <div className="flex items-center justify-between pt-3 border-t border-white/[0.06]">
        <div>
          <p className="text-[10px] text-muted-foreground">Firmware</p>
          <p className="text-xs font-mono font-semibold text-white mt-0.5">{device.firmware}</p>
        </div>
        {device.ota?.available ? (
          <button
            onClick={() => onOTA(device)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 hover:bg-cyan-500/15 transition-all text-xs font-medium"
          >
            <Upload className="w-3 h-3" /> {device.ota.version}
          </button>
        ) : (
          <span className="text-xs px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/15">
            Up to date
          </span>
        )}
      </div>
      <p className="text-[10px] text-muted-foreground mt-3 font-mono">
        {formatRelativeTime(device.lastSeen)} · {device.model}
      </p>
    </motion.div>
  );
});

function AddDeviceModal({ onClose, onAdd }) {
  const [form, setForm] = useState({ name: "", location: "", id: "" });

  const handle = (e) => {
    e.preventDefault();
    if (!form.name || !form.id) { toast.error("Name and Device ID are required"); return; }
    onAdd({
      ...form, status: "offline", battery: 100, firmware: "v2.5.0",
      model: "ESP32-SOIL-PRO", wifiSSID: "—", lastSeen: Date.now(),
      ota: { available: false, version: "v2.5.0" }, rssi: null,
    });
    onClose();
    toast.success("Device registered");
  };

  return (
    <div className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-card p-6 w-full max-w-md border border-white/10"
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-semibold text-white">Register New Device</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handle} className="space-y-4">
          {[
            ["Device Name", "name",     "e.g. East Field Sensor"],
            ["Device ID",   "id",       "e.g. device_004"],
            ["Location",    "location", "e.g. East Sector"],
          ].map(([label, key, ph]) => (
            <div key={key} className="space-y-1.5">
              <label className="text-sm font-medium text-white">{label}</label>
              <input
                value={form[key]}
                onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
                placeholder={ph}
                className="form-input"
              />
            </div>
          ))}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost flex-1 justify-center">Cancel</button>
            <button type="submit" className="btn-primary flex-1 justify-center">Add Device</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

export default function DevicesPage() {
  const [devices, setDevices] = useState(DEMO_DEVICES);
  const [showAdd, setShowAdd] = useState(false);

  const handleDelete = useCallback((id) => {
    setDevices(d => d.filter(x => x.id !== id));
    toast.success("Device removed");
  }, []);

  const handleOTA = useCallback((d) => {
    setDevices(prev => prev.map(x =>
      x.id === d.id ? { ...x, firmware: d.ota.version, ota: { available: false, version: d.ota.version } } : x
    ));
    toast.success(`OTA triggered for ${d.name}`);
  }, []);

  const handleAdd = useCallback((d) => {
    setDevices(prev => [...prev, { ...d, id: d.id || `device_${Date.now()}` }]);
  }, []);

  const online = devices.filter(d => d.status === "online").length;
  const updates = devices.filter(d => d.ota?.available).length;

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Cpu className="w-5 h-5 text-cyan-400" /> Device Management
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {devices.length} registered · {online} online
          </p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> Register Device
        </button>
      </motion.div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total Devices", value: devices.length, color: "text-white"        },
          { label: "Online",        value: online,          color: "text-emerald-400"  },
          { label: "Updates Ready", value: updates,         color: "text-cyan-400"     },
        ].map(({ label, value, color }) => (
          <div key={label} className="glass-card p-4 text-center">
            <p className={`text-2xl font-bold font-mono ${color}`}>{value}</p>
            <p className="text-xs text-muted-foreground mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Device Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {devices.map(device => (
          <DeviceCard key={device.id} device={device} onOTA={handleOTA} onDelete={handleDelete} />
        ))}
      </div>

      {showAdd && <AddDeviceModal onClose={() => setShowAdd(false)} onAdd={handleAdd} />}
    </AppLayout>
  );
}
