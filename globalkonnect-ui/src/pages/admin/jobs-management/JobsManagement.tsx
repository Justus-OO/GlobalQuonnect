import React, { useState, useMemo, useEffect } from 'react';
import { notify } from '../../../utils/ui'; 
import { AdminService } from '../../../api/admin.service'; // Ensure this path matches your project structure
import { 
  Briefcase, Search, Filter, ShieldAlert, CheckCircle2,
  MoreVertical, Edit3, Trash2, Eye, Users, Building2, 
  Settings2, Globe, Link as LinkIcon, FileText, ChevronRight, 
  Zap, Copy, Download, Layers, AlertTriangle, Database, X, Bot, 
  Server, ShieldCheck, Activity, History, Lock, RefreshCw,
  Code2, Loader2
} from 'lucide-react';

// ============================================================================
// 1. ADMIN-SPECIFIC TYPES
// ============================================================================

interface ComplianceData {
  isCompliant: boolean;
  issues: string[];
}

interface ApiSyncStatus {
  linkedin: 'Synced' | 'Failed' | 'Pending';
  indeed: 'Synced' | 'Failed' | 'Pending';
  internalBoard: 'Synced' | 'Failed' | 'Pending';
}

interface AdminSystemJob {
  id: string;
  systemReqId: string;
  title: string;
  department: string;
  owner: string;
  status: 'Published' | 'Pending Approval' | 'Flagged' | 'Archived';
  compliance: ComplianceData;
  apiSync: ApiSyncStatus;
  anomalyScore: number;
  createdAt: string;
  expiresAt: string;
  dataRegion: 'US-East' | 'EU-Central' | 'AF-South';
  lastAuditAt: string;
}

// ============================================================================
// 2. MAIN ADMIN COMPONENT
// ============================================================================

