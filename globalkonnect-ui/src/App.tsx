import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';

// --- Auth Wrappers ---
import { AuthProvider } from './context/AuthProvider';
import ProtectedRoute from './components/auth/ProtectedRoute'; // Adjust path if needed

// --- Components & Pages ---
import MainLayout from './components/MainLayout';
import Home from './pages/public/home/Home';
import About from './pages/public/about/About';
import Pricing from './pages/public/pricing/Pricing';
import Contact from './pages/public/contact/Contact';
import Chat from './pages/user/chat/Chat';
import Dashboard from './pages/user/dashboard/Dashboard';
import Login from './pages/user/login/Login';
import Profile from './pages/user/profile/Profile';
import EnterpriseAnalytics from './pages/user/analytics/Analytics';
import ApplicationsSearch from './pages/user/applications/Applications';
import Search from './pages/user/search/Search';
import ProfessionalFeed from './pages/user/feed/Feed';
import Register from './pages/user/register/Register';
import EditProfile from './pages/user/profile/EditProfile';
import JobsManagement from './pages/admin/jobs-management/JobsManagement';
import ApplicationsPipeline from './pages/user/saved-jobs/ApplicationsPipeline';
import UsersManagement from './pages/admin/users-management/UsersManagement';
import AdminSettings from './pages/admin/settings/AdminSettings';
import SystemReports from './pages/admin/reports/SystemReports';
import SystemHealthLogs from './pages/admin/system-health/SystemHealthLogs';
import PlatformConfiguration from './pages/admin/platform-management/PlatformConfiguration';
import ContentModeration from './pages/admin/content-moderation/ContentModeration';
import BillingManagement from './pages/admin/billing-management/BillingManagement';
import SupportEscalations from './pages/admin/support/SupportEscalations';
import AdminDashboard from './pages/admin/dashboard/AdminDashboard';
import Sourcing from './pages/user/sourcing/Sourcing';
import ManageJobs from './pages/user/manage-jobs/ManageJobs';
import RecruiterBilling from './pages/user/billing/RecruiterBilling';
import RecruiterDashboard from './pages/user/dashboard/RecruiterDashboard';
import ApplicantsATS from './pages/user/applicants/ApplicantsATS';
import UIOverlay from './components/UIOverlay';
import SettingsPage from './pages/user/settings/Settings';
import CuteLoader from './components/CuteLoader';

function AppRoutes() {
  const location = useLocation();
  const [isRouteLoading, setIsRouteLoading] = useState(false);

  useEffect(() => {
    const showTimer = window.setTimeout(() => setIsRouteLoading(true), 0);
    const hideTimer = window.setTimeout(() => setIsRouteLoading(false), 95);

    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [location.pathname, location.search, location.hash]);

  return (
    <>
      {isRouteLoading && <CuteLoader label="Opening page" subLabel="Getting everything ready" delayMs={0} />}
      <Routes>
          {/* ========================================== */}
          {/* PUBLIC ROUTES (No login required)            */}
          {/* ========================================== */}
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />  

          {/* ========================================== */}
          {/* PROTECTED APP ROUTES (Seekers & Recruiters)  */}
          {/* ========================================== */}
          <Route element={<ProtectedRoute />}>
            <Route path="/app" element={<MainLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="sourcing" element={<Sourcing />} />
              <Route path="manage-jobs" element={<ManageJobs />} />
              <Route path="billing" element={<RecruiterBilling />} />
              <Route path="recruiter-dashboard" element={<RecruiterDashboard />} />
              <Route path="applicants" element={<ApplicantsATS />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="profile" element={<Profile />} />
              <Route path="analytics" element={<EnterpriseAnalytics />} />
              <Route path="feed" element={<ProfessionalFeed />} />
              <Route path="edit" element={<EditProfile />} />
              <Route path="search" element={<Search />} />
              <Route path="chat" element={<Chat />} />
              <Route path="settings" element={<SettingsPage />} />


              <Route path="saved" element={<ApplicationsPipeline />} />
              <Route path="applications" element={<ApplicationsSearch />} />
            </Route>
          </Route>

          {/* ========================================== */}
          {/* PROTECTED ADMIN ROUTES (Only 'admin' / 'su') */}
          {/* ========================================== */}
          <Route element={<ProtectedRoute allowedRoles={['admin', 'su']} />}>
            <Route path="/su" element={<MainLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="jobs" element={<JobsManagement />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="users" element={<UsersManagement />} />
              <Route path="reports" element={<SystemReports />} />
              <Route path="health-logs" element={<SystemHealthLogs />} />
              <Route path="platform" element={<PlatformConfiguration />} />
              <Route path="content-moderation" element={<ContentModeration />} />
              <Route path="billing" element={<BillingManagement />} />
              <Route path="support" element={<SupportEscalations />} />
            </Route>
          </Route>

        </Routes>
      </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <UIOverlay />
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}