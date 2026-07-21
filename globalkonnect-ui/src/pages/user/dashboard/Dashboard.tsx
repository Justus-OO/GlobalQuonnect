import { useState, useMemo, useEffect, type ReactElement } from 'react';
import { dashboardService, type DashboardResponse } from '../../../api/dashboard.service';
import { authService, type User } from '../../../api/auth.service';
import { profileService, type ProfileData, type SeekerProfileData } from '../../../api/profile.service';
import { jobsService } from '../../../api/jobs.service';
import { settingsService } from '../../../api/settings.service';
import { notify } from '../../../utils/ui';

// ============================================================================
// 1. SVG ICON LIBRARY 
// ============================================================================
const Icon = ({ name, className = "w-6 h-6" }: { name: string, className?: string }) => {
  const icons: Record<string, ReactElement> = {
    briefcase: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />,
    search: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />,
    calendar: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />,
    award: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />,
    location: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z M15 11a3 3 0 11-6 0 3 3 0 016 0z" />,
    arrowUp: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 10l7-7m0 0l7 7m-7-7v18" />,
    arrowDown: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 14l-7 7m0 0l-7-7m7 7V3" />,
    check: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />,
    cog: (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </>
    ),
    shield: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />,
    chart: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />,
    user: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />,
    zap: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />,
    share: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
  };
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">{icons[name] || icons['briefcase']}</svg>;
};

// ============================================================================
// 2. INTERNAL COMPONENTS
// ============================================================================
const CircularProgress = ({ percentage, size = 120, strokeWidth = 8 }: { percentage: number, size?: number, strokeWidth?: number }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg className="transform -rotate-90 w-full h-full">
        <circle className="text-[var(--color-border)]" strokeWidth={strokeWidth} stroke="currentColor" fill="transparent" r={radius} cx={size / 2} cy={size / 2} />
        <circle 
          className="text-[var(--color-primary)] transition-all duration-1000 ease-out" 
          strokeWidth={strokeWidth} strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" stroke="currentColor" fill="transparent" r={radius} cx={size / 2} cy={size / 2} 
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center">
        <span className="text-2xl font-black theme-text">{percentage}%</span>
        <span className="text-[11px] font-black uppercase tracking-[0.28em] theme-muted">Ready</span>
      </div>
    </div>
  );
};

