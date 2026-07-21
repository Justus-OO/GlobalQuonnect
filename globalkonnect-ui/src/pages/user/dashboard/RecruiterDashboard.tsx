import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, Briefcase, Eye, Plus, Search, 
  ArrowUpRight, ArrowDownRight, Clock, Target,
  Star, Bot, MapPin, BarChart3, ChevronRight, Sparkles, 
  ArrowRight, ShieldCheck, Zap, CreditCard, Download, 
  UserCheck, Sliders
} from 'lucide-react';
import { recruiterDashboardService } from '../../../api/recruiter.service';
import { notify } from '../../../utils/ui';

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

interface DashboardData {
  userProfile?: {
    name: string;
    email: string;
    company: string;
    planName: string;
    creditsRemaining: number;
    creditsTotal: number;
    renewalDate: string;
    teamSeatsUsed: number;
    teamSeatsMax: number;
    isVerified: boolean;
  };
  kpis: {
    activeJobs: number;
    totalTalent: number;
    timeToHire: string;
    profileViews: string;
  };
  activeJobs: Array<{
    id: string;
    title: string;
    location: string;
    type: string;
    status: string;
    applicants: number;
    newMatches: number;
    aiAutoSourceEnabled: boolean;
    funnel: { screen: number; interview: number; offer: number };
  }>;
  recentApplicants: Array<{
    id: string;
    name: string;
    role: string;
    matchScore: number;
    status: string;
    appliedAt: string;
    avatarInitials: string;
    avatarColor: string;
  }>;
  chartData: Array<{ day: string; views: number; apps: number }>;
  urgentTasks: Array<{
    id: string;
    type: string;
    title: string;
    time: string;
    priority: string;
  }>;
  complianceStats?: {
    gdprCompliant: boolean;
    diversityScore: number;
    pendingVerifications: number;
  };
}

// ============================================================================
// 2. MAIN COMPONENT
// ============================================================================

