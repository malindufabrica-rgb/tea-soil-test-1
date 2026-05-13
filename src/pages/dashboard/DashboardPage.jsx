import { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Droplets, Thermometer, Wind, Leaf, FlaskConical, Zap,
  Activity, Battery, Waves, Cpu, TrendingUp, CloudRain, MapPin, Download, Save, ShieldAlert, BarChart3, AlertTriangle, Sprout
} from "lucide-react";
import AppLayout from "../../components/layout/AppLayout";
import { useSensor } from "../../contexts/SensorContext";
import FieldSurveyForm from "../../components/surveys/FieldSurveyForm";
import { calculateYieldPrediction } from "../../lib/YieldCalculator";
import toast from "react-hot-toast";

// Helper for formatting nutrient percentage
const getNutrientPercentage = (val) => (val / 10000.0).toFixed(4);

export default function DashboardPage() {
  const { sensors, devices, selectedDevice, setSelectedDevice, loading } = useSensor();
  
  const [showSurveyForm, setShowSurveyForm] = useState(false);
  const [surveyData, setSurveyData] = useState(null);
  const [isPredicting, setIsPredicting] = useState(false);

  // Check Blister Blight Risk (RH > 80% and Temp 15-20°C)
  const isBlisterBlightRisk = useMemo(() => {
    if (!surveyData?.weather) return false;
    const { humidity, temperature } = surveyData.weather;
    return humidity > 80 && temperature >= 15 && temperature <= 20;
  }, [surveyData]);

  const handleSurveyComplete = async (data) => {
    setIsPredicting(true);
    try {
      const prediction = calculateYieldPrediction({
        areaHectares: data.areaHectares,
        bushCount: parseInt(data.bushCount),
        sensors: sensors,
        weather: data.weather
      });

      setSurveyData({ ...data, prediction });
      setShowSurveyForm(false);
      toast.success("Yield Prediction Generated! 🌱");
    } catch (err) {
      toast.error("Failed to generate prediction");
    } finally {
      setIsPredicting(false);
    }
  };

  const handleExportSurvey = () => {
    if (!surveyData) return;
    const exportPayload = {
      ...surveyData,
      hardwareData: sensors,
      timestamp: new Date().toISOString()
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportPayload, null, 2));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", `survey_${surveyData.sectorName.replace(/\s+/g, '_')}_${new Date().getTime()}.json`);
    dlAnchorElem.click();
    toast.success("Survey exported successfully");
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass-card h-36 rounded-2xl shimmer" />
          ))}
        </div>
      </AppLayout>
    );
  }

  // Common NPK check
  const isSensorSaturated = sensors.nitrogen >= 1999 || sensors.phosphorus >= 1999 || sensors.potassium >= 1999;

  return (
    <AppLayout>
      {/* Page Header */}
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Sprout className="w-6 h-6 text-emerald-400" /> Field Survey & Yield Projection</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Camellia sinensis — Estate Monitoring System</p>
        </div>

        {/* Device Selector & Actions */}
        <div className="flex items-center gap-3">
          {devices.length > 1 && (
            <select
              value={selectedDevice || ""}
              onChange={e => setSelectedDevice(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-background border border-border text-sm focus:outline-none focus:border-emerald-500/40"
            >
              {devices.map(d => (
                <option key={d.id} value={d.id}>{d.name || d.id}</option>
              ))}
            </select>
          )}
          
          {surveyData && (
            <button onClick={handleExportSurvey} className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass-card hover:bg-emerald-500/10 hover:text-emerald-500 transition-colors text-sm font-bold border-border">
              <Download className="w-4 h-4" /> Export Report
            </button>
          )}

          <button 
            onClick={() => setShowSurveyForm(true)}
            className="px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all shadow-lg bg-gradient-to-r from-emerald-500 to-cyan-500 text-white shadow-emerald-500/20 hover:opacity-90"
          >
            New Field Survey
          </button>
        </div>
      </motion.div>

      {/* Field Survey Modal */}
      {showSurveyForm && (
        <FieldSurveyForm 
          onSurveyComplete={handleSurveyComplete} 
          onClose={() => setShowSurveyForm(false)}
          isSubmitting={isPredicting} 
        />
      )}

      {/* Main Dashboard Layout */}
      {!surveyData ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card border border-emerald-500/20 border-dashed p-12 text-center flex flex-col items-center justify-center min-h-[400px]">
          <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-500 mb-4">
            <MapPin className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold mb-2">No Active Survey</h3>
          <p className="text-muted-foreground max-w-md">Click "New Field Survey" to capture geospatial context, weather conditions, and generate yield projections for your tea sector.</p>
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          
          {/* Top Row: Context Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="glass-card p-5 border border-border flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0">
                <MapPin className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Sector Identifier</p>
                <p className="text-lg font-bold">{surveyData.sectorName}</p>
                <p className="text-xs text-muted-foreground font-mono mt-0.5">{surveyData.lat.toFixed(5)}, {surveyData.lon.toFixed(5)}</p>
              </div>
            </div>
            
            <div className="glass-card p-5 border border-border flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-500 shrink-0">
                <CloudRain className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Geospatial Weather</p>
                <p className="text-lg font-bold">{surveyData.weather.rainfall14d.toFixed(1)} mm <span className="text-sm font-normal text-muted-foreground">Rain (14d)</span></p>
                <p className="text-xs text-muted-foreground mt-0.5">{surveyData.weather.temperature}°C Ambient, {surveyData.weather.humidity}% RH</p>
              </div>
            </div>

            <div className="glass-card p-5 border border-border flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
                <Leaf className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Estate Metrics</p>
                <p className="text-lg font-bold">{surveyData.areaHectares.toFixed(2)} HA</p>
                <p className="text-xs text-muted-foreground mt-0.5">{surveyData.bushCount.toLocaleString()} Active Bushes</p>
              </div>
            </div>
          </div>

          {/* Middle Row: Massive Yield Metric & AI Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 glass-card p-8 border border-emerald-500/30 bg-emerald-500/5 relative overflow-hidden flex flex-col justify-center text-center">
              <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
              
              <p className="text-sm font-bold text-emerald-500 uppercase tracking-[0.2em] mb-2">Predicted Monthly Yield</p>
              <div className="flex items-baseline justify-center gap-2">
                <span className="text-7xl lg:text-9xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-emerald-400 to-cyan-500 drop-shadow-sm">
                  {surveyData.prediction.yieldKg}
                </span>
                <span className="text-3xl font-bold text-muted-foreground">kg</span>
              </div>
              
              <div className="mt-6 flex justify-center gap-6 text-sm">
                <div className="bg-background/50 px-4 py-2 rounded-lg border border-border">
                  <span className="text-muted-foreground mr-2">Max Potential:</span>
                  <span className="font-bold text-foreground">{surveyData.prediction.potentialKg} kg</span>
                </div>
                <div className="bg-background/50 px-4 py-2 rounded-lg border border-border">
                  <span className="text-muted-foreground mr-2">Efficiency:</span>
                  <span className={`font-bold ${surveyData.prediction.yieldKg / surveyData.prediction.potentialKg > 0.8 ? 'text-emerald-500' : 'text-amber-500'}`}>
                    {Math.round((surveyData.prediction.yieldKg / surveyData.prediction.potentialKg) * 100)}%
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 glass-card p-6 border border-border flex flex-col">
              <h4 className="text-xs font-bold text-foreground uppercase tracking-wider mb-4 flex items-center gap-2 pb-3 border-b border-border">
                <ShieldAlert className="w-4 h-4 text-emerald-500" /> Agronomic Analysis
              </h4>
              
              <div className="flex-1 overflow-y-auto pr-2 space-y-4">
                <div className="p-4 rounded-xl bg-background/80 border border-emerald-500/20 text-sm leading-relaxed">
                  <span className="font-bold text-emerald-500 block mb-1">Recommendation</span>
                  {surveyData.prediction.recommendation}
                </div>
                
                {surveyData.prediction.limitingFactors.length > 0 && (
                  <div>
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 block">Limiting Factors</span>
                    <ul className="space-y-2">
                      {surveyData.prediction.limitingFactors.map((factor, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm">
                          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                          <span className="text-amber-200/90 capitalize-first">{factor}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Row: Hardware Grid & Risk Assessment */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            
            {/* Blister Blight Risk Card */}
            <div className={`glass-card p-5 border relative overflow-hidden flex flex-col justify-between ${isBlisterBlightRisk ? 'border-red-500/40 bg-red-500/10' : 'border-emerald-500/20 bg-emerald-500/5'}`}>
              <div>
                <div className="flex justify-between items-start mb-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Disease Risk Assessment</p>
                  <Wind className={`w-5 h-5 ${isBlisterBlightRisk ? 'text-red-500' : 'text-emerald-500'}`} />
                </div>
                <h3 className={`text-xl font-black mt-2 ${isBlisterBlightRisk ? 'text-red-500' : 'text-emerald-500'}`}>
                  {isBlisterBlightRisk ? "Blister Blight HIGH RISK" : "Low Disease Risk"}
                </h3>
              </div>
              <p className="text-xs text-foreground/80 mt-4 leading-relaxed">
                {isBlisterBlightRisk 
                  ? "Ambient conditions (RH > 80%, Temp 15-20°C) perfectly align with Exobasidium vexans sporulation. Preventive fungicide recommended."
                  : "Current geospatial weather conditions do not favor fungal sporulation."}
              </p>
            </div>

            {/* ESP32 Soil Metrics */}
            <div className="lg:col-span-3 grid grid-cols-2 md:grid-cols-4 gap-4">
              
              {/* Moisture & pH */}
              <div className="glass-card p-4 border border-border flex flex-col justify-center">
                <p className="text-[10px] uppercase font-bold text-muted-foreground mb-1">Soil Moisture</p>
                <div className="flex items-end gap-2">
                  <p className={`text-2xl font-black ${sensors.moisture < 40 || sensors.moisture > 60 ? 'text-red-500' : 'text-emerald-500'}`}>
                    {sensors.moisture?.toFixed(1)}%
                  </p>
                </div>
                <p className="text-[10px] text-muted-foreground mt-1">Optimal: 40 - 60%</p>
              </div>

              <div className="glass-card p-4 border border-border flex flex-col justify-center">
                <p className="text-[10px] uppercase font-bold text-muted-foreground mb-1">Soil pH</p>
                <div className="flex items-end gap-2">
                  <p className={`text-2xl font-black ${sensors.ph < 4.5 || sensors.ph > 5.5 ? 'text-amber-500' : 'text-emerald-500'}`}>
                    {sensors.ph?.toFixed(2)}
                  </p>
                </div>
                <p className="text-[10px] text-muted-foreground mt-1">Strictly: 4.5 - 5.5</p>
              </div>

              {/* NPK Values */}
              <div className={`glass-card p-4 border col-span-2 relative ${isSensorSaturated ? 'border-red-500 bg-red-500/10 animate-pulse' : 'border-border'}`}>
                {isSensorSaturated && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-red-500 text-white text-[10px] font-black uppercase px-3 py-0.5 rounded shadow-lg">
                    Warning: Sensor Saturated / High Salinity
                  </div>
                )}
                <div className="flex justify-between items-center mb-3">
                  <p className="text-[10px] uppercase font-bold text-muted-foreground">Macronutrients (NPK)</p>
                  
                  {/* Hardware Mode Badge */}
                  <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                    sensors.mode === "scientific" ? "bg-purple-500/20 text-purple-400 border border-purple-500/30" :
                    sensors.mode === "compost" ? "bg-amber-500/20 text-amber-400 border border-amber-500/30" :
                    sensors.mode === "organic" ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" :
                    "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                  }`}>
                    {sensors.mode === "scientific" ? "Scientific (Ionic+Mineral) · CONF: HIGH" :
                     sensors.mode === "compost" ? "COMPOST · 10x Dilution" :
                     sensors.mode === "organic" ? "ORGANIC · N x5" : "Normal Data"}
                  </span>
                </div>
                
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <p className="text-[10px] text-muted-foreground">Nitrogen (N)</p>
                    <p className={`text-sm font-bold ${sensors.nitrogen >= 1999 ? 'text-red-500' : 'text-foreground'}`}>{sensors.nitrogen} <span className="text-[10px] font-normal">mg/kg</span></p>
                    <div className="mt-1 h-1 w-full bg-background rounded overflow-hidden">
                      <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, (sensors.nitrogen / 400) * 100)}%` }} />
                    </div>
                    <p className="text-[9px] font-mono text-emerald-500 mt-0.5">{getNutrientPercentage(sensors.nitrogen)}%</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground">Phosphorus (P)</p>
                    <p className={`text-sm font-bold ${sensors.phosphorus >= 1999 ? 'text-red-500' : 'text-foreground'}`}>{sensors.phosphorus} <span className="text-[10px] font-normal">mg/kg</span></p>
                    <div className="mt-1 h-1 w-full bg-background rounded overflow-hidden">
                      <div className="h-full bg-cyan-500" style={{ width: `${Math.min(100, (sensors.phosphorus / 100) * 100)}%` }} />
                    </div>
                    <p className="text-[9px] font-mono text-cyan-500 mt-0.5">{getNutrientPercentage(sensors.phosphorus)}%</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground">Potassium (K)</p>
                    <p className={`text-sm font-bold ${sensors.potassium >= 1999 ? 'text-red-500' : 'text-foreground'}`}>{sensors.potassium} <span className="text-[10px] font-normal">mg/kg</span></p>
                    <div className="mt-1 h-1 w-full bg-background rounded overflow-hidden">
                      <div className="h-full bg-amber-500" style={{ width: `${Math.min(100, (sensors.potassium / 300) * 100)}%` }} />
                    </div>
                    <p className="text-[9px] font-mono text-amber-500 mt-0.5">{getNutrientPercentage(sensors.potassium)}%</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AppLayout>
  );
}
