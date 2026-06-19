import React, { useState, useMemo } from 'react';
import { notify } from '../../../utils/ui';
import { 
  Briefcase, Search, Filter, Plus, MoreVertical, Edit3, 
  Trash2, Eye, PauseCircle, PlayCircle, Users, Clock, 
  Building2, MapPin, DollarSign, CheckCircle2, ShieldAlert,
  ChevronDown, X, BarChart3, Settings2, Sparkles, Globe,
  Link as LinkIcon, FileText, ChevronRight, Zap, Copy, Download ,Layers ,Bot ,
  UserPlus, TrendingUp, AlertTriangle, LayoutGrid, List
} from 'lucide-react';

// ============================================================================
// 1. TYPES & EXTENDED MOCK DATA
// ============================================================================

interface JobFunnel {
  views: number;
  applied: number;
  interviewing: number;
  offered: number;
}

interface AdminJob {
  id: string;
  internalId: string;
  title: string;
  company: string;
  owner: string;
  location: string;
  type: 'Full-time' | 'Contract' | 'Part-time';
  workModel: 'Remote' | 'Hybrid' | 'On-site';
  status: 'Active' | 'Draft' | 'Paused' | 'Closed';
  isFeatured: boolean;
  funnel: JobFunnel;
  aiRejectionRate: number;
  postedAt: string;
  deadline: string;
  salary: string;
  sponsorship: boolean;
  aiScreening: boolean;
  applyMethod: 'INTERNAL' | 'EXTERNAL' | 'EMAIL';
  matchThreshold: number;
}

const MOCK_JOBS: AdminJob[] = [
  {
    id: 'job-101', internalId: 'REQ-2026-001', title: 'Senior Backend Engineer (Go)', company: 'GlobalKonnect', owner: 'Justus Onyiego',
    location: 'London, UK', type: 'Full-time', workModel: 'Hybrid', status: 'Active', isFeatured: true,
    funnel: { views: 4200, applied: 142, interviewing: 12, offered: 1 }, aiRejectionRate: 45,
    postedAt: '2026-06-01', deadline: '2026-07-15', salary: '£90k - £120k', sponsorship: true, aiScreening: true, applyMethod: 'INTERNAL', matchThreshold: 85
  },
  {
    id: 'job-102', internalId: 'REQ-2026-002', title: 'Frontend Architect (React)', company: 'FinTech Dynamics', owner: 'Sarah Jenkins',
    location: 'Berlin, DE', type: 'Full-time', workModel: 'Remote', status: 'Active', isFeatured: false,
    funnel: { views: 2100, applied: 89, interviewing: 8, offered: 0 }, aiRejectionRate: 62,
    postedAt: '2026-06-10', deadline: '2026-07-20', salary: '€80k - €110k', sponsorship: false, aiScreening: true, applyMethod: 'INTERNAL', matchThreshold: 90
  },
  {
    id: 'job-103', internalId: 'REQ-2026-003', title: 'Machine Learning Lead', company: 'Neural Systems', owner: 'David Kim',
    location: 'San Francisco, CA', type: 'Full-time', workModel: 'On-site', status: 'Paused', isFeatured: true,
    funnel: { views: 800, applied: 45, interviewing: 4, offered: 0 }, aiRejectionRate: 20,
    postedAt: '2026-05-15', deadline: '2026-06-30', salary: '$160k - $210k', sponsorship: true, aiScreening: false, applyMethod: 'EXTERNAL', matchThreshold: 80
  },
  {
    id: 'job-104', internalId: 'REQ-2026-004', title: 'DevOps Consultant', company: 'CloudOps Ltd', owner: 'Elena Rodriguez',
    location: 'Nairobi, KE', type: 'Contract', workModel: 'Remote', status: 'Draft', isFeatured: false,
    funnel: { views: 0, applied: 0, interviewing: 0, offered: 0 }, aiRejectionRate: 0,
    postedAt: '-', deadline: '-', salary: '$80/hr', sponsorship: false, aiScreening: true, applyMethod: 'EMAIL', matchThreshold: 75
  },
  {
    id: 'job-105', internalId: 'REQ-2026-005', title: 'Product Manager', company: 'Innovate Global', owner: 'Justus Onyiego',
    location: 'Toronto, CA', type: 'Full-time', workModel: 'Hybrid', status: 'Closed', isFeatured: false,
    funnel: { views: 8500, applied: 210, interviewing: 15, offered: 1 }, aiRejectionRate: 78,
    postedAt: '2026-04-01', deadline: '2026-05-31', salary: '$110k - $140k', sponsorship: true, aiScreening: true, applyMethod: 'INTERNAL', matchThreshold: 85
  }
];

