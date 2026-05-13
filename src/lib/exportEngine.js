/**
 * TeaEstate Monitor — Enterprise Export Engine
 * Handles CSV and PDF generation for Camellia sinensis telemetry data.
 *
 * Required columns (in order):
 *   Date | Time | Potassium(K) | Phosphorus(P) | Nitrogen(N) | pH Level | EC | Temperature | Moisture
 */

import jsPDF from "jspdf";
import "jspdf-autotable";

// ─────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────
const ESTATE_NAME = "Idalgashinna Bio Tea Garden";
const SYSTEM_NAME = "TeaEstate Monitor — Enterprise IoT Platform";
const CSV_HEADERS = [
  "Date",
  "Time",
  "Potassium(K) mg/kg",
  "Phosphorus(P) mg/kg",
  "Nitrogen(N) mg/kg",
  "pH Level",
  "EC µS/cm",
  "Temperature °C",
  "Moisture %",
];

// Emerald brand color (R, G, B)
const BRAND_COLOR = [16, 185, 129];
const HEADER_BG   = [14, 30, 27];   // dark header panel bg
const ROW_ODD     = [18, 36, 32];
const ROW_EVEN    = [22, 45, 40];

// ─────────────────────────────────────────────────────────────
// TIMESTAMP UTILITIES
// ─────────────────────────────────────────────────────────────

/**
 * Returns { date: "YYYY-MM-DD", time: "HH:MM" } in local timezone.
 * Accepts a Date object, ISO string, or unix timestamp (ms).
 */
function splitTimestamp(raw) {
  const d = raw instanceof Date ? raw : new Date(raw ?? Date.now());
  if (isNaN(d.getTime())) {
    const now = new Date();
    return { date: fmtDate(now), time: fmtTime(now) };
  }
  return { date: fmtDate(d), time: fmtTime(d) };
}

function fmtDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function fmtTime(d) {
  const h = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${min}`;
}

function fmtDateTimeFull(d) {
  return `${fmtDate(d)} ${fmtTime(d)}`;
}

/** Escape a CSV cell value (handle commas, quotes, newlines). */
function csvCell(val) {
  const s = val === null || val === undefined ? "" : String(val);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/** Safely format a number to fixed decimal places. */
function fix(val, dp = 2) {
  const n = Number(val);
  return isNaN(n) ? "—" : n.toFixed(dp);
}

// ─────────────────────────────────────────────────────────────
// DATA NORMALIZER
// ─────────────────────────────────────────────────────────────

/**
 * Normalize a single telemetry record (snapshot or history row)
 * into the canonical column order.
 */
function normalizeRecord(record) {
  // Support both snapshot objects and history-row objects
  const ts = record.timestamp ?? record.time ?? record.local_timestamp ?? null;
  const { date, time } = splitTimestamp(ts);

  return {
    date,
    time,
    potassium:   fix(record.potassium   ?? record.k   ?? 0, 1),
    phosphorus:  fix(record.phosphorus  ?? record.p   ?? 0, 1),
    nitrogen:    fix(record.nitrogen    ?? record.n   ?? 0, 1),
    ph:          fix(record.ph          ?? record.pH  ?? 0, 2),
    ec:          fix(record.ec          ?? record.EC  ?? 0, 2),
    temperature: fix(record.temperature ?? record.temp ?? 0, 1),
    moisture:    fix(record.moisture    ?? 0, 1),
  };
}

/**
 * Deduplicate records by "date+time" key and sort chronologically.
 */
function deduplicateAndSort(records) {
  const seen = new Map();
  for (const r of records) {
    const key = `${r.date}T${r.time}`;
    if (!seen.has(key)) seen.set(key, r);
  }
  return [...seen.values()].sort((a, b) =>
    `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)
  );
}

/**
 * Build the canonical rows array from any input:
 *  - Single snapshot object  → produces 1 row
 *  - Array of snapshots      → deduplicates + sorts
 */
function buildRows(data) {
  const raw = Array.isArray(data) ? data : [data];
  const normalized = raw
    .filter(Boolean)
    .map(normalizeRecord);
  return deduplicateAndSort(normalized);
}

// ─────────────────────────────────────────────────────────────
// STATISTICS
// ─────────────────────────────────────────────────────────────

function computeStats(rows) {
  if (!rows.length) return null;

  const numField = (rows, key) =>
    rows.map(r => parseFloat(r[key])).filter(v => !isNaN(v));

  const stats = (key) => {
    const vals = numField(rows, key);
    if (!vals.length) return { avg: "—", min: "—", max: "—" };
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    return {
      avg: avg.toFixed(2),
      min: Math.min(...vals).toFixed(2),
      max: Math.max(...vals).toFixed(2),
    };
  };

  return {
    potassium:   stats("potassium"),
    phosphorus:  stats("phosphorus"),
    nitrogen:    stats("nitrogen"),
    ph:          stats("ph"),
    ec:          stats("ec"),
    temperature: stats("temperature"),
    moisture:    stats("moisture"),
  };
}

// ─────────────────────────────────────────────────────────────
// CSV EXPORT
// ─────────────────────────────────────────────────────────────

