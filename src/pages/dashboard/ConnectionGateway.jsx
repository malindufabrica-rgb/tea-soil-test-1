import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Wifi, Router, Cloud, ArrowRight, Activity, 
  AlertTriangle, Wrench, ChevronLeft
} from "lucide-react";
import { useSensorData } from "../../contexts/SensorDataContext";
import AppLayout from "../../components/layout/AppLayout";

export default function ConnectionGateway() {
  const { connectionStatus, strategy, errorMessage, setConnectionStrategy, disconnect } = useSensorData();
  const [lanIp, setLanIp] = useState(() => localStorage.getItem("esp32_ip") || "192.168.1.100");
  const [showLanInput, setShowLanInput] = useState(false);

  const handleLanConnect = (e) => {
    e.preventDefault();
    localStorage.setItem("esp32_ip", lanIp);
    setConnectionStrategy('LAN', { ipAddress: lanIp });
  };

  const handleModeSelect = (type) => {
    if (type === 'AP') {
      setConnectionStrategy('AP');
    } else if (type === 'CLOUD') {
      setConnectionStrategy('CLOUD');
    } else if (type === 'LAN') {
      setShowLanInput(true);
    }
  };

  if (connectionStatus === "CONNECTING") {
    return (
      <div className="flex flex-col h-[70vh] items-center justify-center gap-6">
        <div className="relative">
          <div className="absolute inset-0 bg-emerald-500/20 rounded-full animate-ping" />
          <div className="bg-emerald-500/10 p-4 rounded-full border border-emerald-500/30 relative z-10">
            {strategy?.type === 'CLOUD' ? <Cloud className="w-10 h-10 text-emerald-500 animate-pulse" /> : <Activity className="w-10 h-10 text-emerald-500 animate-spin" />}
          </div>
        </div>
        <div className="text-center">
          <h2 className="text-xl font-bold text-foreground">Establishing Link...</h2>
          <p className="text-muted-foreground text-sm mt-1">
            {strategy?.type === 'AP' ? "Connecting to Direct Hotspot (192.168.4.1)" :
             strategy?.type === 'LAN' ? `Polling Local Network (${strategy.config.ipAddress})` :
             "Authenticating with Secure Cloud Database..."}
          </p>
        </div>
      </div>
    );
  }

  if (connectionStatus === "ERROR") {
    return (
      <div className="flex flex-col h-[70vh] items-center justify-center">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass-card p-8 border border-red-500/30 max-w-md w-full relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-32 h-32 bg-red-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6 border border-red-500/20 mx-auto">
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
          
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-foreground">Connection Failed</h2>
            <p className="text-red-400/80 text-sm mt-2">{errorMessage}</p>
          </div>

          <div className="space-y-4">
            <button 
              onClick={() => disconnect()}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-white font-bold text-sm hover:opacity-90 transition-all shadow-lg"
            >
              Try Another Strategy
            </button>
            <button className="w-full py-3 rounded-xl bg-white/5 border border-white/10 text-muted-foreground font-bold text-sm hover:text-foreground hover:bg-white/10 transition-all flex items-center justify-center gap-2">
              <Wrench className="w-4 h-4" /> Troubleshoot
            </button>
            <p className="text-[10px] text-muted-foreground text-center mt-2 px-4">
              Ensure you are connected to the correct WiFi network. If using LAN or AP mode, the ESP32 firmware must explicitly enable CORS.
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  // DEFAULT VIEW: Gateway Selection
  return (
    <div className="max-w-4xl mx-auto py-8">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-black text-foreground mb-3">Telemetry Gateway</h1>
        <p className="text-muted-foreground">Select your current network topology to access the ESP32 Soil Analyzer.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Field Mode */}
        <motion.div 
          whileHover={{ y: -4, boxShadow: "0 10px 40px -10px rgba(16, 185, 129, 0.15)" }}
          className="glass-card border border-slate-800 bg-slate-900/50 hover:border-emerald-500/30 hover:bg-slate-900/80 transition-all cursor-pointer group flex flex-col justify-between"
          onClick={() => handleModeSelect('AP')}
        >
          <div className="p-6">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 mb-6 group-hover:scale-110 transition-transform">
              <Wifi className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-foreground mb-2">Field Mode</h3>
            <p className="text-sm text-slate-400">Connect directly to the sensor's emitted WiFi network in remote field locations.</p>
          </div>
          <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-between text-emerald-500 text-sm font-bold opacity-0 group-hover:opacity-100 transition-opacity">
            Connect AP <ArrowRight className="w-4 h-4" />
          </div>
        </motion.div>

        {/* Factory Mode (LAN) */}
        <motion.div 
          whileHover={{ y: -4, boxShadow: "0 10px 40px -10px rgba(16, 185, 129, 0.15)" }}
          className="glass-card border border-slate-800 bg-slate-900/50 hover:border-emerald-500/30 hover:bg-slate-900/80 transition-all group flex flex-col justify-between"
          onClick={() => !showLanInput && handleModeSelect('LAN')}
        >
          <div className="p-6">
            <div className="flex justify-between items-start">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-500 mb-6 group-hover:scale-110 transition-transform">
                <Router className="w-6 h-6" />
              </div>
              {showLanInput && (
                <button onClick={(e) => { e.stopPropagation(); setShowLanInput(false); }} className="p-2 text-muted-foreground hover:text-foreground">
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
            </div>
            <h3 className="text-lg font-bold text-foreground mb-2">Factory Mode</h3>
            <p className="text-sm text-slate-400">Connect via the estate's local area network.</p>

            <AnimatePresence>
              {showLanInput && (
                <motion.form 
                  initial={{ opacity: 0, height: 0 }} 
                  animate={{ opacity: 1, height: 'auto' }} 
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleLanConnect} 
                  className="mt-4 pt-4 border-t border-slate-800 space-y-3"
                  onClick={e => e.stopPropagation()}
                >
                  <input 
                    type="text" 
                    value={lanIp} 
                    onChange={e => setLanIp(e.target.value)} 
                    placeholder="192.168.1.x"
                    className="w-full px-4 py-2.5 rounded-lg bg-background border border-slate-700 focus:border-cyan-500 transition-all font-mono text-sm"
                  />
                  <button type="submit" className="w-full py-2.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-bold text-xs uppercase hover:bg-cyan-500 hover:text-white transition-colors">
                    Link Network
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
          {!showLanInput && (
            <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-between text-cyan-500 text-sm font-bold opacity-0 group-hover:opacity-100 transition-opacity">
              Configure LAN <ArrowRight className="w-4 h-4" />
            </div>
          )}
        </motion.div>

        {/* HQ Mode (Cloud) */}
        <motion.div 
          whileHover={{ y: -4, boxShadow: "0 10px 40px -10px rgba(16, 185, 129, 0.15)" }}
          className="glass-card border border-slate-800 bg-slate-900/50 hover:border-emerald-500/30 hover:bg-slate-900/80 transition-all cursor-pointer group flex flex-col justify-between"
          onClick={() => handleModeSelect('CLOUD')}
        >
          <div className="p-6">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500 mb-6 group-hover:scale-110 transition-transform">
              <Cloud className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-foreground mb-2">HQ Mode</h3>
            <p className="text-sm text-slate-400">Monitor live telemetry from anywhere via the secure cloud database.</p>
          </div>
          <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-between text-purple-500 text-sm font-bold opacity-0 group-hover:opacity-100 transition-opacity">
            Authenticate <ArrowRight className="w-4 h-4" />
          </div>
        </motion.div>

      </div>
    </div>
  );
}
