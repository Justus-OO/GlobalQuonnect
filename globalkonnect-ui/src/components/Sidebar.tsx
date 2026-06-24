import React from 'react';
import clsx from 'clsx';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  MessageSquare, 
  Plus, 
  Briefcase, 
  UserCircle,
  FileText,
  Bookmark,
  LineChart,
  Settings,
  Users,
  ShieldAlert,
  CreditCard,
  LifeBuoy,
  Sliders,
  FileBarChart,
  Activity,
  Target,
  ClipboardList
} from 'lucide-react';

// --- 1. CANDIDATE NAVIGATION (/app/...) ---
const candidateNavItems = [
  { name: 'Overview', path: '/app/dashboard', icon: LayoutDashboard },
  { name: 'Job Market', path: '/app/search', icon: Briefcase },
  { name: 'Feed', path: '/app/feed', icon: Bookmark },
  { name: 'Applications', path: '/app/applications', icon: FileText },
  { name: 'Saved Roles', path: '/app/saved', icon: Bookmark },
  { name: 'Messages', path: '/app/chat', icon: MessageSquare },
];

const candidateBottomNavItems = [
  { name: 'Profile', path: '/app/profile', icon: UserCircle },
  { name: 'Edit Profile', path: '/app/edit', icon: Settings },
];

// --- 2. RECRUITER NAVIGATION (/app/...) ---
const recruiterNavItems = [
  { name: 'Command Center', path: '/app/recruiter-dashboard', icon: LayoutDashboard },
  { name: 'Manage Jobs', path: '/app/manage-jobs', icon: ClipboardList },
  { name: 'Source Talent', path: '/app/sourcing', icon: Target },
  { name: 'Applicants ATS', path: '/app/applicants', icon: Users },
  { name: 'Messages', path: '/app/chat', icon: MessageSquare },
  { name: 'Analytics', path: '/app/analytics', icon: LineChart },
];

const recruiterBottomNavItems = [
  { name: 'Billing', path: '/app/billing', icon: CreditCard },
  { name: 'Profile Settings', path: '/app/edit', icon: Settings },
];

// --- 3. ADMIN NAVIGATION (/su/...) ---
const adminNavItems = [
  { name: 'Dashboard', path: '/su/dashboard', icon: LayoutDashboard },
  { name: 'Users', path: '/su/users', icon: Users },
  { name: 'Jobs', path: '/su/jobs', icon: Briefcase },
  { name: 'Moderation', path: '/su/content-moderation', icon: ShieldAlert },
  { name: 'Billing', path: '/su/billing', icon: CreditCard },
  { name: 'Support', path: '/su/support', icon: LifeBuoy },
  { name: 'Platform', path: '/su/platform', icon: Sliders },
  { name: 'Reports', path: '/su/reports', icon: FileBarChart },
  { name: 'Health Logs', path: '/su/health-logs', icon: Activity },
];

const adminBottomNavItems = [
  { name: 'Settings', path: '/su/settings', icon: Settings },
];

const SidebarItem = ({ item }: { item: any }) => {
  const Icon = item.icon;
  return (
    <div className="relative group flex items-center justify-center w-full">
      <NavLink
        to={item.path}
        className={({ isActive }) =>
          clsx(
            'flex justify-center p-3 rounded-2xl transition-all duration-300 relative z-10 w-12 h-12 items-center group-hover:scale-105',
            isActive 
              ? 'theme-primary-gradient text-[var(--color-surface)] shadow-lg shadow-[rgba(37,99,235,0.22)]' 
              : 'theme-muted hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-text)]'
          )
        }
      >
        <Icon className="w-5 h-5 stroke-[2.5]" />
      </NavLink>

      <div className="absolute left-16 px-3 py-2 theme-tooltip text-xs font-bold rounded-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 -translate-x-2 group-hover:translate-x-0 z-50 whitespace-nowrap shadow-xl flex items-center gap-2">
        {item.name}
        <div className="absolute top-1/2 -left-1 -translate-y-1/2 border-y-[4px] border-y-transparent border-r-[5px] border-r-[var(--color-tooltip-bg)]"></div>
      </div>
    </div>
  );
};

export default function Sidebar() {
  const navigate = useNavigate();
  
  // SECURE: Get the actual user data from your AuthContext
  const { user, isLoading } = useAuth();

  // Show an empty sidebar skeleton while the user profile is loading
  if (isLoading) {
    return (
      <aside className="w-20 bg-white/80 backdrop-blur-xl border-r border-slate-200/60 hidden md:flex h-[calc(100vh-4rem)] sticky top-16 items-center py-6 z-40 animate-pulse">
      </aside>
    );
  }

  // Default to candidate (seeker) navigation
  let mainNavItems = candidateNavItems;
  let bottomNavItems = candidateBottomNavItems;
  let fabAction = () => navigate('/app/search');
  let fabLabel = 'Find Jobs';

  // Strictly assign navigation based on the database role
  if (user?.role === 'admin' || user?.role === 'su') {
    mainNavItems = adminNavItems;
    bottomNavItems = adminBottomNavItems;
    fabAction = () => navigate('/su/jobs');
    fabLabel = 'Manage Jobs';
  } else if (user?.role === 'recruiter') {
    mainNavItems = recruiterNavItems;
    bottomNavItems = recruiterBottomNavItems;
    fabAction = () => navigate('/app/manage-jobs'); 
    fabLabel = 'Post New Job';
  }

  return (
    <>
      {/* 1. The Main Sidebar Navigation */}
      <aside className="w-20 bg-[var(--color-surface)] backdrop-blur-xl border-r border-[var(--color-border)] hidden md:flex flex-col h-[calc(100vh-4rem)] sticky top-16 items-center py-6 z-20">
        <nav className="flex-1 w-full px-4 space-y-3 custom-scrollbar overflow-y-auto mt-2">
          {mainNavItems.map((item) => (
            <SidebarItem key={item.name} item={item} />
          ))}
        </nav>
        
        <div className="w-10 h-px bg-[var(--color-border)] my-4 rounded-full shrink-0"></div>
        
        <nav className="w-full px-4 space-y-3 pb-2 shrink-0">
          {bottomNavItems.map((item) => (
            <SidebarItem key={item.name} item={item} />
          ))}
        </nav>
      </aside>

      {/* 2. The Sexy Floating Action Button (FAB) */}
      <div className="fixed bottom-8 right-8 z-50 group">
        <button 
          onClick={fabAction}
          className="flex items-center justify-center w-14 h-14 bg-[var(--color-primary)] text-[var(--color-surface)] rounded-full shadow-xl shadow-[rgba(37,99,235,0.24)] hover:shadow-[rgba(37,99,235,0.32)] hover:scale-110 hover:-translate-y-1 transition-all duration-300 relative focus:outline-none focus:ring-4 focus:ring-[var(--color-primary)]/30"
        >
          <Plus className="w-7 h-7 stroke-[2.5] transition-transform duration-500 group-hover:rotate-90" />
        </button>
        
        <div className="absolute right-16 top-1/2 -translate-y-1/2 px-4 py-2 bg-[var(--color-tooltip-bg)] text-[var(--color-tooltip-text)] text-sm font-bold rounded-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 translate-x-4 group-hover:translate-x-0 z-50 whitespace-nowrap shadow-xl flex items-center">
          {fabLabel}
          <div className="absolute top-1/2 -right-1.5 -translate-y-1/2 border-y-[5px] border-y-transparent border-l-[6px] border-l-[var(--color-tooltip-bg)]"></div>
        </div>
      </div>
    </>
  );
}