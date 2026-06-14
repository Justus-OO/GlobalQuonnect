import React, { useState, useMemo, useEffect } from 'react';

// ============================================================================
// 1. EXTENSIVE MOCK DATA ENGINE
// ============================================================================

const USER_PROFILE = {
  id: 'USR-2026-991',
  name: 'Justus Onyiego',
  role: 'Full-Stack Software Developer',
  location: 'Nairobi, Kenya',
  email: 'justus@globalkonnect.com',
  phone: '+254 700 000 000',
  timezone: 'EAT (UTC+3)',
  profileStrength: 92,
  tier: 'Premium Global',
  joinDate: '2025-11-15',
  techStack: ['React', 'NestJS', 'PostgreSQL', 'Docker', 'Tailwind v4'],
};

const KPI_METRICS = [
  { id: 'k1', label: 'Total Applications', value: 34, target: 50, trend: '+12%', status: 'good', icon: 'briefcase' },
  { id: 'k2', label: 'Profile Search Appearances', value: 128, target: 100, trend: '+45%', status: 'excellent', icon: 'search' },
  { id: 'k3', label: 'Interviews Landed', value: 5, target: 3, trend: '+2', status: 'good', icon: 'calendar' },
  { id: 'k4', label: 'Offer Rate', value: '14%', target: '10%', trend: '+4%', status: 'good', icon: 'award' },
];

const JOB_MARKET_DATA = [
  { id: 'JB-101', title: 'Senior Frontend Engineer', company: 'FinTech Global', location: 'London, UK', salary: '£85,000', match: 98, type: 'Relocation Sponsored', posted: '2h ago' },
  { id: 'JB-102', title: 'Full-Stack Developer (Java/React)', company: 'HealthSync', location: 'Toronto, Canada', salary: '$120,000 CAD', match: 95, type: 'Visa Sponsorship', posted: '5h ago' },
  { id: 'JB-103', title: 'Backend Systems Architect', company: 'DataStream Aus', location: 'Sydney, Australia', salary: '$150,000 AUD', match: 88, type: 'Hybrid', posted: '1d ago' },
  { id: 'JB-104', title: 'React UI/UX Specialist', company: 'DesignCo', location: 'Berlin, Germany', salary: '€75,000', match: 91, type: 'Relocation Sponsored', posted: '2d ago' },
  { id: 'JB-105', title: 'DevOps Engineer (Docker/K8s)', company: 'CloudScale', location: 'Amsterdam, NL', salary: '€80,000', match: 82, type: 'Remote / Visa', posted: '3d ago' },
  { id: 'JB-106', title: 'Software Engineer II', company: 'RetailTech', location: 'Dubai, UAE', salary: 'AED 30,000/mo', match: 85, type: 'Tax Free', posted: '4d ago' },
  { id: 'JB-107', title: 'Lead Full-Stack', company: 'Innovate UK', location: 'Manchester, UK', salary: '£70,000', match: 96, type: 'Relocation Sponsored', posted: '5d ago' },
];

const KANBAN_PIPELINE = {
  saved: [
    { id: 'APP-01', company: 'Stripe', role: 'Frontend Eng', date: '2026-06-10' },
    { id: 'APP-02', company: 'Shopify', role: 'Full-Stack', date: '2026-06-12' },
  ],
  applied: [
    { id: 'APP-03', company: 'Monzo', role: 'Backend Dev', date: '2026-06-01' },
    { id: 'APP-04', company: 'Spotify', role: 'Web Engineer', date: '2026-06-05' },
    { id: 'APP-05', company: 'Atlassian', role: 'React Dev', date: '2026-06-08' },
  ],
  interviewing: [
    { id: 'APP-06', company: 'FinTech Global', role: 'Senior Frontend', date: 'Next: Tech Screen (June 15)' },
    { id: 'APP-07', company: 'HealthSync', role: 'Full-Stack Developer', date: 'Next: System Design (June 18)' },
  ],
  offers: [
    { id: 'APP-08', company: 'TechCorp EU', role: 'Software Engineer', date: 'Deadline: June 20' },
  ]
};

const CHART_DATA = [
  { month: 'Jan', apps: 4, views: 12 },
  { month: 'Feb', apps: 6, views: 18 },
  { month: 'Mar', apps: 10, views: 25 },
  { month: 'Apr', apps: 8, views: 40 },
  { month: 'May', apps: 15, views: 75 },
  { month: 'Jun', apps: 22, views: 128 },
];