export default function AdminJobsManagement() {
  const [jobs, setJobs] = useState<AdminSystemJob[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // System Admin Filters
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [complianceFilter, setComplianceFilter] = useState<string>('All');
  const [syncFilter, setSyncFilter] = useState<string>('All');
  
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  
  // Drawer States
  const [editingJob, setEditingJob] = useState<AdminSystemJob | null>(null);
  const [drawerTab, setDrawerTab] = useState<'config' | 'compliance' | 'integrations' | 'audit' | 'danger'>('config');
  const [editForm, setEditForm] = useState({ systemReqId: '', dataRegion: '', owner: '' });

  // --- API Fetching via Service Layer ---
  const fetchJobs = async () => {
    setIsLoading(true);
    try {
      const data = await AdminService.SystemJobs.list();
      setJobs(data || []);
    } catch (err) {
      notify({ type: 'error', title: 'System Error', message: 'Could not load requisition records.' });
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
      const matchesSearch = job.systemReqId?.toLowerCase().includes(search.toLowerCase()) || 
                            job.title?.toLowerCase().includes(search.toLowerCase()) ||
                            job.owner?.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'All' || job.status === statusFilter;
      const matchesCompliance = complianceFilter === 'All' || 
                               (complianceFilter === 'Flagged' ? !job.compliance?.isCompliant : job.compliance?.isCompliant);
      
      const matchesSync = syncFilter === 'All' || 
                          (syncFilter === 'Failed' && job.apiSync ? Object.values(job.apiSync).includes('Failed') : true);
      
      return matchesSearch && matchesStatus && matchesCompliance && matchesSync;
    });
  }, [jobs, search, statusFilter, complianceFilter, syncFilter]);

  const metrics = useMemo(() => ({
    total: jobs.length,
    flagged: jobs.filter(j => !j.compliance?.isCompliant).length,
    syncFailures: jobs.filter(j => j.apiSync && Object.values(j.apiSync).includes('Failed')).length,
    pendingAuth: jobs.filter(j => j.status === 'Pending Approval').length
  }), [jobs]);

  // --- API Handlers via Service Layer ---
  const handleSystemAction = async (action: string, targetIds: string[] = Array.from(selectedIds)) => {
    if (targetIds.length === 0) return;
    
    try {
      await AdminService.SystemJobs.executeAction({ jobIds: targetIds, action });
      
      notify({ type: 'success', title: 'System Command', message: `Executed [${action}] on ${targetIds.length} records.` });
      setSelectedIds(new Set());
      fetchJobs(); // Refresh the grid
    } catch (err) {
      notify({ type: 'error', title: 'Action Failed', message: `Could not execute ${action}` });
    }
  };

  const handleCommitState = async () => {
    if (!editingJob) return;
    try {
      await AdminService.SystemJobs.updateConfig(editingJob.id, editForm);
      
      notify({ type: 'success', title: 'System Updated', message: 'Requisition config committed successfully.' });
      setEditingJob(null);
      fetchJobs();
    } catch (err) {
      notify({ type: 'error', title: 'Update Failed', message: 'Could not commit system state.' });
    }
  };

  const openEditDrawer = (job: AdminSystemJob) => {
    setEditingJob(job);
    setEditForm({
      systemReqId: job.systemReqId || '',
      dataRegion: job.dataRegion || 'US-East',
      owner: job.owner || ''
    });
    setDrawerTab('config');
  };

  const executeSingleDangerAction = (action: string) => {
    if (!editingJob) return;
    handleSystemAction(action, [editingJob.id]);
    setEditingJob(null);
  };

  // --- UI Helpers ---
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

  const renderStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      'Published': 'bg-emerald-50 text-emerald-700 border-emerald-200',
      'Pending Approval': 'bg-amber-50 text-amber-700 border-amber-200',
      'Flagged': 'bg-red-50 text-red-700 border-red-200',
      'Archived': 'bg-slate-100 text-slate-600 border-slate-200'
    };
    return (
      <span className={`px-2 py-0.5 text-[10px] font-black uppercase tracking-wider rounded border ${styles[status] || styles['Archived']}`}>
        {status}
      </span>
    );
  };

  const renderSyncDot = (status: string, label: string) => {
    const colors: Record<string, string> = {
      'Synced': 'bg-emerald-500',
      'Failed': 'bg-red-500 animate-pulse',
      'Pending': 'bg-amber-400'
    };
    return (
      <div className="flex items-center gap-1.5" title={`${label}: ${status}`}>
        <div className={`w-2 h-2 rounded-full ${colors[status] || 'bg-slate-300'}`} />
        <span className="text-[10px] font-bold text-slate-500">{label}</span>
      </div>
    );
  };

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-(--body-bg) font-sans">
      
      {/* --- HEADER & METRICS --- */}
      <div className="shrink-0 p-6 lg:px-8 border-b theme-border theme-surface z-10 relative">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Server className="w-6 h-6 text-indigo-600" /> Requisition Control Center
            </h1>
            <p className="text-sm font-bold text-slate-400 mt-1">Administer system compliance, API integrations, and data integrity.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={fetchJobs} className="px-4 py-2.5 theme-panel border theme-border text-slate-700 hover:theme-input text-sm font-bold rounded-xl transition-all flex items-center gap-2">
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} /> Force Global Sync
            </button>
            <button className="px-4 py-2.5 bg-slate-900 text-white text-sm font-bold rounded-xl shadow-md hover:bg-slate-800 transition-all flex items-center gap-2 active:scale-95">
              <Download className="w-4 h-4" /> Export System Logs
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Active Requisitions', val: metrics.total, icon: Database, color: 'text-blue-600 bg-blue-50' },
            { label: 'Compliance Flags', val: metrics.flagged, icon: ShieldAlert, color: metrics.flagged > 0 ? 'text-red-600 bg-red-50 border-red-200 border' : 'text-slate-400 bg-slate-50' },
            { label: 'API Sync Failures', val: metrics.syncFailures, icon: LinkIcon, color: metrics.syncFailures > 0 ? 'text-amber-600 bg-amber-50 border-amber-200 border' : 'text-slate-400 bg-slate-50' },
            { label: 'Pending Approvals', val: metrics.pendingAuth, icon: Lock, color: 'text-indigo-600 bg-indigo-50' },
          ].map((m, i) => (
            <div key={i} className={`p-4 rounded-2xl theme-surface shadow-sm flex flex-col justify-between transition-all group ${m.color.includes('border') ? m.color : 'border theme-border hover:border-indigo-300'}`}>
              <div className={`p-2.5 rounded-xl w-max mb-3 ${m.color.replace(/border.*/, '')} group-hover:scale-110 transition-transform`}><m.icon className="w-4 h-4" /></div>
              <div>
                <p className="text-2xl font-black text-slate-900 tracking-tight">{m.val}</p>
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider mt-0.5">{m.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* --- SPLIT PANE WORKSPACE --- */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT SIDEBAR: SYSTEM FILTERS */}
        <div className="w-64 theme-surface border-r theme-border p-5 overflow-y-auto hidden md:block shrink-0 relative z-10 shadow-[2px_0_10px_rgba(0,0,0,0.02)]">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5"><Filter className="w-3.5 h-3.5" /> System Query</h3>
          
          <div className="space-y-6">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text" placeholder="Search Sys-ID, owner..."
                value={search} onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 theme-panel border theme-border rounded-xl text-xs font-semibold outline-none focus:theme-surface focus:border-indigo-500 transition-all"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-900 mb-2 block">System Status</label>
              <div className="space-y-1">
                {['All', 'Published', 'Pending Approval', 'Flagged', 'Archived'].map(stat => (
                  <button key={stat} onClick={() => setStatusFilter(stat)} className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${statusFilter === stat ? 'theme-input text-indigo-700' : 'text-slate-600 hover:theme-panel'}`}>
                    {stat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-900 mb-2 block">Compliance State</label>
              <div className="space-y-1">
                {['All', 'Compliant', 'Flagged'].map(state => (
                  <button key={state} onClick={() => setComplianceFilter(state)} className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${complianceFilter === state ? 'theme-input text-indigo-700' : 'text-slate-600 hover:theme-panel'}`}>
                    {state}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-900 mb-2 block">API Integration Health</label>
              <div className="space-y-1">
                {['All', 'Healthy', 'Failed'].map(sync => (
                  <button key={sync} onClick={() => setSyncFilter(sync)} className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${syncFilter === sync ? 'theme-input text-indigo-700' : 'text-slate-600 hover:theme-panel'}`}>
                    {sync}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANE: DATA GRID */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 lg:p-8 bg-(--body-bg)">
          <div className="space-y-4">
            
            {/* Bulk Actions Ribbon */}
            {selectedIds.size > 0 && (
              <div className="bg-indigo-600 text-white px-4 py-2.5 rounded-2xl flex items-center justify-between animate-in slide-in-from-top-2 shadow-lg">
                <span className="text-sm font-bold flex items-center gap-2"><CheckCircle2 className="w-5 h-5" /> {selectedIds.size} records selected</span>
                <div className="flex gap-2">
                  <button onClick={() => handleSystemAction('Force Retry API Sync')} className="px-3 py-1.5 bg-indigo-500 hover:bg-indigo-400 rounded-lg text-xs font-bold transition-colors">Retry Sync</button>
                  <button onClick={() => handleSystemAction('Approve')} className="px-3 py-1.5 bg-indigo-500 hover:bg-indigo-400 rounded-lg text-xs font-bold transition-colors">Force Approve</button>
                  <button onClick={() => handleSystemAction('Quarantine')} className="px-3 py-1.5 theme-surface text-red-600 rounded-lg text-xs font-bold shadow-sm transition-colors">Quarantine</button>
                  <button onClick={() => handleSystemAction('Purge')} className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold shadow-sm transition-colors ml-2">Purge DB</button>
                </div>
              </div>
            )}

            {/* Rich Data Table */}
            <div className="theme-surface border theme-border rounded-3xl shadow-sm overflow-hidden min-w-[1000px]">
              <table className="w-full text-left border-collapse">
                <thead className="theme-panel border-b theme-border">
                  <tr>
                    <th className="px-4 py-4 w-12 text-center">
                      <input type="checkbox" checked={selectedIds.size === filteredJobs.length && filteredJobs.length > 0} onChange={toggleSelectAll} className="w-4 h-4 rounded border-slate-300 text-indigo-600 cursor-pointer" />
                    </th>
                    <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">System ID & Metadata</th>
                    <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Ownership & Region</th>
                    <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">API Sync State</th>
                    <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Security / Compliance</th>
                    <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Admin Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="py-16 text-center text-slate-400 font-bold text-sm">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />
                        Loading system data...
                      </td>
                    </tr>
                  ) : filteredJobs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-16 text-center text-slate-400 font-bold text-sm">No system records match your query.</td>
                    </tr>
                  ) : filteredJobs.map((job) => (
                    <tr key={job.id} className="hover:theme-panel/50 transition-colors group">
                      <td className="px-4 py-4 text-center">
                        <input type="checkbox" checked={selectedIds.has(job.id)} onChange={() => toggleSelect(job.id)} className="w-4 h-4 rounded border-slate-300 text-indigo-600 cursor-pointer" />
                      </td>
                      
                      {/* System Identity */}
                      <td className="px-4 py-4 cursor-pointer" onClick={() => openEditDrawer(job)}>
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-xl border shrink-0 ${!job.compliance?.isCompliant ? 'bg-red-50 border-red-200 text-red-500' : 'theme-panel theme-border text-slate-400'}`}>
                            {!job.compliance?.isCompliant ? <ShieldAlert className="w-4 h-4" /> : <Database className="w-4 h-4" />}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider font-mono bg-slate-100 px-1.5 py-0.5 rounded">{job.systemReqId}</span>
                              {renderStatusBadge(job.status)}
                            </div>
                            <h4 className="text-sm font-black text-slate-900 leading-tight group-hover:text-indigo-600 transition-colors">{job.title}</h4>
                            <p className="text-[10px] font-bold text-slate-500 mt-1 uppercase tracking-wider">Sys ID: {job.id}</p>
                          </div>
                        </div>
                      </td>

                      {/* Ownership & Region */}
                      <td className="px-4 py-4 cursor-pointer" onClick={() => openEditDrawer(job)}>
                        <div className="flex flex-col gap-1.5">
                          <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5 text-slate-400" /> {job.department}</span>
                          <div className="flex gap-1.5">
                            <span className="px-2 py-0.5 theme-input text-slate-600 text-[10px] font-bold rounded border theme-border flex items-center gap-1"><Users className="w-3 h-3" /> {job.owner}</span>
                            <span className="px-2 py-0.5 theme-input text-slate-600 text-[10px] font-bold rounded border theme-border">{job.dataRegion}</span>
                          </div>
                        </div>
                      </td>

                      {/* API Sync State */}
                      <td className="px-4 py-4 cursor-pointer" onClick={() => openEditDrawer(job)}>
                        <div className="flex flex-col gap-1.5">
                          {job.apiSync && (
                            <>
                              {renderSyncDot(job.apiSync.internalBoard, 'Core DB')}
                              {renderSyncDot(job.apiSync.linkedin, 'LinkedIn API')}
                              {renderSyncDot(job.apiSync.indeed, 'Indeed API')}
                            </>
                          )}
                        </div>
                      </td>

                      {/* Security / Compliance */}
                      <td className="px-4 py-4 cursor-pointer" onClick={() => openEditDrawer(job)}>
                        <div className="flex flex-col gap-1.5">
                          <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${!job.compliance?.isCompliant ? 'text-red-600' : 'text-emerald-600'}`}>
                            <ShieldCheck className="w-3.5 h-3.5" /> {job.compliance?.isCompliant ? 'Passed Audit' : 'Policy Violation'}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Anomaly Score:</span>
                            <div className="h-1.5 w-16 theme-input rounded-full overflow-hidden">
                              <div className={`h-full rounded-full ${job.anomalyScore > 75 ? 'bg-red-500' : job.anomalyScore > 30 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${job.anomalyScore}%` }}></div>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="View Raw JSON"><Code2 className="w-4 h-4" /></button>
                          <button onClick={() => openEditDrawer(job)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="System Config"><Settings2 className="w-4 h-4" /></button>
                          <button onClick={() => handleSystemAction('Quarantine', [job.id])} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Force Quarantine"><Lock className="w-4 h-4" /></button>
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
          3. SLIDE-OUT DRAWER (ADMIN CONFIG EDITOR)
          ============================================================================ */}
      
      {editingJob && (
        <>
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 transition-opacity" onClick={() => setEditingJob(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-2xl theme-surface shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            
            {/* Drawer Header */}
            <div className="p-6 border-b theme-border theme-panel flex justify-between items-start shrink-0 relative overflow-hidden">
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-1">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider font-mono bg-slate-200 px-1.5 py-0.5 rounded">{editingJob.id}</span>
                  {renderStatusBadge(editingJob.status)}
                  {!editingJob.compliance?.isCompliant && <span className="bg-red-100 text-red-700 text-[10px] font-black uppercase px-2 py-0.5 rounded flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Audit Failed</span>}
                </div>
                <h2 className="text-2xl font-black text-slate-900 leading-tight mb-2">{editingJob.title}</h2>
                <div className="flex gap-4">
                  <p className="text-xs font-bold text-slate-500 flex items-center gap-1.5"><Database className="w-3.5 h-3.5" /> Node: {editingJob.dataRegion}</p>
                  <p className="text-xs font-bold text-slate-500 flex items-center gap-1.5"><History className="w-3.5 h-3.5" /> Last Audit: {new Date(editingJob.lastAuditAt).toLocaleDateString()}</p>
                </div>
              </div>
              <button onClick={() => setEditingJob(null)} className="p-2 text-slate-400 hover:theme-surface hover:text-slate-900 rounded-full transition-all relative z-10 shadow-sm border border-transparent hover:theme-border">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Tabs */}
            <div className="flex border-b theme-border px-6 shrink-0 overflow-x-auto custom-scrollbar">
              {[
                { id: 'config', label: 'Sys Config' },
                { id: 'compliance', label: 'Compliance & Audit' },
                { id: 'integrations', label: 'API Routes' },
                { id: 'danger', label: 'Overrides' }
              ].map(tab => (
                <button 
                  key={tab.id} onClick={() => setDrawerTab(tab.id as any)}
                  className={`py-3 px-4 text-xs font-black uppercase tracking-wider transition-all border-b-2 whitespace-nowrap ${drawerTab === tab.id ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-700'}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Drawer Content Workspace */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-(--body-bg)">
              
              {/* TAB: SYSTEM CONFIG */}
              {drawerTab === 'config' && (
                <div className="space-y-6">
                  <div className="theme-surface p-5 rounded-2xl border theme-border shadow-sm grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Internal System ID</label>
                      <input type="text" readOnly value={editingJob.id} className="w-full p-2.5 bg-slate-50 border theme-border rounded-xl text-sm font-mono text-slate-500 outline-none cursor-not-allowed" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">ATS Display ID</label>
                      <input 
                        type="text" 
                        value={editForm.systemReqId} 
                        onChange={(e) => setEditForm({...editForm, systemReqId: e.target.value})}
                        className="w-full p-2.5 theme-panel border theme-border rounded-xl text-sm font-bold text-slate-700 outline-none focus:theme-surface focus:border-indigo-500" 
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Data Residency Region</label>
                      <select 
                        value={editForm.dataRegion} 
                        onChange={(e) => setEditForm({...editForm, dataRegion: e.target.value})}
                        className="w-full p-2.5 theme-panel border theme-border rounded-xl text-sm font-bold text-slate-700 outline-none focus:theme-surface focus:border-indigo-500 cursor-pointer">
                        <option value="US-East">US-East</option>
                        <option value="EU-Central">EU-Central</option>
                        <option value="AF-South">AF-South</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Assigned Owner UPN</label>
                      <input 
                        type="text" 
                        value={editForm.owner} 
                        onChange={(e) => setEditForm({...editForm, owner: e.target.value})}
                        className="w-full p-2.5 theme-panel border theme-border rounded-xl text-sm font-bold text-slate-700 outline-none focus:theme-surface focus:border-indigo-500" 
                      />
                    </div>
                  </div>

                  <div className="bg-amber-50 border border-amber-100 p-5 rounded-2xl">
                    <h4 className="text-sm font-black text-amber-900 flex items-center gap-1.5 mb-2"><Activity className="w-4 h-4" /> Anomaly Detection</h4>
                    <div className="flex items-center gap-4">
                      <div className="flex-1">
                        <div className="h-2 w-full bg-amber-200 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${editingJob.anomalyScore > 75 ? 'bg-red-500' : 'bg-amber-500'}`} style={{ width: `${editingJob.anomalyScore}%` }}></div>
                        </div>
                      </div>
                      <span className="text-xl font-black text-amber-900">{editingJob.anomalyScore}/100</span>
                    </div>
                    <p className="text-xs font-medium text-amber-700 mt-2">Score represents likelihood of bot-driven applications or fraudulent system manipulation based on IP velocity.</p>
                  </div>
                </div>
              )}

              {/* TAB: COMPLIANCE */}
              {drawerTab === 'compliance' && (
                <div className="space-y-6">
                  {!editingJob.compliance?.isCompliant && (
                    <div className="bg-red-50 border border-red-200 rounded-2xl p-5 mb-6">
                      <h4 className="text-sm font-black text-red-900 flex items-center gap-2 mb-3"><ShieldAlert className="w-4 h-4" /> Active Policy Violations</h4>
                      <ul className="space-y-2">
                        {editingJob.compliance?.issues.map((issue, idx) => (
                          <li key={idx} className="text-xs font-bold text-red-700 flex items-start gap-2">
                            <span className="mt-0.5">•</span> {issue}
                          </li>
                        ))}
                      </ul>
                      <button onClick={() => executeSingleDangerAction('Approve')} className="mt-4 px-4 py-2 bg-red-100 text-red-700 text-xs font-bold rounded-lg hover:bg-red-200 transition-colors">Acknowledge & Override</button>
                    </div>
                  )}

                  <div className="theme-surface p-0 rounded-2xl border theme-border shadow-sm overflow-hidden">
                    <div className="p-4 border-b theme-border bg-slate-50 flex justify-between items-center">
                      <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">System Audit Log</h3>
                      <button className="text-[10px] font-bold text-indigo-600 hover:underline">Download CSV</button>
                    </div>
                    <div className="divide-y theme-border text-xs font-medium text-slate-600">
                      <div className="p-4 flex gap-4">
                        <span className="text-slate-400 font-mono">System</span>
                        <span>User <strong className="text-slate-900">System.Auto</strong> generated logs.</span>
                      </div>
                      <div className="p-4 flex gap-4">
                        <span className="text-slate-400 font-mono">DB Log</span>
                        <span>Record verified via secure Webhook pipeline.</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: INTEGRATIONS */}
              {drawerTab === 'integrations' && editingJob.apiSync && (
                <div className="space-y-4">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2">Outbound API Webhooks</h3>
                  
                  {Object.entries(editingJob.apiSync).map(([platform, status]) => (
                    <div key={platform} className="theme-surface p-4 rounded-xl border theme-border shadow-sm flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-slate-100 rounded-lg"><Globe className="w-4 h-4 text-slate-600" /></div>
                        <div>
                          <p className="text-sm font-bold text-slate-900 capitalize">{platform} Gateway</p>
                          <div className="mt-1">{renderSyncDot(status as string, status as string)}</div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {status === 'Failed' && <button className="px-3 py-1.5 bg-indigo-50 text-indigo-600 text-[10px] font-bold rounded-lg border border-indigo-100 hover:bg-indigo-100 transition-colors">View Payload Error</button>}
                        <button onClick={() => executeSingleDangerAction('Force Retry API Sync')} className="px-3 py-1.5 theme-input text-slate-600 text-[10px] font-bold rounded-lg border theme-border hover:theme-panel transition-colors">Force Push</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB: DANGER ZONE */}
              {drawerTab === 'danger' && (
                <div className="bg-red-50 border border-red-200 rounded-3xl p-6">
                  <h4 className="text-sm font-black text-red-900 flex items-center gap-2 mb-4"><AlertTriangle className="w-5 h-5" /> Administrative Overrides</h4>
                  
                  <div className="space-y-4">
                    <div className="theme-surface p-4 rounded-2xl border border-red-100 shadow-sm flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-slate-900">Force Quarantine Record</p>
                        <p className="text-[10px] font-semibold text-slate-500 mt-0.5">Instantly detaches record from all external API gateways.</p>
                      </div>
                      <button onClick={() => executeSingleDangerAction('Quarantine')} className="px-4 py-2 bg-amber-50 text-amber-700 text-xs font-bold rounded-lg border border-amber-200 hover:bg-amber-100 transition-colors"><Lock className="w-4 h-4 inline mr-1"/> Quarantine</button>
                    </div>
                    
                    <div className="theme-surface p-4 rounded-2xl border border-red-100 shadow-sm flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-slate-900">Purge Record from DB</p>
                        <p className="text-[10px] font-semibold text-slate-500 mt-0.5">Hard delete bypassing soft-delete flags. Breaks relational integrity.</p>
                      </div>
                      <button onClick={() => executeSingleDangerAction('Purge')} className="px-4 py-2 bg-red-600 text-white text-xs font-bold rounded-lg shadow-sm hover:bg-red-700 transition-colors flex items-center gap-1.5"><Trash2 className="w-3.5 h-3.5" /> Purge Database</button>
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Drawer Footer */}
            <div className="p-6 border-t theme-border theme-surface shrink-0 flex gap-3 justify-between items-center">
               <button className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1"><Code2 className="w-4 h-4" /> View Raw JSON</button>
              <div className="flex gap-3">
                <button onClick={() => setEditingJob(null)} className="px-6 py-2.5 theme-surface border theme-border hover:theme-panel text-slate-700 text-sm font-bold rounded-xl transition-all shadow-sm">
                  Close
                </button>
                <button onClick={handleCommitState} className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-black tracking-wide rounded-xl shadow-[0_4px_14px_0_rgb(79,70,229,0.39)] transition-all active:scale-95">
                  Commit State
                </button>
              </div>
            </div>
          </div>
        </>
      )}

    </div>
  );
}