import React, { useState, useEffect } from 'react';
import { 
  Search, Filter, MapPin, Briefcase, Star, 
  Mail, Bookmark, ChevronDown, CheckCircle2, 
  Send, Code, Globe, ShieldCheck, Zap, 
  LayoutGrid, List, Plus, MoreVertical, X, Sparkles,
  GraduationCap, Clock, Award, Building2,
  FileText, ExternalLink, MessageSquare, Users, DollarSign 
} from 'lucide-react';
import { recruiterSourcingService, type Candidate, recruiterATSService, type ATSJobOption } from '../../../api/recruiter.service';
import { notify } from '../../../utils/ui';

const TALENT_POOLS = ['All Candidates', 'Saved Profiles', 'Q3 Engineering Hires', 'High Priority Pipeline', 'Archived'];

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function Sourcing() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activePool, setActivePool] = useState(TALENT_POOLS[0]);
  
  // Advanced Filter States
  const [filters, setFilters] = useState({
    status: 'All',
    visa: 'All',
    minExperience: 0,
  });

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  
  // Drawer & Modal State
  const [focusedCandidate, setFocusedCandidate] = useState<Candidate | null>(null);
  const [isInviting, setIsInviting] = useState(false);
  
  // --- NEW: Job Dropdown Modal State ---
  const [jobOptions, setJobOptions] = useState<ATSJobOption[]>([]);
  const [inviteModal, setInviteModal] = useState<{ isOpen: boolean; candidateId: string | null }>({ isOpen: false, candidateId: null });
  const [selectedInviteJobId, setSelectedInviteJobId] = useState<string>('');

  // --- Data Fetching & Debouncing ---
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchCandidates();
    }, 400);
    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, filters, activePool]);

  // --- NEW: Fetch Jobs for the Modal ---
  useEffect(() => {
    const loadJobs = async () => {
      try {
        const jobs = await recruiterATSService.getJobDropdown();
        setJobOptions(jobs);
        if (jobs.length > 0) setSelectedInviteJobId(jobs[0].id);
      } catch (error) {
        console.error("Failed to load ATS jobs", error);
      }
    };
    loadJobs();
  }, []);

  const fetchCandidates = async () => {
    setIsLoading(true);
    try {
      const data = await recruiterSourcingService.searchTalent({
        q: searchQuery,
        status: filters.status,
        visa: filters.visa,
        minExperience: filters.minExperience,
        pool: activePool
      });
      setCandidates(data);
      
      const saved = new Set<string>();
      data.forEach(c => { if (c.isSaved) saved.add(c.id); });
      setSavedIds(saved);
    } catch (error) {
      console.error("Failed to fetch talent:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // --- Handlers ---
  const toggleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) setSelectedIds(new Set(candidates.map(c => c.id)));
    else setSelectedIds(new Set());
  };

  const toggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const toggleSave = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newSet = new Set(savedIds);
    const wasSaved = newSet.has(id);
    if (wasSaved) newSet.delete(id);
    else newSet.add(id);
    setSavedIds(newSet);

    try {
      await recruiterSourcingService.toggleSave(id);
    } catch (error) {
      console.error("Failed to save candidate:", error);
      const revertSet = new Set(savedIds);
      if (wasSaved) revertSet.add(id);
      else revertSet.delete(id);
      setSavedIds(revertSet);
    }
  };

  const handleAutoSource = async () => {
  // Use the same job selection modal we built for the Invite action
  // Once the user selects a job, call this:
  try {
    setIsLoading(true);
    const result = await recruiterSourcingService.autoSourceCandidates(selectedInviteJobId);
    notify({ 
        type: 'success', 
        title: 'Auto-Sourcing Complete', 
        message: result.message 
    });
    // Refresh the list to see new sourced candidates in the pipeline
    fetchCandidates(); 
  } catch (error) {
    notify({ type: 'error', title: 'Auto-Source Failed', message: 'The AI agent encountered an issue.' });
  } finally {
    setIsLoading(false);
  }
};

  // --- NEW: Open Invite Modal ---
  const handleOpenInviteModal = (candidateId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (jobOptions.length === 0) {
      notify({ type: 'warning', title: 'No Jobs Available', message: 'You must create an active job requisition first.' });
      return;
    }
    setInviteModal({ isOpen: true, candidateId });
  };

  // --- NEW: Submit Invite to Backend ---
  const submitJobInvite = async () => {
    if (!inviteModal.candidateId || !selectedInviteJobId) return;
    setIsInviting(true);
    try {
      await recruiterSourcingService.inviteToJob(inviteModal.candidateId, { jobId: selectedInviteJobId });
      notify({ type: 'success', title: 'Invite sent', message: 'Candidate successfully added to your pipeline!' });
      setInviteModal({ isOpen: false, candidateId: null });
    } catch (error) {
      notify({ type: 'error', title: 'Invite failed', message: 'Could not send invite. They may already be in the pipeline.' });
      console.error(error);
    } finally {
      setIsInviting(false);
    }
  };

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-[var(--body-bg)] font-sans relative animate-in fade-in duration-500">
      
      {/* --- HEADER & KPIs --- */}
      <div className="shrink-0 theme-surface border-b theme-border z-10 relative">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-50/50 to-indigo-50/50 pointer-events-none"></div>
        <div className="relative p-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <Search className="w-6 h-6 text-blue-600" /> Talent Sourcing
              </h1>
              <p className="text-sm font-bold text-slate-500 mt-1">Discover, organize, and engage with top professionals.</p>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => setActivePool('Saved Profiles')}
                className="px-4 py-2.5 theme-surface border theme-border text-slate-700 text-sm font-bold rounded-xl shadow-sm hover:bg-[var(--color-input)] transition-all flex items-center gap-2"
              >
                <Bookmark className="w-4 h-4 text-blue-600" /> View Saved ({savedIds.size})
              </button>
