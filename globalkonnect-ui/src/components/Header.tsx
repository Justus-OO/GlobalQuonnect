import { useState, useEffect, useRef } from 'react';
import logoSvg from '../assets/logo.svg';
import { 
  Bell, Search, ChevronDown, Briefcase, BrainCircuit, LayoutDashboard, 
  User, LogOut, Settings, ToggleRight, UserCircle 
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import NotificationModal from './NotificationModal';
import { authService, type User as AuthUser } from '../api/auth.service';
import { profileService, type ProfileData } from '../api/profile.service';
import { notificationService, type NotificationItem } from '../api/notifications.service';

export default function Header() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotificationsLoading, setIsNotificationsLoading] = useState(false);
  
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

  // Fetch the current logged-in user and billing profile on mount
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const [userRes, profileRes] = await Promise.all([
          authService.getMe(),
          profileService.getProfile().catch((err) => {
            console.error('Failed to load profile data:', err);
            return null;
          })
        ]);

        setCurrentUser(userRes.user);
        if (profileRes) {
          setProfile(profileRes);
        }
      } catch (error) {
        console.error('Failed to load header data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserData();
  }, []);

  useEffect(() => {
    const loadUnreadCount = async () => {
      try {
        const { unreadCount } = await notificationService.getUnreadCount();
        setUnreadCount(unreadCount);
      } catch (error) {
        console.error('Failed to load unread notifications:', error);
      }
    };

    loadUnreadCount();
  }, []);

  // Bulletproof initials function
  const getInitials = (user: AuthUser | null) => {
    if (!user) return <User className="w-4 h-4" />;
    
    // Check full_name first, fallback to name (if your API uses it), fallback to email
    const displayName = user.full_name || (user as any).name || user.email;
    
    if (!displayName) return <User className="w-4 h-4" />; // Final fallback icon

    const parts = displayName.split(/[ @.]+/); // Split by space, @, or dot
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return displayName.substring(0, 2).toUpperCase();
  };

  const loadNotifications = async () => {
    setIsNotificationsLoading(true);
    try {
      const data = await notificationService.list({ limit: 8 });
      setNotifications(data.notifications);
      const unread = await notificationService.getUnreadCount();
      setUnreadCount(unread.unreadCount);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    } finally {
      setIsNotificationsLoading(false);
    }
  };

  const handleOpenNotifications = () => {
    setIsModalOpen(true);
    void loadNotifications();
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to mark notifications as read:', error);
    }
  };

  const handleNotificationSelect = async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) => prev.map((item) => (item.id === id ? { ...item, isRead: true } : item)));
      setUnreadCount((prev) => Math.max(prev - 1, 0));
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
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
    GlobalKonnect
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
            onClick={handleOpenNotifications}
            className="relative text-[var(--color-muted)] hover:text-[var(--color-primary)] transition-colors"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[10px] font-bold text-[var(--color-surface)] ring-2 ring-[var(--color-surface)]">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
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
                  {getInitials(currentUser)}
                </div>
              )}
              {profile && (
                <span className="hidden xl:inline-flex text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-full bg-slate-100 text-slate-700">
                  {profile.plan || 'Free Tier'}
                </span>
              )}
              <ChevronDown className={`w-4 h-4 text-[var(--color-muted)] group-hover:text-[var(--color-text)] transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
            </div>

            {/* The Dropdown Menu */}
            {isDropdownOpen && (
              <div className="absolute right-0 mt-3 w-64 bg-[var(--color-surface)] rounded-2xl shadow-xl border border-[var(--color-border)] overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 z-50">
                {/* User Info Header */}
                <div className="p-4 border-b border-[var(--color-border)] bg-[var(--color-surface-alt)]">
                  <p className="font-bold text-[var(--color-text)] truncate">
                    {currentUser?.full_name || (currentUser as any)?.name || 'Welcome!'}
                  </p>
                  <p className="text-xs font-medium text-[var(--color-muted)] truncate mt-0.5">
                    {currentUser?.email || '...'}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 items-center">
                    <span className="bg-[var(--color-primary-bg)] text-[var(--color-primary)] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                      {currentUser?.role || 'Seeker'}
                    </span>
                    <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                      Plan: {profile?.plan ?? 'Free Tier'}
                    </span>
                    <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                      Credits: {profile?.is_subscriber ? 'Unlimited' : `${profile?.creditsRemaining ?? profile?.credits ?? 0}${profile?.creditsTotal ? ` / ${profile?.creditsTotal}` : ''}`}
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
      <NotificationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        notifications={notifications}
        unreadCount={unreadCount}
        isLoading={isNotificationsLoading}
        onMarkAllRead={handleMarkAllAsRead}
        onSelectNotification={handleNotificationSelect}
      />
    </>
  );
}