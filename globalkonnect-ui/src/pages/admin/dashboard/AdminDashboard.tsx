import React, { useState, useEffect } from 'react';
import { 
  Users, Briefcase, Activity, ShieldAlert, BarChart3, 
  Clock, TrendingUp, AlertTriangle, ArrowUpRight, ArrowDownRight,
  UserPlus, FileText, Zap, CreditCard, Flag, CheckCircle2,
  Server, Globe, ChevronRight, Bell, Settings, Search, RefreshCcw
} from 'lucide-react';

// ============================================================================
// 1. MOCK DATA
// ============================================================================

const KPI_STATS = [
  { label: 'Total Revenue (30d)', value: 'KES 2.4M', trend: '+14.2%', isUp: true, icon: CreditCard, color: 'text-emerald-600 bg-emerald-50' },
  { label: 'Active Users', value: '12,402', trend: '+5.1%', isUp: true, icon: Users, color: 'text-blue-600 bg-blue-50' },
  { label: 'Live Requisitions', value: '892', trend: '+12.4%', isUp: true, icon: Briefcase, color: 'text-indigo-600 bg-indigo-50' },
  { label: 'Pending Escalations', value: '14', trend: '-2.1%', isUp: false, icon: ShieldAlert, color: 'text-amber-600 bg-amber-50' },
];

const URGENT_ACTIONS = [
  { id: 'ACT-1', type: 'Moderation', title: 'AI flagged JOB-992 as high-risk scam', time: '10 mins ago', priority: 'Critical' },
  { id: 'ACT-2', type: 'Billing', title: 'Refund request pending for TXN-4402', time: '1 hour ago', priority: 'High' },
  { id: 'ACT-3', type: 'Support', title: 'Enterprise user USR-21 locked out', time: '2 hours ago', priority: 'High' },
  { id: 'ACT-4', type: 'System', title: 'Gemini API Latency Spike (850ms)', time: '3 hours ago', priority: 'Medium' },
];

const LIVE_ACTIVITY = [
  { id: 1, action: 'New Subscription', user: 'TechNova', detail: 'Purchased Growth Plan', time: 'Just now', icon: Zap, color: 'text-blue-500 bg-blue-50' },
  { id: 2, action: 'Job Published', user: 'FinTech Dynamics', detail: 'Senior React Developer', time: '2 mins ago', icon: Briefcase, color: 'text-indigo-500 bg-indigo-50' },
  { id: 3, action: 'User Sign Up', user: 'Justus Onyiego', detail: 'Registered as Candidate', time: '15 mins ago', icon: UserPlus, color: 'text-emerald-500 bg-emerald-50' },
  { id: 4, action: 'Report Filed', user: 'Sarah Jenkins', detail: 'Flagged a message for spam', time: '22 mins ago', icon: Flag, color: 'text-amber-500 bg-amber-50' },
  { id: 5, action: 'Payment Failed', user: 'Neural Systems', detail: 'Card declined ($499.00)', time: '45 mins ago', icon: AlertTriangle, color: 'text-red-500 bg-red-50' },
];

const CHART_DATA = [
  { day: 'Mon', jobs: 45, users: 120 },
  { day: 'Tue', jobs: 52, users: 145 },
  { day: 'Wed', jobs: 38, users: 110 },
  { day: 'Thu', jobs: 65, users: 180 },
  { day: 'Fri', jobs: 48, users: 150 },
  { day: 'Sat', jobs: 25, users: 85 },
  { day: 'Sun', jobs: 30, users: 95 },
];

// ============================================================================
// 2. MAIN COMPONENT
// ============================================================================

