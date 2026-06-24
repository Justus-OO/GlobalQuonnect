import React, { useState, useMemo, useEffect } from 'react';
import { dashboardService, type DashboardResponse } from '../../../api/dashboard.service';
import { authService, type User } from '../../../api/auth.service';
import { profileService, type ProfileData } from '../../../api/profile.service';

// ============================================================================
// 1. SVG ICON LIBRARY 
// ============================================================================
const Icon = ({ name, className = "w-6 h-6" }: { name: string, className?: string }) => {
  const icons: Record<string, JSX.Element> = {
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
    shield: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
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
        <circle className="text-slate-200" strokeWidth={strokeWidth} stroke="currentColor" fill="transparent" r={radius} cx={size / 2} cy={size / 2} />
        <circle 
          className="text-blue-600 transition-all duration-1000 ease-out" 
          strokeWidth={strokeWidth} strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" stroke="currentColor" fill="transparent" r={radius} cx={size / 2} cy={size / 2} 
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center text-slate-900">
        <span className="text-2xl font-bold">{percentage}%</span>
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

  // --- REAL API STATE ---
  const [dashboardData, setDashboardData] = useState<DashboardResponse | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadAllData = async () => {
      try {
        setIsLoading(true);
        const [dashRes, userRes, profRes] = await Promise.all([
          dashboardService.getMetrics(),
          authService.getMe(),
          profileService.getProfile().catch(() => null)
        ]);
        
        setDashboardData(dashRes);
        setCurrentUser(userRes.user);
        setProfileData(profRes);
      } catch (err) {
        setError("Failed to load dashboard data. Please try again later.");
        console.error("Dashboard Loading Error:", err);
      } finally {
        setIsLoading(false);
      }
    };
    
    if (!dashboardData && !currentUser) {
      loadAllData();
    }
  }, [dashboardData, currentUser]);

  const displayName = profileData?.name || currentUser?.full_name || 'Loading...';
  const displayRole = profileData?.headline || currentUser?.role || 'Add a headline';
  const displayLocation = profileData?.location || 'Location not set';
  const profileStrength = profileData?.ats_matches || 25;
  
  const initials = displayName
    .split(' ')
    .map(n => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const filteredJobs = useMemo(() => {
    const jobs = dashboardData?.recommendedJobs || [];
    return jobs.filter(job => 
      job.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      job.company.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery, dashboardData]);

  const pipelineData = dashboardData?.pipeline || {
    saved: [],
    applied: [],
    interviewing: [],
    offers: []
  };

  return (
    // FIX: Removed max-w-7xl and mx-auto, changed to w-full to fill the adaptive MainLayout space
    <div className="w-full pb-12">
      
      {/* 3-COLUMN MASTER GRID LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* =========================================================================
            LEFT COLUMN: FIXED / STICKY CONTROL PANELS (Profile & Navigation)
            ========================================================================= */}
        <div className="lg:col-span-4 xl:col-span-3 space-y-6 lg:sticky lg:top-24">
          
          {/* STICKY CARD 1: MINI-PROFILE PANEL */}
          <div className="theme-surface rounded-3xl border theme-border shadow-sm overflow-hidden relative">
            <div className="h-16 bg-linear-to-r from-blue-600 to-indigo-600 relative">
              <div className="absolute top-0 right-0 -mr-8 -mt-8 w-24 h-24 rounded-full theme-surface/10 blur-xl"></div>
            </div>
            <div className="p-5 pt-0 text-center flex flex-col items-center">
              <div className="relative -mt-10 mb-3">
                {currentUser?.profile_picture ? (
                  <img src={currentUser.profile_picture} alt="Profile" className="w-20 h-20 rounded-2xl border-4 border-white shadow-md object-cover" />
                ) : (
                  <div className="w-20 h-20 rounded-2xl border-4 border-white shadow-md bg-linear-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white text-2xl font-bold">
                    {initials}
                  </div>
                )}
                <div className="absolute bottom-1 right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
              </div>

              <h2 className="text-xl font-extrabold text-slate-900 leading-tight truncate max-w-full px-2">{displayName}</h2>
              <p className="text-xs font-semibold text-slate-500 mt-1 flex items-center justify-center gap-1">
                <Icon name="briefcase" className="w-3.5 h-3.5 shrink-0" /> <span className="truncate max-w-[150px]">{displayRole}</span>
              </p>
              <p className="text-[11px] font-bold text-slate-400 mt-0.5 flex items-center justify-center gap-1">
                <Icon name="location" className="w-3.5 h-3.5 shrink-0" /> {displayLocation}
              </p>

              <div className="grid grid-cols-2 gap-2 w-full mt-4 pt-4 border-t theme-border">
                <button onClick={() => setIsModalOpen(true)} className="px-3 py-2 theme-panel hover:theme-input border theme-border rounded-xl text-xs font-bold text-slate-700 transition-colors">
                  Edit Profile
                </button>
                <button className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors shadow-sm">
                  Upload CV
                </button>
              </div>
            </div>
          </div>

          {/* STICKY CARD 2: VERTICAL NAVIGATION MATRIX */}
          <div className="theme-surface rounded-3xl border theme-border shadow-sm p-3">
            <nav className="space-y-1">
              {[
                { id: 'overview', label: 'Overview Matrix', icon: 'shield' },
                { id: 'pipeline', label: 'Tracker Pipeline', icon: 'calendar' },
                { id: 'job market', label: 'Recommended Jobs', icon: 'briefcase' },
                { id: 'settings', label: 'Preferences', icon: 'cog' },
              ].map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`
                      w-full flex items-center gap-3 px-4 py-3 text-sm font-bold rounded-xl transition-all duration-200
                      ${isActive 
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10' 
                        : 'text-slate-600 hover:text-slate-900 hover:theme-panel'}
                    `}
                  >
                    <Icon name={tab.icon} className={`w-5 h-5 shrink-0 ${isActive ? 'text-blue-100' : 'text-slate-400'}`} />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

        </div>

        {/* =========================================================================
            RIGHT COLUMN: SCROLLABLE FEED CONTAINER (Main Content Panel)
            ========================================================================= */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-6">
          
          {/* LOADING & FAULT ISOLATION TILES */}
          {isLoading ? (
            <div className="theme-surface rounded-3xl border theme-border shadow-sm p-16 flex justify-center items-center">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
            </div>
          ) : error ? (
            <div className="bg-rose-50 text-rose-600 p-6 rounded-3xl border border-rose-200 text-center font-bold">
              {error}
            </div>
          ) : (
            <div className="space-y-6">
              
              {/* TAB CONTAINER: OVERVIEW MATRIX VIEW */}
              {activeTab === 'overview' && (
                <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                  
                  {/* KPI DATA GRID */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {dashboardData?.kpis.map((kpi, idx) => (
                      <div key={idx} className="theme-surface p-5 rounded-3xl border theme-border shadow-sm hover:shadow-md transition-shadow group">
                        <div className="flex justify-between items-start">
                          <div className={`p-2.5 rounded-xl ${kpi.status === 'excellent' ? 'bg-indigo-50 text-indigo-600' : 'bg-blue-50 text-blue-600'} group-hover:scale-105 transition-transform`}>
                            <Icon name={kpi.icon} className="w-5 h-5" />
                          </div>
                          <span className={`inline-flex items-center gap-0.5 text-xs font-bold px-2 py-0.5 rounded-full ${kpi.status === 'excellent' ? 'bg-green-100 text-green-700' : kpi.status === 'bad' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-50 text-emerald-600'}`}>
                            {kpi.trend.includes('-') ? <Icon name="arrowDown" className="w-3 h-3" /> : <Icon name="arrowUp" className="w-3 h-3" />}
                            {kpi.trend}
                          </span>
                        </div>
                        <div className="mt-3">
                          <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight leading-none">{kpi.value}</h3>
                          <p className="text-xs font-bold text-slate-400 mt-1.5">{kpi.label}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* CHARTS AND GRAPH METRICS MATRIX */}
                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    {/* ACCELERATION LINE DATA COMPONENT */}
                    <div className="xl:col-span-2 theme-surface rounded-3xl border theme-border shadow-sm p-6">
                      <div className="flex justify-between items-center mb-6">
                        <h2 className="text-base font-extrabold text-slate-900">Application Velocity</h2>
                        <span className="text-xs font-bold text-slate-400">Last 6 Months</span>
                      </div>
                      <div className="h-56 flex items-end justify-between gap-3 px-2">
                        {dashboardData?.chartData.map((data, i) => {
                          const maxApps = Math.max(...(dashboardData?.chartData.map(d => d.apps) || [1])) || 1;
                          const maxViews = Math.max(...(dashboardData?.chartData.map(d => d.views) || [1])) || 1;
                          
                          return (
                            <div key={i} className="relative flex flex-col items-center w-full group">
                              <div className="w-full theme-panel border theme-border/40 rounded-t-xl flex flex-col justify-end h-40 overflow-hidden relative shadow-inner">
                                <div className="w-full bg-indigo-100 transition-all duration-700" style={{ height: `${(data.views / maxViews) * 100}%` }}></div>
                                <div className="w-full bg-blue-600 absolute bottom-0 transition-all duration-700 group-hover:bg-blue-500 rounded-t-md" style={{ height: `${(data.apps / maxApps) * 100}%` }}></div>
                              </div>
                              <span className="mt-2 text-xs font-bold text-slate-400 uppercase">{data.month.substring(0, 3)}</span>
                              
                              <div className="absolute -top-12 opacity-0 group-hover:opacity-100 bg-slate-900 text-white text-[11px] py-2 px-2.5 rounded-xl shadow-xl pointer-events-none transition-all z-10 whitespace-nowrap">
                                <p className="font-extrabold">{data.apps} Applications</p>
                                <p className="text-slate-400 font-medium">{data.views} Profile Views</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* GAUGES PANEL */}
                    <div className="theme-surface rounded-3xl border theme-border shadow-sm p-6 flex flex-col items-center justify-center text-center">
                      <h2 className="text-base font-extrabold text-slate-900 self-start mb-4">Profile Readiness</h2>
                      <CircularProgress percentage={profileStrength} size={140} strokeWidth={10} />
                      <p className="mt-4 text-xs font-semibold text-slate-500">You stand in the top <strong className="text-slate-900 font-extrabold">8%</strong> of applicants.</p>
                      
                      <div className="w-full mt-4 space-y-2 text-left">
                        <div className="flex items-center gap-2.5 p-2.5 bg-green-50/60 rounded-xl border border-green-100/60">
                          <div className="bg-green-500 text-white p-0.5 rounded-full"><Icon name="check" className="w-3 h-3" /></div>
                          <span className="text-xs font-bold text-green-800">Resume Parsed Successfully</span>
                        </div>
                        <div className="flex items-center gap-2.5 p-2.5 bg-amber-50/60 rounded-xl border border-amber-100/60 cursor-pointer hover:bg-amber-100/40 transition-colors">
                          <div className="bg-amber-500 text-white p-0.5 rounded-full"><Icon name="award" className="w-3 h-3" /></div>
                          <span className="text-xs font-bold text-amber-800">Update GitHub links</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB CONTAINER: PIPELINE LAYOUT */}
              {activeTab === 'pipeline' && (
                <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                  <div className="flex justify-between items-center">
                    <h2 className="text-xl font-extrabold text-slate-900">Application Tracker</h2>
                    <button className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold shadow-sm hover:bg-slate-800 transition-colors">+ Manual Entry</button>
                  </div>
                  
                  <div className="flex gap-4 overflow-x-auto pb-4 snap-x custom-scrollbar">
                    {Object.entries(pipelineData).map(([stage, items]) => (
                      <div key={stage} className="flex-none w-72 theme-panel border theme-border rounded-3xl p-4 snap-center flex flex-col max-h-[600px]">
                        <div className="flex justify-between items-center mb-4 px-1">
                          <h3 className="font-extrabold text-slate-500 uppercase tracking-wider text-[11px]">{stage}</h3>
                          <span className="bg-[var(--color-surface-alt)] text-slate-600 text-xs font-extrabold px-2 py-0.5 rounded-full">{items.length}</span>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
                          {items.map(item => (
                            <div key={item.id} className="theme-surface p-4 rounded-2xl border theme-border shadow-sm hover:shadow-md transition-all cursor-grab active:cursor-grabbing">
                              <div className="flex justify-between items-center">
                                <span className="text-[10px] font-extrabold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">{item.id.substring(0, 8)}</span>
                                <button className="text-slate-400 hover:text-slate-600"><Icon name="cog" className="w-3.5 h-3.5" /></button>
                              </div>
                              <h4 className="font-extrabold text-slate-900 mt-2 text-sm leading-snug">{item.company}</h4>
                              <p className="text-xs font-semibold text-slate-500 mt-0.5">{item.role}</p>
                              <div className="mt-3 pt-2 border-t theme-border flex items-center gap-1.5 text-[11px] text-slate-400 font-bold">
                                <Icon name="calendar" className="w-3.5 h-3.5" />
                                {item.date}
                              </div>
                            </div>
                          ))}
                          {items.length === 0 && (
                            <div className="h-24 border-2 border-dashed theme-border rounded-2xl flex items-center justify-center text-xs text-slate-400 font-bold italic p-4 text-center">
                              No {stage} metrics active
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB CONTAINER: RECOMMENDED JOB MARKET MATCH MATRICES */}
              {activeTab === 'job market' && (
                <div className="animate-in slide-in-from-bottom-4 duration-500 theme-surface rounded-3xl border theme-border shadow-sm overflow-hidden">
                  <div className="p-5 border-b theme-border theme-panel/40 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div className="self-start sm:self-auto">
                      <h2 className="text-base font-extrabold text-slate-900">Recommended Matches</h2>
                      <p className="text-xs font-bold text-slate-400 mt-0.5">Based on your Stack & Profile indicators.</p>
                    </div>
                    <div className="relative w-full sm:w-64">
                      <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
                        <Icon name="search" className="w-4 h-4" />
                      </div>
                      <input 
                        type="text" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 theme-surface border border-slate-300 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                        placeholder="Search roles or companies..."
                      />
                    </div>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-left">
                      <thead className="theme-panel">
                        <tr>
                          <th className="px-5 py-3 text-xs font-extrabold text-slate-400 uppercase tracking-wider">Role & Company</th>
                          <th className="px-5 py-3 text-xs font-extrabold text-slate-400 uppercase tracking-wider">Location</th>
                          <th className="px-5 py-3 text-xs font-extrabold text-slate-400 uppercase tracking-wider">Salary/Type</th>
                          <th className="px-5 py-3 text-xs font-extrabold text-slate-400 uppercase tracking-wider">Match</th>
                          <th className="px-5 py-3 text-right text-xs font-extrabold text-slate-400 uppercase tracking-wider">Action</th>
                        </tr>
                      </thead>
                      <tbody className="theme-surface divide-y divide-slate-100">
                        {filteredJobs.map((job) => (
                          <tr key={job.id} className="hover:theme-panel/60 transition-colors group">
                            <td className="px-5 py-3 whitespace-nowrap">
                              <div className="font-extrabold text-slate-900 text-sm group-hover:text-blue-600 transition-colors">{job.title}</div>
                              <div className="text-xs font-bold text-slate-400 mt-0.5">{job.company}</div>
                            </td>
                            <td className="px-5 py-3 whitespace-nowrap">
                              <div className="flex items-center text-xs font-bold text-slate-600">
                                <Icon name="location" className="w-4 h-4 mr-1 text-slate-400 shrink-0" />
                                {job.location}
                              </div>
                            </td>
                            <td className="px-5 py-3 whitespace-nowrap">
                              <div className="text-xs font-extrabold text-slate-900">{job.salary}</div>
                              <div className="text-[10px] font-extrabold text-indigo-600 mt-1 bg-indigo-50 inline-block px-2 py-0.5 rounded-md">{job.type}</div>
                            </td>
                            <td className="px-5 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <div className="w-14 theme-input rounded-full h-1.5 border theme-border/40 shadow-inner">
                                  <div className={`h-1.5 rounded-full ${job.match > 90 ? 'bg-green-500' : 'bg-amber-500'}`} style={{ width: `${job.match}%` }}></div>
                                </div>
                                <span className="text-xs font-extrabold text-slate-700">{job.match}%</span>
                              </div>
                            </td>
                            <td className="px-5 py-3 whitespace-nowrap text-right text-xs font-bold">
                              <button className="text-blue-600 hover:text-white bg-blue-50 hover:bg-blue-600 px-3 py-2 rounded-xl transition-all shadow-sm">Apply Now</button>
                            </td>
                          </tr>
                        ))}
                        {filteredJobs.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-5 py-10 text-center text-xs text-slate-400 font-bold italic">
                              No matching role indicators found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB CONTAINER: PREFERENCES MODERATION SETTINGS */}
              {activeTab === 'settings' && (
                <div className="animate-in slide-in-from-bottom-4 duration-500 theme-surface rounded-3xl border theme-border shadow-sm p-6 sm:p-8">
                  <h2 className="text-base font-extrabold text-slate-900 mb-6 pb-3 border-b theme-border">Account Preferences</h2>
                  <form className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-2">Full Name</label>
                        <input type="text" defaultValue={displayName} className="w-full px-4 py-2.5 theme-panel border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:theme-surface focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
                      </div>
                      <div>
                        <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-2">Primary Role</label>
                        <input type="text" defaultValue={displayRole} className="w-full px-4 py-2.5 theme-panel border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:theme-surface focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
                      </div>
                    </div>
                    <div className="pt-4 border-t theme-border flex justify-end gap-2.5">
                      <button type="button" className="px-5 py-2.5 theme-surface border border-slate-300 rounded-xl text-xs font-bold text-slate-600 hover:theme-panel transition-colors">Cancel</button>
                      <button type="button" className="px-5 py-2.5 bg-blue-600 rounded-xl text-xs font-bold text-white shadow-md hover:bg-blue-700 transition-colors focus:ring-2 focus:ring-offset-2 focus:ring-blue-600">Save Changes</button>
                    </div>
                  </form>
                </div>
              )}

            </div>
          )}

        </div>

      </div>

      {/* =========================================================================
          MODAL BLOCK OVERLAY (Profile Configuration Strategy)
          ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" onClick={() => setIsModalOpen(false)}></div>
          <div className="relative theme-surface rounded-3xl shadow-2xl w-full max-w-md overflow-hidden anonymity-modal animate-in zoom-in-95 duration-200">
            <div className="px-5 py-4 border-b theme-border flex justify-between items-center theme-panel/60">
              <h3 className="text-sm font-extrabold text-slate-900">Quick Profile Edit</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-lg leading-none">&times;</button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-2">Location Strategy</label>
                <select className="w-full px-4 py-2.5 theme-surface border border-slate-300 rounded-xl text-xs font-bold text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer">
                  <option>Relocation (UK/EU)</option>
                  <option>Remote Only</option>
                  <option>Hybrid Local</option>
                </select>
              </div>
              <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl flex gap-3 text-blue-800 text-xs font-semibold leading-relaxed">
                <Icon name="shield" className="w-5 h-5 flex-shrink-0 text-blue-600" />
                <p>Your profile metrics are currently visible to verified global tech recruiters offering visa sponsorship paths.</p>
              </div>
            </div>
            <div className="px-5 py-3 border-t theme-border theme-panel/60 flex justify-end">
              <button onClick={() => setIsModalOpen(false)} className="px-5 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold shadow-md hover:bg-slate-800 transition-all">Done</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}