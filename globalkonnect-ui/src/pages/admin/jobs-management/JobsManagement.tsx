import React, { useState, useMemo } from 'react';
import { 
  Briefcase, Search, Filter, Plus, MoreVertical, Edit3, 
  Trash2, Eye, PauseCircle, PlayCircle, Users, Clock, 
  Building2, MapPin, DollarSign, CheckCircle2, ShieldAlert,
  ChevronDown, X, BarChart3, Settings2, Sparkles, Globe,
  Link as LinkIcon, FileText, ChevronRight
} from 'lucide-react';

// ============================================================================
// 1. TYPES & MOCK DATA
// ============================================================================

interface AdminJob {
  id: string;
  internalId: string;
  title: string;
  company: string;
  location: string;
  type: 'Full-time' | 'Contract' | 'Part-time';
  workModel: 'Remote' | 'Hybrid' | 'On-site';
  status: 'Active' | 'Draft' | 'Paused' | 'Closed';
  applicants: number;
  unreviewed: number;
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
    id: 'job-101', internalId: 'REQ-2026-001', title: 'Senior Backend Engineer (Go)', company: 'GlobalKonnect',
    location: 'London, UK', type: 'Full-time', workModel: 'Hybrid', status: 'Active',
    applicants: 142, unreviewed: 38, postedAt: '2026-06-01', deadline: '2026-07-15',
    salary: '£90k - £120k', sponsorship: true, aiScreening: true, applyMethod: 'INTERNAL', matchThreshold: 85
  },
  {
    id: 'job-102', internalId: 'REQ-2026-002', title: 'Frontend Architect (React)', company: 'FinTech Dynamics',
    location: 'Berlin, DE', type: 'Full-time', workModel: 'Remote', status: 'Active',
    applicants: 89, unreviewed: 12, postedAt: '2026-06-10', deadline: '2026-07-20',
    salary: '€80k - €110k', sponsorship: false, aiScreening: true, applyMethod: 'INTERNAL', matchThreshold: 90
  },
  {
    id: 'job-103', internalId: 'REQ-2026-003', title: 'Machine Learning Lead', company: 'Neural Systems',
    location: 'San Francisco, CA', type: 'Full-time', workModel: 'On-site', status: 'Paused',
    applicants: 45, unreviewed: 0, postedAt: '2026-05-15', deadline: '2026-06-30',
    salary: '$160k - $210k', sponsorship: true, aiScreening: false, applyMethod: 'EXTERNAL', matchThreshold: 80
  },
  {
    id: 'job-104', internalId: 'REQ-2026-004', title: 'DevOps Consultant', company: 'CloudOps Ltd',
    location: 'Nairobi, KE', type: 'Contract', workModel: 'Remote', status: 'Draft',
    applicants: 0, unreviewed: 0, postedAt: '-', deadline: '-',
    salary: '$80/hr', sponsorship: false, aiScreening: true, applyMethod: 'EMAIL', matchThreshold: 75
  },
  {
    id: 'job-105', internalId: 'REQ-2026-005', title: 'Product Manager', company: 'Innovate Global',
    location: 'Toronto, CA', type: 'Full-time', workModel: 'Hybrid', status: 'Closed',
    applicants: 210, unreviewed: 5, postedAt: '2026-04-01', deadline: '2026-05-31',
    salary: '$110k - $140k', sponsorship: true, aiScreening: true, applyMethod: 'INTERNAL', matchThreshold: 85
  }
];

// ============================================================================
// 2. MAIN ADMIN COMPONENT
// ============================================================================

