import React, { useState, useMemo, useEffect } from 'react';
import { 
  Briefcase, Search, Filter, Plus, Edit3, Trash2, Eye, Users, 
  Clock, MapPin, DollarSign, CheckCircle2, ChevronDown, X, 
  Settings2, Sparkles, Globe, Copy, AlertTriangle, Target, 
  Flame, PauseCircle, Building2, Download, ArrowUpDown, 
  Share2, BarChart, Wand2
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
  const [sortBy, setSortBy] = useState<'recent' | 'applicants' | 'urgency'>('recent');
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
    title: '', department: 'Engineering', location: '', type: 'Full-time', 
    workModel: 'Remote', budget: '', urgency: 'Normal', description: '', tags: [] as string[]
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
      notify({ type: 'error', title: 'Error', message: 'Failed to load jobs' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchJobs(); }, []);

  // --- Derived State & Metrics ---
  const filteredJobs = useMemo(() => {
    let result = jobs.filter(job => {
      const matchesSearch = job.title.toLowerCase().includes(search.toLowerCase()) || 
                            job.internalId.toLowerCase().includes(search.toLowerCase()) ||
                            job.tags.some(t => t.toLowerCase().includes(search.toLowerCase()));
      const matchesStatus = statusFilter === 'All' || job.status === statusFilter;
      const matchesDept = deptFilter === 'All' || job.department === deptFilter;
      return matchesSearch && matchesStatus && matchesDept;
    });

    // Sorting Logic
    if (sortBy === 'applicants') {
      result = result.sort((a, b) => b.funnel.applied - a.funnel.applied);
    } else if (sortBy === 'urgency') {
      const urgencyWeight = { 'Critical': 3, 'High': 2, 'Normal': 1 };
      result = result.sort((a, b) => urgencyWeight[b.urgency] - urgencyWeight[a.urgency]);
    } else {
      result = result.reverse(); 
    }

    return result;
  }, [jobs, search, statusFilter, deptFilter, sortBy]);

  const metrics = useMemo(() => {
    const active = jobs.filter(j => j.status === 'Active');
    return {
      activeCount: active.length,
      totalCandidates: active.reduce((acc, j) => acc + j.funnel.applied, 0),
      avgInterviews: Math.round(active.reduce((acc, j) => acc + j.funnel.interviewing, 0) / (active.length || 1)),
      criticalRoles: active.filter(j => j.urgency === 'Critical').length
    };
  }, [jobs]);

  const uniqueDepartments = useMemo(() => Array.from(new Set(jobs.map(j => j.department))), [jobs]);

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

  const handleCopyLink = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/jobs/${id}`;
    navigator.clipboard.writeText(url);
    notify({ type: 'info', title: 'Link Copied', message: 'Job link copied to clipboard!' });
  };

  const exportToCSV = () => {
    const headers = ['Req ID', 'Title', 'Department', 'Status', 'Location', 'Applicants', 'Interviews', 'Budget'];
    const rows = filteredJobs.map(j => [
      j.internalId, `"${j.title}"`, j.department, j.status, `"${j.location}"`, 
      j.funnel.applied, j.funnel.interviewing, `"${j.budget}"`
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `GlobalKonnect_Jobs_Export_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  // --- API Actions ---
  const handleBulkPause = async () => {
    try {
      await recruiterJobsService.bulkUpdateStatus(Array.from(selectedIds), 'Paused');
      setSelectedIds(new Set());
      fetchJobs();
      notify({ type: 'success', title: 'Success', message: 'Postings paused successfully.' });
    } catch (error) {
      notify({ type: 'error', title: 'Error', message: 'Failed to pause jobs.' });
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
          notify({ type: 'success', title: 'Deleted', message: 'Jobs successfully deleted.' });
        } catch (error) {
          notify({ type: 'error', title: 'Error', message: 'Unable to delete jobs.' });
        }
      },
      onCancel: () => {},
    });
  };

  const handleInlineStatusChange = async (jobId: string, newStatus: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await recruiterJobsService.updateJob(jobId, { status: newStatus });
      setJobs(jobs.map(j => j.id === jobId ? { ...j, status: newStatus as any } : j));
      notify({ type: 'success', title: 'Updated', message: 'Status updated successfully.' });
    } catch (error) {
      notify({ type: 'error', title: 'Error', message: 'Failed to update status.' });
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
      notify({ type: 'success', title: 'Saved', message: 'Job configuration updated.' });
    } catch (error) {
      notify({ type: 'error', title: 'Error', message: 'Failed to save changes.' });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();

    // Strict 50 character validation required by Go Backend
    if (newJobForm.description.length < 50) {
      notify({ type: 'error', title: 'Too Short', message: 'Job description must be at least 50 characters.' });
      return;
    }

    setIsCreating(true);
    try {
      // Map React State to exactly what Go expects
      const payload = {
        title: newJobForm.title,
        location: newJobForm.location,
        type: newJobForm.type,
        workModel: newJobForm.workModel,
        salary: newJobForm.budget, // Go expects 'salary'
        description: newJobForm.description // Requires min=50
      };

      await recruiterJobsService.createJob(payload);
      
      setIsCreateModalOpen(false);
      setNewJobForm({ title: '', department: 'Engineering', location: '', type: 'Full-time', workModel: 'Remote', budget: '', urgency: 'Normal', description: '', tags: [] });
      fetchJobs();
      notify({ type: 'success', title: 'Published', message: 'New role is now live.' });
    } catch (error) {
      console.error("Failed to create job:", error);
      notify({ type: 'error', title: 'Error', message: 'Failed to create job. Please verify all fields.' });
    } finally {
      setIsCreating(false);
    }
  };

  // --- Feature: AI Draft Description ---
  const handleAIGenerateDescription = () => {
    if (!newJobForm.title) {
      notify({ type: 'warning', title: 'Missing Title', message: 'Please enter a job title first.' });
      return;
    }
    // Simulate AI Generation
    const draft = `We are actively seeking a highly motivated and talented ${newJobForm.title} to join our ${newJobForm.department} department. In this role, you will be responsible for driving key initiatives, collaborating with cross-functional teams, and delivering high-quality results. The ideal candidate will have strong problem-solving skills, excellent communication abilities, and a proven track record of success in similar roles. If you thrive in a fast-paced environment and are passionate about innovation, we want to hear from you!`;
    
    setNewJobForm(prev => ({ ...prev, description: draft }));
    notify({ type: 'success', title: 'AI Magic', message: 'Draft description generated successfully.' });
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
  const renderStatusBadge = (status: AdminJob['status'], jobId: string) => {
    const styles = {
      Active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      Draft: 'bg-slate-100 text-slate-700 border-slate-200',
      Paused: 'bg-amber-100 text-amber-800 border-amber-200',
      Closed: 'bg-rose-100 text-rose-800 border-rose-200'
    };
    
    return (
      <div className="relative group/status" onClick={(e) => e.stopPropagation()}>
        <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded border shadow-sm cursor-pointer flex items-center gap-1 w-max ${styles[status]}`}>
          {status} <ChevronDown className="w-3 h-3 opacity-50" />
        </span>
        <div className="absolute top-full left-0 mt-1 w-28 bg-white border border-slate-200 shadow-xl rounded-lg opacity-0 invisible group-hover/status:opacity-100 group-hover/status:visible transition-all z-20 overflow-hidden">
          {['Active', 'Paused', 'Closed'].map(s => (
            <button key={s} onClick={(e) => handleInlineStatusChange(jobId, s, e)} className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors">
              {s}
            </button>
          ))}
        </div>
      </div>
    );
  };

  const renderUrgencyIcon = (urgency: AdminJob['urgency']) => {
    if (urgency === 'Critical') return <Flame className="w-4 h-4 text-rose-500 animate-pulse drop-shadow-sm" title="Critical Fill" />;
    if (urgency === 'High') return <AlertTriangle className="w-4 h-4 text-amber-500" title="High Urgency" />;
    return null;
  };

  if (isLoading) {
    return (
      <div className="flex-1 h-full min-h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50/50">
        <div className="flex flex-col items-center gap-4 animate-pulse">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin shadow-lg"></div>
          <p className="text-xs font-black text-slate-500 tracking-widest uppercase">Fetching Requisitions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-slate-50 font-sans relative">
      
      {/* --- HEADER & FLUID METRICS RIBBON --- */}
      <div className="shrink-0 bg-white border-b border-slate-200 z-10 relative shadow-sm">
        <div className="relative p-6 lg:p-8 2xl:px-12 w-full mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                <div className="p-2.5 bg-slate-900 text-white rounded-xl shadow-md"><Briefcase className="w-6 h-6" /></div>
                Job Requisitions
              </h1>
              <p className="text-sm font-bold text-slate-500 mt-2">Manage active roles, candidates, and pipeline metrics seamlessly.</p>
            </div>
            <div className="flex items-center gap-3 w-full md:w-auto">
              <button onClick={exportToCSV} className="hidden md:flex px-4 py-3 bg-white border border-slate-200 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-50 transition-all items-center gap-2 shadow-sm">
                <Download className="w-4 h-4" /> Export CSV
              </button>
              <button onClick={() => setIsCreateModalOpen(true)} className="flex-1 md:flex-none px-6 py-3 bg-blue-600 text-white text-sm font-black tracking-wide rounded-xl shadow-lg shadow-blue-600/20 hover:bg-blue-700 transition-all flex items-center justify-center gap-2 active:scale-95">
                <Plus className="w-5 h-5" /> Publish Role
              </button>
            </div>
          </div>

          {/* Fluid Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 2xl:flex 2xl:justify-between gap-4 lg:gap-6 w-full">
            {[
              { label: 'Active Postings', val: metrics.activeCount, icon: Globe, color: 'from-emerald-400 to-teal-500' },
              { label: 'Total Applicants', val: metrics.totalCandidates.toLocaleString(), icon: Users, color: 'from-blue-400 to-indigo-500' },
              { label: 'Avg Active Interviews', val: metrics.avgInterviews, icon: Target, color: 'from-purple-400 to-fuchsia-500' },
              { label: 'Critical Roles', val: metrics.criticalRoles, icon: Flame, color: 'from-rose-400 to-orange-500' },
            ].map((m, i) => (
              <div key={i} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-md transition-all flex items-center gap-4 group 2xl:flex-1">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${m.color} flex items-center justify-center text-white shadow-inner group-hover:scale-110 transition-transform shrink-0`}>
                  <m.icon className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-2xl font-black text-slate-900 tracking-tight leading-none truncate">{m.val}</p>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mt-1 truncate">{m.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* --- FLUID TOOLBAR --- */}
      <div className="shrink-0 p-4 lg:px-8 2xl:px-12 flex flex-col md:flex-row justify-between items-center gap-4 z-10 bg-white/50 backdrop-blur-md border-b border-slate-200">
        <div className="flex flex-col sm:flex-row w-full gap-3 items-center flex-1">
          {/* Search */}
          <div className="relative w-full sm:max-w-md group">
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-blue-600 transition-colors" />
            <input 
              type="text" placeholder="Search roles, tags, or REQ IDs..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 shadow-sm transition-all"
            />
          </div>
          
          {/* Filters */}
          <div className="flex gap-3 w-full sm:w-auto overflow-x-auto custom-scrollbar pb-1 sm:pb-0">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none cursor-pointer shadow-sm min-w-[140px]">
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Draft">Draft</option>
              <option value="Paused">Paused</option>
              <option value="Closed">Closed</option>
            </select>
            
            <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none cursor-pointer shadow-sm min-w-[140px]">
              <option value="All">All Depts</option>
              {uniqueDepartments.map(dept => <option key={dept} value={dept}>{dept}</option>)}
            </select>

            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 shadow-sm shrink-0">
              <ArrowUpDown className="w-4 h-4 text-slate-400" />
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="py-2.5 bg-transparent text-sm font-bold text-slate-700 outline-none cursor-pointer border-none">
                <option value="recent">Recent</option>
                <option value="applicants">Most Applicants</option>
                <option value="urgency">Highest Urgency</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl shadow-lg shrink-0 w-full md:w-auto justify-center md:justify-start animate-in zoom-in-95">
            <span className="text-xs font-black mr-2 bg-white/20 px-2 py-0.5 rounded">{selectedIds.size} Selected</span>
            <button onClick={handleBulkPause} className="p-1.5 hover:bg-slate-700 rounded-lg transition-colors flex items-center gap-1 text-xs font-bold"><PauseCircle className="w-4 h-4" /> Pause</button>
            <div className="w-px h-4 bg-slate-700 mx-1"></div>
            <button onClick={handleBulkDelete} className="p-1.5 hover:bg-rose-600 rounded-lg transition-colors text-rose-400 hover:text-white flex items-center gap-1 text-xs font-bold"><Trash2 className="w-4 h-4" /> Delete</button>
          </div>
        )}
      </div>

      {/* --- FLUID DATA GRID --- */}
      <div className="flex-1 w-full overflow-hidden flex flex-col p-4 lg:p-8 2xl:px-12 mx-auto">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-auto custom-scrollbar">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead className="bg-slate-50/80 border-b border-slate-200 sticky top-0 z-10 backdrop-blur-md">
                <tr>
                  <th className="px-6 py-4 w-12 text-center">
                    <input type="checkbox" checked={selectedIds.size === filteredJobs.length && filteredJobs.length > 0} onChange={toggleSelectAll} className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer" />
                  </th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider w-1/3">Role & Details</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider w-1/5 hidden md:table-cell">Logistics</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider w-1/4">Funnel Activity</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider text-right w-32">Actions</th>
                </tr>
              </thead>
              <div className="absolute inset-x-0 h-px bg-slate-200 shadow-sm top-[53px]"></div>
              <tbody className="divide-y divide-slate-100">
                {filteredJobs.length === 0 ? (
                  <tr><td colSpan={5} className="py-24 text-center text-slate-400 font-bold">No jobs found matching your criteria.</td></tr>
                ) : filteredJobs.map((job) => (
                  <tr key={job.id} onClick={() => setFocusedJob(job)} className="hover:bg-slate-50 transition-colors cursor-pointer group">
                    
                    <td className="px-6 py-5 text-center" onClick={(e) => e.stopPropagation()}>
                      <input type="checkbox" checked={selectedIds.has(job.id)} onChange={(e) => toggleSelect(job.id, e as any)} className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer" />
                    </td>
                    
                    {/* Role & Tags */}
                    <td className="px-6 py-5">
                      <div className="flex items-start gap-4">
                        <div className="flex flex-col gap-2 mt-1 shrink-0 w-24">
                          {renderStatusBadge(job.status, job.id)}
                          {job.isPromoted && <span className="bg-gradient-to-r from-amber-200 to-yellow-400 text-amber-900 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded shadow-sm flex items-center justify-center gap-1 w-max"><Sparkles className="w-3 h-3 fill-current" /> Promoted</span>}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-sm font-black text-slate-900 truncate group-hover:text-blue-600 transition-colors" title={job.title}>{job.title}</h3>
                            {renderUrgencyIcon(job.urgency)}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500 mb-2 truncate">
                            <span className="text-slate-400 font-mono bg-slate-100 px-1.5 py-0.5 rounded">{job.internalId}</span>
                            <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                            <span className="flex items-center gap-1 truncate"><Building2 className="w-3 h-3" /> {job.department}</span>
                          </div>
                          <div className="flex gap-1.5 flex-wrap">
                            {job.tags.slice(0, 3).map(t => <span key={t} className="px-2 py-0.5 bg-white text-slate-600 rounded text-[9px] font-bold border border-slate-200 shadow-sm">{t}</span>)}
                            {job.tags.length > 3 && <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-[9px] font-bold">+{job.tags.length - 3}</span>}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Logistics */}
                    <td className="px-6 py-5 hidden md:table-cell">
                      <div className="space-y-1.5">
                        <span className="flex items-center gap-2 text-xs font-bold text-slate-700 truncate" title={job.location}>
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {job.location}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-700 text-[9px] font-black uppercase tracking-wider rounded border border-indigo-100">{job.workModel}</span>
                          <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 text-[9px] font-black uppercase tracking-wider rounded border border-slate-200">{job.type}</span>
                        </div>
                        <span className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 truncate" title={job.budget}>
                          <DollarSign className="w-3 h-3 shrink-0" /> {job.budget}
                        </span>
                      </div>
                    </td>

                    {/* Funnel Activity */}
                    <td className="px-6 py-5">
                      <div className="w-full max-w-[220px]">
                        <div className="flex justify-between items-end mb-1.5">
                          <span className="text-xl font-black text-slate-900 leading-none">{job.funnel.applied.toLocaleString()}</span>
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Applicants</span>
                        </div>
                        <div className="flex h-1.5 w-full bg-slate-100 rounded-full overflow-hidden gap-0.5 mb-1.5">
                          <div className="h-full bg-blue-400" style={{ width: `${Math.min((job.funnel.screening / (job.funnel.applied || 1)) * 100, 100)}%` }}></div>
                          <div className="h-full bg-amber-400" style={{ width: `${Math.min((job.funnel.interviewing / (job.funnel.applied || 1)) * 100, 100)}%` }}></div>
                          <div className="h-full bg-emerald-500" style={{ width: `${Math.min((job.funnel.offered / (job.funnel.applied || 1)) * 100, 100)}%` }}></div>
                        </div>
                        <div className="flex justify-between text-[9px] font-black uppercase">
                          <span className="text-blue-600">{job.funnel.screening} <span className="hidden xl:inline">Screen</span></span>
                          <span className="text-amber-600">{job.funnel.interviewing} <span className="hidden xl:inline">Intv</span></span>
                          <span className="text-emerald-600">{job.funnel.offered} <span className="hidden xl:inline">Offer</span></span>
                        </div>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-5 text-right align-middle">
                      <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={(e) => handleCopyLink(job.id, e)} className="p-2 bg-white border border-slate-200 text-slate-400 hover:text-slate-900 hover:border-slate-300 rounded-lg shadow-sm transition-all" title="Copy Link"><Share2 className="w-3.5 h-3.5" /></button>
                        <button onClick={(e) => { e.stopPropagation(); setFocusedJob(job); setDrawerTab('details'); }} className="p-2 bg-white border border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-300 rounded-lg shadow-sm transition-all" title="Edit details"><Edit3 className="w-3.5 h-3.5" /></button>
                        <button onClick={(e) => { e.stopPropagation(); setSelectedIds(new Set([job.id])); handleBulkDelete(); }} className="p-2 bg-white border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-300 rounded-lg shadow-sm transition-all" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ============================================================================
          CREATE NEW ROLE MODAL
          ============================================================================ */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center"><Plus className="w-4 h-4" /></div>
                Publish New Role
              </h2>
              <button onClick={() => setIsCreateModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-200 hover:text-slate-700 rounded-full transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="overflow-y-auto custom-scrollbar flex-1">
              <form id="createJobForm" onSubmit={handleCreateJob} className="p-6 md:p-8 space-y-6">
                
                {/* Title & Description Block */}
                <div className="space-y-6">
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">Job Title</label>
                    <input 
                      type="text" required placeholder="e.g. Senior Full Stack Engineer"
                      value={newJobForm.title} onChange={e => setNewJobForm({...newJobForm, title: e.target.value})}
                      className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between items-end ml-1">
                      <label className="text-xs font-black text-slate-500 uppercase tracking-wider">Job Description</label>
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={handleAIGenerateDescription} className="text-[10px] font-black uppercase text-indigo-600 hover:text-indigo-800 flex items-center gap-1 bg-indigo-50 px-2 py-1 rounded-md transition-colors">
                          <Wand2 className="w-3 h-3" /> Auto-Write AI
                        </button>
                        <span className={`text-[10px] font-bold ${newJobForm.description.length < 50 ? 'text-rose-500' : 'text-emerald-500'}`}>
                          {newJobForm.description.length}/50 min chars
                        </span>
                      </div>
                    </div>
                    <textarea 
                      required rows={4} placeholder="Describe the role, responsibilities, and requirements..."
                      value={newJobForm.description} onChange={e => setNewJobForm({...newJobForm, description: e.target.value})}
                      className={`w-full px-4 py-3.5 bg-slate-50 border ${newJobForm.description.length > 0 && newJobForm.description.length < 50 ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/10' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/10'} rounded-xl text-sm font-medium text-slate-900 outline-none focus:bg-white focus:ring-4 transition-all custom-scrollbar resize-none`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">Department</label>
                    <input 
                      type="text" required placeholder="e.g. Engineering"
                      value={newJobForm.department} onChange={e => setNewJobForm({...newJobForm, department: e.target.value})}
                      className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition-all"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">Location</label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                      <input 
                        type="text" required placeholder="e.g. Nairobi, Kenya"
                        value={newJobForm.location} onChange={e => setNewJobForm({...newJobForm, location: e.target.value})}
                        className="w-full pl-10 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">Job Type</label>
                    <select 
                      value={newJobForm.type} onChange={e => setNewJobForm({...newJobForm, type: e.target.value as any})}
                      className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-blue-500 cursor-pointer"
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
                      className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-blue-500 cursor-pointer"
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
                      className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-blue-500 cursor-pointer"
                    >
                      <option value="Normal">Normal</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">Budget / Salary Range</label>
                  <div className="relative">
                    <DollarSign className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input 
                      type="text" required placeholder="e.g. $120,000 - $150,000"
                      value={newJobForm.budget} onChange={e => setNewJobForm({...newJobForm, budget: e.target.value})}
                      className="w-full pl-10 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition-all"
                    />
                  </div>
                </div>
              </form>
            </div>
            
            <div className="p-6 border-t border-slate-100 flex justify-end gap-3 bg-white shrink-0">
              <button type="button" onClick={() => setIsCreateModalOpen(false)} className="px-6 py-3 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors">Cancel</button>
              <button form="createJobForm" type="submit" disabled={isCreating} className="px-8 py-3 bg-blue-600 text-white font-black rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all disabled:opacity-50 flex items-center gap-2 active:scale-95">
                {isCreating ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : 'Publish Role'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================================
          SLIDE-OUT DRAWER (Fully Responsive Widths)
          ============================================================================ */}
      {focusedJob && (
        <>
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 transition-opacity" onClick={() => setFocusedJob(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full md:w-2/3 lg:w-1/2 2xl:w-[800px] bg-white shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            
            {/* Drawer Header */}
            <div className="relative shrink-0 overflow-hidden bg-slate-900 text-white pt-10 pb-6 px-8">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-600/40 to-purple-600/40 opacity-50 mix-blend-overlay pointer-events-none"></div>
              
              <button onClick={() => setFocusedJob(null)} className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md transition-all">
                <X className="w-5 h-5" />
              </button>

              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-4">
                  <span className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded border border-white/20 bg-white/10 backdrop-blur-md">{focusedJob.internalId}</span>
                  <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded flex items-center gap-1 ${focusedJob.status === 'Active' ? 'bg-emerald-500 text-emerald-50 border border-emerald-400' : 'bg-slate-700 border border-slate-600 text-slate-100'}`}>
                    {focusedJob.status === 'Active' && <CheckCircle2 className="w-3 h-3" />} {focusedJob.status}
                  </span>
                  <button onClick={(e) => handleCopyLink(focusedJob.id, e)} className="ml-auto text-slate-300 hover:text-white transition-colors flex items-center gap-1 text-xs font-bold bg-white/10 px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/20">
                    <Share2 className="w-3.5 h-3.5" /> Share
                  </button>
                </div>
                <h2 className="text-3xl lg:text-4xl font-black leading-tight mb-3 pr-12">{focusedJob.title}</h2>
                <div className="flex flex-wrap items-center gap-4 text-sm font-semibold text-slate-300">
                  <span className="flex items-center gap-1.5"><Building2 className="w-4 h-4 text-slate-400" /> {focusedJob.department}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-600 hidden sm:block"></span>
                  <span className="flex items-center gap-1.5"><Users className="w-4 h-4 text-slate-400" /> HM: {focusedJob.hiringManager}</span>
                </div>
              </div>
            </div>

            {/* Sub-Navigation Tabs */}
            <div className="flex border-b border-slate-200 px-4 sm:px-8 shrink-0 bg-slate-50 overflow-x-auto custom-scrollbar">
              {[
                { id: 'pipeline', label: 'Analytics' },
                { id: 'details', label: 'Configuration' },
                { id: 'ai', label: 'AI Screening' }
              ].map(tab => (
                <button 
                  key={tab.id} onClick={() => setDrawerTab(tab.id as any)}
                  className={`py-4 px-3 sm:px-5 text-xs font-black uppercase tracking-wider transition-all border-b-4 whitespace-nowrap ${drawerTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 lg:p-8 bg-slate-50/50">
              
              {/* TAB: PIPELINE ANALYTICS */}
              {drawerTab === 'pipeline' && (
                <div className="space-y-8 animate-in fade-in">
                  
                  {/* Key Metrics Grid */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Total Views</p>
                      <p className="text-2xl font-black text-slate-900">{focusedJob.funnel.views.toLocaleString()}</p>
                    </div>
                    <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 shadow-sm">
                      <p className="text-[10px] font-black text-blue-500 uppercase tracking-wider mb-1">Applications</p>
                      <p className="text-2xl font-black text-blue-700">{focusedJob.funnel.applied.toLocaleString()}</p>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Conversion</p>
                      <p className="text-2xl font-black text-slate-900">{Math.round((focusedJob.funnel.applied / (focusedJob.funnel.views || 1)) * 100)}%</p>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Days Open</p>
                      <p className="text-2xl font-black text-slate-900">14</p>
                    </div>
                  </div>

                  {/* Funnel Visual */}
                  <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm">
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">Conversion Funnel</h3>
                      <BarChart className="w-5 h-5 text-slate-400" />
                    </div>
                    <div className="space-y-6">
                      {[
                        { label: 'Screening Stage', count: focusedJob.funnel.screening, max: focusedJob.funnel.applied, color: 'bg-indigo-500' },
                        { label: 'Interviewing', count: focusedJob.funnel.interviewing, max: focusedJob.funnel.applied, color: 'bg-amber-500' },
                        { label: 'Offers Extended', count: focusedJob.funnel.offered, max: focusedJob.funnel.applied, color: 'bg-emerald-500' },
                      ].map((stage, i) => (
                        <div key={i}>
                          <div className="flex justify-between text-xs font-bold mb-2">
                            <span className="text-slate-600">{stage.label}</span>
                            <span className="text-slate-900">{stage.count} <span className="text-slate-400 font-medium ml-1">({Math.round((stage.count/stage.max)*100) || 0}%)</span></span>
                          </div>
                          <div className="h-3.5 w-full bg-slate-100 rounded-full overflow-hidden shadow-inner">
                            <div className={`h-full ${stage.color} rounded-full transition-all duration-1000 relative`} style={{width: `${Math.round((stage.count/stage.max)*100) || 0}%`}}>
                              <div className="absolute inset-0 bg-white/20"></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Sourcing Channels (Mocked feature enhancement) */}
                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider mb-6">Applicant Sources</h3>
                    <div className="flex items-center justify-between p-3 border-b border-slate-100">
                      <span className="text-sm font-bold text-slate-700 flex items-center gap-2"><Globe className="w-4 h-4 text-blue-500"/> Direct Career Site</span>
                      <span className="text-sm font-black text-slate-900">45%</span>
                    </div>
                    <div className="flex items-center justify-between p-3 border-b border-slate-100">
                      <span className="text-sm font-bold text-slate-700 flex items-center gap-2"><Share2 className="w-4 h-4 text-purple-500"/> Social Referrals</span>
                      <span className="text-sm font-black text-slate-900">30%</span>
                    </div>
                    <div className="flex items-center justify-between p-3">
                      <span className="text-sm font-bold text-slate-700 flex items-center gap-2"><Search className="w-4 h-4 text-emerald-500"/> Job Boards</span>
                      <span className="text-sm font-black text-slate-900">25%</span>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: JOB CONFIGURATION */}
              {drawerTab === 'details' && (
                <div className="space-y-6 animate-in fade-in">
                  <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2 ml-1">Location</label>
                      <div className="flex items-center gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus-within:border-blue-400 focus-within:bg-white transition-all">
                        <MapPin className="w-5 h-5 text-slate-400 shrink-0" /> 
                        <input 
                          type="text" value={focusedJob.location} 
                          onChange={(e) => setFocusedJob({...focusedJob, location: e.target.value})}
                          className="bg-transparent border-none outline-none w-full"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2 ml-1">Salary Budget</label>
                      <div className="flex items-center gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus-within:border-blue-400 focus-within:bg-white transition-all">
                        <DollarSign className="w-5 h-5 text-slate-400 shrink-0" />
                        <input 
                          type="text" value={focusedJob.budget} 
                          onChange={(e) => setFocusedJob({...focusedJob, budget: e.target.value})}
                          className="bg-transparent border-none outline-none w-full"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2 ml-1">Work Model</label>
                      <select 
                        value={focusedJob.workModel}
                        onChange={(e) => setFocusedJob({...focusedJob, workModel: e.target.value as any})}
                        className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-blue-400 focus:bg-white cursor-pointer transition-all"
                      >
                        <option value="Remote">Remote</option>
                        <option value="Hybrid">Hybrid</option>
                        <option value="On-site">On-site</option>
                      </select>
                    </div>
                  </div>
                  
                  <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm">
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-4 ml-1">Required Skills & Tags</label>
                    <div className="flex flex-wrap gap-2.5">
                      {focusedJob.tags.map((t, idx) => (
                        <span key={idx} className="px-3.5 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-bold border border-blue-200 flex items-center gap-2 shadow-sm">
                          {t} 
                          <X className="w-3.5 h-3.5 cursor-pointer hover:text-blue-900 bg-blue-100 rounded-full p-0.5" onClick={() => handleRemoveTag(idx)} />
                        </span>
                      ))}
                      
                      {isAddingTag ? (
                        <div className="flex items-center gap-1.5 animate-in fade-in zoom-in-95">
                          <input 
                            autoFocus type="text" value={newTagInput}
                            onChange={(e) => setNewTagInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
                            placeholder="Type & Enter..."
                            className="px-3 py-1.5 bg-white border-2 border-blue-400 rounded-lg text-xs font-bold outline-none shadow-sm w-32"
                          />
                          <button onClick={handleAddTag} className="p-1.5 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700"><CheckCircle2 className="w-4 h-4" /></button>
                          <button onClick={() => setIsAddingTag(false)} className="p-1.5 bg-slate-200 text-slate-600 rounded-lg shadow-sm hover:bg-slate-300"><X className="w-4 h-4" /></button>
                        </div>
                      ) : (
                        <button onClick={() => setIsAddingTag(true)} className="px-4 py-1.5 bg-slate-50 text-slate-600 rounded-lg text-xs font-bold border border-slate-300 border-dashed hover:bg-slate-100 hover:border-slate-400 flex items-center gap-1.5 transition-colors">
                          <Plus className="w-3.5 h-3.5"/> Add Skill Tag
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: AI SCREENING */}
              {drawerTab === 'ai' && (
                <div className="space-y-6 animate-in fade-in">
                  <div className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-3xl p-8 relative overflow-hidden text-white shadow-xl">
                    <div className="absolute -top-10 -right-10 opacity-20"><Sparkles className="w-48 h-48" /></div>
                    <div className="relative z-10">
                      <h3 className="text-2xl font-black mb-2 flex items-center gap-3"><Settings2 className="w-6 h-6 text-indigo-400" /> AI Screen Engine</h3>
                      <p className="text-sm font-medium text-indigo-200 max-w-md mb-10 leading-relaxed">The AI parser evaluates candidate resumes against the job description, automatically grading their fit based on skills and experience.</p>
                      
                      <div className="bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-2xl flex items-center justify-between mb-4 shadow-inner">
                        <div>
                          <p className="font-bold text-lg">Average Fit Score</p>
                          <p className="text-xs text-indigo-200 mt-1 font-medium">Based on {focusedJob.funnel.applied} evaluated resumes.</p>
                        </div>
                        <div className="text-4xl font-black text-emerald-400">{focusedJob.aiFitScore}%</div>
                      </div>

                      <div className="bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-2xl flex items-center justify-between shadow-inner">
                        <div className="pr-4">
                          <p className="font-bold text-lg">Auto-Reject Threshold</p>
                          <p className="text-xs text-indigo-200 mt-1 font-medium">Candidates scoring below this mark skip the manual review phase.</p>
                        </div>
                        <div className="flex items-center gap-2 bg-slate-950/80 p-2.5 rounded-xl border border-white/10 shadow-inner">
                          <input 
                            type="number" 
                            value={focusedJob.aiFitScore} 
                            onChange={(e) => setFocusedJob({...focusedJob, aiFitScore: Number(e.target.value)})}
                            className="w-14 bg-transparent text-center font-black text-white text-xl outline-none" 
                          />
                          <span className="text-lg font-bold text-slate-400 pr-2">%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-6 border-t border-slate-200 bg-white shrink-0 flex gap-4">
              <button onClick={() => setFocusedJob(null)} className="px-6 py-4 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-bold rounded-xl transition-all shadow-sm">Discard</button>
              <button 
                onClick={handleSaveDrawer}
                disabled={isUpdating}
                className="flex-1 py-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-black rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 active:scale-95"
              >
                {isUpdating ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : 'Save Configuration'}
              </button>
            </div>

          </div>
        </>
      )}

    </div>
  );
}