/**
 * Generate and download a CSV file from telemetry data.
 *
 * @param {object|object[]} data   - Single snapshot or array of records
 * @param {string}          label  - File label suffix (e.g. "7d", "realtime")
 */
export function exportToCSV(data, label = "export") {
  if (!data) throw new Error("No telemetry data available for export.");

  const rows = buildRows(data);
  if (!rows.length) throw new Error("Dataset is empty — nothing to export.");

  // Build CSV lines
  const lines = [
    CSV_HEADERS.map(csvCell).join(","),
    ...rows.map(r =>
      [
        r.date,
        r.time,
        r.potassium,
        r.phosphorus,
        r.nitrogen,
        r.ph,
        r.ec,
        r.temperature,
        r.moisture,
      ]
        .map(csvCell)
        .join(",")
    ),
  ];

  const csvContent = lines.join("\r\n"); // CRLF for Excel compatibility
  const dateStr = fmtDate(new Date());
  const filename = `TeaEstate_Telemetry_${label}_${dateStr}.csv`;

  // UTF-8 BOM for Excel to correctly detect encoding
  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  triggerDownload(blob, filename);
  return { rowCount: rows.length, filename };
}

// ─────────────────────────────────────────────────────────────
// PDF EXPORT
// ─────────────────────────────────────────────────────────────

/**
 * Generate and download an enterprise-grade PDF report.
 *
 * @param {object|object[]} data      - Single snapshot or array of records
 * @param {string}          label     - Report label
 * @param {string}          deviceName
 * @param {string}          period    - Human readable period (e.g. "Last 30 days")
 */
export function exportToPDF(data, label = "report", deviceName = "All Devices", period = "Current Reading") {
  if (!data) throw new Error("No telemetry data available for export.");

  const rows = buildRows(data);
  if (!rows.length) throw new Error("Dataset is empty — nothing to export.");

  const stats = computeStats(rows);
  const generatedAt = fmtDateTimeFull(new Date());
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const PW = doc.internal.pageSize.getWidth();
  const PH = doc.internal.pageSize.getHeight();

  // ── Draw page skeleton ──────────────────────────────────
  const drawPageDecoration = () => {
    // Top accent stripe
    doc.setFillColor(...BRAND_COLOR);
    doc.rect(0, 0, PW, 1.5, "F");
    // Bottom accent stripe
    doc.rect(0, PH - 1.5, PW, 1.5, "F");
  };

  // ── Page 1: Cover + Summary ─────────────────────────────
  drawPageDecoration();

  // Header panel
  doc.setFillColor(...HEADER_BG);
  doc.rect(0, 1.5, PW, 38, "F");

  // Logo circle
  doc.setFillColor(...BRAND_COLOR);
  doc.circle(20, 20, 7, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("TE", 20, 21, { align: "center" });

  // Estate name
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...BRAND_COLOR);
  doc.text(ESTATE_NAME, 32, 16);

  // Report title
  doc.setFontSize(11);
  doc.setTextColor(200, 220, 210);
  doc.text("Soil Telemetry Report", 32, 23);

  // Meta info line
  doc.setFontSize(8);
  doc.setTextColor(130, 160, 150);
  doc.text(`Generated: ${generatedAt}  ·  Device: ${deviceName}  ·  Period: ${period}`, 32, 30);
  doc.text(`Records: ${rows.length}  ·  ${SYSTEM_NAME}`, 32, 36);

  // ── Statistics Section ──────────────────────────────────
  let y = 50;

  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 30);
  doc.text("Telemetry Statistics Summary", 14, y);
  y += 2;

  const statRows = [
    ["Potassium (K)",   stats.potassium.avg,   stats.potassium.min,   stats.potassium.max,   "mg/kg"],
    ["Phosphorus (P)",  stats.phosphorus.avg,  stats.phosphorus.min,  stats.phosphorus.max,  "mg/kg"],
    ["Nitrogen (N)",    stats.nitrogen.avg,    stats.nitrogen.min,    stats.nitrogen.max,    "mg/kg"],
    ["pH Level",        stats.ph.avg,          stats.ph.min,          stats.ph.max,          "pH"   ],
    ["EC",              stats.ec.avg,          stats.ec.min,          stats.ec.max,          "µS/cm"],
    ["Temperature",     stats.temperature.avg, stats.temperature.min, stats.temperature.max, "°C"   ],
    ["Moisture",        stats.moisture.avg,    stats.moisture.min,    stats.moisture.max,    "%"    ],
  ];

  doc.autoTable({
    startY: y + 2,
    head: [["Parameter", "Average", "Minimum", "Maximum", "Unit"]],
    body: statRows,
    theme: "grid",
    styles: {
      fontSize: 9,
      cellPadding: 3,
      font: "helvetica",
      textColor: [30, 30, 30],
      lineColor: [200, 200, 200],
      lineWidth: 0.3,
    },
    headStyles: {
      fillColor: BRAND_COLOR,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 9,
    },
    alternateRowStyles: {
      fillColor: [245, 250, 248],
    },
    columnStyles: {
      0: { fontStyle: "bold", cellWidth: 42 },
      4: { textColor: [100, 120, 115], fontSize: 8 },
    },
    margin: { left: 14, right: 14 },
  });

  // ── Telemetry Data Table ────────────────────────────────
  const tableY = doc.lastAutoTable.finalY + 10;

  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 30);
  doc.text("Telemetry Data Records", 14, tableY);

  const tableRows = rows.map(r => [
    r.date,
    r.time,
    r.potassium,
    r.phosphorus,
    r.nitrogen,
    r.ph,
    r.ec,
    r.temperature,
    r.moisture,
  ]);

  doc.autoTable({
    startY: tableY + 3,
    head: [["Date", "Time", "K", "P", "N", "pH", "EC", "Temp", "Moisture"]],
    body: tableRows,
    theme: "grid",
    styles: {
      fontSize: 7.5,
      cellPadding: 2.5,
      font: "courier",
      textColor: [20, 20, 20],
      lineColor: [210, 220, 215],
      lineWidth: 0.25,
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: [30, 80, 65],
      textColor: [200, 240, 220],
      fontStyle: "bold",
      fontSize: 8,
      font: "helvetica",
    },
    alternateRowStyles: {
      fillColor: [248, 252, 250],
    },
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 14 },
      2: { cellWidth: 16 },
      3: { cellWidth: 16 },
      4: { cellWidth: 16 },
      5: { cellWidth: 14 },
      6: { cellWidth: 16 },
      7: { cellWidth: 16 },
      8: { cellWidth: 20 },
    },
    margin: { left: 14, right: 14 },
    didDrawPage: (hookData) => {
      // Re-draw decorations on every page
      drawPageDecoration();

      // Page header (pages 2+)
      if (hookData.pageNumber > 1) {
        doc.setFillColor(...HEADER_BG);
        doc.rect(0, 1.5, PW, 10, "F");
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...BRAND_COLOR);
        doc.text(ESTATE_NAME, 14, 8);
        doc.setTextColor(130, 160, 150);
        doc.text("Soil Telemetry Report — Continued", PW - 14, 8, { align: "right" });
      }

      // Page footer
      const pageNum = hookData.pageNumber;
      const totalPages = doc.internal.getNumberOfPages();
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(140, 140, 140);
      doc.text(
        `${SYSTEM_NAME}  ·  Generated ${generatedAt}`,
        14,
        PH - 5
      );
      doc.text(
        `Page ${pageNum}`,
        PW - 14,
        PH - 5,
        { align: "right" }
      );
      // Thin separator line above footer
      doc.setDrawColor(200, 220, 210);
      doc.setLineWidth(0.3);
      doc.line(14, PH - 8, PW - 14, PH - 8);
    },
  });

  // Save
  const dateStr = fmtDate(new Date());
  const filename = `TeaEstate_Report_${label}_${dateStr}.pdf`;
  doc.save(filename);
  return { rowCount: rows.length, filename };
}

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────