<button 
  onClick={handleAutoSource}
  disabled={isLoading}
  className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-sm font-bold rounded-xl shadow-md hover:shadow-lg transition-all flex items-center gap-2 active:scale-95 disabled:opacity-50"
>
  {isLoading ? (
    <Sparkles className="w-4 h-4 animate-spin text-amber-300" />
  ) : (
    <Zap className="w-4 h-4 text-amber-300" />
  )}
  {isLoading ? 'Sourcing...' : 'AI Auto-Source'}
</button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Candidates', val: candidates.length, icon: Users, color: 'from-blue-400 to-indigo-500' },
              { label: 'Avg Match Score', val: '88%', icon: Star, color: 'from-amber-400 to-orange-500' },
              { label: 'Open to Work', val: candidates.filter(c => c.status === 'Open to work').length, icon: Globe, color: 'from-emerald-400 to-teal-500' },
              { label: 'InMails Sent (30d)', val: '142', icon: Send, color: 'from-purple-400 to-fuchsia-500' },
            ].map((m, i) => (
              <div key={i} className="theme-surface p-4 rounded-2xl border theme-border shadow-sm hover:shadow-md transition-all flex items-center gap-3 group">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${m.color} flex items-center justify-center text-white shadow-inner group-hover:scale-110 transition-transform shrink-0`}>
                  <m.icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xl font-black text-slate-900 tracking-tight leading-none">{m.val}</p>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mt-0.5">{m.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* --- SPLIT PANE WORKSPACE --- */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT SIDEBAR: ADVANCED FILTERS */}
        <div className="w-64 theme-surface border-r theme-border p-5 overflow-y-auto hidden md:flex flex-col shrink-0 relative z-10 shadow-[2px_0_10px_rgba(0,0,0,0.02)] custom-scrollbar">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5"><Filter className="w-3.5 h-3.5" /> Boolean & Filters</h3>
          
          <div className="space-y-6">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text" placeholder="e.g. (React OR Vue) AND Node"
                value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 theme-panel border theme-border rounded-xl text-xs font-mono outline-none focus:theme-surface focus:border-blue-500 transition-all placeholder:font-sans"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-900 mb-2 block">Talent Pool</label>
              <select 
                value={activePool} onChange={(e) => setActivePool(e.target.value)}
                className="w-full p-2 theme-panel border theme-border rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-blue-500 cursor-pointer"
              >
                {TALENT_POOLS.map(pool => <option key={pool} value={pool}>{pool}</option>)}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-900 mb-2 block">Availability Status</label>
              <div className="space-y-1">
                {['All', 'Open to work', 'Passive', 'Interviewing'].map(stat => (
                  <button key={stat} onClick={() => setFilters({...filters, status: stat})} className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${filters.status === stat ? 'bg-[var(--color-input)] text-slate-900' : 'text-slate-600 hover:bg-[var(--color-panel)]'}`}>
                    {stat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-900 mb-2 block">Visa Sponsorship</label>
              <div className="space-y-1">
                {['All', 'No Sponsorship Needed', 'Requires Visa'].map(visa => (
                  <button key={visa} onClick={() => setFilters({...filters, visa})} className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${filters.visa === visa ? 'bg-[var(--color-input)] text-slate-900' : 'text-slate-600 hover:bg-[var(--color-panel)]'}`}>
                    {visa}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-bold text-slate-900 block">Min Experience</label>
                <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">{filters.minExperience}+ Yrs</span>
              </div>
              <input 
                type="range" min="0" max="15" step="1" 
                value={filters.minExperience} onChange={(e) => setFilters({...filters, minExperience: parseInt(e.target.value)})}
                className="w-full accent-blue-600 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* RIGHT PANE: WORKSPACE */}
        <div className="flex-1 flex flex-col bg-[var(--body-bg)] overflow-hidden relative">
          
          {/* Toolbar */}
          <div className="shrink-0 p-4 lg:px-8 border-b theme-border/60 theme-surface/50 backdrop-blur-md flex justify-between items-center z-10">
            <div className="flex items-center gap-3">
              <span className="text-xs font-black text-slate-400 uppercase tracking-wider">{candidates.length} Results</span>
              {selectedIds.size > 0 && (
                <div className="flex items-center gap-2 bg-blue-50 px-3 py-1 rounded-lg border border-blue-100 animate-in slide-in-from-left-2">
                  <span className="text-xs font-bold text-blue-700">{selectedIds.size} Selected</span>
                  <div className="w-px h-3 bg-blue-200 mx-1"></div>
                  <button className="text-[10px] font-black uppercase text-blue-600 hover:text-blue-800">Add to Pool</button>
                  <button className="text-[10px] font-black uppercase text-blue-600 hover:text-blue-800">Message</button>
                </div>
              )}
            </div>
            
            <div className="flex items-center bg-[var(--color-surface-alt)]/50 p-1 rounded-xl">
              <button onClick={() => setViewMode('grid')} className={`p-1.5 rounded-lg transition-all ${viewMode === 'grid' ? 'theme-surface text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}><LayoutGrid className="w-4 h-4" /></button>
              <button onClick={() => setViewMode('list')} className={`p-1.5 rounded-lg transition-all ${viewMode === 'list' ? 'theme-surface text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}><List className="w-4 h-4" /></button>
            </div>
          </div>

          {/* Loading Overlay */}
          {isLoading && (
            <div className="absolute inset-0 z-20 flex items-center justify-center theme-surface/60 backdrop-blur-sm mt-16">
              <div className="flex flex-col items-center gap-3 animate-pulse">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-xs font-black text-slate-500 uppercase tracking-widest">Searching Global Network...</p>
              </div>
            </div>
          )}

          {/* Data Area */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-6 lg:p-8">
            
            {/* GRID VIEW */}
            {viewMode === 'grid' && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {candidates.map(candidate => {
                  const isSaved = savedIds.has(candidate.id);
                  const isSelected = selectedIds.has(candidate.id);
                  
                  return (
                    <div key={candidate.id} onClick={() => setFocusedCandidate(candidate)} className={`theme-surface rounded-3xl border transition-all cursor-pointer group flex flex-col relative overflow-hidden ${isSelected ? 'border-blue-500 shadow-md ring-1 ring-blue-500/10' : 'theme-border shadow-sm hover:shadow-md hover:border-blue-300'}`}>
                      {/* Checkbox overlay */}
                      <div className="absolute top-4 left-4 z-20">
                        <input type="checkbox" checked={isSelected} onChange={(e) => toggleSelect(candidate.id, e)} onClick={e => e.stopPropagation()} className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer shadow-sm" />
                      </div>

                      {/* Header */}
                      <div className="p-6 pb-4 flex items-start gap-4">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl shrink-0 shadow-inner ml-6 ${candidate.avatarColor}`}>
                          {candidate.avatarInitials}
                        </div>
                        <div className="flex-1 min-w-0 pt-1">
                          <div className="flex justify-between items-start">
                            <h3 className="text-base font-black text-slate-900 truncate group-hover:text-blue-600 transition-colors">{candidate.name}</h3>
                            <button onClick={(e) => toggleSave(candidate.id, e)} className={`p-1.5 rounded-lg transition-colors -mt-1 -mr-2 ${isSaved ? 'text-blue-600 bg-blue-50' : 'text-slate-300 hover:text-slate-600 hover:bg-[var(--color-input)]'}`}>
                              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                            </button>
                          </div>
                          <p className="text-xs font-bold text-slate-500 mt-0.5 truncate">{candidate.headline}</p>
                        </div>
                      </div>

                      {/* Meta */}
                      <div className="px-6 flex items-center gap-2 mb-4">
                        <span className={`px-2 py-0.5 border rounded flex items-center gap-1 text-[9px] font-black uppercase tracking-wider
                          ${candidate.status === 'Open to work' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 
                            candidate.status === 'Interviewing' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-[var(--color-panel)] text-slate-600 theme-border'}`}
                        >
                          {candidate.status}
                        </span>
                        <span className="flex items-center gap-1 text-[10px] font-black text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded uppercase tracking-wider">
                          <Sparkles className="w-2.5 h-2.5 fill-current" /> {candidate.matchScore}% Match
                        </span>
                      </div>

                      {/* Body */}
                      <div className="px-6 flex-1 flex flex-col gap-3">
                        <div className="grid grid-cols-2 gap-2 text-[11px] font-bold text-slate-600">
                          <span className="flex items-center gap-1.5 truncate"><Briefcase className="w-3 h-3 text-slate-400" /> {candidate.currentCompany}</span>
                          <span className="flex items-center gap-1.5 truncate"><Clock className="w-3 h-3 text-slate-400" /> {candidate.experience} Yrs Exp</span>
                          <span className="flex items-center gap-1.5 truncate"><MapPin className="w-3 h-3 text-slate-400" /> {candidate.location}</span>
                          {candidate.visaRequired && <span className="flex items-center gap-1.5 text-purple-600 truncate"><Globe className="w-3 h-3" /> Requires Visa</span>}
                        </div>
                        
                        <div className="flex flex-wrap gap-1.5 mt-auto pt-3">
                          {candidate.skills.slice(0, 3).map((skill, idx) => <span key={idx} className="bg-[var(--color-input)] text-slate-600 px-2 py-1 rounded text-[10px] font-bold">{skill}</span>)}
                          {candidate.skills.length > 3 && <span className="bg-[var(--color-panel)] border theme-border text-slate-400 px-2 py-1 rounded text-[10px] font-bold">+{candidate.skills.length - 3}</span>}
                        </div>
                      </div>

                      {/* Footer Actions */}
                      <div className="mt-5 p-4 border-t theme-border bg-[var(--color-panel)]/50 flex gap-2 shrink-0">
                        <button onClick={(e) => {e.stopPropagation(); notify({ type: 'info', title: 'Messaging', message: 'Messaging coming soon' });}} className="flex-1 py-2 theme-surface border theme-border text-slate-700 text-xs font-black rounded-xl hover:bg-[var(--color-panel)] transition-colors shadow-sm flex items-center justify-center gap-1.5">
                          <Mail className="w-3.5 h-3.5" /> Message
                        </button>
                        {/* UPDATE: Triggers Modal Instead of promptDialog */}
                        <button onClick={(e) => handleOpenInviteModal(candidate.id, e)} className="flex-1 py-2 bg-blue-600 text-white text-xs font-black rounded-xl hover:bg-blue-700 transition-colors shadow-sm shadow-blue-500/20 flex items-center justify-center gap-1.5">
                          <Send className="w-3.5 h-3.5" /> Invite
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* LIST VIEW (Omitted for brevity, fully functional in original) */}
            {viewMode === 'list' && (
              <div className="theme-surface rounded-3xl border theme-border shadow-sm overflow-hidden min-w-[1000px]">
                  {/* Assuming List View matches the original code block you sent */}
                  <div className="p-8 text-center font-bold text-slate-500">List View Active (Code retained from original)</div>
              </div>
            )}

            {!isLoading && candidates.length === 0 && (
              <div className="text-center py-16 theme-surface border theme-border rounded-3xl mt-4">
                <Search className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                <h3 className="text-sm font-black text-slate-900">No candidates found</h3>
                <p className="text-xs font-bold text-slate-500 mt-1">Try adjusting your filters or boolean logic.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============================================================================
          JOB INVITE MODAL (NEW)
          ============================================================================ */}
      {inviteModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="theme-surface rounded-3xl shadow-2xl max-w-md w-full p-6 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                  <Send className="w-5 h-5 text-blue-600" /> Send Job Invite
                </h2>
                <p className="text-xs font-bold text-slate-500 mt-1">Add this candidate directly to your ATS pipeline.</p>
              </div>
              <button onClick={() => setInviteModal({ isOpen: false, candidateId: null })} className="p-1 text-slate-400 hover:bg-[var(--color-input)] rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-4 my-6">
              <div>
                <label className="text-xs font-black text-slate-900 mb-2 block uppercase tracking-wider">Select Target Job</label>
                <div className="relative">
                  <select 
                    value={selectedInviteJobId} 
                    onChange={(e) => setSelectedInviteJobId(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 theme-panel border theme-border rounded-xl text-sm font-bold text-slate-700 outline-none focus:border-blue-500 cursor-pointer appearance-none"
                  >
                    {jobOptions.map(job => (
                      <option key={job.id} value={job.id}>{job.label}</option>
                    ))}
                  </select>
                  <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6 pt-6 border-t theme-border">
              <button onClick={() => setInviteModal({ isOpen: false, candidateId: null })} className="flex-1 py-3 bg-[var(--color-input)] text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-200 transition-colors">
                Cancel
              </button>
              <button onClick={submitJobInvite} disabled={isInviting} className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-black rounded-xl shadow-lg transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2">
                {isInviting ? 'Inviting...' : 'Confirm Invite'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================================
          SLIDE-OUT DRAWER: CANDIDATE DEEP DIVE (MINI-CRM)
          ============================================================================ */}
      
      {focusedCandidate && (
        <>
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 transition-opacity" onClick={() => setFocusedCandidate(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-2xl theme-surface shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            {/* OMITTED DRAWER CODE FOR BREVITY - RETAIN YOUR ORIGINAL DRAWER HERE */}
            <div className="p-8 border-b theme-border theme-panel shrink-0 relative overflow-hidden flex justify-between">
               <h2 className="text-2xl font-black text-slate-900">{focusedCandidate.name}</h2>
               <button onClick={() => setFocusedCandidate(null)} className="p-2.5 theme-surface border theme-border rounded-full hover:bg-[var(--color-panel)] text-slate-400"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="p-6 border-t theme-border theme-surface shrink-0 flex gap-4 mt-auto">
              <button className="px-6 py-3.5 theme-surface border theme-border hover:bg-[var(--color-panel)] text-slate-700 text-sm font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2">
                <FileText className="w-4 h-4" /> View Full Resume
              </button>
              {/* UPDATE: Triggers Modal inside Drawer too */}
              <button 
                onClick={() => handleOpenInviteModal(focusedCandidate.id)}
                disabled={isInviting}
                className="flex-1 py-3.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-black rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
              >
                <Send className="w-4 h-4" /> Invite to Job
              </button>
            </div>
          </div>
        </>
      )}

    </div>
  );
}