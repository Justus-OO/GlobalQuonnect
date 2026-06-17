import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/MainLayout';
import Home from './pages/public/home/Home';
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

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />  

        <Route path="/app" element={<MainLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="profile" element={<Profile />} />
          <Route path="analytics" element={<EnterpriseAnalytics />} />
          <Route path="feed" element={<ProfessionalFeed />} />
          <Route path="edit" element={<EditProfile />} />
          <Route path="search" element={<Search />} />
          <Route path="chat" element={<Chat />} />
          <Route path="saved" element={<ApplicationsPipeline />} />

          <Route path="applications" element={<ApplicationsSearch />} />
        </Route>
      <Route path="/su" element={<MainLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="jobs" element={<JobsManagement />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="users" element={<UsersManagement />} />
          <Route path="reports" element={<SystemReports />} />
    


          </Route>
      </Routes>
    </BrowserRouter>
  );
}