// ============================================================================
// 2. MAIN ADMIN COMPONENT
// ============================================================================

export default function JobsManagement() {
  const [jobs, setJobs] = useState<AdminJob[]>(MOCK_JOBS);
  const [search, setSearch] = useState('');
  
  // Advanced Filter States
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [workModelFilter, setWorkModelFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  
  // Drawer & Modal States
  const [editingJob, setEditingJob] = useState<AdminJob | null>(null);
  const [drawerTab, setDrawerTab] = useState<'overview' | 'pipeline' | 'ai' | 'danger'>('overview');
  const [isCreating, setIsCreating] = useState(false);

  // --- Derived State & Metrics ---
  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      const matchesSearch = job.title.toLowerCase().includes(search.toLowerCase()) || 
                            job.company.toLowerCase().includes(search.toLowerCase()) ||
                            job.internalId.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'All' || job.status === statusFilter;
      const matchesModel = workModelFilter === 'All' || job.workModel === workModelFilter;
      const matchesType = typeFilter === 'All' || job.type === typeFilter;
      
      return matchesSearch && matchesStatus && matchesModel && matchesType;
    });
  }, [jobs, search, statusFilter, workModelFilter, typeFilter]);

  const metrics = useMemo(() => ({
    total: jobs.length,
    active: jobs.filter(j => j.status === 'Active').length,
    totalApplied: jobs.reduce((acc, j) => acc + j.funnel.applied, 0),
    avgAiRejection: Math.round(jobs.reduce((acc, j) => acc + j.aiRejectionRate, 0) / (jobs.filter(j => j.aiScreening).length || 1))
  }), [jobs]);

  // --- Handlers ---
  const toggleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) setSelectedIds(new Set(filteredJobs.map(j => j.id)));
    else setSelectedIds(new Set());
  };

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const handleBulkAction = (action: string) => {
    notify({ type: 'success', title: 'Bulk action', message: `Bulk ${action} executed for ${selectedIds.size} jobs.` });
    setSelectedIds(new Set());
  };

  // --- Render Helpers ---
  const renderStatusBadge = (status: AdminJob['status']) => {
    const styles = {
      Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Draft: 'bg-slate-100 text-slate-700 border-slate-200',
      Paused: 'bg-amber-50 text-amber-700 border-amber-200',
      Closed: 'bg-red-50 text-red-700 border-red-200'
    };
    return (
      <span className={`px-2 py-0.5 text-[10px] font-black uppercase tracking-wider rounded border ${styles[status]}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-[var(--body-bg)] font-sans">
      
      {/* --- HEADER & METRICS --- */}
      <div className="shrink-0 p-6 lg:px-8 border-b border-slate-200 bg-white z-10 relative">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Briefcase className="w-6 h-6 text-blue-600" /> Requisition Command
            </h1>
            <p className="text-sm font-bold text-slate-400 mt-1">Global oversight of job postings, ATS funnels, and AI auto-screening.</p>
          </div>
          <div className="flex gap-2">
            <button className="px-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 text-sm font-bold rounded-xl transition-all flex items-center gap-2">
              <Download className="w-4 h-4" /> Export CSV
            </button>
            <button 
              onClick={() => setIsCreating(true)}
              className="px-5 py-2.5 bg-slate-900 text-white text-sm font-bold rounded-xl shadow-md hover:bg-slate-800 transition-all flex items-center gap-2 active:scale-95"
            >
              <Plus className="w-4 h-4" /> Create Requisition
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Postings', val: metrics.total, icon: Layers, color: 'text-indigo-600 bg-indigo-50' },
            { label: 'Live Active', val: metrics.active, icon: Globe, color: 'text-emerald-600 bg-emerald-50' },
            { label: 'Total Candidates', val: metrics.totalApplied.toLocaleString(), icon: Users, color: 'text-blue-600 bg-blue-50' },
            { label: 'Avg AI Rejection Rate', val: `${metrics.avgAiRejection}%`, icon: Bot, color: 'text-purple-600 bg-purple-50' },
          ].map((m, i) => (
            <div key={i} className="p-4 rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col justify-between hover:border-blue-300 transition-all group">
              <div className={`p-2.5 rounded-xl w-max mb-3 ${m.color} group-hover:scale-110 transition-transform`}><m.icon className="w-4 h-4" /></div>
              <div>
                <p className="text-2xl font-black text-slate-900 tracking-tight">{m.val}</p>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mt-0.5">{m.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* --- SPLIT PANE WORKSPACE --- */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT SIDEBAR: ADVANCED FILTERS */}
        <div className="w-64 bg-white border-r border-slate-200 p-5 overflow-y-auto hidden md:block shrink-0 relative z-10 shadow-[2px_0_10px_rgba(0,0,0,0.02)]">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5"><Filter className="w-3.5 h-3.5" /> Workspace Filters</h3>
          
          <div className="space-y-6">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text" placeholder="Search req ID, title..."
                value={search} onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-500 transition-all"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-900 mb-2 block">Status</label>
              <div className="space-y-1">
                {['All', 'Active', 'Draft', 'Paused', 'Closed'].map(stat => (
                  <button key={stat} onClick={() => setStatusFilter(stat)} className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${statusFilter === stat ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50'}`}>
                    {stat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-900 mb-2 block">Work Model</label>
              <div className="space-y-1">
                {['All', 'Remote', 'Hybrid', 'On-site'].map(mod => (
                  <button key={mod} onClick={() => setWorkModelFilter(mod)} className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${workModelFilter === mod ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50'}`}>
                    {mod}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-900 mb-2 block">Employment Type</label>
              <div className="space-y-1">
                {['All', 'Full-time', 'Contract', 'Part-time'].map(type => (
                  <button key={type} onClick={() => setTypeFilter(type)} className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${typeFilter === type ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50'}`}>
                    {type}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANE: DATA GRID */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 lg:p-8 bg-[var(--body-bg)]">
          
          <div className="space-y-4">
            
            {/* Bulk Actions Ribbon */}
            {selectedIds.size > 0 && (
              <div className="bg-blue-600 text-white px-4 py-2.5 rounded-2xl flex items-center justify-between animate-in slide-in-from-top-2 shadow-lg">
                <span className="text-sm font-bold flex items-center gap-2"><CheckCircle2 className="w-5 h-5" /> {selectedIds.size} requisitions selected</span>
                <div className="flex gap-2">
                  <button onClick={() => handleBulkAction('Pause')} className="px-3 py-1.5 bg-blue-500 hover:bg-blue-400 rounded-lg text-xs font-bold transition-colors">Pause</button>
                  <button onClick={() => handleBulkAction('Delete')} className="px-3 py-1.5 bg-white text-red-600 rounded-lg text-xs font-bold shadow-sm transition-colors">Delete</button>
                </div>
              </div>
            )}

            {/* Rich Data Table */}
            <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden min-w-[1000px]">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-4 w-12 text-center">
                      <input type="checkbox" checked={selectedIds.size === filteredJobs.length && filteredJobs.length > 0} onChange={toggleSelectAll} className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer" />
                    </th>
                    <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Requisition Details</th>
                    <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Location & Type</th>
                    <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Pipeline Funnel</th>
                    <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Config / Route</th>
                    <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredJobs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-16 text-center text-slate-400 font-bold text-sm">No requisitions match your criteria.</td>
                    </tr>
                  ) : filteredJobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-4 py-4 text-center">
                        <input type="checkbox" checked={selectedIds.has(job.id)} onChange={() => toggleSelect(job.id)} className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer" />
                      </td>
                      
                      {/* Identity */}
                      <td className="px-4 py-4 cursor-pointer" onClick={() => setEditingJob(job)}>
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-xl border shrink-0 ${job.isFeatured ? 'bg-amber-50 border-amber-200 text-amber-500' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                            <Zap className={`w-4 h-4 ${job.isFeatured ? 'fill-current' : ''}`} />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{job.internalId}</span>
                              {renderStatusBadge(job.status)}
                            </div>
                            <h4 className="text-sm font-black text-slate-900 leading-tight group-hover:text-blue-600 transition-colors">{job.title}</h4>
                            <p className="text-xs font-semibold text-slate-500 mt-1 flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" /> {job.company}</p>
                          </div>
                        </div>
                      </td>

                      {/* Location & Type */}
                      <td className="px-4 py-4 cursor-pointer" onClick={() => setEditingJob(job)}>
                        <div className="flex flex-col gap-1.5">
                          <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-slate-400" /> {job.location}</span>
                          <div className="flex gap-1.5">
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded border border-slate-200">{job.workModel}</span>
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded border border-slate-200">{job.type}</span>
                          </div>
                        </div>
                      </td>

                      {/* Pipeline Funnel */}
                      <td className="px-4 py-4 cursor-pointer" onClick={() => setEditingJob(job)}>
                        <div className="w-full max-w-[180px]">
                          <div className="flex justify-between text-[10px] font-black uppercase tracking-wider mb-1.5">
                            <span className="text-slate-400">{job.funnel.views} Views</span>
                            <span className="text-blue-600">{job.funnel.applied} Apps</span>
                          </div>
                          <div className="flex h-1.5 w-full bg-slate-100 rounded-full overflow-hidden gap-0.5">
                            <div className="h-full bg-blue-500" style={{ width: `${Math.min((job.funnel.applied / (job.funnel.views || 1)) * 100, 100)}%` }}></div>
                            <div className="h-full bg-amber-500" style={{ width: `${Math.min((job.funnel.interviewing / (job.funnel.applied || 1)) * 100, 100)}%` }}></div>
                            <div className="h-full bg-emerald-500" style={{ width: `${Math.min((job.funnel.offered / (job.funnel.applied || 1)) * 100, 100)}%` }}></div>
                          </div>
                          <div className="flex justify-between text-[10px] font-bold text-slate-500 mt-1.5">
                            <span>{job.funnel.interviewing} Interviews</span>
                            <span className="text-emerald-600">{job.funnel.offered} Offers</span>
                          </div>
                        </div>
                      </td>

                      {/* Config */}
                      <td className="px-4 py-4 cursor-pointer" onClick={() => setEditingJob(job)}>
                        <div className="flex flex-col gap-1.5">
                          <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${job.aiScreening ? 'text-indigo-600' : 'text-slate-400'}`}>
                            <Bot className="w-3.5 h-3.5" /> AI Screening {job.aiScreening ? 'ON' : 'OFF'}
                          </span>
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                            {job.applyMethod === 'EXTERNAL' ? <LinkIcon className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />} Route: {job.applyMethod}
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Clone Requisition"><Copy className="w-4 h-4" /></button>
                          <button onClick={() => setEditingJob(job)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Edit/View"><Edit3 className="w-4 h-4" /></button>
                          <button className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================================
          3. SLIDE-OUT DRAWER (TABBED ENTERPRISE EDITOR)
          ============================================================================ */}
      
      {editingJob && (
        <>
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 transition-opacity" onClick={() => setEditingJob(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-2xl bg-white shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            
            {/* Drawer Header */}
            <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-start shrink-0 relative overflow-hidden">
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-1">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{editingJob.internalId}</span>
                  {renderStatusBadge(editingJob.status)}
                  {editingJob.isFeatured && <span className="bg-amber-100 text-amber-700 text-[10px] font-black uppercase px-2 py-0.5 rounded flex items-center gap-1"><Zap className="w-3 h-3 fill-current" /> Featured</span>}
                </div>
                <h2 className="text-2xl font-black text-slate-900 leading-tight mb-2">{editingJob.title}</h2>
                <div className="flex gap-4">
                  <p className="text-xs font-bold text-slate-500 flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" /> {editingJob.company}</p>
                  <p className="text-xs font-bold text-slate-500 flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> Owner: {editingJob.owner}</p>
                </div>
              </div>
              <button onClick={() => setEditingJob(null)} className="p-2 text-slate-400 hover:bg-white hover:text-slate-900 rounded-full transition-all relative z-10 shadow-sm border border-transparent hover:border-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Tabs */}
            <div className="flex border-b border-slate-200 px-6 shrink-0">
              {[
                { id: 'overview', label: 'Overview' },
                { id: 'pipeline', label: 'ATS Funnel' },
                { id: 'ai', label: 'AI Engine' },
                { id: 'danger', label: 'Danger Zone' }
              ].map(tab => (
                <button 
                  key={tab.id} onClick={() => setDrawerTab(tab.id as any)}
                  className={`py-3 px-4 text-xs font-black uppercase tracking-wider transition-all border-b-2 ${drawerTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-700'}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Drawer Content Workspace */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-[var(--body-bg)]">
              
              {/* TAB: OVERVIEW */}
              {drawerTab === 'overview' && (
                <div className="space-y-6">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Work Model</label>
                      <select defaultValue={editingJob.workModel} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:bg-white focus:border-blue-500 cursor-pointer">
                        <option>Remote</option><option>Hybrid</option><option>On-site</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Employment Type</label>
                      <select defaultValue={editingJob.type} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:bg-white focus:border-blue-500 cursor-pointer">
                        <option>Full-time</option><option>Contract</option><option>Part-time</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Target Salary</label>
                      <input type="text" defaultValue={editingJob.salary} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:bg-white focus:border-blue-500" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Visa Sponsorship</label>
                      <select defaultValue={editingJob.sponsorship ? 'Yes' : 'No'} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:bg-white focus:border-blue-500 cursor-pointer">
                        <option>Yes</option><option>No</option>
                      </select>
                    </div>
                  </div>

                  <div className="bg-indigo-50 border border-indigo-100 p-5 rounded-2xl flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-black text-indigo-900 flex items-center gap-1.5"><UserPlus className="w-4 h-4" /> Transfer Ownership</h4>
                      <p className="text-xs font-medium text-indigo-700 mt-1">Reassign this requisition to another recruiter account.</p>
                    </div>
                    <button className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl shadow-sm hover:bg-indigo-700 transition-colors">Select User</button>
                  </div>
                </div>
              )}

              {/* TAB: PIPELINE */}
              {drawerTab === 'pipeline' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm text-center">
                      <p className="text-2xl font-black text-slate-900">{editingJob.funnel.views.toLocaleString()}</p>
                      <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Views</p>
                    </div>
                    <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 text-center">
                      <p className="text-2xl font-black text-blue-700">{editingJob.funnel.applied.toLocaleString()}</p>
                      <p className="text-[10px] font-black uppercase text-blue-500 tracking-wider">Applied</p>
                    </div>
                    <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 text-center">
                      <p className="text-2xl font-black text-amber-700">{editingJob.funnel.interviewing}</p>
                      <p className="text-[10px] font-black uppercase text-amber-500 tracking-wider">Interviews</p>
                    </div>
                    <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100 text-center">
                      <p className="text-2xl font-black text-emerald-700">{editingJob.funnel.offered}</p>
                      <p className="text-[10px] font-black uppercase text-emerald-500 tracking-wider">Offers</p>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider mb-6">Conversion Rates</h3>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between text-xs font-bold mb-1"><span className="text-slate-500">View to Application</span><span className="text-slate-900">{Math.round((editingJob.funnel.applied / editingJob.funnel.views) * 100) || 0}%</span></div>
                        <div className="h-2 w-full bg-slate-100 rounded-full"><div className="h-full bg-blue-500 rounded-full" style={{width: `${Math.round((editingJob.funnel.applied / editingJob.funnel.views) * 100) || 0}%`}}></div></div>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs font-bold mb-1"><span className="text-slate-500">Application to Interview</span><span className="text-slate-900">{Math.round((editingJob.funnel.interviewing / editingJob.funnel.applied) * 100) || 0}%</span></div>
                        <div className="h-2 w-full bg-slate-100 rounded-full"><div className="h-full bg-amber-500 rounded-full" style={{width: `${Math.round((editingJob.funnel.interviewing / editingJob.funnel.applied) * 100) || 0}%`}}></div></div>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs font-bold mb-1"><span className="text-slate-500">Interview to Offer</span><span className="text-slate-900">{Math.round((editingJob.funnel.offered / editingJob.funnel.interviewing) * 100) || 0}%</span></div>
                        <div className="h-2 w-full bg-slate-100 rounded-full"><div className="h-full bg-emerald-500 rounded-full" style={{width: `${Math.round((editingJob.funnel.offered / editingJob.funnel.interviewing) * 100) || 0}%`}}></div></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: AI CONFIG */}
              {drawerTab === 'ai' && (
                <div className="space-y-6">
                  <div className="bg-indigo-50 border border-indigo-100 rounded-3xl p-6 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10"><Sparkles className="w-32 h-32 text-indigo-600" /></div>
                    <div className="relative z-10">
                      <h3 className="text-sm font-black text-indigo-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <Settings2 className="w-4 h-4" /> AI Evaluation Engine
                      </h3>
                      
                      <div className="space-y-4">
                        <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-indigo-50 shadow-sm">
                          <div>
                            <p className="text-sm font-bold text-slate-900">AI Screening Module</p>
                            <p className="text-[10px] font-semibold text-slate-500 mt-0.5">Globally toggle automated parsing for this role.</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" defaultChecked={editingJob.aiScreening} className="sr-only peer" />
                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                          </label>
                        </div>

                        <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-indigo-50 shadow-sm">
                          <div>
                            <p className="text-sm font-bold text-slate-900">Hard-Reject Threshold</p>
                            <p className="text-[10px] font-semibold text-slate-500 mt-0.5">Candidates below this score skip the manual inbox.</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <input type="number" defaultValue={editingJob.matchThreshold} className="w-16 p-2 text-center bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:border-indigo-500" />
                            <span className="text-xs font-bold text-slate-400">%</span>
                          </div>
                        </div>

                        <div className="bg-white p-4 rounded-xl border border-indigo-50 shadow-sm mt-4">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-xs font-bold text-slate-600">Current AI Rejection Rate</span>
                            <span className="text-xs font-black text-indigo-600">{editingJob.aiRejectionRate}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${editingJob.aiRejectionRate}%` }}></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: DANGER ZONE */}
              {drawerTab === 'danger' && (
                <div className="bg-red-50 border border-red-200 rounded-3xl p-6">
                  <h4 className="text-sm font-black text-red-900 flex items-center gap-2 mb-4"><AlertTriangle className="w-5 h-5" /> Administrative Overrides</h4>
                  
                  <div className="space-y-4">
                    <div className="bg-white p-4 rounded-2xl border border-red-100 shadow-sm flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-slate-900">Pause Requisition</p>
                        <p className="text-[10px] font-semibold text-slate-500 mt-0.5">Temporarily hides job from search but keeps pipeline active.</p>
                      </div>
                      <button className="px-4 py-2 bg-amber-50 text-amber-700 text-xs font-bold rounded-lg border border-amber-200 hover:bg-amber-100 transition-colors">Pause Job</button>
                    </div>

                    <div className="bg-white p-4 rounded-2xl border border-red-100 shadow-sm flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-slate-900">Close Requisition</p>
                        <p className="text-[10px] font-semibold text-slate-500 mt-0.5">Marks role as filled. Auto-rejects remaining candidates.</p>
                      </div>
                      <button className="px-4 py-2 bg-red-600 text-white text-xs font-bold rounded-lg shadow-sm hover:bg-red-700 transition-colors">Close Job</button>
                    </div>
                    
                    <div className="bg-white p-4 rounded-2xl border border-red-100 shadow-sm flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-slate-900">Delete Permanently</p>
                        <p className="text-[10px] font-semibold text-slate-500 mt-0.5">Destroys all associated data. Action cannot be undone.</p>
                      </div>
                      <button className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg shadow-sm hover:bg-slate-800 transition-colors flex items-center gap-1.5"><Trash2 className="w-3.5 h-3.5" /> Delete</button>
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Drawer Footer */}
            <div className="p-6 border-t border-slate-100 bg-white shrink-0 flex gap-3">
              <button onClick={() => setEditingJob(null)} className="px-6 py-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-bold rounded-xl transition-all shadow-sm">
                Cancel
              </button>
              <button className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-black tracking-wide rounded-xl shadow-[0_4px_14px_0_rgb(37,99,235,0.39)] transition-all active:scale-95">
                Save System Changes
              </button>
            </div>
          </div>
        </>
      )}

      {/* ============================================================================
          4. CREATE JOB MODAL (Simplified Overlay)
          ============================================================================ */}
      
      {isCreating && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={() => setIsCreating(false)}></div>
          <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-3xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white">
              <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-600" /> Create Administrative Requisition
              </h2>
              <button onClick={() => setIsCreating(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-colors"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50 custom-scrollbar">
              <div className="space-y-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider mb-2 border-b border-slate-100 pb-2">Basic Information</h3>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Job Title</label>
                  <input type="text" placeholder="e.g. Senior Frontend Engineer" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 outline-none text-sm font-semibold" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Company/Division</label>
                    <input type="text" placeholder="GlobalKonnect" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 outline-none text-sm font-semibold" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Location</label>
                    <input type="text" placeholder="e.g. Remote, UK" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 outline-none text-sm font-semibold" />
                  </div>
                </div>
              </div>

              <div className="space-y-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider mb-2 border-b border-slate-100 pb-2">AI & Job Description</h3>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5 text-indigo-500" /> AI Auto-Generate</label>
                  <div className="flex gap-2">
                    <input type="text" placeholder="Paste bullet points or raw notes here..." className="flex-1 p-3 bg-slate-50 border border-indigo-100 rounded-xl focus:bg-white focus:border-indigo-500 outline-none text-sm font-semibold text-slate-700" />
                    <button className="px-4 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 transition-colors shadow-sm whitespace-nowrap">Draft with AI</button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Description (Markdown supported)</label>
                  <textarea rows={6} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 outline-none text-sm font-medium custom-scrollbar resize-none"></textarea>
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 bg-white flex justify-end gap-3 shrink-0">
              <button onClick={() => setIsCreating(false)} className="px-6 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">Cancel</button>
              <button className="px-8 py-2.5 bg-blue-600 text-white text-sm font-black rounded-xl shadow-md hover:bg-blue-700 transition-all flex items-center gap-2">Publish Requisition <ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}