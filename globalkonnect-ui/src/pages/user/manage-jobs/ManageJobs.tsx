import React, { useState, useMemo, useEffect } from 'react';
import { 
  Briefcase, Search, Filter, Plus, MoreVertical, Edit3, 
  Trash2, Eye, Users, Clock, MapPin, DollarSign, CheckCircle2, 
  ChevronDown, X, BarChart3, Settings2, Sparkles, Globe,
  FileText, ChevronRight, Zap, Copy, TrendingUp, AlertTriangle, 
  Layers, Target, Flame, PlayCircle, PauseCircle, Building2, UserPlus, Link as LinkIcon, Download, Bot, ShieldAlert
} from 'lucide-react';
import { recruiterJobsService } from '../../../api/recruiter.service';
import { confirmDialog, notify } from '../../../utils/ui';

// ============================================================================
// 1. TYPES
// ============================================================================

interface JobFunnel {
  views: number;
  applied: number;
  screening: number;
  interviewing: number;
  offered: number;
}

export interface AdminJob {
  id: string;
  internalId: string;
  title: string;
  department: string;
  hiringManager: string;
  location: string;
  type: 'Full-time' | 'Contract' | 'Part-time';
  workModel: 'Remote' | 'Hybrid' | 'On-site';
  status: 'Active' | 'Draft' | 'Paused' | 'Closed';
  urgency: 'Normal' | 'High' | 'Critical';
  isPromoted: boolean;
  funnel: JobFunnel;
  aiFitScore: number;
  postedAt: string;
  closingDate: string;
  budget: string;
  tags: string[];
}

// ============================================================================
// 2. MAIN COMPONENT
// ============================================================================