export default function RecruiterDashboard() {
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Clock tick
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    
    // Fetch Live Data
    const fetchDashboard = async () => {
      try {
        const snapshot = await recruiterDashboardService.getSnapshot();
        
        // Ensure graceful fallback data for new plan & user attributes if backend lacks them temporarily
        const enrichedSnapshot: DashboardData = {
          ...snapshot,
          userProfile: snapshot?.userProfile ?? {
            name: 'GlobalKonnect HR',
            email: 'recruiting@globalkonnect.com',
            company: 'GlobalKonnect Inc.',
            planName: 'Enterprise AI Pro',
            creditsRemaining: 420,
            creditsTotal: 500,
            renewalDate: 'August 15, 2026',
            teamSeatsUsed: 4,
            teamSeatsMax: 10,
            isVerified: true
          },
          complianceStats: snapshot?.complianceStats ?? {
            gdprCompliant: true,
            diversityScore: 88,
            pendingVerifications: 2
          }
        };
        
        setData(enrichedSnapshot);
      } catch (error) {
        console.error('Failed to load command center data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboard();
    return () => clearInterval(timer);
  }, []);

  if (isLoading || !data) return null;

  // Handler functions for quick actions
  const handleAutoSourceAI = () => {
    notify({ type: 'info', title: 'Auto-Source AI', message: 'Launching AI talent matching engine...' });
    navigate('/recruiter/sourcing?mode=ai');
  };
  const handleParseResumes = () => {
    notify({ type: 'info', title: 'Parse Resumes', message: 'Opening bulk CV analysis tool...' });
    navigate('/recruiter/ats?action=parse');
  };
  const handleATSPipeline = () => navigate('/recruiter/ats');
  const handleExportReports = () => {
    notify({ type: 'info', title: 'Export Reports', message: 'Generating compliance report...' });
  };
  const handleManageBilling = () => navigate('/recruiter/billing');
  const handleSourceTalentFromHeader = () => navigate('/recruiter/sourcing');
  const handlePostJobFromHeader = () => navigate('/recruiter/manage-jobs?action=create');
  const handleViewAllJobs = () => navigate('/recruiter/manage-jobs');
  const handleViewATS = () => navigate('/recruiter/ats');

  // Dynamically map backend KPIs to visual styles with bulletproof fallbacks
  const KPI_STATS = [
    { label: 'Active Requisitions', value: data?.kpis?.activeJobs ?? 0, trend: '+2', isUp: true, icon: Briefcase, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Total Talent Pool', value: (data?.kpis?.totalTalent ?? 0).toLocaleString(), trend: '+14%', isUp: true, icon: Users, color: 'text-blue-600 bg-blue-50' },
    { label: 'Avg Time-to-Hire', value: data?.kpis?.timeToHire ?? 'N/A', trend: '-2 Days', isUp: true, icon: Clock, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Profile Views (30d)', value: data?.kpis?.profileViews ?? '0', trend: '+22%', isUp: true, icon: Eye, color: 'text-amber-600 bg-amber-50' },
  ];

  const profile = data?.userProfile;
  const creditPercentage = Math.round(((profile?.creditsRemaining ?? 0) / (profile?.creditsTotal ?? 1)) * 100);

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-y-auto custom-scrollbar bg-(--body-bg) font-sans animate-in fade-in duration-500">
      
      {/* --- HEADER & GREETING --- */}
      <div className="theme-surface/80 backdrop-blur-md border-b theme-border px-6 lg:px-10 py-6 sticky top-0 z-20 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Welcome back, {profile?.company ?? 'GlobalKonnect'} 👋</h1>
            {profile?.isVerified && (
              <span className="bg-blue-100 text-blue-700 p-1 rounded-full" title="Verified Employer">
                <ShieldCheck className="w-4 h-4" />
              </span>
            )}
          </div>
          <p className="text-sm font-bold text-slate-500 mt-1 flex items-center gap-2">
            <Clock className="w-3.5 h-3.5" /> 
            {currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} — Here's your talent command center.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 w-full md:w-auto">
          <button onClick={handleSourceTalentFromHeader} className="flex-1 md:flex-none px-4 py-2.5 theme-surface border theme-border text-slate-700 text-sm font-black rounded-xl hover:theme-panel transition-all shadow-sm flex items-center justify-center gap-2">
            <Search className="w-4 h-4" /> Source Talent
          </button>
          <button onClick={handlePostJobFromHeader} className="flex-1 md:flex-none px-4 py-2.5 bg-blue-600 text-white text-sm font-black rounded-xl hover:bg-blue-700 transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transform active:scale-95">
            <Plus className="w-4 h-4" /> Post Job
          </button>
        </div>
      </div>

      <div className="p-6 lg:p-10 space-y-6 w-full">

        {/* --- SECTION 1: PLAN & BILLING HEALTH BAR --- */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 text-white shadow-lg border border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 relative overflow-hidden">
          <div className="absolute right-0 top-0 w-96 h-full bg-blue-500/10 blur-3xl pointer-events-none"></div>
          
          <div className="flex items-center gap-4 relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shrink-0">
              <Zap className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-black uppercase tracking-widest bg-blue-500/20 text-blue-300 px-2.5 py-0.5 rounded-full border border-blue-400/20">
                  {profile?.planName ?? 'Standard Plan'}
                </span>
                <span className="text-xs text-slate-400">Renews {profile?.renewalDate ?? 'Soon'}</span>
              </div>
              <h3 className="text-lg font-black mt-1">AI Sourcing & ATS Engine Active</h3>
            </div>
          </div>

          {/* Credits & Team Seats Indicators */}
          <div className="flex flex-wrap items-center gap-6 w-full lg:w-auto relative z-10 border-t lg:border-t-0 pt-4 lg:pt-0 border-slate-800">
            <div className="flex-1 sm:flex-none min-w-[140px]">
              <div className="flex justify-between text-xs font-bold mb-1">
                <span className="text-slate-400 flex items-center gap-1"><CreditCard className="w-3.5 h-3.5" /> AI Credits</span>
                <span className="text-emerald-400 font-black">{profile?.creditsRemaining} / {profile?.creditsTotal}</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-full rounded-full transition-all duration-500" style={{ width: `${creditPercentage}%` }}></div>
              </div>
            </div>

            <div className="flex-1 sm:flex-none min-w-[140px]">
              <div className="flex justify-between text-xs font-bold mb-1">
                <span className="text-slate-400 flex items-center gap-1"><Users className="w-3.5 h-3.5" /> Team Seats</span>
                <span className="text-blue-400 font-black">{profile?.teamSeatsUsed} / {profile?.teamSeatsMax} Used</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-blue-500 h-full rounded-full" style={{ width: `${((profile?.teamSeatsUsed ?? 0) / (profile?.teamSeatsMax ?? 1)) * 100}%` }}></div>
              </div>
            </div>

            <button onClick={handleManageBilling} className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-black rounded-xl border border-white/15 transition-all flex items-center gap-1.5">
              Manage Billing <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* --- SECTION 2: QUICK ACTIONS TOOLBAR --- */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <button onClick={handleAutoSourceAI} className="theme-surface p-4 rounded-2xl border theme-border hover:border-blue-400 transition-all flex items-center gap-3 group text-left shadow-sm">
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 group-hover:scale-110 transition-transform">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-black text-slate-900">Auto-Source AI</h4>
              <p className="text-[10px] font-bold text-slate-400">Match passive talent</p>
            </div>
          </button>

          <button onClick={handleParseResumes} className="theme-surface p-4 rounded-2xl border theme-border hover:border-indigo-400 transition-all flex items-center gap-3 group text-left shadow-sm">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 group-hover:scale-110 transition-transform">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-black text-slate-900">Parse Resumes</h4>
              <p className="text-[10px] font-bold text-slate-400">Bulk CV analysis</p>
            </div>
          </button>

          <button onClick={handleATSPipeline} className="theme-surface p-4 rounded-2xl border theme-border hover:border-emerald-400 transition-all flex items-center gap-3 group text-left shadow-sm">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 group-hover:scale-110 transition-transform">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-black text-slate-900">ATS Pipeline</h4>
              <p className="text-[10px] font-bold text-slate-400">Kanban stage view</p>
            </div>
          </button>

          <button onClick={handleExportReports} className="theme-surface p-4 rounded-2xl border theme-border hover:border-amber-400 transition-all flex items-center gap-3 group text-left shadow-sm">
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 group-hover:scale-110 transition-transform">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-black text-slate-900">Export Reports</h4>
              <p className="text-[10px] font-bold text-slate-400">Compliance & EEO</p>
            </div>
          </button>
        </div>

        {/* --- SECTION 3: KPI CARDS --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {KPI_STATS.map((stat, i) => (
            <div key={i} className="theme-surface p-6 rounded-3xl border theme-border shadow-sm hover:shadow-md transition-all group">
              <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-2xl ${stat.color} transition-transform group-hover:scale-110`}>
                  <stat.icon className="w-5 h-5" />
                </div>
                <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg flex items-center gap-0.5 ${stat.isUp ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                  {stat.isUp ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                  {stat.trend}
                </span>
              </div>
              <h3 className="text-3xl font-black text-slate-900 tracking-tight">{stat.value}</h3>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mt-1">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* --- SECTION 4: CHART & TASKS --- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Pipeline Chart */}
          <div className="lg:col-span-2 theme-surface p-6 md:p-8 rounded-3xl border theme-border shadow-sm flex flex-col">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-blue-600" /> Pipeline Funnel Velocity
                </h2>
                <p className="text-xs font-bold text-slate-500 mt-1">Job Views vs Applications (Last 7 Days)</p>
              </div>
              <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-indigo-200"></div> Views</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-blue-600"></div> Applications</div>
              </div>
            </div>

            <div className="flex-1 flex items-end justify-between gap-2 sm:gap-6 mt-auto h-56 border-b theme-border pb-2">
              {(data?.chartData ?? []).map((d, i) => {
                const maxViews = Math.max(...(data?.chartData ?? []).map(x => x?.views ?? 0), 1);
                const viewHeight = ((d?.views ?? 0) / maxViews) * 100;
                const appHeight = ((d?.apps ?? 0) / maxViews) * 100;

                return (
                  <div key={i} className="flex-1 flex flex-col justify-end items-center gap-2 group h-full relative">
                    <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-10 whitespace-nowrap shadow-lg pointer-events-none">
                      {d?.views ?? 0} Views • {d?.apps ?? 0} Apps
                    </div>
                    <div className="flex gap-1 items-end w-full h-full justify-center">
                      <div className="w-full max-w-[16px] bg-indigo-200 rounded-t-md group-hover:bg-indigo-300 transition-colors" style={{ height: `${viewHeight}%` }}></div>
                      <div className="w-full max-w-[16px] bg-blue-600 rounded-t-md group-hover:bg-blue-500 transition-colors" style={{ height: `${appHeight}%` }}></div>
                    </div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{d?.day ?? ''}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Urgent Task Inbox & Compliance Health */}
          <div className="flex flex-col gap-6">
            
            {/* To-Do List */}
            <div className="theme-surface p-6 rounded-3xl border theme-border shadow-sm flex-1 flex flex-col">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Target className="w-5 h-5 text-amber-500" /> To-Do List
                </h2>
                <span className="bg-blue-100 text-blue-700 text-xs font-black px-2 py-0.5 rounded-full">{(data?.urgentTasks ?? []).length}</span>
              </div>
              
              <div className="flex-1 space-y-3 overflow-y-auto custom-scrollbar pr-2 max-h-[220px]">
                {(data?.urgentTasks ?? []).map((task, idx) => (
                  <div key={task?.id || `task-${idx}`} className="p-3.5 theme-panel border theme-border rounded-2xl hover:border-blue-200 hover:shadow-sm transition-all cursor-pointer group">
                    <div className="flex justify-between items-start mb-1.5">
                      <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded ${
                        task?.priority === 'Critical' ? 'bg-red-100 text-red-700' :
                        task?.priority === 'High' ? 'bg-orange-100 text-orange-700' : 'bg-[var(--color-surface-alt)] text-slate-700'
                      }`}>
                        {task?.type ?? 'Task'}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1"><Clock className="w-3 h-3" /> {task?.time ?? ''}</span>
                    </div>
                    <p className="text-xs font-bold text-slate-800 leading-snug group-hover:text-blue-600 transition-colors">{task?.title ?? 'Untitled'}</p>
                  </div>
                ))}
                {(data?.urgentTasks ?? []).length === 0 && (
                  <div className="h-full flex items-center justify-center text-slate-400 text-xs font-bold border-2 border-dashed theme-border rounded-xl p-4">
                    You're all caught up!
                  </div>
                )}
              </div>
            </div>

            {/* Compliance & Diversity Widget */}
            <div className="theme-surface p-5 rounded-3xl border theme-border shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" /> Hiring Compliance
                </span>
                <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">98% Health</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-center pt-1 border-t theme-border">
                <div className="p-2 rounded-xl bg-[var(--color-surface-alt)]">
                  <span className="text-[10px] font-bold text-slate-400 block">Diversity Index</span>
                  <span className="text-sm font-black text-slate-800">{data?.complianceStats?.diversityScore ?? 85}%</span>
                </div>
                <div className="p-2 rounded-xl bg-[var(--color-surface-alt)]">
                  <span className="text-[10px] font-bold text-slate-400 block">GDPR Status</span>
                  <span className="text-sm font-black text-emerald-600">Active</span>
                </div>
              </div>
            </div>

          </div>

        </div>

        {/* --- SECTION 5: ACTIVE JOBS & RECENT APPLICANTS --- */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Active Postings */}
          <div className="lg:col-span-7 xl:col-span-8 theme-surface rounded-3xl border theme-border shadow-sm overflow-hidden flex flex-col">
            <div className="p-6 border-b theme-border flex justify-between items-center theme-panel/50">
              <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-indigo-600" /> Priority Requisitions
              </h2>
              <button onClick={handleViewAllJobs} className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1">View All <ChevronRight className="w-3 h-3" /></button>
            </div>
            <div className="flex-1 overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="theme-surface border-b theme-border text-[10px] uppercase tracking-wider text-slate-400 font-black">
                    <th className="p-4 pl-6">Role & Status</th>
                    <th className="p-4">Pipeline Breakdown</th>
                    <th className="p-4 text-right pr-6">Activity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {(data?.activeJobs ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={3} className="p-8 text-center text-slate-400 font-bold">
                        No active jobs found. Post a job to start receiving applicants.
                      </td>
                    </tr>
                  ) : (
                    (data?.activeJobs ?? []).map((job, idx) => (
                      <tr key={job?.id || `job-${idx}`} className="hover:theme-panel transition-colors group cursor-pointer">
                        <td className="p-4 pl-6 w-1/3">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-black text-slate-900 group-hover:text-blue-600 transition-colors">{job?.title ?? 'Untitled Role'}</h3>
                            {job?.aiAutoSourceEnabled && (
                              <span className="bg-indigo-50 text-indigo-600 text-[9px] font-black px-1.5 py-0.5 rounded border border-indigo-100 flex items-center gap-0.5" title="AI Auto-Sourcing Active">
                                <Bot className="w-2.5 h-2.5" /> AI
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[10px] font-bold">
                            <span className={`px-2 py-0.5 rounded uppercase tracking-wider border ${job?.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                              {job?.status ?? 'Unknown'}
                            </span>
                            <span className="text-slate-400 flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {job?.location ?? 'Location N/A'}
                            </span>
                          </div>
                        </td>
                        <td className="p-4 w-1/3">
                          <div className="w-full">
                            <div className="flex justify-between text-[10px] font-black uppercase tracking-wider mb-1.5">
                              <span className="text-slate-500">{job?.applicants ?? 0} Total</span>
                              <span className="text-emerald-600">{job?.funnel?.offer ?? 0} Offers</span>
                            </div>
                            <div className="flex h-1.5 w-full theme-input rounded-full overflow-hidden gap-0.5">
                              <div className="h-full bg-blue-400" style={{ width: `${((job?.funnel?.screen ?? 0) / (job?.applicants || 1)) * 100}%` }}></div>
                              <div className="h-full bg-amber-400" style={{ width: `${((job?.funnel?.interview ?? 0) / (job?.applicants || 1)) * 100}%` }}></div>
                              <div className="h-full bg-emerald-500" style={{ width: `${((job?.funnel?.offer ?? 0) / (job?.applicants || 1)) * 100}%` }}></div>
                            </div>
                            <div className="flex justify-between text-[10px] font-bold text-slate-400 mt-1.5">
                              <span>{job?.funnel?.screen ?? 0} Screen</span>
                              <span>{job?.funnel?.interview ?? 0} Interview</span>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <p className="text-xl font-black text-blue-600">+{job?.newMatches ?? 0}</p>
                          <p className="text-[10px] font-black uppercase text-slate-400">New Apps</p>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* AI Insights & Recent Applicants */}
          <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-6">
            
            {/* AI Market Insight Widget */}
            <div className="bg-gradient-to-br from-indigo-900 to-slate-900 p-6 rounded-3xl shadow-lg border border-slate-800 text-white relative overflow-hidden group">
              <Sparkles className="absolute -right-4 -bottom-4 w-24 h-24 text-indigo-500/20 group-hover:scale-110 transition-transform duration-700" />
              <div className="relative z-10">
                <h3 className="text-xs font-black uppercase tracking-wider text-indigo-300 mb-2 flex items-center gap-2">
                  <Bot className="w-4 h-4" /> AI Market Insight
                </h3>
                <p className="text-sm font-semibold leading-relaxed mb-4 text-slate-200">
                  "React developers in Nairobi are currently receiving 3x more offers than usual. Consider boosting your target salary or enabling Remote work to increase applicant volume."
                </p>
                <button className="text-xs font-bold text-indigo-300 hover:text-white flex items-center gap-1 transition-colors">
                  Adjust Job Settings <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Top Recent Applicants */}
            <div className="theme-surface rounded-3xl shadow-sm border theme-border flex-1 flex flex-col">
              <div className="p-5 border-b theme-border flex justify-between items-center">
                <h2 className="text-sm font-black text-slate-900">Top AI Matches Today</h2>
                <button onClick={handleViewATS} className="text-[10px] font-bold text-blue-600 cursor-pointer hover:underline">View ATS</button>
              </div>
              <div className="p-5 space-y-4 flex-1 overflow-y-auto custom-scrollbar max-h-[280px]">
                {(data?.recentApplicants ?? []).length === 0 ? (
                   <div className="h-full flex items-center justify-center text-slate-400 text-sm font-bold py-8">
                     No recent matches.
                   </div>
                ) : (
                  (data?.recentApplicants ?? []).map((app, idx) => (
                    <div key={app?.id || `app-${idx}`} className="flex items-center gap-3 group cursor-pointer p-2 rounded-2xl hover:theme-panel transition-colors">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm shrink-0 shadow-inner ${app?.avatarColor ?? 'bg-[var(--color-surface-alt)]'}`}>
                        {app?.avatarInitials ?? '?'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-black text-slate-900 truncate group-hover:text-blue-600 transition-colors">{app?.name ?? 'Unknown Candidate'}</h4>
                        <p className="text-[10px] font-bold text-slate-500 truncate mt-0.5">{app?.role ?? 'Role N/A'}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-100 rounded text-[10px] font-black flex items-center gap-1 mb-1">
                          <Star className="w-2.5 h-2.5 fill-current" /> {app?.matchScore ?? 0}%
                        </span>
                        <span className="text-[9px] font-black text-slate-400 uppercase">{app?.appliedAt ?? ''}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="p-4 border-t theme-border">
                <button className="w-full py-2 theme-panel text-slate-600 hover:text-slate-900 hover:theme-input text-xs font-black rounded-xl transition-colors">
                  View Inbox
                </button>
              </div>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
}