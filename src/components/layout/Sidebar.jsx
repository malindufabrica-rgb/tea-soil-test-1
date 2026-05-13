import { memo } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity, BarChart3, Cpu, Bell, FileText,
  Settings, ShieldCheck, Leaf, LogOut, ChevronLeft, ChevronRight, X
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useSensor } from "../../contexts/SensorContext";
import { cn } from "../../lib/utils";

const NAV_ITEMS = [
  { to: "/dashboard",  icon: Activity,       label: "Live Telemetry" },
  { to: "/survey",     icon: Leaf,           label: "Field Survey"   },
  { to: "/analytics",  icon: BarChart3,      label: "Analytics"      },
  { to: "/devices",    icon: Cpu,            label: "Devices"        },
  { to: "/alerts",     icon: Bell,           label: "Alerts"         },
  { to: "/reports",    icon: FileText,       label: "Reports"        },
  { to: "/settings",   icon: Settings,       label: "Settings"       },
];

const SidebarBrand = memo(function SidebarBrand({ collapsed }) {
  return (
    <div className={cn(
      "flex items-center gap-3 px-4 py-5 border-b border-white/[0.07] flex-shrink-0",
      collapsed && "justify-center px-2"
    )}>
      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-gradient-to-br from-emerald-500 to-cyan-500 shadow-lg shadow-emerald-500/25">
        <Leaf className="w-4 h-4 text-white" />
      </div>
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: "auto" }}
            exit={{ opacity: 0, width: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden whitespace-nowrap"
          >
            <p className="text-sm font-bold text-white leading-tight">TeaEstate Monitor</p>
            <p className="text-[10px] text-emerald-400 leading-tight font-medium tracking-wide">
              Enterprise IoT Platform
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

const NavItem = memo(function NavItem({ to, icon: Icon, label, badge, collapsed, onClose }) {
  return (
    <NavLink
      to={to}
      onClick={onClose}
      className={({ isActive }) => cn("sidebar-item group", isActive && "active", collapsed && "justify-center px-2")}
    >
      <div className="relative flex-shrink-0">
        <Icon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
        {badge > 0 && (
          <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-red-500 text-[9px] font-bold text-white flex items-center justify-center leading-none">
            {badge > 9 ? "9+" : badge}
          </span>
        )}
      </div>
      <AnimatePresence>
        {!collapsed && (
          <motion.span
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.15 }}
            className="text-sm"
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </NavLink>
  );
});

const SidebarUser = memo(function SidebarUser({ user, userProfile, collapsed, onLogout }) {
  const initials = (userProfile?.displayName || user?.email || "U")[0].toUpperCase();

  return (
    <div className="border-t border-white/[0.07] p-3 space-y-1.5 flex-shrink-0">
      <div className={cn("flex items-center gap-3 px-2 py-2 rounded-xl", collapsed && "justify-center px-2")}>
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center text-[11px] font-bold text-white flex-shrink-0">
          {initials}
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 overflow-hidden min-w-0"
            >
              <p className="text-xs font-semibold text-white truncate leading-tight">
                {userProfile?.displayName || "Operator"}
              </p>
              <p className="text-[10px] text-muted-foreground truncate capitalize leading-tight">
                {userProfile?.role || "user"}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <button
        onClick={onLogout}
        className={cn(
          "sidebar-item w-full text-red-400 hover:text-red-300",
          "hover:bg-red-500/10 border border-transparent hover:border-red-500/20",
          collapsed && "justify-center px-2"
        )}
      >
        <LogOut style={{ width: 16, height: 16, flexShrink: 0 }} />
        <AnimatePresence>
          {!collapsed && (
            <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-sm">
              Logout
            </motion.span>
          )}
        </AnimatePresence>
      </button>
    </div>
  );
});

function SidebarContent({ collapsed, onClose, onLogout, user, userProfile, isAdmin, unacknowledgedCount }) {
  return (
    <div className="flex flex-col h-full">
      <SidebarBrand collapsed={collapsed} />

      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto overflow-x-hidden">
        {NAV_ITEMS.map(({ to, icon, label }) => (
          <NavItem
            key={to}
            to={to}
            icon={icon}
            label={label}
            badge={label === "Alerts" ? unacknowledgedCount : 0}
            collapsed={collapsed}
            onClose={onClose}
          />
        ))}

        {isAdmin && (
          <NavItem
            to="/admin"
            icon={ShieldCheck}
            label="Admin Panel"
            collapsed={collapsed}
            onClose={onClose}
          />
        )}
      </nav>

      <SidebarUser
        user={user}
        userProfile={userProfile}
        collapsed={collapsed}
        onLogout={onLogout}
      />
    </div>
  );
}

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen, onClose }) {
  const { user, userProfile, logout, isAdmin } = useAuth();
  const { unacknowledgedCount } = useSensor();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const sharedProps = {
    onClose,
    onLogout: handleLogout,
    user,
    userProfile,
    isAdmin,
    unacknowledgedCount,
  };

  return (
    <>
      {/* ── Desktop Sidebar ── */}
      <motion.aside
        animate={{ width: collapsed ? 60 : 220 }}
        transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
        className="hidden lg:flex flex-col h-screen sticky top-0 glass-dark border-r border-white/[0.07] flex-shrink-0 overflow-hidden relative"
        style={{ minWidth: collapsed ? 60 : 220 }}
      >
        <SidebarContent collapsed={collapsed} {...sharedProps} />

        {/* Collapse Toggle */}
        <button
          onClick={setCollapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute -right-3 top-20 w-6 h-6 rounded-full glass-dark border border-white/15 flex items-center justify-center hover:border-emerald-500/40 hover:bg-emerald-500/10 transition-all z-10 group"
        >
          {collapsed
            ? <ChevronRight className="w-3 h-3 text-muted-foreground group-hover:text-emerald-400 transition-colors" />
            : <ChevronLeft  className="w-3 h-3 text-muted-foreground group-hover:text-emerald-400 transition-colors" />
          }
        </button>
      </motion.aside>

      {/* ── Mobile Drawer ── */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="lg:hidden fixed inset-0 bg-black/65 backdrop-blur-sm z-40"
              onClick={onClose}
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              className="lg:hidden fixed left-0 top-0 h-full w-64 glass-dark border-r border-white/10 z-50"
            >
              <button
                onClick={onClose}
                aria-label="Close menu"
                className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
              <SidebarContent collapsed={false} {...sharedProps} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
