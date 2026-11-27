import AppLayout from "@/components/layout/AppLayout";
import AnalysisPage from "@/features/analyses/pages/AnalysisPage";
import AnalyzePage from "@/features/analyses/pages/AnalyzePage";
import HistoryPage from "@/features/analyses/pages/HistoryPage";
import ProtectedRoute, {
  GuestRoute,
} from "@/features/auth/components/ProtectedRoute";
import SignupPage from "@/features/auth/pages/SignupPage";
import VerifyEmailPage from "@/features/auth/pages/VerifyEmailPage";
import CvsPage from "@/features/cvs/pages/CvsPage";
import DashboardPage from "@/features/dashboard/pages/DashboardPage";
import JobDetailPage from "@/features/jobs/pages/JobDetailPage";
import JobsPage from "@/features/jobs/pages/JobsPage";
import NewJobPage from "@/features/jobs/pages/NewJobPage";
import HomePage from "@/features/landing/pages/HomePage";
import ProfilePage from "@/features/profile/pages/ProfilePage";
import SettingsPage from "@/features/settings/pages/SettingsPage";
import { Navigate, Route, Routes } from "react-router";
import LoginPage from "./features/auth/pages/LoginPage";

export default function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/login" element={<LoginPage />} />
      </Route>

      {/* Everything inside needs a logged-in user */}
      <Route element={<ProtectedRoute />}>
        {/* ...and is shown inside the sidebar layout */}
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/cvs" element={<CvsPage />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/jobs/new" element={<NewJobPage />} />
          <Route path="/jobs/:id" element={<JobDetailPage />} />
          <Route path="/analyze" element={<AnalyzePage />} />
          <Route path="/analyses/:id" element={<AnalysisPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
