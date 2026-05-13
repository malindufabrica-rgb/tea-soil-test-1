import { motion } from "framer-motion";
import { Shield, BookOpen, MapPin, AlertTriangle, ArrowLeft, Leaf } from "lucide-react";
import { Link } from "react-router-dom";

export default function CopyrightPage() {
  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 overflow-y-auto">
      <div className="max-w-4xl mx-auto py-12 px-6">
        {/* Header Section */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10 space-y-4"
        >
          <div className="flex items-center gap-4 text-emerald-500 text-sm font-bold uppercase tracking-wider mb-2">
            <Shield className="w-5 h-5" />
            <span>Legal & Intellectual Property</span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-xs">
              Last Updated: May 2026
            </span>
          </div>
          <h1 className="text-3xl md:text-4xl font-black text-foreground tracking-tight">
            Terms of Use & Privacy
          </h1>
          <p className="text-muted-foreground">
            Please read these terms carefully before operating the Precision Tea Estate Intelligence dashboard and hardware array.
          </p>
          <Link 
            to="/dashboard" 
            className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-xl bg-background border border-border text-sm font-bold hover:bg-white/5 transition-colors text-foreground"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
        </motion.div>

        {/* Content Section */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6 md:p-10 border border-border rounded-2xl text-slate-300 space-y-12 leading-relaxed"
        >
          {/* Intellectual Property */}
          <section id="ip-attribution" className="space-y-4">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2 border-b border-border pb-2">
              <BookOpen className="w-5 h-5 text-emerald-500" />
              1. Intellectual Property & Attribution
            </h2>
            <p>
              The core hardware architecture, IoT dashboard infrastructure, and the scientific nitrogen mineralization models implemented within this Precision Tea Estate Intelligence system are the exclusive intellectual property of <strong>Yapa Mudiyanselage Malindu Gayantha Bandara Piyathilaka</strong>.
            </p>
            <p>
              Unauthorized duplication, reverse engineering of the firmware, or redistribution of the proprietary source code—including the predictive TensorFlow.js models and ESP32 telemetry parsing logic—is strictly prohibited without prior written consent.
            </p>
          </section>

          {/* Authorized Usage */}
          <section id="authorized-usage" className="space-y-4">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2 border-b border-border pb-2">
              <Leaf className="w-5 h-5 text-emerald-500" />
              2. Authorized Usage & Licensing
            </h2>
            <p>
              This specific deployment of the software and integrated hardware array is fully licensed and authorized for operational agricultural use exclusively at the <strong>Idalgashinna Bio Tea Garden</strong> and <strong>Stassen Natural Foods (Pvt) Ltd</strong>.
            </p>
            <p>
              The system is intended for use by estate managers, agronomists, and authorized personnel for the purpose of soil monitoring, yield prediction, and resource optimization within the boundaries of the licensed estates.
            </p>
          </section>

          {/* Data Privacy & Telemetry */}
          <section id="data-privacy" className="space-y-4">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2 border-b border-border pb-2">
              <MapPin className="w-5 h-5 text-emerald-500" />
              3. Telemetry & Geolocation Data
            </h2>
            <p>
              To provide accurate, field-specific yield predictions and agronomic insights, this system collects and processes the following telemetry data:
            </p>
            <ul className="list-disc pl-5 space-y-2 mt-2">
              <li><strong>Hardware Telemetry:</strong> Real-time soil NPK (Nitrogen, Phosphorus, Potassium) values, Moisture levels, pH, Electrical Conductivity (EC), and Temperature directly from the connected ESP32 sensor array.</li>
              <li><strong>Geolocation:</strong> GPS coordinates obtained via the device browser during active field surveys.</li>
              <li><strong>Environmental Data:</strong> Ambient weather conditions and historical rainfall data pulled via third-party APIs (e.g., Open-Meteo) based on your geolocation.</li>
            </ul>
            <div className="bg-emerald-500/5 border border-emerald-500/20 p-4 rounded-xl mt-4">
              <strong className="text-emerald-400 block mb-1">Data Privacy Assurance:</strong>
              This data is processed locally and synced via secure cloud databases strictly for agricultural yield prediction, historical analysis, and Fairtrade/organic audit compliance. Geolocation data is never sold to third parties or used for external tracking purposes.
            </div>
          </section>

          {/* Disclaimers */}
          <section id="disclaimers" className="space-y-4">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2 border-b border-border pb-2">
              <AlertTriangle className="w-5 h-5 text-emerald-500" />
              4. Disclaimer of Warranties
            </h2>
            <p>
              The software and hardware integrations are provided "as is" and "as available". While the AI predictions, yield forecasting, and Blister Blight risk assessments are based on rigorous scientific models and advanced machine learning techniques, agriculture is inherently unpredictable.
            </p>
            <p>
              Actual crop yields, soil health status, and disease prevalence may vary significantly due to unforeseen environmental factors, extreme weather events, or localized anomalies. The developer makes no absolute warranty or guarantee regarding the exact accuracy of the predictive models. This system serves as an advanced decision-support tool, but final agronomic decisions remain the responsibility of the estate management.
            </p>
          </section>

        </motion.div>
      </div>
    </div>
  );
}