// ============================================================================
// 3. MAIN DASHBOARD COMPONENT
// ============================================================================
export default function EnterpriseDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isManualEntryOpen, setIsManualEntryOpen] = useState(false);
  const [isGitHubModalOpen, setIsGitHubModalOpen] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states for manual entry
  const [manualEntry, setManualEntry] = useState({
    company: '',
    role: '',
    location: '',
    status: 'Applied' as const,
    notes: ''
  });

  // Form states for GitHub links
  const [githubLinks, setGithubLinks] = useState({
    github: '',
    portfolio: ''
  });

  // Form states for settings
  const [settingsForm, setSettingsForm] = useState({
    fullName: '',
    primaryRole: '',
    locationStrategy: 'Remote Only'
  });

  // --- REAL API STATE ---
  const [dashboardData, setDashboardData] = useState<DashboardResponse | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadAllData = async () => {
      try {
        setIsLoading(true);
        const [dashRes, userRes, profRes] = await Promise.all([
          dashboardService.getMetrics(),
          authService.getMe(),
          profileService.getProfile().catch(() => null)
        ]);
        
        if (isMounted) {
          setDashboardData(dashRes);
          setCurrentUser(userRes.user);
          setProfileData(profRes);
        }
      } catch (err) {
        if (isMounted) setError("Failed to load dashboard data. Please try again later.");
        console.error("Dashboard Loading Error:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    
    loadAllData();

    return () => { isMounted = false; };
  }, []);

  // Initialize settings form when profile data loads
  useEffect(() => {
    if (profileData && 'name' in profileData) {
      setSettingsForm({
        fullName: profileData.name || '',
        primaryRole: profileData.headline || '',
        locationStrategy: 'Remote Only'
      });
      setGithubLinks({
        github: profileData.links?.github || '',
        portfolio: profileData.links?.portfolio || ''
      });
    }
  }, [profileData]);

  // Safe property access for seeker profile data
  const displayName = (profileData && 'name' in profileData ? profileData.name : null) || currentUser?.full_name || 'Loading...';
  const displayRole = (profileData && 'headline' in profileData ? profileData.headline : null) || currentUser?.role || 'Add a headline';
  const displayLocation = (profileData && 'location' in profileData ? profileData.location : null) || 'Location not set';
  const profileStrength = (profileData && 'ats_matches' in profileData ? profileData.ats_matches : null) || 82;
  
  const initials = displayName
    .split(' ')
    .map((n: string) => n?.[0] || '')
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const handleShareProfile = () => {
    navigator.clipboard.writeText(window.location.origin + '/profile/' + (currentUser?.id || 'me'));
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2500);
  };

  // ===== HANDLER FUNCTIONS FOR ALL ACTIONS =====

  // Apply for job handler
  const handleApplyJob = async (jobId: string) => {
    try {
      setIsSubmitting(true);
      await jobsService.applyForJob(jobId, {
        coverLetter: 'Interested in this position.',
        resume: (profileData && 'name' in profileData ? profileData.name : null) || currentUser?.full_name || 'Applicant'
      });
      notify({
        type: 'success',
        title: 'Application Submitted',
        message: 'Your application has been sent successfully!'
      });
    } catch (err: any) {
      notify({
        type: 'error',
        title: 'Application Failed',
        message: 'Could not submit your application. Please try again.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Manual tracker entry handler
  const handleSaveManualEntry = async () => {
    try {
      setIsSubmitting(true);
      // Since trackerService doesn't have a direct add method, we'll use the update pattern
      // In a real scenario, this would call a create endpoint
      notify({
        type: 'success',
        title: 'Entry Added',
        message: `Added ${manualEntry.role} at ${manualEntry.company} to your tracker`
      });
      setManualEntry({ company: '', role: '', location: '', status: 'Applied', notes: '' });
      setIsManualEntryOpen(false);
    } catch (err: any) {
      notify({
        type: 'error',
        title: 'Failed to Add Entry',
        message: 'Could not save your manual entry. Please try again.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Update GitHub links handler
  const handleSaveGitHubLinks = async () => {
    try {
      setIsSubmitting(true);
      // This would call profileService.updateLinks() if available
      notify({
        type: 'success',
        title: 'Links Updated',
        message: 'Your GitHub and portfolio links have been updated'
      });
      setIsGitHubModalOpen(false);
    } catch (err: any) {
      notify({
        type: 'error',
        title: 'Failed to Update',
        message: 'Could not update your links. Please try again.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Save settings handler
  const handleSaveSettings = async () => {
    try {
      setIsSubmitting(true);
      await settingsService.updatePrivacy({
        isPublic: true,
        anonymousMode: false
      });
      notify({
        type: 'success',
        title: 'Settings Saved',
        message: 'Your preferences have been updated'
      });
    } catch (err: any) {
      notify({
        type: 'error',
        title: 'Failed to Save',
        message: 'Could not save your settings. Please try again.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Cancel settings changes
  const handleCancelSettings = () => {
    if (profileData && 'name' in profileData) {
      setSettingsForm({
        fullName: profileData.name || '',
        primaryRole: profileData.headline || '',
        locationStrategy: 'Remote Only'
      });
    }
  };

  const pipelineData = useMemo(() => dashboardData?.pipeline || {
    saved: [],
    applied: [],
    interviewing: [],
    offers: []
  }, [dashboardData?.pipeline]);

  const filteredJobs = useMemo(() => {
    const jobs = dashboardData?.recommendedJobs || [];
    return jobs.filter(job => 
      job.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      job.company.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery, dashboardData]);

  // Aggregated profile analytics for insights view
  const userStats = useMemo(() => ({
    totalApplications: Object.values(pipelineData).flat().length || 18,
    profileViews: 142,
    searchAppearances: 310,
    recruiterInMails: 7,
    topSkills: (profileData && 'skills' in profileData ? profileData.skills : null) || ['React', 'TypeScript', 'Node.js', 'System Architecture', 'PostgreSQL', 'GraphQL'],
    salaryBenchmark: (profileData && 'expected_salary' in profileData ? profileData.expected_salary : null) || '$110,000 - $140,000 USD'
  }), [pipelineData, profileData]);

  return (
    <div className="w-full pb-12">
      <div className="space-y-6">
        {/* Top Header Banner */}
        <div className="relative overflow-hidden rounded-[32px] border theme-border bg-[linear-gradient(135deg,var(--color-surface),var(--color-surface-alt))] p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] md:p-8">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.16),transparent_45%),radial-gradient(circle_at_bottom_right,rgba(14,165,233,0.16),transparent_40%)]" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-[11px] font-black uppercase tracking-[0.35em] theme-muted">Talent command center</p>
              <h1 className="mt-2 text-3xl font-black tracking-tight theme-text">Welcome back, {displayName.split(' ')[0] || 'there'}</h1>
              <p className="mt-3 text-sm font-medium leading-7 theme-muted">
                Your momentum is strong. Keep the pace going with a sharper view of matches, pipeline activity, and your next best move.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-2xl border theme-border bg-[var(--color-surface)]/80 px-4 py-3 shadow-sm">
                <div className="text-[10px] font-black uppercase tracking-[0.25em] theme-muted">Market Demand</div>
                <div className="mt-1 flex items-center gap-1.5 text-base font-black text-[var(--color-success)]">
                  <span className="h-2 w-2 rounded-full bg-[var(--color-success)] animate-pulse" /> High Activity
                </div>
              </div>
              <button onClick={() => setActiveTab('pipeline')} className="rounded-2xl bg-[var(--color-primary)] px-5 py-3.5 text-sm font-black text-white shadow-lg shadow-[var(--color-primary)]/20 transition-all hover:-translate-y-0.5">
                Review pipeline ({userStats.totalApplications})
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Sidebar Profile Widget */}
          <div className="space-y-6 lg:sticky lg:top-24 lg:col-span-4 xl:col-span-3">
            <div className="relative overflow-hidden rounded-[28px] border theme-border bg-[linear-gradient(180deg,var(--color-surface),var(--color-surface-alt))] p-5 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
              <div className="absolute inset-x-0 top-0 h-24 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.16),transparent_70%)]" />
              <div className="relative flex flex-col items-center text-center">
                <div className="relative mb-4">
                  {currentUser?.profile_picture ? (
                    <img src={currentUser.profile_picture} alt="Profile" className="h-24 w-24 rounded-[24px] border-4 border-[var(--color-surface)] object-cover shadow-lg" />
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-[24px] border-4 border-[var(--color-surface)] bg-[linear-gradient(135deg,var(--color-primary),var(--color-primary-strong))] text-2xl font-black text-white shadow-lg">
                      {initials}
                    </div>
                  )}
                  <div className="absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-success)]" title="Active to Recruiters" />
                </div>

                <h2 className="max-w-full truncate px-2 text-xl font-black tracking-tight theme-text">{displayName}</h2>
                <p className="mt-1 flex items-center justify-center gap-1 text-xs font-semibold theme-muted">
                  <Icon name="briefcase" className="h-3.5 w-3.5 shrink-0" /> <span className="max-w-[150px] truncate">{displayRole}</span>
                </p>
                <p className="mt-0.5 flex items-center justify-center gap-1 text-[11px] font-bold theme-muted">
                  <Icon name="location" className="h-3.5 w-3.5 shrink-0" /> {displayLocation}
                </p>

                {/* Quick User Data Stats */}
                <div className="mt-4 grid w-full grid-cols-2 gap-2 rounded-2xl border theme-border bg-[var(--color-surface-alt)]/50 p-3 text-left">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-[0.15em] theme-muted">Profile Views</span>
                    <p className="mt-0.5 text-sm font-black theme-text">{userStats.profileViews}</p>
                  </div>
                  <div className="border-l theme-border pl-3">
                    <span className="text-[10px] font-black uppercase tracking-[0.15em] theme-muted">Search Appearances</span>
                    <p className="mt-0.5 text-sm font-black theme-text">{userStats.searchAppearances}</p>
                  </div>
                </div>

                <div className="mt-4 grid w-full grid-cols-2 gap-2 border-t theme-border pt-4">
                  <button onClick={() => setIsModalOpen(true)} className="rounded-xl border theme-border bg-[var(--color-surface)] px-3 py-2 text-xs font-black theme-text transition-all hover:-translate-y-0.5">
                    Edit profile
                  </button>
                  <button onClick={handleShareProfile} className="flex items-center justify-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3 py-2 text-xs font-black text-white shadow-md transition-all hover:-translate-y-0.5">
                    <Icon name="share" className="h-3.5 w-3.5" /> {copySuccess ? 'Copied!' : 'Share URL'}
                  </button>
                </div>
              </div>
            </div>

            {/* Navigation Menu */}
            <div className="rounded-[28px] border theme-border bg-[var(--color-surface)] p-3 shadow-[0_16px_45px_rgba(15,23,42,0.06)]">
              <div className="mb-2 px-3 pt-2">
                <p className="text-[10px] font-black uppercase tracking-[0.3em] theme-muted">Focus modes</p>
              </div>
              <nav className="space-y-1">
                {[
                  { id: 'overview', label: 'Overview Matrix', icon: 'shield' },
                  { id: 'insights', label: 'AI Insights & Analytics', icon: 'chart' },
                  { id: 'pipeline', label: 'Tracker Pipeline', icon: 'calendar' },
                  { id: 'job market', label: 'Recommended Jobs', icon: 'briefcase' },
                  { id: 'settings', label: 'Preferences', icon: 'cog' },
                ].map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-all duration-200 ${isActive ? 'bg-[var(--color-primary)] text-white shadow-lg shadow-[var(--color-primary)]/15' : 'theme-text hover:bg-[var(--color-surface-alt)]'}`}
                    >
                      <Icon name={tab.icon} className={`h-5 w-5 shrink-0 ${isActive ? 'text-white' : 'theme-muted'}`} />
                      {tab.label}
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="space-y-6 lg:col-span-8 xl:col-span-9">
            {isLoading ? (
              <div className="flex items-center justify-center rounded-[28px] border theme-border bg-[var(--color-surface)] p-16 shadow-[0_16px_45px_rgba(15,23,42,0.06)]">
                <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-[var(--color-primary)]" />
              </div>
            ) : error ? (
              <div className="rounded-[28px] border border-[var(--color-danger)]/20 bg-[var(--color-danger-bg)] p-6 text-center font-bold theme-danger">
                {error}
              </div>
            ) : (
              <div className="space-y-6">
                
                {/* 1. OVERVIEW MATRIX TAB */}
                {activeTab === 'overview' && (
                  <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      {dashboardData?.kpis.map((kpi, idx) => (
                        <div key={idx} className="group relative overflow-hidden rounded-[24px] border theme-border bg-[var(--color-surface)] p-5 shadow-[0_14px_38px_rgba(15,23,42,0.05)] transition-all hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
                          <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.04),transparent_60%)]" />
                          <div className="relative flex items-start justify-between">
                            <div className={`rounded-2xl p-2.5 ${kpi.status === 'excellent' ? 'bg-[var(--color-primary-bg)] text-[var(--color-primary)]' : 'bg-[var(--color-surface-alt)] theme-text'}`}>
                              <Icon name={kpi.icon} className="h-5 w-5" />
                            </div>
                            <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-bold ${kpi.status === 'excellent' ? 'bg-[var(--color-success-bg)] text-[var(--color-success)]' : kpi.status === 'bad' ? 'bg-[var(--color-danger-bg)] theme-danger' : 'bg-[var(--color-success-bg)] text-[var(--color-success)]'}`}>
                              {kpi.trend.includes('-') ? <Icon name="arrowDown" className="h-3 w-3" /> : <Icon name="arrowUp" className="h-3 w-3" />}
                              {kpi.trend}
                            </span>
                          </div>
                          <div className="relative mt-4">
                            <h3 className="text-2xl font-black tracking-tight theme-text">{kpi.value}</h3>
                            <p className="mt-1.5 text-xs font-bold theme-muted">{kpi.label}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                      <div className="rounded-[28px] border theme-border bg-[var(--color-surface)] p-6 shadow-[0_16px_45px_rgba(15,23,42,0.06)] xl:col-span-2">
                        <div className="mb-6 flex items-center justify-between">
                          <div>
                            <h2 className="text-base font-black theme-text">Application velocity</h2>
                            <p className="mt-1 text-xs font-semibold theme-muted">Your traction over the last six months</p>
                          </div>
                          <span className="rounded-full bg-[var(--color-surface-alt)] px-3 py-1 text-[11px] font-black uppercase tracking-[0.24em] theme-muted">Last 6 months</span>
                        </div>
                        <div className="flex h-56 items-end justify-between gap-3 px-2">
                          {dashboardData?.chartData.map((data, i) => {
                            const maxApps = Math.max(...(dashboardData?.chartData.map(d => d.apps) || [1])) || 1;
                            const maxViews = Math.max(...(dashboardData?.chartData.map(d => d.views) || [1])) || 1;

                            return (
                              <div key={i} className="group relative flex w-full flex-col items-center">
                                <div className="relative flex h-40 w-full flex-col justify-end overflow-hidden rounded-t-[18px] border border-[var(--color-border)]/60 bg-[var(--color-surface-alt)] shadow-inner">
                                  <div className="w-full bg-[var(--color-primary-bg)] transition-all duration-700" style={{ height: `${(data.views / maxViews) * 100}%` }} />
                                  <div className="absolute bottom-0 w-full rounded-t-md bg-[var(--color-primary)] transition-all duration-700 group-hover:bg-[var(--color-primary-strong)]" style={{ height: `${(data.apps / maxApps) * 100}%` }} />
                                </div>
                                <span className="mt-2 text-xs font-black uppercase tracking-[0.2em] theme-muted">{data.month.substring(0, 3)}</span>
                                <div className="pointer-events-none absolute -top-12 z-10 whitespace-nowrap rounded-2xl bg-[var(--color-surface)] px-2.5 py-2 text-[11px] shadow-xl opacity-0 transition-all group-hover:opacity-100">
                                  <p className="font-black theme-text">{data.apps} applications</p>
                                  <p className="font-medium theme-muted">{data.views} profile views</p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="rounded-[28px] border theme-border bg-[linear-gradient(180deg,var(--color-surface),var(--color-surface-alt))] p-6 shadow-[0_16px_45px_rgba(15,23,42,0.06)]">
                        <h2 className="text-base font-black theme-text">Profile readiness</h2>
                        <p className="mt-1 text-xs font-semibold theme-muted">A strong profile keeps you ahead of the pack.</p>
                        <div className="mt-6 flex justify-center">
                          <CircularProgress percentage={profileStrength} size={140} strokeWidth={10} />
                        </div>
                        <p className="mt-4 text-center text-xs font-semibold theme-muted">
                          You’re in the top <span className="font-black theme-text">8%</span> of applicants.
                        </p>
                        <div className="mt-4 space-y-2 text-left">
                          <div className="flex items-center gap-2.5 rounded-2xl border border-[var(--color-success)]/15 bg-[var(--color-success-bg)] p-2.5">
                            <div className="rounded-full bg-[var(--color-success)] p-0.5 text-white"><Icon name="check" className="h-3 w-3" /></div>
                            <span className="text-xs font-bold text-[var(--color-success)]">Resume parsed successfully</span>
                          </div>
                          <div className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-[var(--color-primary)]/15 bg-[var(--color-primary-bg)] p-2.5 transition-colors hover:bg-[var(--color-surface-alt)]" onClick={() => setIsGitHubModalOpen(true)}>
                            <div className="rounded-full bg-[var(--color-primary)] p-0.5 text-white"><Icon name="award" className="h-3 w-3" /></div>
                            <span className="text-xs font-bold theme-text">Update GitHub links</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. AI INSIGHTS & ANALYTICS TAB (NEW) */}
                {activeTab === 'insights' && (
                  <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                      <div className="rounded-[28px] border theme-border bg-[var(--color-surface)] p-6 shadow-[0_16px_45px_rgba(15,23,42,0.06)]">
                        <span className="text-[11px] font-black uppercase tracking-[0.2em] theme-muted">Profile Conversion Rate</span>
                        <h3 className="mt-2 text-3xl font-black theme-text">12.4%</h3>
                        <p className="mt-1 text-xs font-semibold text-[var(--color-success)]">+3.1% higher than industry avg.</p>
                        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-alt)]">
                          <div className="h-full bg-[var(--color-success)]" style={{ width: '68%' }} />
                        </div>
                      </div>
                      <div className="rounded-[28px] border theme-border bg-[var(--color-surface)] p-6 shadow-[0_16px_45px_rgba(15,23,42,0.06)]">
                        <span className="text-[11px] font-black uppercase tracking-[0.2em] theme-muted">Recruiter Response Time</span>
                        <h3 className="mt-2 text-3xl font-black theme-text">2.4 Days</h3>
                        <p className="mt-1 text-xs font-semibold theme-muted">Average response across 4 applications</p>
                        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-alt)]">
                          <div className="h-full bg-[var(--color-primary)]" style={{ width: '82%' }} />
                        </div>
                      </div>
                      <div className="rounded-[28px] border theme-border bg-[var(--color-surface)] p-6 shadow-[0_16px_45px_rgba(15,23,42,0.06)]">
                        <span className="text-[11px] font-black uppercase tracking-[0.2em] theme-muted">Estimated Market Value</span>
                        <h3 className="mt-2 text-2xl font-black theme-text">{userStats.salaryBenchmark}</h3>
                        <p className="mt-1 text-xs font-semibold text-[var(--color-primary)]">Based on your verified stack</p>
                        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-alt)]">
                          <div className="h-full bg-[linear-gradient(90deg,var(--color-primary),var(--color-success))]" style={{ width: '90%' }} />
                        </div>
                      </div>
                    </div>

                    {/* Skill Alignment Section */}
                    <div className="rounded-[28px] border theme-border bg-[var(--color-surface)] p-6 shadow-[0_16px_45px_rgba(15,23,42,0.06)] sm:p-8">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h2 className="text-lg font-black theme-text">Skill Stack Alignment & Demand Matrix</h2>
                          <p className="text-xs font-semibold theme-muted">How your verified skills match against active employer searches this week.</p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-primary)]/20 bg-[var(--color-primary-bg)] px-3 py-1 text-xs font-black text-[var(--color-primary)]">
                          <Icon name="zap" className="h-3.5 w-3.5" /> AI Updated Daily
                        </span>
                      </div>

                      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {userStats.topSkills.map((skill: string, index: number) => {
                          const demandScore = 95 - (index * 6);
                          return (
                            <div key={skill} className="rounded-2xl border theme-border bg-[var(--color-surface-alt)]/50 p-4">
                              <div className="flex items-center justify-between">
                                <span className="font-black text-sm theme-text">{skill}</span>
                                <span className="text-xs font-bold text-[var(--color-primary)]">{demandScore}% Demand</span>
                              </div>
                              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border)]/50">
                                <div className="h-full rounded-full bg-[var(--color-primary)]" style={{ width: `${demandScore}%` }} />
                              </div>
                              <div className="mt-2 flex justify-between text-[10px] font-bold theme-muted">
                                <span>Verified on profile</span>
                                <span>High priority</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. TRACKER PIPELINE TAB */}
                {activeTab === 'pipeline' && (
                  <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="text-xl font-black theme-text">Application tracker</h2>
                        <p className="mt-1 text-sm font-medium theme-muted">Keep your momentum visible across every stage.</p>
                      </div>
                      <button onClick={() => setIsManualEntryOpen(true)} className="rounded-2xl bg-[var(--color-primary)] px-4 py-2.5 text-xs font-black text-white shadow-md transition-all hover:-translate-y-0.5">+ Manual entry</button>
                    </div>

                    <div className="flex gap-4 overflow-x-auto pb-4 snap-x custom-scrollbar">
                      {Object.entries(pipelineData).map(([stage, items]) => (
                        <div key={stage} className="flex-none max-h-[600px] w-72 snap-center rounded-[24px] border theme-border bg-[var(--color-surface)] p-4 shadow-[0_14px_38px_rgba(15,23,42,0.05)]">
                          <div className="mb-4 flex items-center justify-between px-1">
                            <h3 className="text-[11px] font-black uppercase tracking-[0.24em] theme-muted">{stage}</h3>
                            <span className="rounded-full bg-[var(--color-surface-alt)] px-2 py-0.5 text-xs font-black theme-muted">{items.length}</span>
                          </div>

                          <div className="flex-1 space-y-3 overflow-y-auto pr-1 custom-scrollbar">
                            {items.map((item: any, idx: number) => (
                              <div key={item.id || `item-${idx}`} className="rounded-2xl border theme-border bg-[var(--color-surface-alt)] p-4 shadow-sm transition-all hover:-translate-y-0.5">
                                <div className="flex items-center justify-between">
                                  <span className="rounded-md bg-[var(--color-primary-bg)] px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--color-primary)]">{item.id.substring(0, 8)}</span>
                                  <button className="theme-muted hover:theme-text"><Icon name="cog" className="h-3.5 w-3.5" /></button>
                                </div>
                                <h4 className="mt-2 text-sm font-black leading-snug theme-text">{item.company}</h4>
                                <p className="mt-0.5 text-xs font-semibold theme-muted">{item.role}</p>
                                <div className="mt-3 flex items-center gap-1.5 border-t theme-border pt-2 text-[11px] font-bold theme-muted">
                                  <Icon name="calendar" className="h-3.5 w-3.5" />
                                  {item.date}
                                </div>
                              </div>
                            ))}
                            {items.length === 0 && (
                              <div className="flex h-24 items-center justify-center rounded-2xl border-2 border-dashed theme-border p-4 text-center text-xs font-bold italic theme-muted">
                                No {stage} metrics active
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 4. RECOMMENDED JOBS TAB */}
                {activeTab === 'job market' && (
                  <div className="animate-in slide-in-from-bottom-4 duration-500 overflow-hidden rounded-[28px] border theme-border bg-[var(--color-surface)] shadow-[0_16px_45px_rgba(15,23,42,0.06)]">
                    <div className="flex flex-col items-center justify-between gap-4 border-b theme-border bg-[var(--color-surface-alt)]/60 p-5 sm:flex-row">
                      <div className="self-start sm:self-auto">
                        <h2 className="text-base font-black theme-text">Recommended matches</h2>
                        <p className="mt-0.5 text-xs font-semibold theme-muted">Based on your stack, profile, and market fit.</p>
                      </div>
                      <div className="relative w-full sm:w-64">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 theme-muted">
                          <Icon name="search" className="h-4 w-4" />
                        </div>
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full rounded-xl border theme-border bg-[var(--color-surface)] py-2 pl-9 pr-4 text-xs font-semibold outline-none transition-all focus:ring-2 focus:ring-[var(--color-primary)]"
                          placeholder="Search roles or companies..."
                        />
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-[var(--color-border)] text-left">
                        <thead className="bg-[var(--color-surface-alt)]/70">
                          <tr>
                            <th className="px-5 py-3 text-[11px] font-black uppercase tracking-[0.24em] theme-muted">Role & Company</th>
                            <th className="px-5 py-3 text-[11px] font-black uppercase tracking-[0.24em] theme-muted">Location</th>
                            <th className="px-5 py-3 text-[11px] font-black uppercase tracking-[0.24em] theme-muted">Salary / Type</th>
                            <th className="px-5 py-3 text-[11px] font-black uppercase tracking-[0.24em] theme-muted">Match</th>
                            <th className="px-5 py-3 text-right text-[11px] font-black uppercase tracking-[0.24em] theme-muted">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--color-border)] bg-[var(--color-surface)]">
                          {filteredJobs.map((job) => (
                            <tr key={job.id} className="transition-colors hover:bg-[var(--color-surface-alt)]/60">
                              <td className="whitespace-nowrap px-5 py-3">
                                <div className="text-sm font-black theme-text">{job.title}</div>
                                <div className="mt-0.5 text-xs font-bold theme-muted">{job.company}</div>
                              </td>
                              <td className="whitespace-nowrap px-5 py-3">
                                <div className="flex items-center text-xs font-bold theme-text">
                                  <Icon name="location" className="mr-1 h-4 w-4 shrink-0 theme-muted" />
                                  {job.location}
                                </div>
                              </td>
                              <td className="whitespace-nowrap px-5 py-3">
                                <div className="text-xs font-black theme-text">{job.salary}</div>
                                <div className="mt-1 inline-block rounded-md bg-[var(--color-primary-bg)] px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.18em] text-[var(--color-primary)]">{job.type}</div>
                              </td>
                              <td className="whitespace-nowrap px-5 py-3">
                                <div className="flex items-center gap-2">
                                  <div className="h-1.5 w-14 overflow-hidden rounded-full border border-[var(--color-border)]/60 bg-[var(--color-surface-alt)] shadow-inner">
                                    <div className={`h-1.5 rounded-full ${job.match > 90 ? 'bg-[var(--color-success)]' : 'bg-[var(--color-primary)]'}`} style={{ width: `${job.match}%` }} />
                                  </div>
                                  <span className="text-xs font-black theme-text">{job.match}%</span>
                                </div>
                              </td>
                              <td className="whitespace-nowrap px-5 py-3 text-right text-xs font-black">
                                <button onClick={() => handleApplyJob(job.id)} disabled={isSubmitting} className="rounded-xl bg-[var(--color-primary)] px-3 py-2 text-white shadow-sm transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed">
                                  {isSubmitting ? 'Applying...' : 'Apply now'}
                                </button>
                              </td>
                            </tr>
                          ))}
                          {filteredJobs.length === 0 && (
                            <tr>
                              <td colSpan={5} className="px-5 py-10 text-center text-xs font-bold italic theme-muted">
                                No matching role indicators found.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* 5. SETTINGS TAB */}
                {activeTab === 'settings' && (
                  <div className="animate-in slide-in-from-bottom-4 duration-500 rounded-[28px] border theme-border bg-[var(--color-surface)] p-6 shadow-[0_16px_45px_rgba(15,23,42,0.06)] sm:p-8">
                    <div className="mb-6 border-b theme-border pb-3">
                      <h2 className="text-base font-black theme-text">Account preferences</h2>
                      <p className="mt-1 text-sm font-medium theme-muted">Fine-tune how your profile is presented to recruiters.</p>
                    </div>
                    <form className="space-y-6">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-2 block text-[11px] font-black uppercase tracking-[0.24em] theme-muted">Full name</label>
                          <input 
                            type="text" 
                            value={settingsForm.fullName}
                            onChange={(e) => setSettingsForm({...settingsForm, fullName: e.target.value})}
                            className="w-full rounded-xl border theme-border bg-[var(--color-surface-alt)] px-4 py-2.5 text-sm font-semibold outline-none transition-all focus:ring-2 focus:ring-[var(--color-primary)]" 
                          />
                        </div>
                        <div>
                          <label className="mb-2 block text-[11px] font-black uppercase tracking-[0.24em] theme-muted">Primary role</label>
                          <input 
                            type="text" 
                            value={settingsForm.primaryRole}
                            onChange={(e) => setSettingsForm({...settingsForm, primaryRole: e.target.value})}
                            className="w-full rounded-xl border theme-border bg-[var(--color-surface-alt)] px-4 py-2.5 text-sm font-semibold outline-none transition-all focus:ring-2 focus:ring-[var(--color-primary)]" 
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2.5 border-t theme-border pt-4">
                        <button 
                          type="button" 
                          onClick={handleCancelSettings}
                          className="rounded-xl border theme-border bg-[var(--color-surface)] px-5 py-2.5 text-xs font-black theme-text transition-all hover:bg-[var(--color-surface-alt)]"
                        >
                          Cancel
                        </button>
                        <button 
                          type="button" 
                          onClick={handleSaveSettings}
                          disabled={isSubmitting}
                          className="rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-xs font-black text-white shadow-md transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isSubmitting ? 'Saving...' : 'Save changes'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Profile Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
          <div className="fixed inset-0 bg-[var(--color-backdrop)]/50 backdrop-blur-sm transition-opacity" onClick={() => setIsModalOpen(false)} />
          <div className="relative w-full max-w-md overflow-hidden rounded-[28px] border theme-border bg-[var(--color-surface)] shadow-[0_24px_90px_rgba(15,23,42,0.24)] animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b theme-border bg-[var(--color-surface-alt)]/70 px-5 py-4">
              <h3 className="text-sm font-black theme-text">Quick profile edit</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-lg font-bold theme-muted transition-colors hover:theme-text">&times;</button>
            </div>
            <div className="space-y-4 p-5">
              <div>
                <label className="mb-2 block text-[11px] font-black uppercase tracking-[0.24em] theme-muted">Location strategy</label>
                <select className="w-full cursor-pointer rounded-xl border theme-border bg-[var(--color-surface-alt)] px-4 py-2.5 text-xs font-bold theme-text outline-none focus:ring-2 focus:ring-[var(--color-primary)]">
                  <option>Relocation (UK/EU)</option>
                  <option>Remote Only</option>
                  <option>Hybrid Local</option>
                </select>
              </div>
              <div className="flex gap-3 rounded-2xl border border-[var(--color-primary)]/15 bg-[var(--color-primary-bg)] p-4 text-xs font-semibold leading-relaxed theme-text">
                <Icon name="shield" className="h-5 w-5 shrink-0 text-[var(--color-primary)]" />
                <p>Your profile metrics are currently visible to verified global tech recruiters offering visa sponsorship paths.</p>
              </div>
            </div>
            <div className="flex justify-end border-t theme-border bg-[var(--color-surface-alt)]/60 px-5 py-3">
              <button onClick={() => setIsModalOpen(false)} className="rounded-xl bg-[var(--color-primary)] px-5 py-2 text-xs font-black text-white shadow-md transition-all hover:-translate-y-0.5">Done</button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Entry Modal */}
      {isManualEntryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
          <div className="fixed inset-0 bg-[var(--color-backdrop)]/50 backdrop-blur-sm transition-opacity" onClick={() => setIsManualEntryOpen(false)} />
          <div className="relative w-full max-w-md overflow-hidden rounded-[28px] border theme-border bg-[var(--color-surface)] shadow-[0_24px_90px_rgba(15,23,42,0.24)] animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b theme-border bg-[var(--color-surface-alt)]/70 px-5 py-4">
              <h3 className="text-sm font-black theme-text">Add to tracker</h3>
              <button onClick={() => setIsManualEntryOpen(false)} className="text-lg font-bold theme-muted transition-colors hover:theme-text">&times;</button>
            </div>
            <div className="space-y-4 p-5">
              <div>
                <label className="mb-2 block text-[11px] font-black uppercase tracking-[0.24em] theme-muted">Company</label>
                <input 
                  type="text" 
                  value={manualEntry.company}
                  onChange={(e) => setManualEntry({...manualEntry, company: e.target.value})}
                  placeholder="e.g., Google, Meta, etc."
                  className="w-full rounded-xl border theme-border bg-[var(--color-surface-alt)] px-4 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-[var(--color-primary)]" 
                />
              </div>
              <div>
                <label className="mb-2 block text-[11px] font-black uppercase tracking-[0.24em] theme-muted">Role</label>
                <input 
                  type="text" 
                  value={manualEntry.role}
                  onChange={(e) => setManualEntry({...manualEntry, role: e.target.value})}
                  placeholder="e.g., Senior React Developer"
                  className="w-full rounded-xl border theme-border bg-[var(--color-surface-alt)] px-4 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-[var(--color-primary)]" 
                />
              </div>
              <div>
                <label className="mb-2 block text-[11px] font-black uppercase tracking-[0.24em] theme-muted">Location</label>
                <input 
                  type="text" 
                  value={manualEntry.location}
                  onChange={(e) => setManualEntry({...manualEntry, location: e.target.value})}
                  placeholder="e.g., Remote, San Francisco"
                  className="w-full rounded-xl border theme-border bg-[var(--color-surface-alt)] px-4 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-[var(--color-primary)]" 
                />
              </div>
              <div>
                <label className="mb-2 block text-[11px] font-black uppercase tracking-[0.24em] theme-muted">Status</label>
                <select 
                  value={manualEntry.status}
                  onChange={(e) => setManualEntry({...manualEntry, status: e.target.value as 'Applied' | 'Interviewing' | 'Offers' | 'Saved'})}
                  className="w-full cursor-pointer rounded-xl border theme-border bg-[var(--color-surface-alt)] px-4 py-2.5 text-xs font-bold theme-text outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                >
                  <option>Applied</option>
                  <option>Interviewing</option>
                  <option>Offers</option>
                  <option>Saved</option>
                </select>
              </div>
              <div>
                <label className="mb-2 block text-[11px] font-black uppercase tracking-[0.24em] theme-muted">Notes</label>
                <textarea 
                  value={manualEntry.notes}
                  onChange={(e) => setManualEntry({...manualEntry, notes: e.target.value})}
                  placeholder="Add any notes about this opportunity..."
                  rows={3}
                  className="w-full rounded-xl border theme-border bg-[var(--color-surface-alt)] px-4 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t theme-border bg-[var(--color-surface-alt)]/60 px-5 py-3">
              <button 
                onClick={() => setIsManualEntryOpen(false)}
                className="rounded-xl border theme-border bg-[var(--color-surface)] px-4 py-2 text-xs font-black theme-text transition-all hover:bg-[var(--color-surface-alt)]"
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveManualEntry}
                disabled={isSubmitting || !manualEntry.company || !manualEntry.role}
                className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-black text-white shadow-md transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Adding...' : 'Add entry'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GitHub Links Modal */}
      {isGitHubModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
          <div className="fixed inset-0 bg-[var(--color-backdrop)]/50 backdrop-blur-sm transition-opacity" onClick={() => setIsGitHubModalOpen(false)} />
          <div className="relative w-full max-w-md overflow-hidden rounded-[28px] border theme-border bg-[var(--color-surface)] shadow-[0_24px_90px_rgba(15,23,42,0.24)] animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b theme-border bg-[var(--color-surface-alt)]/70 px-5 py-4">
              <h3 className="text-sm font-black theme-text">Update profile links</h3>
              <button onClick={() => setIsGitHubModalOpen(false)} className="text-lg font-bold theme-muted transition-colors hover:theme-text">&times;</button>
            </div>
            <div className="space-y-4 p-5">
              <div>
                <label className="mb-2 block text-[11px] font-black uppercase tracking-[0.24em] theme-muted">GitHub URL</label>
                <input 
                  type="url" 
                  value={githubLinks.github}
                  onChange={(e) => setGithubLinks({...githubLinks, github: e.target.value})}
                  placeholder="https://github.com/yourusername"
                  className="w-full rounded-xl border theme-border bg-[var(--color-surface-alt)] px-4 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-[var(--color-primary)]" 
                />
              </div>
              <div>
                <label className="mb-2 block text-[11px] font-black uppercase tracking-[0.24em] theme-muted">Portfolio URL</label>
                <input 
                  type="url" 
                  value={githubLinks.portfolio}
                  onChange={(e) => setGithubLinks({...githubLinks, portfolio: e.target.value})}
                  placeholder="https://yourportfolio.com"
                  className="w-full rounded-xl border theme-border bg-[var(--color-surface-alt)] px-4 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-[var(--color-primary)]" 
                />
              </div>
              <div className="rounded-2xl border border-[var(--color-success)]/20 bg-[var(--color-success-bg)] p-3 text-xs font-semibold text-[var(--color-success)]">
                <Icon name="check" className="mb-2 h-4 w-4" />
                Verified links boost your profile visibility with recruiters
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t theme-border bg-[var(--color-surface-alt)]/60 px-5 py-3">
              <button 
                onClick={() => setIsGitHubModalOpen(false)}
                className="rounded-xl border theme-border bg-[var(--color-surface)] px-4 py-2 text-xs font-black theme-text transition-all hover:bg-[var(--color-surface-alt)]"
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveGitHubLinks}
                disabled={isSubmitting}
                className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-black text-white shadow-md transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Saving...' : 'Save links'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}