export default function JobsManagement() {
  // --- Core States ---
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // --- Filter & Selection States ---
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [deptFilter, setDeptFilter] = useState<string>('All');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  
  // --- Drawer States (Edit/View Job) ---
  const [focusedJob, setFocusedJob] = useState<AdminJob | null>(null);
  const [drawerTab, setDrawerTab] = useState<'pipeline' | 'details' | 'ai'>('pipeline');
  const [isUpdating, setIsUpdating] = useState(false);
  
  // --- Tag Management States ---
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');

  // --- Create Modal States ---
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newJobForm, setNewJobForm] = useState({
    title: '',
    department: 'Engineering',
    location: '',
    type: 'Full-time',
    workModel: 'Remote',
    budget: '',
    urgency: 'Normal'
  });

  // --- Data Fetching ---
  const fetchJobs = async () => {
    try {
      setIsLoading(true);
      const data = await recruiterJobsService.getCompanyJobs();
      
      const mappedJobs: AdminJob[] = data.map((job: any) => ({
        ...job,
        internalId: job.internalId || `REQ-${job.id.substring(0, 6).toUpperCase()}`,
        department: job.department || 'General',
        hiringManager: job.hiringManager || 'HR Team',
        urgency: job.urgency || 'Normal',
        isPromoted: job.isPromoted || false,
        aiFitScore: job.aiFitScore || 65,
        closingDate: job.closingDate || 'Open',
        budget: job.salary || 'Not specified',
        tags: job.tags || [],
        funnel: {
          views: job.metrics?.total ? job.metrics.total * 3 : 0, 
          applied: job.metrics?.total || 0,
          screening: job.metrics?.screening || 0,
          interviewing: job.metrics?.interview || 0,
          offered: job.metrics?.offer || 0,
        }
      }));
      setJobs(mappedJobs);
    } catch (error) {
      console.error("Failed to load jobs:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  // --- Derived State & Metrics ---
  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      const matchesSearch = job.title.toLowerCase().includes(search.toLowerCase()) || 
                            job.internalId.toLowerCase().includes(search.toLowerCase()) ||
                            job.tags.some(t => t.toLowerCase().includes(search.toLowerCase()));
      const matchesStatus = statusFilter === 'All' || job.status === statusFilter;
      const matchesDept = deptFilter === 'All' || job.department === deptFilter;
      return matchesSearch && matchesStatus && matchesDept;
    });
  }, [jobs, search, statusFilter, deptFilter]);

  const metrics = useMemo(() => {
    const active = jobs.filter(j => j.status === 'Active');
    return {
      activeCount: active.length,
      totalCandidates: active.reduce((acc, j) => acc + j.funnel.applied, 0),
      avgInterviews: Math.round(active.reduce((acc, j) => acc + j.funnel.interviewing, 0) / (active.length || 1)),
      criticalRoles: active.filter(j => j.urgency === 'Critical').length
    };
  }, [jobs]);

  // --- Handlers ---
  const toggleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) setSelectedIds(new Set(filteredJobs.map(j => j.id)));
    else setSelectedIds(new Set());
  };

  const toggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  // --- API Actions ---
  const handleBulkPause = async () => {
    try {
      await recruiterJobsService.bulkUpdateStatus(Array.from(selectedIds), 'Paused');
      setSelectedIds(new Set());
      fetchJobs();
    } catch (error) {
      console.error("Failed to pause jobs:", error);
    }
  };

  const handleBulkDelete = async () => {
    confirmDialog({
      title: 'Delete selected jobs',
      message: `Are you sure you want to delete ${selectedIds.size} selected job(s)? This cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      onConfirm: async () => {
        try {
          await recruiterJobsService.bulkDeleteJobs(Array.from(selectedIds));
          setSelectedIds(new Set());
          fetchJobs();
          notify({
            type: 'success',
            title: 'Jobs deleted',
            message: `${selectedIds.size} jobs were deleted successfully.`,
          });
        } catch (error) {
          console.error('Failed to delete jobs:', error);
          notify({
            type: 'error',
            title: 'Delete failed',
            message: 'Unable to delete selected jobs. Please try again.',
          });
        }
      },
      onCancel: () => {},
    });
    try {
      await recruiterJobsService.bulkDeleteJobs(Array.from(selectedIds));
      setSelectedIds(new Set());
      fetchJobs();
    } catch (error) {
      console.error("Failed to delete jobs:", error);
    }
  };

  const handleDuplicate = async (jobId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await recruiterJobsService.duplicateJob(jobId);
      fetchJobs();
    } catch (error) {
      console.error("Failed to duplicate job:", error);
    }
  };

  const handleSaveDrawer = async () => {
    if (!focusedJob) return;
    setIsUpdating(true);
    try {
      await recruiterJobsService.updateJob(focusedJob.id, {
        location: focusedJob.location,
        budget: focusedJob.budget,
        type: focusedJob.type,
        workModel: focusedJob.workModel,
        tags: focusedJob.tags,
        aiThreshold: focusedJob.aiFitScore
      });
      fetchJobs();
      setFocusedJob(null);
    } catch (error) {
      console.error("Failed to update job:", error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      // Simulate API payload formatting
      await recruiterJobsService.createJob({
        ...newJobForm,
        status: 'Active',
        tags: [],
      });
      setIsCreateModalOpen(false);
      setNewJobForm({
        title: '', department: 'Engineering', location: '', type: 'Full-time', workModel: 'Remote', budget: '', urgency: 'Normal'
      });
      fetchJobs();
    } catch (error) {
      console.error("Failed to create job:", error);
    } finally {
      setIsCreating(false);
    }
  };

  // --- Tag Management ---
  const handleAddTag = () => {
    if (!focusedJob || !newTagInput.trim()) return;
    if (!focusedJob.tags.includes(newTagInput.trim())) {
      setFocusedJob({ ...focusedJob, tags: [...focusedJob.tags, newTagInput.trim()] });
    }
    setNewTagInput('');
    setIsAddingTag(false);
  };

  const handleRemoveTag = (idxToRemove: number) => {
    if (!focusedJob) return;
    setFocusedJob({ ...focusedJob, tags: focusedJob.tags.filter((_, i) => i !== idxToRemove) });
  };

  // --- Render Helpers ---
  const renderStatusBadge = (status: AdminJob['status']) => {
    const styles = {
      Active: 'bg-emerald-100 text-emerald-700 border-emerald-200',
      Draft: 'bg-slate-100 text-slate-600 border-slate-200',
      Paused: 'bg-amber-100 text-amber-700 border-amber-200',
      Closed: 'bg-rose-100 text-rose-700 border-rose-200'
    };
    return <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded-md border shadow-sm ${styles[status]}`}>{status}</span>;
  };

  const renderUrgencyIcon = (urgency: AdminJob['urgency']) => {
    if (urgency === 'Critical') return <Flame className="w-4 h-4 text-rose-500 animate-pulse" />;
    if (urgency === 'High') return <AlertTriangle className="w-4 h-4 text-amber-500" />;
    return null;
  };

  if (isLoading) {
    return (
      <div className="flex-1 h-[calc(100vh-4rem)] flex items-center justify-center bg-[rgba(var(--accent-success-rgb),0.3)]">
        <div className="flex flex-col items-center gap-4 animate-pulse">
          <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-black text-slate-500 tracking-widest uppercase">Loading Requisitions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-[rgba(var(--accent-success-rgb),0.3)] font-sans relative">
      
      {/* --- HEADER & SOFT METRICS RIBBON --- */}
      <div className="shrink-0 bg-white border-b border-slate-200 z-10 relative">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-50/50 to-indigo-50/50 pointer-events-none"></div>
        <div className="relative p-6 lg:px-10">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-600/20"><Briefcase className="w-6 h-6" /></div>
                Recruitment Hub
              </h1>
              <p className="text-sm font-bold text-slate-500 mt-2 ml-1">Orchestrate active requisitions and candidate pipelines.</p>
            </div>
            <button 
              onClick={() => setIsCreateModalOpen(true)}
              className="px-6 py-3 bg-slate-900 text-white text-sm font-black tracking-wide rounded-2xl shadow-xl shadow-slate-900/20 hover:bg-slate-800 transition-all flex items-center gap-2 hover:-translate-y-0.5 active:translate-y-0"
            >
              <Plus className="w-5 h-5" /> Publish New Role
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 lg:gap-6">
            {[
              { label: 'Active Postings', val: metrics.activeCount, icon: Globe, color: 'from-emerald-400 to-teal-500' },
              { label: 'Candidates in Pipeline', val: metrics.totalCandidates.toLocaleString(), icon: Users, color: 'from-blue-400 to-indigo-500' },
              { label: 'Avg Active Interviews', val: metrics.avgInterviews, icon: Target, color: 'from-purple-400 to-fuchsia-500' },
              { label: 'Critical Fills Needed', val: metrics.criticalRoles, icon: Flame, color: 'from-rose-400 to-orange-500' },
            ].map((m, i) => (
              <div key={i} className="bg-white p-5 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-md transition-all flex items-center gap-4 group">
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${m.color} flex items-center justify-center text-white shadow-inner group-hover:scale-110 transition-transform`}>
                  <m.icon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-2xl font-black text-slate-900 tracking-tight leading-none">{m.val}</p>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mt-1">{m.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* --- CUTE TOOLBAR --- */}
      <div className="shrink-0 p-4 lg:px-10 flex flex-col sm:flex-row justify-between items-center gap-4 z-10 bg-white/50 backdrop-blur-md border-b border-slate-200/60">
        <div className="flex flex-1 w-full gap-3 items-center">
          <div className="relative w-full max-w-md group">
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-blue-600 transition-colors" />
            <input 
              type="text" placeholder="Search roles, tags, or REQ IDs..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white border-2 border-slate-200 rounded-2xl text-sm font-bold text-slate-700 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 shadow-sm transition-all placeholder:font-medium"
            />
          </div>
          
          <div className="relative hidden md:block">
            <Filter className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <select 
              value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
              className="pl-10 pr-10 py-3 bg-white border-2 border-slate-200 rounded-2xl text-sm font-bold text-slate-700 outline-none cursor-pointer appearance-none hover:border-slate-300 transition-colors shadow-sm"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Draft">Draft</option>
              <option value="Paused">Paused</option>
              <option value="Closed">Closed</option>
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-2xl shadow-xl animate-in slide-in-from-bottom-2">
            <span className="text-xs font-black mr-2">{selectedIds.size} Selected</span>
            <button onClick={handleBulkPause} className="p-2 hover:bg-slate-700 rounded-xl transition-colors tooltip-trigger" title="Pause Postings"><PauseCircle className="w-4 h-4" /></button>
            <button onClick={handleBulkDelete} className="p-2 hover:bg-rose-600 rounded-xl transition-colors text-rose-400 hover:text-white tooltip-trigger" title="Delete Postings"><Trash2 className="w-4 h-4" /></button>
          </div>
        )}
      </div>

      {/* --- RICH DATA GRID --- */}
      <div className="flex-1 overflow-auto custom-scrollbar p-6 lg:p-10">
        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 overflow-hidden">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead className="bg-slate-50/80 border-b border-slate-100">
              <tr>
                <th className="px-6 py-5 w-12 text-center">
                  <input type="checkbox" checked={selectedIds.size === filteredJobs.length && filteredJobs.length > 0} onChange={toggleSelectAll} className="w-5 h-5 rounded-md border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer" />
                </th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-wider">Role & Details</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-wider">Logistics</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-wider">Funnel Activity</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/80">
              {filteredJobs.length === 0 ? (
                <tr><td colSpan={5} className="py-20 text-center text-slate-400 font-bold">No jobs found matching your filters.</td></tr>
              ) : filteredJobs.map((job) => (
                <tr key={job.id} onClick={() => setFocusedJob(job)} className="hover:bg-blue-50/30 transition-colors cursor-pointer group">
                  
                  <td className="px-6 py-5 text-center" onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" checked={selectedIds.has(job.id)} onChange={(e) => toggleSelect(job.id, e as any)} className="w-5 h-5 rounded-md border-slate-300 text-blue-600 cursor-pointer" />
                  </td>
                  
                  {/* Role & Tags */}
                  <td className="px-6 py-5">
                    <div className="flex items-start gap-4">
                      <div className="flex flex-col gap-2 mt-1">
                        {renderStatusBadge(job.status)}
                        {job.isPromoted && <span className="bg-gradient-to-r from-amber-200 to-yellow-400 text-amber-900 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded shadow-sm flex items-center justify-center gap-1"><Zap className="w-3 h-3 fill-current" /> Promoted</span>}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-base font-black text-slate-900 group-hover:text-blue-600 transition-colors">{job.title}</h3>
                          {renderUrgencyIcon(job.urgency)}
                        </div>
                        <div className="flex items-center gap-3 text-xs font-bold text-slate-500 mb-2.5">
                          <span className="text-slate-400 font-mono">{job.internalId}</span>
                          <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                          <span className="flex items-center gap-1"><Building2 className="w-3.5 h-3.5" /> {job.department}</span>
                        </div>
                        <div className="flex gap-1.5 flex-wrap">
                          {job.tags.slice(0, 3).map(t => <span key={t} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-bold border border-slate-200">{t}</span>)}
                          {job.tags.length > 3 && <span className="px-2 py-0.5 bg-slate-50 text-slate-400 rounded text-[10px] font-bold">+{job.tags.length - 3}</span>}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Logistics */}
                  <td className="px-6 py-5">
                    <div className="space-y-2">
                      <span className="flex items-center gap-2 text-sm font-bold text-slate-700">
                        <MapPin className="w-4 h-4 text-slate-400" /> {job.location}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase tracking-wider rounded-md border border-indigo-100">{job.workModel}</span>
                        <span className="px-2 py-1 bg-slate-100 text-slate-600 text-[10px] font-black uppercase tracking-wider rounded-md border border-slate-200">{job.type}</span>
                      </div>
                      <span className="flex items-center gap-2 text-xs font-bold text-emerald-600 mt-1">
                        <DollarSign className="w-3.5 h-3.5" /> {job.budget}
                      </span>
                    </div>
                  </td>

                  {/* Funnel Activity (Visual Mini-Chart) */}
                  <td className="px-6 py-5">
                    <div className="w-full max-w-[200px]">
                      <div className="flex justify-between items-end mb-2">
                        <span className="text-2xl font-black text-slate-900 leading-none">{job.funnel.applied}</span>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Total Apps</span>
                      </div>
                      
                      {/* Segmented Progress Bar */}
                      <div className="flex h-2 w-full bg-slate-100 rounded-full overflow-hidden gap-0.5 mb-2">
                        <div className="h-full bg-blue-400" style={{ width: `${Math.min((job.funnel.screening / (job.funnel.applied || 1)) * 100, 100)}%` }} title="Screening"></div>
                        <div className="h-full bg-amber-400" style={{ width: `${Math.min((job.funnel.interviewing / (job.funnel.applied || 1)) * 100, 100)}%` }} title="Interviewing"></div>
                        <div className="h-full bg-emerald-500" style={{ width: `${Math.min((job.funnel.offered / (job.funnel.applied || 1)) * 100, 100)}%` }} title="Offered"></div>
                      </div>
                      
                      <div className="flex justify-between text-[10px] font-bold">
                        <span className="text-blue-600">{job.funnel.screening} Screen</span>
                        <span className="text-amber-600">{job.funnel.interviewing} Intv</span>
                        <span className="text-emerald-600">{job.funnel.offered} Offer</span>
                      </div>
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-6 py-5 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={(e) => { e.stopPropagation(); setFocusedJob(job); setDrawerTab('details'); }} className="p-2.5 bg-white border border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-300 rounded-xl shadow-sm transition-all" title="View Details"><Eye className="w-4 h-4" /></button>
                      <button onClick={(e) => handleDuplicate(job.id, e)} className="p-2.5 bg-white border border-slate-200 text-slate-400 hover:text-indigo-600 hover:border-indigo-300 rounded-xl shadow-sm transition-all" title="Duplicate"><Copy className="w-4 h-4" /></button>
                      <button onClick={(e) => { e.stopPropagation(); setSelectedIds(new Set([job.id])); handleBulkDelete(); }} className="p-2.5 bg-white border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-300 rounded-xl shadow-sm transition-all" title="Delete"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ============================================================================
          CREATE NEW ROLE MODAL
          ============================================================================ */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-600" /> Publish New Role
              </h2>
              <button onClick={() => setIsCreateModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-200/50 hover:text-slate-700 rounded-full transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleCreateJob} className="p-6 space-y-5">
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">Job Title</label>
                <input 
                  type="text" required placeholder="e.g. Senior Frontend Engineer"
                  value={newJobForm.title} onChange={e => setNewJobForm({...newJobForm, title: e.target.value})}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 focus:bg-white transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">Department</label>
                  <input 
                    type="text" required placeholder="e.g. Engineering"
                    value={newJobForm.department} onChange={e => setNewJobForm({...newJobForm, department: e.target.value})}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 focus:bg-white transition-colors"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">Location</label>
                  <input 
                    type="text" required placeholder="e.g. Nairobi, Kenya"
                    value={newJobForm.location} onChange={e => setNewJobForm({...newJobForm, location: e.target.value})}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">Job Type</label>
                  <select 
                    value={newJobForm.type} onChange={e => setNewJobForm({...newJobForm, type: e.target.value as any})}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Contract">Contract</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">Work Model</label>
                  <select 
                    value={newJobForm.workModel} onChange={e => setNewJobForm({...newJobForm, workModel: e.target.value as any})}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="Remote">Remote</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="On-site">On-site</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">Urgency</label>
                  <select 
                    value={newJobForm.urgency} onChange={e => setNewJobForm({...newJobForm, urgency: e.target.value as any})}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">Budget / Salary</label>
                <div className="relative">
                  <DollarSign className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input 
                    type="text" required placeholder="e.g. $120,000 - $150,000"
                    value={newJobForm.budget} onChange={e => setNewJobForm({...newJobForm, budget: e.target.value})}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setIsCreateModalOpen(false)} className="px-6 py-3 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-colors">Cancel</button>
                <button type="submit" disabled={isCreating} className="px-8 py-3 bg-blue-600 text-white font-black rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-colors disabled:opacity-50 flex items-center gap-2">
                  {isCreating ? 'Publishing...' : 'Publish Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================================
          SLIDE-OUT DRAWER (DEEP DIVE / MINI-ATS)
          ============================================================================ */}
      
      {focusedJob && (
        <>
          <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-sm z-40 transition-opacity" onClick={() => setFocusedJob(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-2xl bg-white shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-500">
            
            {/* Drawer Header with Gradient Cover */}
            <div className="relative shrink-0 overflow-hidden bg-slate-900 text-white pt-10 pb-6 px-8">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-600/40 to-purple-600/40 opacity-50 mix-blend-overlay pointer-events-none"></div>
              
              <button onClick={() => setFocusedJob(null)} className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md transition-all">
                <X className="w-5 h-5" />
              </button>

              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-3">
                  <span className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded border border-white/20 bg-white/10 backdrop-blur-md">{focusedJob.internalId}</span>
                  <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded flex items-center gap-1 ${focusedJob.status === 'Active' ? 'bg-emerald-500 text-emerald-50' : 'bg-slate-500 text-slate-100'}`}>
                    {focusedJob.status === 'Active' && <CheckCircle2 className="w-3 h-3" />} {focusedJob.status}
                  </span>
                </div>
                <h2 className="text-3xl font-black leading-tight mb-2">{focusedJob.title}</h2>
                <div className="flex items-center gap-4 text-sm font-semibold text-slate-300">
                  <span className="flex items-center gap-1.5"><Building2 className="w-4 h-4" /> {focusedJob.department}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-600"></span>
                  <span className="flex items-center gap-1.5"><Users className="w-4 h-4" /> Hiring: {focusedJob.hiringManager}</span>
                </div>
              </div>
            </div>

            {/* Sub-Navigation Tabs */}
            <div className="flex border-b border-slate-200 px-8 shrink-0 bg-white">
              {[
                { id: 'pipeline', label: 'Pipeline Analytics' },
                { id: 'details', label: 'Job Configuration' },
                { id: 'ai', label: 'AI Screening' }
              ].map(tab => (
                <button 
                  key={tab.id} onClick={() => setDrawerTab(tab.id as any)}
                  className={`py-4 px-5 text-xs font-black uppercase tracking-wider transition-all border-b-4 ${drawerTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-700 hover:bg-slate-50'}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-8 bg-[var(--body-bg)]">
              
              {/* TAB: PIPELINE ANALYTICS */}
              {drawerTab === 'pipeline' && (
                <div className="space-y-8 animate-in fade-in">
                  
                  {/* Top line stats */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Total Views</p>
                      <p className="text-2xl font-black text-slate-900">{focusedJob.funnel.views.toLocaleString()}</p>
                    </div>
                    <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 shadow-sm">
                      <p className="text-[10px] font-black text-blue-500 uppercase tracking-wider mb-1">Applications</p>
                      <p className="text-2xl font-black text-blue-700">{focusedJob.funnel.applied.toLocaleString()}</p>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Conversion Rate</p>
                      <p className="text-2xl font-black text-slate-900">{Math.round((focusedJob.funnel.applied / (focusedJob.funnel.views || 1)) * 100)}%</p>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Days Active</p>
                      <p className="text-2xl font-black text-slate-900">14</p>
                    </div>
                  </div>

                  {/* Funnel Drop-off Visual */}
                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider mb-6">Candidate Drop-off Funnel</h3>
                    <div className="space-y-5">
                      {[
                        { label: 'Screening', count: focusedJob.funnel.screening, max: focusedJob.funnel.applied, color: 'bg-indigo-500' },
                        { label: 'Interviewing', count: focusedJob.funnel.interviewing, max: focusedJob.funnel.applied, color: 'bg-amber-500' },
                        { label: 'Offered', count: focusedJob.funnel.offered, max: focusedJob.funnel.applied, color: 'bg-emerald-500' },
                      ].map((stage, i) => (
                        <div key={i}>
                          <div className="flex justify-between text-xs font-bold mb-2">
                            <span className="text-slate-600">{stage.label}</span>
                            <span className="text-slate-900">{stage.count} Candidates <span className="text-slate-400 font-medium">({Math.round((stage.count/stage.max)*100) || 0}%)</span></span>
                          </div>
                          <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div className={`h-full ${stage.color} rounded-full transition-all duration-1000`} style={{width: `${Math.round((stage.count/stage.max)*100) || 0}%`}}></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              )}

              {/* TAB: JOB CONFIGURATION (DETAILS) */}
              {drawerTab === 'details' && (
                <div className="space-y-6 animate-in fade-in">
                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm grid grid-cols-2 gap-6">
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Location</label>
                      <div className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700">
                        <MapPin className="w-4 h-4 text-slate-400" /> 
                        <input 
                          type="text" 
                          value={focusedJob.location} 
                          onChange={(e) => setFocusedJob({...focusedJob, location: e.target.value})}
                          className="bg-transparent border-none outline-none w-full"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Target Salary Budget</label>
                      <div className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700">
                        <DollarSign className="w-4 h-4 text-slate-400" />
                        <input 
                          type="text" 
                          value={focusedJob.budget} 
                          onChange={(e) => setFocusedJob({...focusedJob, budget: e.target.value})}
                          className="bg-transparent border-none outline-none w-full"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Employment Type</label>
                      <select 
                        value={focusedJob.type}
                        onChange={(e) => setFocusedJob({...focusedJob, type: e.target.value as any})}
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:border-blue-500 cursor-pointer"
                      >
                        <option value="Full-time">Full-time</option>
                        <option value="Contract">Contract</option>
                        <option value="Part-time">Part-time</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Work Model</label>
                      <select 
                        value={focusedJob.workModel}
                        onChange={(e) => setFocusedJob({...focusedJob, workModel: e.target.value as any})}
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:border-blue-500 cursor-pointer"
                      >
                        <option value="Remote">Remote</option>
                        <option value="Hybrid">Hybrid</option>
                        <option value="On-site">On-site</option>
                      </select>
                    </div>
                  </div>
                  
                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-3">Skill Tags</label>
                    <div className="flex flex-wrap gap-2">
                      {focusedJob.tags.map((t, idx) => (
                        <span key={idx} className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-bold border border-blue-100 flex items-center gap-1">
                          {t} 
                          <X className="w-3 h-3 cursor-pointer hover:text-blue-900" onClick={() => handleRemoveTag(idx)} />
                        </span>
                      ))}
                      
                      {isAddingTag ? (
                        <div className="flex items-center gap-1 animate-in fade-in">
                          <input 
                            autoFocus
                            type="text"
                            value={newTagInput}
                            onChange={(e) => setNewTagInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
                            placeholder="Type & press Enter"
                            className="px-3 py-1.5 bg-white border border-blue-300 rounded-lg text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500/20"
                          />
                          <button onClick={handleAddTag} className="p-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700"><CheckCircle2 className="w-3 h-3" /></button>
                          <button onClick={() => setIsAddingTag(false)} className="p-1.5 bg-slate-200 text-slate-600 rounded-md hover:bg-slate-300"><X className="w-3 h-3" /></button>
                        </div>
                      ) : (
                        <button onClick={() => setIsAddingTag(true)} className="px-3 py-1.5 bg-slate-50 text-slate-500 rounded-lg text-xs font-bold border border-slate-200 border-dashed hover:bg-slate-100 flex items-center gap-1">
                          <Plus className="w-3 h-3"/> Add Tag
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: AI SCREENING */}
              {drawerTab === 'ai' && (
                <div className="space-y-6 animate-in fade-in">
                  <div className="bg-gradient-to-br from-indigo-900 to-purple-900 rounded-3xl p-8 relative overflow-hidden text-white shadow-xl">
                    <div className="absolute -top-10 -right-10 opacity-20"><Sparkles className="w-48 h-48" /></div>
                    <div className="relative z-10">
                      <h3 className="text-xl font-black mb-2 flex items-center gap-2"><Settings2 className="w-6 h-6 text-indigo-400" /> Automated AI Screening</h3>
                      <p className="text-sm font-medium text-indigo-200 max-w-md mb-8">The AI parser evaluates candidate resumes against the job description, automatically grading their fit.</p>
                      
                      <div className="bg-white/10 backdrop-blur-md border border-white/20 p-5 rounded-2xl flex items-center justify-between mb-4">
                        <div>
                          <p className="font-bold">Average Candidate Fit Score</p>
                          <p className="text-xs text-indigo-200 mt-1">Based on {focusedJob.funnel.applied} evaluated resumes.</p>
                        </div>
                        <div className="text-3xl font-black text-emerald-400">{focusedJob.aiFitScore}%</div>
                      </div>

                      <div className="bg-white/10 backdrop-blur-md border border-white/20 p-5 rounded-2xl flex items-center justify-between">
                        <div>
                          <p className="font-bold">Auto-Reject Threshold</p>
                          <p className="text-xs text-indigo-200 mt-1">Candidates below this score skip the manual review phase.</p>
                        </div>
                        <div className="flex items-center gap-2 bg-slate-900/50 p-2 rounded-xl border border-slate-700">
                          <input 
                            type="number" 
                            value={focusedJob.aiFitScore} 
                            onChange={(e) => setFocusedJob({...focusedJob, aiFitScore: Number(e.target.value)})}
                            className="w-16 bg-transparent text-center font-black text-white outline-none" 
                          />
                          <span className="text-sm font-bold text-slate-400 pr-2">%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-6 border-t border-slate-200 bg-white shrink-0 flex gap-4">
              <button onClick={() => setFocusedJob(null)} className="px-6 py-3.5 bg-white border-2 border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-bold rounded-xl transition-all shadow-sm">Discard</button>
              <button 
                onClick={handleSaveDrawer}
                disabled={isUpdating}
                className="flex-1 py-3.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-black rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isUpdating ? 'Saving...' : 'Save Requisition Changes'}
              </button>
            </div>

          </div>
        </>
      )}

    </div>
  );
}