import { Navigate, Route, Routes } from "react-router-dom";
import { useSelector } from "react-redux";
import AppShell from "../components/AppShell.jsx";
import DashboardPage from "../pages/DashboardPage.jsx";
import LoginPage from "../pages/LoginPage.jsx";
import MedicationPage from "../pages/MedicationPage.jsx";
import NotFoundPage from "../pages/NotFoundPage.jsx";
import PatientDetailPage from "../pages/PatientDetailPage.jsx";
import PatientsPage from "../pages/PatientsPage.jsx";
import StaffPage from "../pages/StaffPage.jsx";

function ProtectedRoute({ children }) {
  const token = useSelector((state) => state.auth.token);
  return token ? children : <Navigate to="/login" replace />;
}

function RoleRoute({ role, children }) {
  const user = useSelector((state) => state.auth.user);
  return user?.role === role ? children : <Navigate to="/" replace />;
}

export default function App() {
  const token = useSelector((state) => state.auth.token);

  return (
    <Routes>
      <Route path="/login" element={token ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="patients" element={<PatientsPage />} />
        <Route path="patients/:patientId" element={<PatientDetailPage />} />
        <Route
          path="team"
          element={
            <RoleRoute role="ADMIN">
              <StaffPage />
            </RoleRoute>
          }
        />
        <Route
          path="medications"
          element={
            <RoleRoute role="NURSE">
              <MedicationPage />
            </RoleRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
