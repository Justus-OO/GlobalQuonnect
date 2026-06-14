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

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/app" element={<MainLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="profile" element={<Profile />} />
          <Route path="analytics" element={<EnterpriseAnalytics />} />
            <Route path="feed" element={<ProfessionalFeed />} />

          <Route path="search" element={<Search />} />
          <Route path="chat" element={<Chat />} />
          <Route path="applications" element={<ApplicationsSearch />} />
        </Route>
        <Route path="/admin/settings" element={<div className="p-10 text-2xl font-bold">Admin Settings</div>} />
      </Routes>
    </BrowserRouter>
  );
}