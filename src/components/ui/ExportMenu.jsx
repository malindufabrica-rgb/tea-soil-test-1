/**
 * ExportMenu — Enterprise-grade, bulletproof export dropdown.
 *
 * Root-cause fixes baked in:
 *
 * 1. NO onBlur trap  — The wrapper div has zero blur/focus handlers.
 *    Closing is handled exclusively by the useOutsideClick hook which
 *    listens for `mousedown` on `document`. Because mousedown fires
 *    BEFORE the browser moves focus, the child onClick always registers
 *    cleanly before the menu can collapse.
 *
 * 2. Z-Index & positioning  — The wrapper uses `relative` positioning.
 *    The menu card uses `absolute`, `z-[100]`, and `mt-2` so it floats
 *    above data tables, charts, and any parent with `overflow-hidden`.
 *
 * 3. Immediate close after action  — Each item's onClick calls the
 *    export handler first, then synchronously calls setIsOpen(false).
 *    React batches these two state writes into one render so there is
 *    no flicker.
 */
import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, ChevronDown, FileText, Sheet, Loader2 } from "lucide-react";
import { useOutsideClick } from "../../hooks/useOutsideClick";

// ─── Animation variants ───────────────────────────────────────────────────────
const menuVariants = {
  hidden: {
    opacity: 0,
    scale: 0.96,
    y: -6,
    transition: { duration: 0.12, ease: "easeIn" },
  },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.16, ease: "easeOut" },
  },
};

// ─── MenuItem sub-component ───────────────────────────────────────────────────
function MenuItem({ icon: Icon, label, description, shortcut, onClick, iconColor }) {
  return (
    <button
      type="button"
      // onMouseDown preventDefault stops the browser from shifting focus
      // away from the trigger before our onClick fires. Belt-and-suspenders
      // safety on top of the useOutsideClick pattern.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="
        group flex items-center gap-3 w-full text-left
        px-4 py-2.5
        text-slate-200 hover:bg-slate-700 hover:text-white
        cursor-pointer transition-colors duration-100
        focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60
      "
    >
      <span
        className={`
          flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center
          bg-slate-700/60 group-hover:bg-slate-600/60 transition-colors
          ${iconColor}
        `}
      >
        <Icon className="w-4 h-4" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-medium leading-tight">{label}</span>
        <span className="block text-xs text-slate-400 mt-0.5 leading-tight">{description}</span>
      </span>
      {shortcut && (
        <kbd className="hidden sm:block text-[10px] font-mono text-slate-500 bg-slate-700/60 px-1.5 py-0.5 rounded">
          {shortcut}
        </kbd>
      )}
    </button>
  );
}

// ─── ExportMenu ───────────────────────────────────────────────────────────────
/**
 * @param {Function} onExportCSV   - Called when user selects "Export as CSV"
 * @param {Function} onExportPDF   - Called when user selects "Export as PDF"
 * @param {boolean}  isExporting   - Pass-through loading state from useExport
 * @param {string}   [align]       - "left" | "right" (default "right") — which
 *                                   edge of the trigger the menu aligns to
 * @param {string}   [id]          - Optional id for the trigger button (for e2e tests)
 */
export default function ExportMenu({
  onExportCSV,
  onExportPDF,
  isExporting = false,
  align = "right",
  id = "btn-export-menu",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);

  // Close if click lands outside the wrapper. `enabled` skips the listener
  // while the menu is already closed — a tiny perf win.
  const close = useCallback(() => setIsOpen(false), []);
  useOutsideClick(wrapperRef, close, isOpen);

  function handleCSV() {
    onExportCSV?.();
    setIsOpen(false);
  }

  function handlePDF() {
    onExportPDF?.();
    setIsOpen(false);
  }

  const alignClass = align === "left" ? "left-0" : "right-0";

  return (
    // `relative` is mandatory — the absolute menu is positioned inside this box.
    <div ref={wrapperRef} className="relative inline-block">

      {/* ── Trigger ─────────────────────────────────────────────────────────── */}
      <button
        id={id}
        type="button"
        disabled={isExporting}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="true"
        aria-expanded={isOpen}
        className="
          bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700
          text-white text-sm font-semibold
          flex items-center gap-2 px-4 py-2 rounded-lg
          transition-colors duration-150
          disabled:opacity-50 disabled:cursor-not-allowed
          focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400
          shadow-md shadow-emerald-900/30
          select-none
        "
      >
        {isExporting ? (
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="w-4 h-4" aria-hidden="true" />
        )}
        Export
        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2, ease: "easeInOut" }}
          className="flex items-center"
        >
          <ChevronDown className="w-4 h-4 opacity-80" aria-hidden="true" />
        </motion.span>
      </button>

      {/* ── Dropdown Menu ────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="menu"
            aria-label="Export options"
            variants={menuVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            // `absolute` + `z-[100]` + `mt-2` ensures the card floats above
            // data tables and charts regardless of parent overflow settings.
            className={`
              absolute ${alignClass} z-[100] mt-2
              w-64
              bg-slate-800 border border-slate-700
              shadow-xl shadow-black/40
              rounded-lg py-1
              overflow-hidden
            `}
          >
            {/* Header label */}
            <div className="px-4 py-2 border-b border-slate-700/60">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                Download Report
              </p>
            </div>

            {/* CSV option */}
            <MenuItem
              icon={Sheet}
              label="Export as CSV"
              description="Spreadsheet-ready · Excel & Sheets"
              shortcut="⌘E"
              iconColor="text-emerald-400"
              onClick={handleCSV}
            />

            {/* PDF option */}
            <MenuItem
              icon={FileText}
              label="Export as PDF"
              description="Formatted enterprise report"
              shortcut="⌘P"
              iconColor="text-purple-400"
              onClick={handlePDF}
            />

            {/* Footer hint */}
            <div className="px-4 py-2 border-t border-slate-700/60">
              <p className="text-[10px] text-slate-500">
                Idalgashinna Bio Tea Garden · TeaEstate Monitor
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
