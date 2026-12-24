import { Navigate } from "react-router-dom";
import BrandLogo from "./BrandLogo";
import { useAuth } from "../context/AuthContext";
import { ROLE_HOME } from "../utils/formatters";

export default function RoleGuard({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="brand-loading-screen" role="status" aria-live="polite">
        <BrandLogo size={46} />
        <div className="brand-loading-wordmark">
          <span className="brand-word-enquiry">Enquiry</span>
          <span className="brand-word-flow">Flow</span>
        </div>
        <div className="brand-loading-bar" aria-hidden="true">
          <span />
        </div>
        <div className="brand-loading-text">Loading your workspace...</div>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_HOME[user.role] || "/login"} replace />;
  }
  return children;
}
