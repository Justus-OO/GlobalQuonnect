import React, { useState, useEffect, useRef } from 'react';
import logoSvg from '../assets/logo.svg';
import { 
  Bell, Search, ChevronDown, Briefcase, BrainCircuit, LayoutDashboard, 
  User, LogOut, Settings, ToggleRight, UserCircle 
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import NotificationModal from './NotificationModal';
import { authService, type User as AuthUser } from '../api/auth.service';

export default function Header() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch the current logged-in user on mount
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const data = await authService.getMe();
        setCurrentUser(data.user);
      } catch (error) {
        console.error("Failed to load user data:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchUser();
  }, []);

  // Helper to generate initials from the full name
  const getInitials = (name: string) => {
    if (!name) return '??';
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  const handleSignOut = () => {
    localStorage.removeItem('token');
    window.location.href = '/login';
  };

  return (
    <>
<header className="bg-[var(--color-surface)]/90 backdrop-blur-md border-b border-[var(--color-border)] h-16 flex items-center justify-between px-6 sticky top-0 z-50 transition-all">
  {/* Brand Logo */}
  <div className="font-bold text-xl tracking-tight text-[var(--color-text)] flex items-center gap-2">
    <img 
      src={logoSvg} 
      alt="GlobalKonnect Logo" 
      className="w-20 h-20 object-contain" 
    />
    GlobalQuonnect
  </div>

        {/* Navigation & Actions */}
        <div className="flex items-center space-x-6">
          
          {/* Job/AI Dashboard Shortcuts */}
          <nav className="hidden md:flex items-center space-x-4">
            <a href="/app/dashboard" className="text-sm font-medium text-[var(--color-muted)] hover:text-[var(--color-primary)] flex items-center gap-1.5 transition">
              <LayoutDashboard className="w-4 h-4" /> Dashboard
            </a>
            <a href="/applications" className="text-sm font-medium text-[var(--color-muted)] hover:text-[var(--color-primary)] flex items-center gap-1.5 transition">
              <Briefcase className="w-4 h-4" /> Jobs
            </a>
            <a href="/ai-training" className="text-sm font-medium text-[var(--color-muted)] hover:text-[var(--color-primary)] flex items-center gap-1.5 transition">
              <BrainCircuit className="w-4 h-4" /> AI Tasks
            </a>
          </nav>

          {/* Quick Search */}
          <button className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--color-surface-alt)] hover:bg-[var(--color-surface)] text-[var(--color-muted)] text-sm transition-all w-32">
            <Search className="w-4 h-4" />
            <span>Search...</span>
          </button>

          {/* Notifications */}
          <button 
            onClick={() => setIsModalOpen(true)}
            className="relative text-[var(--color-muted)] hover:text-[var(--color-primary)] transition-colors"
          >
            <Bell className="w-5 h-5" />
            {!isModalOpen && (
              <span className="absolute -top-0.5 -right-0.5 block h-2 w-2 rounded-full bg-[var(--color-primary)] ring-2 ring-[var(--color-surface)]"></span>
            )}
          </button>

          {/* Theme Toggle */}
          <ThemeToggle />

          {/* Profile User Area with Dropdown */}
          <div className="relative pl-3 border-l border-[var(--color-border)]" ref={dropdownRef}>
            <div 
              className="flex items-center space-x-2 cursor-pointer group"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            >
              {isLoading ? (
                <div className="h-8 w-8 bg-[var(--color-surface-alt)] animate-pulse rounded-full shadow-sm"></div>
              ) : currentUser?.profile_picture ? (
                <img 
                  src={currentUser.profile_picture} 
                  alt="Profile" 
                  className="h-8 w-8 rounded-full object-cover shadow-sm ring-2 ring-transparent group-hover:ring-[var(--color-primary)] transition-all"
                />
              ) : (
                <div className="h-8 w-8 bg-[var(--color-primary)] rounded-full flex items-center justify-center text-[var(--color-surface)] font-bold text-xs shadow-sm ring-2 ring-transparent group-hover:ring-[var(--color-primary)] transition-all">
                  {currentUser ? getInitials(currentUser.full_name) : <User className="w-4 h-4" />}
                </div>
              )}
              <ChevronDown className={`w-4 h-4 text-[var(--color-muted)] group-hover:text-[var(--color-text)] transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
            </div>

            {/* The Dropdown Menu */}
            {isDropdownOpen && (
              <div className="absolute right-0 mt-3 w-64 bg-[var(--color-surface)] rounded-2xl shadow-xl border border-[var(--color-border)] overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 z-50">
                {/* User Info Header */}
                <div className="p-4 border-b border-[var(--color-border)] bg-[var(--color-surface-alt)]">
                  <p className="font-bold text-[var(--color-text)] truncate">
                    {currentUser?.full_name || 'Loading...'}
                  </p>
                  <p className="text-xs font-medium text-[var(--color-muted)] truncate mt-0.5">
                    {currentUser?.email || '...'}
                  </p>
                  <div className="mt-2 flex items-center gap-1.5">
                    <span className="bg-[var(--color-primary-bg)] text-[var(--color-primary)] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                      {currentUser?.role || 'Seeker'}
                    </span>
                  </div>
                </div>

                {/* Menu Items */}
                <div className="p-2 space-y-1">
                  <a href="/app/profile" className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] rounded-xl transition-colors">
                    <UserCircle className="w-4 h-4 text-[var(--color-muted)] group-hover:text-[var(--color-primary)]" /> My Profile
                  </a>
                  <a href="/app/settings" className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] rounded-xl transition-colors">
                    <Settings className="w-4 h-4 text-[var(--color-muted)] group-hover:text-[var(--color-primary)]" /> Account Settings
                  </a>
                  
                  <div className="h-px bg-[var(--color-border)] my-1"></div>
                  
                  {/* Mode Toggle */}
                  <button className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] rounded-xl transition-colors group">
                    <div className="flex items-center gap-3">
                      <Briefcase className="w-4 h-4 text-[var(--color-muted)] group-hover:text-[var(--color-primary)] transition-colors" /> 
                      Recruiter Mode
                    </div>
                    <ToggleRight className="w-5 h-5 text-[var(--color-border)] group-hover:text-[var(--color-primary)] transition-colors" />
                  </button>

                  <div className="h-px bg-[var(--color-border)] my-1"></div>

                  <button 
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] rounded-xl transition-colors"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Notification Modal */}
      <NotificationModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </>
  );
}