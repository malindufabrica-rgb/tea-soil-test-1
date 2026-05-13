import { useState, useCallback } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";

/**
 * AppLayout — Root layout shell for all authenticated pages.
 * Manages sidebar collapse & mobile drawer state at a single source of truth.
 */
export default function AppLayout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleCollapsed = useCallback(() => setCollapsed(c => !c), []);
  const openMobile = useCallback(() => setMobileOpen(true), []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        collapsed={collapsed}
        setCollapsed={toggleCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        onClose={closeMobile}
      />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header onMenuClick={openMobile} />
        <main
          id="main-content"
          className="flex-1 overflow-y-auto p-4 md:p-5 lg:p-6 space-y-5"
          style={{ scrollbarGutter: "stable" }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