export default function JobsManagement() {
  const [jobs, setJobs] = useState<AdminJob[]>(MOCK_JOBS);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  
  // Drawer & Modal States
  const [editingJob, setEditingJob] = useState<AdminJob | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // --- Derived State & Metrics ---
  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      const matchesSearch = job.title.toLowerCase().includes(search.toLowerCase()) || 
                            job.company.toLowerCase().includes(search.toLowerCase()) ||
                            job.internalId.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'All' || job.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [jobs, search, statusFilter]);

  const metrics = useMemo(() => ({
    total: jobs.length,
    active: jobs.filter(j => j.status === 'Active').length,
    applicants: jobs.reduce((acc, j) => acc + j.applicants, 0),
    unreviewed: jobs.reduce((acc, j) => acc + j.unreviewed, 0)
  }), [jobs]);

  // --- Handlers ---
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(new Set(filteredJobs.map(j => j.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const handleBulkAction = (action: string) => {
    alert(`Bulk ${action} executed for ${selectedIds.size} jobs.`);
    setSelectedIds(new Set());
  };

  // ============================================================================
  // RENDER HELPERS
  // ============================================================================

  const renderStatusBadge = (status: AdminJob['status']) => {
    const styles = {
      Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Draft: 'bg-slate-100 text-slate-700 border-slate-200',
      Paused: 'bg-amber-50 text-amber-700 border-amber-200',
      Closed: 'bg-red-50 text-red-700 border-red-200'
    };
    return (
      <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded-lg border ${styles[status]}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-slate-50 font-sans">
      
      {/* --- HEADER & METRICS --- */}
      <div className="shrink-0 p-6 lg:px-8 border-b border-slate-200 bg-white">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Briefcase className="w-6 h-6 text-blue-600" /> Job Requisitions
            </h1>
            <p className="text-sm font-bold text-slate-400 mt-1">Manage global postings, ATS routing, and AI screening rules.</p>
          </div>
          <button 
            onClick={() => setIsCreating(true)}
            className="px-5 py-2.5 bg-slate-900 text-white text-sm font-bold rounded-xl shadow-md hover:bg-slate-800 transition-all flex items-center gap-2 active:scale-95"
          >
            <Plus className="w-4 h-4" /> Create Requisition
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Postings', val: metrics.total, icon: BarChart3, color: 'text-blue-600 bg-blue-50' },
            { label: 'Active Live', val: metrics.active, icon: Globe, color: 'text-emerald-600 bg-emerald-50' },
            { label: 'Total Applicants', val: metrics.applicants, icon: Users, color: 'text-indigo-600 bg-indigo-50' },
            { label: 'Pending Review', val: metrics.unreviewed, icon: Clock, color: 'text-amber-600 bg-amber-50' },
          ].map((m, i) => (
            <div key={i} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex justify-between items-center">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{m.label}</p>
                <p className="text-2xl font-black text-slate-900 mt-0.5">{m.val}</p>
              </div>
              <div className={`p-2.5 rounded-xl ${m.color}`}><m.icon className="w-5 h-5" /></div>
            </div>
          ))}
        </div>
      </div>

      {/* --- TOOLBAR --- */}
      <div className="shrink-0 p-4 lg:px-8 bg-white border-b border-slate-200 flex flex-col sm:flex-row justify-between gap-4 z-10">
        
        {/* Left: Search & Filter */}
        <div className="flex items-center gap-3 flex-1">
          <div className="relative w-full max-w-sm group">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 group-focus-within:text-blue-600 transition-colors" />
            <input 
              type="text" placeholder="Search by title, company, or REQ ID..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
            />
          </div>
          
          <div className="relative flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
            <Filter className="w-4 h-4 text-slate-400 mr-2" />
            <select 
              value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-sm font-bold text-slate-700 outline-none cursor-pointer appearance-none pr-4"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Draft">Draft</option>
              <option value="Paused">Paused</option>
              <option value="Closed">Closed</option>
            </select>
            <ChevronDown className="w-3 h-3 text-slate-400 absolute right-3 pointer-events-none" />
          </div>
        </div>

        {/* Right: Bulk Actions (Conditional) */}
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-4">
            <span className="text-xs font-bold text-slate-500 mr-2">{selectedIds.size} selected</span>
            <button onClick={() => handleBulkAction('Pause')} className="px-3 py-1.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg text-xs font-bold hover:bg-amber-100 transition-colors">Pause</button>
            <button onClick={() => handleBulkAction('Close')} className="px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors">Close</button>
            <button onClick={() => handleBulkAction('Delete')} className="px-3 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-bold hover:bg-slate-900 transition-colors shadow-sm"><Trash2 className="w-3.5 h-3.5 inline-block mr-1" />Delete</button>
          </div>
        )}
      </div>

      {/* --- DATA GRID --- */}
      <div className="flex-1 overflow-auto custom-scrollbar p-6 lg:px-8">
        <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-4 w-12 text-center">
                  <input 
                    type="checkbox" 
                    checked={selectedIds.size === filteredJobs.length && filteredJobs.length > 0}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer" 
                  />
                </th>
                <th className="px-4 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Requisition</th>
                <th className="px-4 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Status</th>
                <th className="px-4 py-4 text-xs font-black text-slate-400 uppercase tracking-wider hidden md:table-cell">Details</th>
                <th className="px-4 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Pipeline</th>
                <th className="px-4 py-4 text-xs font-black text-slate-400 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400 font-bold text-sm">
                    No requisitions found matching your filters.
                  </td>
                </tr>
              ) : filteredJobs.map((job) => (
                <tr key={job.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-4 py-4 text-center">
                    <input 
                      type="checkbox" 
                      checked={selectedIds.has(job.id)}
                      onChange={() => handleSelectOne(job.id)}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer" 
                    />
                  </td>
                  
                  {/* Job Identity */}
                  <td className="px-4 py-4 min-w-[250px]">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">{job.internalId}</span>
                      <button 
                        onClick={() => setEditingJob(job)}
                        className="text-sm font-extrabold text-slate-900 hover:text-blue-600 text-left truncate leading-tight transition-colors"
                      >
                        {job.title}
                      </button>
                      <span className="text-xs font-semibold text-slate-500 mt-1 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5" /> {job.company}
                      </span>
                    </div>
                  </td>

                  {/* Status & Method */}
                  <td className="px-4 py-4">
                    <div className="flex flex-col items-start gap-2">
                      {renderStatusBadge(job.status)}
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                        {job.applyMethod === 'EXTERNAL' ? <LinkIcon className="w-3 h-3" /> : <FileText className="w-3 h-3" />}
                        {job.applyMethod}
                      </span>
                    </div>
                  </td>

                  {/* Details (Location, Salary) */}
                  <td className="px-4 py-4 hidden md:table-cell">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" /> {job.location} ({job.workModel})
                      </span>
                      <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5 text-slate-400" /> {job.salary}
                      </span>
                    </div>
                  </td>

                  {/* Pipeline Stats */}
                  <td className="px-4 py-4">
                    <div className="w-full max-w-[150px]">
                      <div className="flex justify-between text-xs font-bold mb-1.5">
                        <span className="text-slate-900">{job.applicants} Apps</span>
                        {job.unreviewed > 0 && <span className="text-amber-600">{job.unreviewed} New</span>}
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-blue-500 rounded-full" 
                          style={{ width: `${Math.min((job.applicants / 250) * 100, 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-4 text-right">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => setEditingJob(job)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Edit/View">
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors" title="Pause">
                        <PauseCircle className="w-4 h-4" />
                      </button>
                      <button className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ============================================================================
          3. SLIDE-OUT DRAWER (EDIT JOB / VIEW DETAILS)
          ============================================================================ */}
      
      {editingJob && (
        <>
          <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 transition-opacity" onClick={() => setEditingJob(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-2xl bg-white shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            
            {/* Drawer Header */}
            <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-start shrink-0">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{editingJob.internalId}</span>
                  {renderStatusBadge(editingJob.status)}
                </div>
                <h2 className="text-xl font-black text-slate-900 leading-tight">{editingJob.title}</h2>
                <p className="text-sm font-bold text-slate-500 mt-1 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4" /> {editingJob.company}
                </p>
              </div>
              <button onClick={() => setEditingJob(null)} className="p-2 text-slate-400 hover:bg-white hover:text-slate-900 border border-transparent hover:border-slate-200 rounded-full transition-all">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
              
              {/* AI & ATS Config Block */}
              <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-5 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10"><Sparkles className="w-24 h-24 text-indigo-600" /></div>
                <h3 className="text-sm font-black text-indigo-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Settings2 className="w-4 h-4" /> AI Screening Engine
                </h3>
                <div className="space-y-4 relative z-10">
                  <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-indigo-50 shadow-sm">
                    <div>
                      <p className="text-sm font-bold text-slate-700">Auto-Reject below Match Score</p>
                      <p className="text-[10px] font-semibold text-slate-500">Candidates below threshold skip manual review.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input type="number" defaultValue={editingJob.matchThreshold} className="w-16 p-2 text-center bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 outline-none focus:border-indigo-500" />
                      <span className="text-sm font-bold text-slate-400">%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-indigo-50 shadow-sm">
                    <div>
                      <p className="text-sm font-bold text-slate-700">AI Cover Letter Evaluation</p>
                      <p className="text-[10px] font-semibold text-slate-500">Extracts sentiment and technical tone.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" defaultChecked={editingJob.aiScreening} className="sr-only peer" />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                  </div>
                </div>
              </div>

              {/* General Config */}
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider mb-4 border-b border-slate-100 pb-2">Logistics & Compliance</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Work Model</label>
                    <select defaultValue={editingJob.workModel} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 outline-none focus:bg-white focus:border-blue-500">
                      <option>Remote</option><option>Hybrid</option><option>On-site</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Employment Type</label>
                    <select defaultValue={editingJob.type} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 outline-none focus:bg-white focus:border-blue-500">
                      <option>Full-time</option><option>Contract</option><option>Part-time</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Visa Sponsorship</label>
                    <select defaultValue={editingJob.sponsorship ? 'Yes' : 'No'} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 outline-none focus:bg-white focus:border-blue-500">
                      <option>Yes</option><option>No</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Application Routing</label>
                    <select defaultValue={editingJob.applyMethod} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 outline-none focus:bg-white focus:border-blue-500">
                      <option value="INTERNAL">Internal ATS Platform</option>
                      <option value="EXTERNAL">External URL Portal</option>
                      <option value="EMAIL">Email Delivery</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Danger Zone */}
              <div className="bg-red-50 border border-red-100 rounded-2xl p-4 flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-red-900">Danger Zone</h4>
                  <p className="text-xs font-medium text-red-700 mt-1">Closing this requisition will notify all {editingJob.applicants} applicants that the role has been filled. This cannot be undone.</p>
                  <button className="mt-3 px-4 py-2 bg-white text-red-600 border border-red-200 font-bold text-xs rounded-lg hover:bg-red-60 transition-colors shadow-sm">
                    Close Requisition
                  </button>
                </div>
              </div>

            </div>

            {/* Drawer Footer */}
            <div className="p-6 border-t border-slate-100 bg-white shrink-0 flex gap-3">
              <button onClick={() => setEditingJob(null)} className="px-6 py-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-bold rounded-xl transition-all shadow-sm">
                Cancel
              </button>
              <button className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow-[0_4px_14px_0_rgb(37,99,235,0.39)] transition-all active:scale-95">
                Save Changes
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
                <Plus className="w-5 h-5 text-blue-600" /> Create New Requisition
              </h2>
              <button onClick={() => setIsCreating(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-colors"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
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

            <div className="p-5 border-t border-slate-100 bg-white flex justify-end gap-3">
              <button onClick={() => setIsCreating(false)} className="px-6 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">Cancel</button>
              <button className="px-8 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-md hover:bg-blue-700 transition-all flex items-center gap-2">Publish Requisition <ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}