/** Trigger a browser file download from a Blob. */
function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  // Cleanup after slight delay to allow download to initiate
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 500);
}

/**
 * Build a telemetry history dataset for a given number of days.
 * Used by ReportsPage and AnalyticsPage to produce chart + export data.
 *
 * @param {number} days
 * @param {object} baseValues - { moisture, temperature, ph, ec, nitrogen, phosphorus, potassium }
 * @param {number} pointCount - Number of data points
 */
export function buildTelemetryHistory(days, baseValues = {}, pointCount = 60) {
  const {
    moisture    = 52,
    temperature = 24,
    ph          = 5.0,
    ec          = 1.8,
    nitrogen    = 55,
    phosphorus  = 28,
    potassium   = 120,
  } = baseValues;

  const now = Date.now();
  const intervalMs = (days * 86_400_000) / pointCount;
  const seen = new Set();
  const rows = [];

  for (let i = 0; i < pointCount; i++) {
    const ts = new Date(now - (pointCount - i) * intervalMs);
    const { date, time } = splitTimestamp(ts);
    const key = `${date}T${time}`;

    // Skip exact duplicates (can happen at boundary with very small intervals)
    if (seen.has(key)) continue;
    seen.add(key);

    const jitter = () => (Math.random() - 0.5) * 2;

    rows.push({
      timestamp:   ts.toISOString(),
      date,
      time,
      // Chart keys (for Recharts)
      moisture:    Math.max(0, +(moisture    + jitter() * 8).toFixed(1)),
      temperature: Math.max(0, +(temperature + jitter() * 4).toFixed(1)),
      ph:          Math.max(3.5, Math.min(8, +(ph + jitter() * 0.5).toFixed(2))),
      ec:          Math.max(0, +(ec          + jitter() * 0.5).toFixed(2)),
      nitrogen:    Math.max(0, +(nitrogen    + jitter() * 15).toFixed(1)),
      phosphorus:  Math.max(0, +(phosphorus  + jitter() * 8).toFixed(1)),
      potassium:   Math.max(0, +(potassium   + jitter() * 20).toFixed(1)),
    });
  }

  return rows;
}
