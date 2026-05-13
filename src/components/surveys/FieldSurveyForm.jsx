import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { MapPin, Target, Calendar, Save, CloudRain, AlertTriangle, Sprout, X, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { useFieldSurvey } from "../../contexts/FieldSurveyContext";

const getTodayFormatted = () => {
  const today = new Date();
  // Adjust for local timezone offsets to prevent shifting to yesterday
  const offset = today.getTimezoneOffset() * 60000;
  const localISOTime = (new Date(today - offset)).toISOString().split('T')[0];
  return localISOTime;
};

export default function FieldSurveyForm({ onSurveyComplete, onClose, isSubmitting }) {
  const [formData, setFormData] = useState(() => ({
    sectorName: "",
    area: "",
    isAcres: false,
    bushCount: "",
    pruningDate: getTodayFormatted(),
  }));

  const { location, weather, loadingContext, captureEnvironmentalData } = useFieldSurvey();

  // Capture GPS on mount if not already captured
  useEffect(() => {
    if (!location) {
      captureEnvironmentalData();
    }
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.sectorName || !formData.area || !formData.bushCount) {
      toast.error("Please fill all required fields");
      return;
    }
    
    // Convert to hectares for internal calc if Acres was selected
    const areaHectares = formData.isAcres 
      ? parseFloat(formData.area) * 0.404686 
      : parseFloat(formData.area);

    if (!location || !weather) {
      toast.error("Environmental data is required for spatial tracking");
      return;
    }

    onSurveyComplete({
      ...formData,
      areaHectares,
      lat: location.lat,
      lon: location.lon,
      weather
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-background/80 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, x: 300 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 300 }}
        className="glass-card w-full max-w-md h-full overflow-y-auto border-l border-emerald-500/20 relative"
      >
        <div className="p-6">
          <button onClick={onClose} className="absolute top-6 right-6 p-2 rounded-full hover:bg-white/10 transition-colors">
            <X className="w-5 h-5 text-muted-foreground hover:text-white" />
          </button>

          {/* Decorative background element */}
          <div className="absolute top-0 left-0 -ml-16 -mt-16 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="mb-6 flex flex-col items-start gap-4 pt-4">
            <div>
              <h2 className="text-xl font-bold flex items-center gap-2 text-emerald-500">
                <Sprout className="w-5 h-5" /> Field Survey Entry
              </h2>
              <p className="text-sm text-muted-foreground mt-1">Initiate spatial tracking and agronomic metrics</p>
            </div>
        
            {/* Context Badge */}
            <div className={`w-full flex justify-between items-center text-xs font-mono px-3 py-2 rounded-lg border ${location && weather ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-red-500/10 border-red-500/30 text-red-400'}`}>
              <div>
                <div className="flex items-center gap-1.5 mb-1 font-sans font-bold uppercase tracking-wider">
                  <MapPin className="w-3.5 h-3.5" /> 
                  {loadingContext ? "Syncing Sensors..." : (location && weather) ? "Sensors Synced" : "No Context"}
                </div>
                {location && weather && (
                  <div className="flex flex-col gap-0.5 opacity-80">
                    <span>Lat: {location.lat.toFixed(4)}, Lon: {location.lon.toFixed(4)}</span>
                    <span>Env: {weather.temperature}°C, {weather.humidity}% RH</span>
                  </div>
                )}
              </div>
              <button type="button" onClick={captureEnvironmentalData} disabled={loadingContext} className="p-2 bg-background/50 rounded-lg hover:bg-background transition-colors">
                <RefreshCw className={`w-4 h-4 ${loadingContext ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Sector Name */}
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5 block">Sector / Block Name</label>
          <input 
            type="text" required placeholder="e.g., North Field A"
            value={formData.sectorName} onChange={e => setFormData({...formData, sectorName: e.target.value})}
            className="w-full px-4 py-3 rounded-xl bg-background border border-border focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/30 transition-all text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Field Area */}
          <div>
            <div className="flex justify-between items-center mb-1.5 block">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Field Area</label>
              <button 
                type="button" 
                onClick={() => setFormData(p => ({...p, isAcres: !p.isAcres}))}
                className="text-[10px] uppercase font-bold text-emerald-500 hover:text-emerald-400 transition-colors bg-emerald-500/10 px-2 py-0.5 rounded"
              >
                Switch to {formData.isAcres ? "Hectares" : "Acres"}
              </button>
            </div>
            <div className="relative">
              <input 
                type="number" step="0.01" required placeholder="0.00"
                value={formData.area} onChange={e => setFormData({...formData, area: e.target.value})}
                className="w-full px-4 py-3 rounded-xl bg-background border border-border focus:border-emerald-500/50 transition-all text-sm pr-12"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
                {formData.isAcres ? "AC" : "HA"}
              </span>
            </div>
          </div>

          {/* Bush Count */}
          <div>
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5 block">Active Bush Count</label>
            <div className="relative">
              <Target className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input 
                type="number" required placeholder="e.g., 5000"
                value={formData.bushCount} onChange={e => setFormData({...formData, bushCount: e.target.value})}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-background border border-border focus:border-emerald-500/50 transition-all text-sm"
              />
            </div>
          </div>
        </div>

        {/* Pruning Date */}
        <div>
          <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5 block">Last Pruning Date</label>
          <div className="relative">
            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input 
              type="date" required
              value={formData.pruningDate} onChange={e => setFormData({...formData, pruningDate: e.target.value})}
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-background border border-border focus:border-emerald-500/50 transition-all text-sm dark-calendar-icon"
            />
          </div>
        </div>

        <button 
          type="submit" 
          disabled={isSubmitting || !location || !weather}
          className="w-full mt-6 flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-white font-bold text-sm uppercase tracking-wider shadow-lg shadow-emerald-500/20 hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? "Generating AI Prediction..." : "Analyze Survey & Predict Yield"}
        </button>
      </form>
      </div>
      </motion.div>
    </div>
  );
}
