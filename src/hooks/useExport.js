/**
 * useExport — Enterprise telemetry export hook.
 *
 * Wraps exportEngine with React state, error handling, toast feedback,
 * and non-blocking async execution using setTimeout to avoid UI freeze.
 */
import { useState, useCallback } from "react";
import toast from "react-hot-toast";
import { exportToCSV, exportToPDF } from "../lib/exportEngine";

/**
 * @param {object} options
 * @param {object|object[]} options.data        - Telemetry data to export
 * @param {string}           options.label      - Filename label
 * @param {string}           options.deviceName
 * @param {string}           options.period     - Human-readable period string
 */
export function useExport({ data, label = "export", deviceName = "All Devices", period = "Current Reading" } = {}) {
  const [isExporting, setIsExporting] = useState(false);
  const [lastExport, setLastExport]   = useState(null); // { format, filename, rowCount, ts }

  const run = useCallback(async (format) => {
    if (isExporting) return;
    if (!data) {
      toast.error("No telemetry data available to export.");
      return;
    }

    setIsExporting(true);

    // Defer heavy work off the render cycle to keep UI responsive
    await new Promise(r => setTimeout(r, 80));

    try {
      let result;
      if (format === "csv") {
        result = exportToCSV(data, label);
      } else if (format === "pdf") {
        result = exportToPDF(data, label, deviceName, period);
      } else {
        throw new Error(`Unknown export format: ${format}`);
      }

      setLastExport({ format, ...result, ts: Date.now() });

      toast.success(
        `${format.toUpperCase()} exported — ${result.rowCount} records`,
        { duration: 4000, iconTheme: { primary: "#10b981", secondary: "#0f1e1a" } }
      );
    } catch (err) {
      console.error("[useExport]", err);
      toast.error(`Export failed: ${err.message}`, { duration: 5000 });
    } finally {
      setIsExporting(false);
    }
  }, [isExporting, data, label, deviceName, period]);

  const exportCSV = useCallback(() => run("csv"), [run]);
  const exportPDF = useCallback(() => run("pdf"), [run]);

  return { exportCSV, exportPDF, isExporting, lastExport };
}
