import { Navigate, Route, Routes } from "react-router-dom";
import RoleGuard from "./components/RoleGuard";
import AppLayout from "./layouts/AppLayout";
import { useAuth } from "./context/AuthContext";
import { ROLE_HOME } from "./utils/formatters";
import LoginPage from "./pages/LoginPage";
import DirectorDashboard from "./pages/dashboards/DirectorDashboard";
import AdminDashboard from "./pages/dashboards/AdminDashboard";
import ManagerDashboard from "./pages/dashboards/ManagerDashboard";
import CounsellorDashboard from "./pages/dashboards/CounsellorDashboard";
import AccountsDashboard from "./pages/dashboards/AccountsDashboard";
import EnquiriesPage from "./pages/EnquiriesPage";
import EnquiryDetailPage from "./pages/EnquiryDetailPage";
import FollowUpsPage from "./pages/FollowUpsPage";
import AdmissionsPage from "./pages/AdmissionsPage";
import PaymentsPage from "./pages/PaymentsPage";
import CoursesPage from "./pages/CoursesPage";
import UsersPage from "./pages/UsersPage";

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_HOME[user.role] || "/login"} replace />;
}

function Protected({ roles, children }) {
  return (
    <RoleGuard allowedRoles={roles}>
      <AppLayout>{children}</AppLayout>
    </RoleGuard>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<HomeRedirect />} />

      <Route
        path="/dashboard/director"
        element={
          <Protected roles={["DIRECTOR"]}>
            <DirectorDashboard />
          </Protected>
        }
      />
      <Route
        path="/dashboard/admin"
        element={
          <Protected roles={["ADMIN"]}>
            <AdminDashboard />
          </Protected>
        }
      />
      <Route
        path="/dashboard/manager"
        element={
          <Protected roles={["ADMISSION_MANAGER"]}>
            <ManagerDashboard />
          </Protected>
        }
      />
      <Route
        path="/dashboard/counsellor"
        element={
          <Protected roles={["COUNSELLOR"]}>
            <CounsellorDashboard />
          </Protected>
        }
      />
      <Route
        path="/dashboard/accounts"
        element={
          <Protected roles={["ACCOUNTS"]}>
            <AccountsDashboard />
          </Protected>
        }
      />

      <Route
        path="/enquiries"
        element={
          <Protected roles={["DIRECTOR", "ADMIN", "ADMISSION_MANAGER", "COUNSELLOR"]}>
            <EnquiriesPage />
          </Protected>
        }
      />
      <Route
        path="/enquiries/:id"
        element={
          <Protected roles={["DIRECTOR", "ADMIN", "ADMISSION_MANAGER", "COUNSELLOR"]}>
            <EnquiryDetailPage />
          </Protected>
        }
      />
      <Route
        path="/follow-ups"
        element={
          <Protected roles={["DIRECTOR", "ADMIN", "ADMISSION_MANAGER", "COUNSELLOR"]}>
            <FollowUpsPage />
          </Protected>
        }
      />
      <Route
        path="/admissions"
        element={
          <Protected
            roles={["DIRECTOR", "ADMIN", "ADMISSION_MANAGER", "COUNSELLOR", "ACCOUNTS"]}
          >
            <AdmissionsPage />
          </Protected>
        }
      />
      <Route
        path="/payments"
        element={
          <Protected roles={["ACCOUNTS", "DIRECTOR"]}>
            <PaymentsPage />
          </Protected>
        }
      />
      <Route
        path="/courses"
        element={
          <Protected
            roles={["DIRECTOR", "ADMIN", "ADMISSION_MANAGER", "COUNSELLOR", "ACCOUNTS"]}
          >
            <CoursesPage />
          </Protected>
        }
      />
      <Route
        path="/users"
        element={
          <Protected roles={["ADMIN"]}>
            <UsersPage />
          </Protected>
        }
      />

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
