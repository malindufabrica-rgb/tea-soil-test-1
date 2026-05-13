/**
 * ExportMenu — Enterprise export dropdown for the Live Sensor Hub.
 * Exports the current realtime snapshot as CSV or PDF.
 */
import { useState, useRef, useEffect, memo } from "react";
import { Download, FileSpreadsheet, FileText, ChevronDown, Loader2, CheckCircle2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useExport } from "../../hooks/useExport";
import { useSensor } from "../../contexts/SensorContext";

const MENU_ITEMS = [
  {
    format: "csv",
    icon: FileSpreadsheet,
    color: "text-emerald-400",
    title: "Export as CSV",
    desc: "UTF-8 spreadsheet · all 9 telemetry fields",
  },
  {
    format: "pdf",
    icon: FileText,
    color: "text-purple-400",
    title: "Export as PDF",
    desc: "Enterprise agronomic report with statistics",
  },
];

export default memo(function ExportMenu({ 
  data, 
  sensorData, 
  label, 
  deviceName, 
  period,
  buttonClass = "btn-ghost transition-all",
  align = "right"
}) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

  const { devices, selectedDevice } = useSensor();
  const device = devices?.find(d => d.id === selectedDevice);

  const exportPayload = data || sensorData;

  const { exportCSV, exportPDF, isExporting, lastExport } = useExport({
    data:       exportPayload,
    label:      label || "export",
    deviceName: deviceName || device?.name || "Field Sensor",
    period:     period || "Current Reading",
  });

  // Close on outside click
  useEffect(() => {
    const handler = e => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handlers = { csv: exportCSV, pdf: exportPDF };

  const handleSelect = (format) => {
    setIsOpen(false);
    handlers[format]?.();
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        id="btn-export-menu"
        onClick={() => !isExporting && setIsOpen(v => !v)}
        disabled={isExporting}
        aria-haspopup="true"
        aria-expanded={isOpen}
        className={`${buttonClass} ${isExporting ? "opacity-60 cursor-not-allowed" : ""}`}
      >
        {isExporting
          ? <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
          : lastExport
          ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          : <Download className="w-3.5 h-3.5" />
        }
        {isExporting ? "Exporting…" : "Export"}
        {!isExporting && (
          <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
            className={`absolute ${align === "right" ? "right-0" : "left-0"} mt-2 w-60 glass-card border border-white/10 shadow-2xl overflow-hidden z-[100]`}
          >
            {MENU_ITEMS.map(({ format, icon: Icon, color, title, desc }, i) => (
              <div key={format}>
                {i > 0 && <div className="border-t border-white/[0.06]" />}
                <button
                  type="button"
                  role="menuitem"
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => handleSelect(format)}
                  className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-white/[0.05] transition-colors"
                >
                  <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${color}`} />
                  <div>
                    <p className="text-sm font-semibold text-white">{title}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5 leading-relaxed">{desc}</p>
                  </div>
                </button>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
