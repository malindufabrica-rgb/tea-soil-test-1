/**
 * AIAnalyticsPage — removed per platform refactor.
 * This route is no longer accessible (removed from App.jsx routing).
 * File kept to prevent import errors if any cached reference exists.
 */
import { Navigate } from "react-router-dom";
export default function AIAnalyticsPage() {
  return <Navigate to="/analytics" replace />;
}
