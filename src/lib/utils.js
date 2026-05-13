/**
 * TeaEstate Monitor — Core Telemetry Utilities
 * All scientific thresholds are calibrated for Camellia sinensis (Tea).
 */

import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Tailwind class merge helper */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/** Format a sensor value with unit, with graceful null handling */
export function formatSensorValue(value, unit = "", decimals = 1) {
  if (value === null || value === undefined || isNaN(value)) return "—";
  return `${Number(value).toFixed(decimals)}${unit}`;
}

/** Get status color string from value + threshold config */
export function getStatusColor(value, { criticalMin, criticalMax, warningMin, warningMax } = {}) {
  if (value >= criticalMax || value <= criticalMin) return "text-red-400";
  if (value >= warningMax  || value <= warningMin)  return "text-amber-400";
  return "text-emerald-400";
}

/** Battery color based on charge level */
export function getBatteryColor(level) {
  if (level > 60) return "text-emerald-400";
  if (level > 20) return "text-amber-400";
  return "text-red-400";
}

/** Format a timestamp into locale string */
export function formatTimestamp(ts) {
  if (!ts) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    hour12: true,
  }).format(typeof ts === "number" ? new Date(ts) : new Date(ts));
}

/** Format time as relative (e.g. "3m ago") */
export function formatRelativeTime(ts) {
  if (!ts) return "Never";
  const diff = Date.now() - (typeof ts === "number" ? ts : new Date(ts).getTime());
  const s = Math.floor(diff / 1000);
  if (s < 5)  return "Just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

/** Export data array as CSV download */
export function exportToCSV(data, filename = "export") {
  if (!data?.length) return;
  const headers = Object.keys(data[0]).join(",");
  const rows = data.map(row =>
    Object.values(row)
      .map(v => (typeof v === "string" && v.includes(",") ? `"${v}"` : v))
      .join(",")
  );
  const csv = [headers, ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}_${Date.now()}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

/**
 * Compute Soil Health Score (0–100) calibrated for Camellia sinensis.
 * Weights: pH (2×) > moisture/nitrogen (1.5×) > EC/P/K (1×)
 */
export function getSoilHealthScore(sensors) {
  if (!sensors) return 0;
  const { moisture, ph, nitrogen, phosphorus, potassium, ec } = sensors;
  let score = 0, weight = 0;

  if (moisture !== undefined) {
    score += (moisture >= 45 && moisture <= 60 ? 100 : moisture >= 35 && moisture <= 75 ? 60 : 20) * 1.5;
    weight += 1.5;
  }
  if (ph !== undefined) {
    score += (ph >= 4.5 && ph <= 5.5 ? 100 : ph >= 4.0 && ph <= 5.8 ? 60 : 10) * 2;
    weight += 2;
  }
  if (nitrogen !== undefined) {
    score += (nitrogen >= 35 && nitrogen <= 80 ? 100 : nitrogen >= 20 ? 60 : 20) * 1.5;
    weight += 1.5;
  }
  if (phosphorus !== undefined) {
    score += phosphorus >= 15 && phosphorus <= 40 ? 100 : phosphorus >= 10 ? 60 : 20;
    weight += 1;
  }
  if (potassium !== undefined) {
    score += potassium >= 20 && potassium <= 60 ? 100 : potassium >= 15 ? 60 : 20;
    weight += 1;
  }
  if (ec !== undefined) {
    score += ec >= 1.0 && ec <= 2.5 ? 100 : ec >= 0.5 && ec <= 3.0 ? 60 : 20;
    weight += 1;
  }
  return weight > 0 ? Math.round(score / weight) : 0;
}

/**
 * Generate mock historical sensor data for charts
 */
export function generateMockHistory(days = 7, baseValue = 50, variance = 10) {
  const now = Date.now();
  return Array.from({ length: days * 24 + 1 }, (_, i) => ({
    time: new Date(now - (days * 24 - i) * 3600000).toISOString(),
    value: Math.max(0, baseValue + (Math.random() - 0.5) * variance * 2),
  }));
}

/** Truncate a string to max n characters */
export function truncate(str, n = 40) {
  if (!str) return "";
  return str.length > n ? str.slice(0, n - 1) + "…" : str;
}

/**
 * Iframe-based form submission to bypass CORS/303 redirect issues
 * when sending commands to ESP32 hardware on local network.
 */
export function sendHardwareCommandViaIframe(endpoint, paramsObject, espIpAddress) {
  return new Promise((resolve) => {
    const iframeName = `esp32_cmd_${Date.now()}`;

    const iframe = document.createElement("iframe");
    iframe.name = iframeName;
    iframe.style.cssText = "display:none;width:0;height:0;border:0;";
    document.body.appendChild(iframe);

    const form = document.createElement("form");
    form.method = "POST";
    form.action = `http://${espIpAddress}${endpoint}`;
    form.target = iframeName;

    Object.entries(paramsObject).forEach(([key, value]) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = key;
      input.value = String(value);
      form.appendChild(input);
    });

    document.body.appendChild(form);
    form.submit();

    setTimeout(() => {
      if (document.body.contains(form))   document.body.removeChild(form);
      if (document.body.contains(iframe)) document.body.removeChild(iframe);
      resolve(true);
    }, 1500);
  });
}
