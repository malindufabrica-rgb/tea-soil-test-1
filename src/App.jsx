import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";
import { Suspense, lazy, memo } from "react";

// ── Lazy Page Imports ────────────────────────────────────────
const LoginPage      = lazy(() => import("./pages/auth/LoginPage"));
const RegisterPage   = lazy(() => import("./pages/auth/RegisterPage"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const LiveSensorHub  = lazy(() => import("./pages/dashboard/LiveSensorHub"));
const DashboardPage  = lazy(() => import("./pages/dashboard/DashboardPage"));
const AnalyticsPage  = lazy(() => import("./pages/analytics/AnalyticsPage"));
const DevicesPage    = lazy(() => import("./pages/devices/DevicesPage"));
const AlertsPage     = lazy(() => import("./pages/alerts/AlertsPage"));
const AdminPage      = lazy(() => import("./pages/admin/AdminPage"));
const SettingsPage   = lazy(() => import("./pages/settings/SettingsPage"));
const ReportsPage    = lazy(() => import("./pages/reports/ReportsPage"));
const NotFoundPage   = lazy(() => import("./pages/NotFoundPage"));
const CopyrightPage  = lazy(() => import("./pages/CopyrightPage"));

// ── Loading Screen ───────────────────────────────────────────
const LoadingScreen = memo(function LoadingScreen() {
  return (
    <div className="fixed inset-0 flex items-center justify-center" style={{ background: "hsl(222,47%,7%)" }}>
      <div className="flex flex-col items-center gap-5">
        <div className="relative w-14 h-14">
          <div className="absolute inset-0 rounded-full border-2 border-emerald-500/10" />
          <div className="absolute inset-0 rounded-full border-2 border-t-emerald-500 animate-spin" />
          <div className="absolute inset-2 rounded-full border border-cyan-500/20 animate-pulse" />
        </div>
        <div className="text-center space-y-1">
          <p className="text-sm font-semibold text-emerald-400 tracking-wide">
            TeaEstate Monitor
          </p>
          <p className="text-xs text-muted-foreground">Initializing telemetry platform…</p>
        </div>
      </div>
    </div>
  );
});

// ── Route Guards ─────────────────────────────────────────────
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AdminRoute({ children }) {
  const { user, isAdmin, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return children;
}

function AuthRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

// ── App Routes ────────────────────────────────────────────────
export default function App() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        {/* Auth */}
        <Route path="/login"           element={<AuthRoute><LoginPage /></AuthRoute>} />
        <Route path="/register"        element={<AuthRoute><RegisterPage /></AuthRoute>} />
        <Route path="/forgot-password" element={<AuthRoute><ForgotPassword /></AuthRoute>} />

        {/* Protected */}
        <Route path="/dashboard"  element={<ProtectedRoute><LiveSensorHub /></ProtectedRoute>} />
        <Route path="/survey"     element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/analytics"  element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
        <Route path="/devices"    element={<ProtectedRoute><DevicesPage /></ProtectedRoute>} />
        <Route path="/alerts"     element={<ProtectedRoute><AlertsPage /></ProtectedRoute>} />
        <Route path="/reports"    element={<ProtectedRoute><ReportsPage /></ProtectedRoute>} />
        <Route path="/settings"   element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
        <Route path="/copyright"  element={<ProtectedRoute><CopyrightPage /></ProtectedRoute>} />

        {/* Admin */}
        <Route path="/admin" element={<AdminRoute><AdminPage /></AdminRoute>} />

        {/* Redirects */}
        <Route path="/"  element={<Navigate to="/dashboard" replace />} />
        <Route path="*"  element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