// ============================================================================
// 2. MASSIVE SVG ICON LIBRARY (Zero Dependencies)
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
    mail: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />,
    phone: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />,
    shield: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />,
    bell: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />,
    // FIXED: Wrapped the two <path> elements inside a React Fragment `<> </>`
    cog: (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </>
    ),
  };
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">{icons[name]}</svg>;
};

// ============================================================================
// 3. INTERNAL COMPONENTS
// ============================================================================

// Progress Circular Ring Widget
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
        <span className="text-3xl font-bold">{percentage}%</span>
      </div>
    </div>
  );
};

// ============================================================================
// 4. MAIN DASHBOARD COMPONENT
// ============================================================================

export default function EnterpriseDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Simulated Loading State
  const [isLoading, setIsLoading] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  const filteredJobs = useMemo(() => {
    return JOB_MARKET_DATA.filter(job => 
      job.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      job.company.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center min-h-[600px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12">
      
      {/* --- 1. GLOBAL HEADER & PROFILE SNIPPET --- */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
        {/* Decorative Background Blur */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-blue-500/10 blur-3xl pointer-events-none"></div>
        
        <div className="flex items-center gap-6 relative z-10">
          <div className="relative">
            <div className="w-20 h-20 rounded-full border-4 border-white shadow-lg bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white text-2xl font-bold">
              {USER_PROFILE.name.split(' ').map(n => n[0]).join('')}
            </div>
            <div className="absolute bottom-0 right-0 w-5 h-5 bg-green-500 border-2 border-white rounded-full"></div>
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">{USER_PROFILE.name}</h1>
            <p className="text-slate-500 font-medium mt-1 flex items-center gap-2">
              <Icon name="briefcase" className="w-4 h-4" /> {USER_PROFILE.role}
              <span className="text-slate-300">•</span>
              <Icon name="location" className="w-4 h-4" /> {USER_PROFILE.location}
            </p>
          </div>
        </div>

        <div className="flex gap-3 relative z-10">
          <button onClick={() => setIsModalOpen(true)} className="px-5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition-all focus:ring-2 focus:ring-blue-600 focus:ring-offset-2">
            Edit Profile
          </button>
          <button className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold shadow-md hover:bg-slate-800 transition-all focus:ring-2 focus:ring-slate-900 focus:ring-offset-2">
            Upload CV
          </button>
        </div>
      </header>

      {/* --- 2. ADVANCED TAB NAVIGATION --- */}
      <div className="bg-slate-100/50 p-1 rounded-xl inline-flex border border-slate-200/60 shadow-inner">
        {['Overview', 'Pipeline', 'Job Market', 'Analytics', 'Settings'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab.toLowerCase())}
            className={`
              px-6 py-2.5 text-sm font-semibold rounded-lg transition-all duration-200 ease-in-out
              ${activeTab === tab.toLowerCase() 
                ? 'bg-white text-blue-700 shadow-sm ring-1 ring-slate-900/5' 
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/50'}
            `}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* =========================================================================
          TAB: OVERVIEW (Stats + Summary)
          ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
          
          {/* KPI GRID */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {KPI_METRICS.map((kpi) => (
              <div key={kpi.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow group">
                <div className="flex justify-between items-start">
                  <div className={`p-3 rounded-xl ${kpi.status === 'excellent' ? 'bg-indigo-50 text-indigo-600' : 'bg-blue-50 text-blue-600'} group-hover:scale-110 transition-transform`}>
                    <Icon name={kpi.icon} />
                  </div>
                  <span className={`inline-flex items-center gap-1 text-sm font-semibold px-2.5 py-1 rounded-full ${kpi.status === 'excellent' ? 'bg-green-100 text-green-700' : 'bg-emerald-50 text-emerald-600'}`}>
                    <Icon name="arrowUp" className="w-3 h-3" /> {kpi.trend}
                  </span>
                </div>
                <div className="mt-4">
                  <h3 className="text-3xl font-bold text-slate-900 tracking-tight">{kpi.value}</h3>
                  <p className="text-sm font-medium text-slate-500 mt-1">{kpi.label}</p>
                </div>
                {/* Mini Progress Bar */}
                <div className="mt-4 w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: `${(Number(kpi.value.toString().replace('%','')) / Number(kpi.target.toString().replace('%',''))) * 100}%` }}></div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* LEFT: Mini Activity Graph */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-bold text-slate-900">Application Velocity</h2>
                <span className="text-sm font-medium text-slate-500">Last 6 Months</span>
              </div>
              <div className="h-64 flex items-end justify-between gap-4 px-2">
                {CHART_DATA.map((data, i) => (
                  <div key={i} className="relative flex flex-col items-center w-full group">
                    <div className="w-full bg-slate-100 rounded-t-lg flex flex-col justify-end h-48 overflow-hidden relative">
                      {/* Secondary Bar (Views) */}
                      <div className="w-full bg-indigo-100 transition-all duration-700" style={{ height: `${(data.views / 150) * 100}%` }}></div>
                      {/* Primary Bar (Apps) overlay */}
                      <div className="w-full bg-blue-600 absolute bottom-0 transition-all duration-700 group-hover:bg-blue-500" style={{ height: `${(data.apps / 50) * 100}%` }}></div>
                    </div>
                    <span className="mt-3 text-sm font-semibold text-slate-500">{data.month}</span>
                    
                    {/* Hover Tooltip */}
                    <div className="absolute -top-12 opacity-0 group-hover:opacity-100 bg-slate-900 text-white text-xs py-2 px-3 rounded-lg shadow-xl pointer-events-none transition-all z-10 whitespace-nowrap">
                      <p className="font-bold">{data.apps} Applications</p>
                      <p className="text-slate-400">{data.views} Profile Views</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT: Profile Strength Checklist */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col items-center justify-center text-center">
              <h2 className="text-lg font-bold text-slate-900 self-start w-full text-left mb-4">Profile Readiness</h2>
              <CircularProgress percentage={USER_PROFILE.profileStrength} size={160} strokeWidth={12} />
              <p className="mt-6 text-sm text-slate-500">You are in the top <strong className="text-slate-900">8%</strong> of applicants for European tech roles.</p>
              
              <div className="w-full mt-6 space-y-3 text-left">
                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-xl border border-green-100">
                  <div className="bg-green-500 text-white p-1 rounded-full"><Icon name="check" className="w-3 h-3" /></div>
                  <span className="text-sm font-semibold text-green-900">Resume Parsed Successfully</span>
                </div>
                <div className="flex items-center gap-3 p-3 bg-amber-50 rounded-xl border border-amber-100 cursor-pointer hover:bg-amber-100 transition-colors">
                  <div className="bg-amber-500 text-white p-1 rounded-full"><Icon name="award" className="w-3 h-3" /></div>
                  <span className="text-sm font-semibold text-amber-900">Add 2 more GitHub projects</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB: PIPELINE (Kanban Board)
          ========================================================================= */}
      {activeTab === 'pipeline' && (
        <div className="animate-in slide-in-from-bottom-4 duration-500">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-slate-900">Application Tracker</h2>
            <button className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold shadow-sm">+ Manual Entry</button>
          </div>
          
          <div className="flex gap-6 overflow-x-auto pb-4 snap-x">
            {Object.entries(KANBAN_PIPELINE).map(([stage, items]) => (
              <div key={stage} className="flex-none w-80 bg-slate-50/50 border border-slate-200 rounded-2xl p-4 snap-center flex flex-col max-h-[700px]">
                <div className="flex justify-between items-center mb-4 px-2">
                  <h3 className="font-bold text-slate-700 uppercase tracking-wider text-xs">{stage}</h3>
                  <span className="bg-slate-200 text-slate-600 text-xs font-bold px-2 py-0.5 rounded-full">{items.length}</span>
                </div>
                
                <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                  {items.map(item => (
                    <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow cursor-grab active:cursor-grabbing">
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-md">{item.id}</span>
                        <button className="text-slate-400 hover:text-slate-600"><Icon name="cog" className="w-4 h-4" /></button>
                      </div>
                      <h4 className="font-bold text-slate-900 mt-2">{item.company}</h4>
                      <p className="text-sm font-medium text-slate-500">{item.role}</p>
                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500 font-medium">
                        <Icon name="calendar" className="w-3.5 h-3.5" />
                        {item.date}
                      </div>
                    </div>
                  ))}
                  {items.length === 0 && (
                    <div className="h-24 border-2 border-dashed border-slate-200 rounded-xl flex items-center justify-center text-sm text-slate-400 font-medium">
                      Drag applications here
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB: JOB MARKET (Data Table)
          ========================================================================= */}
      {activeTab === 'job market' && (
        <div className="animate-in slide-in-from-bottom-4 duration-500 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Recommended Matches</h2>
              <p className="text-sm text-slate-500 mt-1">Based on your NestJS & React stack.</p>
            </div>
            <div className="relative w-full sm:w-72">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
                <Icon name="search" className="w-4 h-4" />
              </div>
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all"
                placeholder="Search roles or companies..."
              />
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Role & Company</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Location</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Salary/Type</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Match</th>
                  <th className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {filteredJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{job.title}</div>
                      <div className="text-sm font-medium text-slate-500">{job.company}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm font-medium text-slate-700">
                        <Icon name="location" className="w-4 h-4 mr-1.5 text-slate-400" />
                        {job.location}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-bold text-slate-900">{job.salary}</div>
                      <div className="text-xs font-medium text-indigo-600 mt-0.5 bg-indigo-50 inline-block px-2 py-0.5 rounded-full">{job.type}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-slate-200 rounded-full h-2">
                          <div className={`h-2 rounded-full ${job.match > 90 ? 'bg-green-500' : 'bg-amber-500'}`} style={{ width: `${job.match}%` }}></div>
                        </div>
                        <span className="text-sm font-bold text-slate-700">{job.match}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button className="text-blue-600 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-4 py-2 rounded-lg transition-colors">
                        Apply Now
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredJobs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-slate-500 font-medium">
                      No matching roles found. Try adjusting your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB: SETTINGS (Complex Forms)
          ========================================================================= */}
      {activeTab === 'settings' && (
        <div className="max-w-4xl mx-auto animate-in slide-in-from-bottom-4 duration-500 bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-8 pb-4 border-b border-slate-200">Account Preferences</h2>
          
          <form className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Full Name</label>
                <input type="text" defaultValue={USER_PROFILE.name} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Primary Role</label>
                <input type="text" defaultValue={USER_PROFILE.role} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-bold text-slate-700 mb-2">Tech Stack (Comma Separated)</label>
                <input type="text" defaultValue={USER_PROFILE.techStack.join(', ')} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all" />
              </div>
            </div>

            <div className="pt-6 border-t border-slate-200">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Notification Settings</h3>
              <div className="space-y-4">
                {[
                  { id: 'n1', title: 'New Job Matches', desc: 'Get notified when a job matches your stack > 90%' },
                  { id: 'n2', title: 'Application Updates', desc: 'Alerts when a company moves your application to a new stage' },
                  { id: 'n3', title: 'Marketing Emails', desc: 'Tips and tricks for tech interviews abroad' }
                ].map((notif, idx) => (
                  <div key={notif.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors">
                    <div>
                      <p className="font-bold text-slate-900">{notif.title}</p>
                      <p className="text-sm font-medium text-slate-500 mt-0.5">{notif.desc}</p>
                    </div>
                    {/* Simulated Toggle Switch */}
                    <button type="button" className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 ${idx !== 2 ? 'bg-blue-600' : 'bg-slate-200'}`}>
                      <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${idx !== 2 ? 'translate-x-5' : 'translate-x-0'}`}></span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-6 border-t border-slate-200 flex justify-end gap-3">
              <button type="button" className="px-6 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors">Cancel</button>
              <button type="button" className="px-6 py-2.5 bg-blue-600 rounded-xl text-sm font-bold text-white shadow-md hover:bg-blue-700 transition-colors focus:ring-2 focus:ring-offset-2 focus:ring-blue-600">Save Changes</button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================================
          5. MODAL OVERLAY (Profile Edit Simulate)
          ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" onClick={() => setIsModalOpen(false)}></div>
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-5 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-900">Quick Profile Edit</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-xl">&times;</button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Location Strategy</label>
                <select className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-600 outline-none">
                  <option>Relocation (UK/EU)</option>
                  <option>Remote Only</option>
                  <option>Hybrid Local</option>
                </select>
              </div>
              <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl flex gap-3 text-blue-800 text-sm font-medium">
                <Icon name="shield" className="w-5 h-5 flex-shrink-0 text-blue-600" />
                <p>Your profile is currently visible to verified employers offering visa sponsorship.</p>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold shadow-md hover:bg-slate-800 transition-all">Done</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}