export default function AdminDashboard() {
  const [currentTime, setCurrentTime] = useState(new Date());

  // Live clock tick
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-y-auto custom-scrollbar bg-(--body-bg) font-sans">
      
      {/* --- TOP NAV / GREETING --- */}
      <div className="theme-surface border-b theme-border px-6 lg:px-10 py-6 sticky top-0 z-20 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            Mission Control
          </h1>
          <p className="text-sm font-bold text-slate-500 mt-1 flex items-center gap-2">
            <Clock className="w-3.5 h-3.5" /> 
            {currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} — {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text" 
              placeholder="Global Search (Jobs, Users, TXNs)..." 
              className="w-full pl-9 pr-4 py-2 theme-panel border theme-border rounded-xl text-xs font-semibold outline-none focus:theme-surface focus:border-blue-500 transition-all"
            />
          </div>
          <button className="p-2.5 theme-surface border theme-border text-slate-600 rounded-xl hover:theme-panel transition-colors shadow-sm relative">
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
          </button>
        </div>
      </div>

      <div className="p-6 lg:p-10 space-y-6 w-full">

        {/* --- ROW 1: KPI CARDS --- */}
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

        {/* --- ROW 2: MAIN CHART & URGENT ACTIONS --- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Growth Chart (CSS-Only) */}
          <div className="lg:col-span-2 theme-surface p-6 md:p-8 rounded-3xl border theme-border shadow-sm flex flex-col">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-blue-600" /> Platform Velocity
                </h2>
                <p className="text-xs font-bold text-slate-500 mt-1">Daily Jobs vs New Users (Last 7 Days)</p>
              </div>
              <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-blue-600"></div> Users</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-indigo-200"></div> Jobs</div>
              </div>
            </div>

            <div className="flex-1 flex items-end justify-between gap-2 sm:gap-6 mt-auto h-56 border-b theme-border pb-2">
              {CHART_DATA.map((d, i) => {
                const maxVal = Math.max(...CHART_DATA.map(x => Math.max(x.jobs, x.users)));
                const userHeight = (d.users / maxVal) * 100;
                const jobHeight = (d.jobs / maxVal) * 100;

                return (
                  <div key={i} className="flex-1 flex flex-col justify-end items-center gap-2 group h-full relative">
                    {/* Tooltip */}
                    <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-10 whitespace-nowrap shadow-lg pointer-events-none">
                      {d.users} Users • {d.jobs} Jobs
                    </div>
                    
                    {/* Bars */}
                    <div className="flex gap-1 items-end w-full h-full justify-center">
                      <div className="w-full max-w-[16px] bg-blue-600 rounded-t-md group-hover:bg-blue-500 transition-colors" style={{ height: `${userHeight}%` }}></div>
                      <div className="w-full max-w-[16px] bg-indigo-200 rounded-t-md group-hover:bg-indigo-300 transition-colors" style={{ height: `${jobHeight}%` }}></div>
                    </div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{d.day}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Urgent Action Inbox */}
          <div className="theme-surface p-6 md:p-8 rounded-3xl border theme-border shadow-sm flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" /> Action Inbox
              </h2>
              <span className="bg-red-100 text-red-700 text-xs font-black px-2 py-0.5 rounded-full">{URGENT_ACTIONS.length}</span>
            </div>
            
            <div className="flex-1 space-y-4 overflow-y-auto custom-scrollbar pr-2">
              {URGENT_ACTIONS.map(action => (
                <div key={action.id} className="p-4 theme-panel border theme-border rounded-2xl hover:border-slate-300 hover:shadow-sm transition-all cursor-pointer group">
                  <div className="flex justify-between items-start mb-2">
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded ${
                      action.priority === 'Critical' ? 'bg-red-100 text-red-700' :
                      action.priority === 'High' ? 'bg-orange-100 text-orange-700' : 'bg-[var(--color-surface-alt)] text-slate-700'
                    }`}>
                      {action.type}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1"><Clock className="w-3 h-3" /> {action.time}</span>
                  </div>
                  <p className="text-sm font-bold text-slate-800 leading-snug group-hover:text-blue-600 transition-colors">{action.title}</p>
                  <div className="mt-3 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-xs font-bold text-blue-600 flex items-center gap-1">Resolve <ChevronRight className="w-3 h-3" /></span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* --- ROW 3: LIVE PULSE, SYSTEM HEALTH, QUICK SHORTCUTS --- */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Live Activity Pulse */}
          <div className="lg:col-span-5 theme-surface p-6 md:p-8 rounded-3xl border theme-border shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <div className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                </div>
                Live Pulse Stream
              </h2>
              <button className="text-slate-400 hover:text-slate-900"><RefreshCcw className="w-4 h-4" /></button>
            </div>
            
            <div className="space-y-5 relative before:absolute before:inset-0 before:ml-[17px] before:h-full before:w-0.5 before:bg-linear-to-b before:from-slate-100 before:to-transparent">
              {LIVE_ACTIVITY.map(event => (
                <div key={event.id} className="relative flex gap-4 items-start animate-in slide-in-from-left-2 duration-300">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 z-10 shadow-sm border border-white ${event.color}`}>
                    <event.icon className="w-4 h-4" />
                  </div>
                  <div className="theme-panel border theme-border rounded-xl p-3 flex-1 shadow-sm">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-1 flex justify-between">
                      {event.action} <span className="lowercase font-semibold text-slate-400">{event.time}</span>
                    </p>
                    <p className="text-sm font-bold text-slate-900">
                      {event.user} <span className="font-medium text-slate-500 block text-xs mt-0.5">{event.detail}</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mini System Health */}
          <div className="lg:col-span-4 bg-slate-900 text-white p-6 md:p-8 rounded-3xl shadow-xl border border-slate-800 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 p-6 opacity-10 pointer-events-none">
              <Server className="w-32 h-32 text-blue-500" />
            </div>
            
            <div className="relative z-10">
              <h2 className="text-lg font-black flex items-center gap-2 mb-1">
                <Activity className="w-5 h-5 text-blue-400" /> System Integrity
              </h2>
              <p className="text-xs font-semibold text-slate-400 mb-6">Real-time gateway statuses</p>
              
              <div className="space-y-4">
                {[
                  { name: 'Core Database (PG)', status: 'Operational', ms: '12ms', dot: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse' },
                  { name: 'Gemini AI Engine', status: 'Degraded', ms: '850ms', dot: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]' },
                  { name: 'M-Pesa Webhooks', status: 'Operational', ms: '45ms', dot: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse' },
                  { name: 'Storage Buckets', status: 'Operational', ms: '28ms', dot: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse' },
                ].map((sys, i) => (
                  <div key={i} className="flex items-center justify-between bg-slate-800/50 p-3 rounded-xl border border-slate-700/50 backdrop-blur-sm">
                    <div className="flex items-center gap-3">
                      <div className={`w-2.5 h-2.5 rounded-full ${sys.dot}`}></div>
                      <div>
                        <p className="text-sm font-bold text-slate-200">{sys.name}</p>
                        <p className="text-[10px] font-black uppercase text-slate-500 mt-0.5">{sys.status}</p>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-blue-300 bg-slate-900 px-2 py-1 rounded border border-slate-800">{sys.ms}</span>
                  </div>
                ))}
              </div>
            </div>
            
            <button className="mt-6 w-full py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 relative z-10">
              View Complete Server Logs <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Shortcuts Matrix */}
          <div className="lg:col-span-3 grid grid-cols-2 gap-4">
            {[
              { label: 'Create Job', icon: Briefcase, color: 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 hover:border-indigo-200' },
              { label: 'Add User', icon: UserPlus, color: 'bg-blue-50 text-blue-700 hover:bg-blue-100 hover:border-blue-200' },
              { label: 'Run Report', icon: FileText, color: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:border-emerald-200' },
              { label: 'Settings', icon: Settings, color: 'theme-input text-slate-700 hover:bg-[var(--color-surface-alt)] hover:border-slate-300' },
            ].map((action, i) => (
              <button key={i} className={`flex flex-col items-center justify-center p-6 rounded-3xl border border-transparent shadow-sm transition-all group ${action.color}`}>
                <action.icon className="w-8 h-8 mb-3 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-black uppercase tracking-wider text-center">{action.label}</span>
              </button>
            ))}
            <div className="col-span-2 bg-linear-to-br from-slate-900 to-slate-800 text-white rounded-3xl p-6 shadow-lg flex flex-col justify-between relative overflow-hidden group cursor-pointer">
              <Globe className="w-24 h-24 absolute -bottom-6 -right-6 text-slate-700 opacity-30 group-hover:rotate-12 transition-transform duration-700" />
              <div className="relative z-10">
                <h4 className="font-black text-lg mb-1">Global Broadcast</h4>
                <p className="text-xs text-slate-400 font-semibold mb-4">Send a push notification to all 12.4k users.</p>
                <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center shadow-md">
                  <ChevronRight className="w-6 h-6" />
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}