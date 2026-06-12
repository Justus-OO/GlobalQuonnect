import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Layout
import MainLayout from './components/MainLayout';

// Public Pages
import Home from './pages/public/home/Home';
import Login from './pages/user/login/Login'; // Assuming this is in src/pages/login

// Dashboard Pages
import Dashboard from './pages/user/dashboard/Dashboard';
import Profile from './pages/user/profile/Profile';
import Search from './pages/user/search/Search';
import Chat from './pages/user/chat/Chat';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* PUBLIC ROUTES (No Sidebar) */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />

        {/* SECURE DASHBOARD ROUTES (Wrapped in MainLayout) */}
        <Route path="/app" element={<MainLayout />}>
          {/* Automatically redirect /app to /app/dashboard */}
          <Route index element={<Navigate to="dashboard" replace />} />
          
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="profile" element={<Profile />} />
          <Route path="search" element={<Search />} />
          <Route path="chat" element={<Chat />} />
        </Route>

        {/* ADMIN ROUTES (You can create an AdminLayout later if you want!) */}
        <Route path="/admin/dashboard" element={<div className="p-10 text-2xl font-bold">Admin Area</div>} />
      </Routes>
    </BrowserRouter>
  );
}