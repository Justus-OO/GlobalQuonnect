import React, { useState, useEffect } from 'react';
import { 
  Search, Filter, MapPin, Briefcase, Star, 
  Mail, Bookmark, ChevronDown, CheckCircle2, 
  Send, Code, Globe, ShieldCheck, Zap, 
  LayoutGrid, List, Plus, MoreVertical, X, Sparkles,
  GraduationCap, Clock, Award, Building2,
  FileText, ExternalLink, MessageSquare, Users, DollarSign 
} from 'lucide-react';
import { recruiterSourcingService,type Candidate } from '../../../api/recruiter.service';
import { notify, promptDialog } from '../../../utils/ui';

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
  
  // Drawer State
  const [focusedCandidate, setFocusedCandidate] = useState<Candidate | null>(null);
  const [isInviting, setIsInviting] = useState(false);

  // --- Data Fetching & Debouncing ---
  useEffect(() => {
    // Debounce the search so we don't spam the Go backend on every keystroke
    const delayDebounceFn = setTimeout(() => {
      fetchCandidates();
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, filters, activePool]);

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
      
      // Initialize saved state from backend response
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
    
    // Optimistic UI Update for instant feedback
    const newSet = new Set(savedIds);
    const wasSaved = newSet.has(id);
    if (wasSaved) newSet.delete(id);
    else newSet.add(id);
    setSavedIds(newSet);

    try {
      await recruiterSourcingService.toggleSave(id);
    } catch (error) {
      // Revert if API fails
      console.error("Failed to save candidate:", error);
      const revertSet = new Set(savedIds);
      if (wasSaved) revertSet.add(id);
      else revertSet.delete(id);
      setSavedIds(revertSet);
    }
  };

  const handleInviteToJob = async (candidateId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    promptDialog({
      title: 'Invite to Job',
      message: 'Enter the Job Requisition ID to invite this candidate to:',
      placeholder: 'REQ-123456',
      confirmText: 'Invite',
      cancelText: 'Cancel',
      onSubmit: async (jobId) => {
        setIsInviting(true);
        try {
          await recruiterSourcingService.inviteToJob(candidateId, jobId);
          notify({ type: 'success', title: 'Invite sent', message: 'Invite sent successfully!' });
        } catch (error) {
          notify({ type: 'error', title: 'Invite failed', message: 'Failed to send invite. Ensure the Job ID is correct.' });
          console.error(error);
        } finally {
          setIsInviting(false);
        }
      },
      onCancel: () => {},
    });
  };

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-[var(--body-bg)] font-sans relative animate-in fade-in duration-500">
      
      {/* --- HEADER & KPIs --- */}
      <div className="shrink-0 bg-white border-b border-slate-200 z-10 relative">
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
                className="px-4 py-2.5 bg-white border border-slate-200 text-slate-700 text-sm font-bold rounded-xl shadow-sm hover:bg-slate-50 transition-all flex items-center gap-2"
              >
                <Bookmark className="w-4 h-4 text-blue-600" /> View Saved ({savedIds.size})
              </button>
              <button className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-sm font-bold rounded-xl shadow-md hover:shadow-lg transition-all flex items-center gap-2 active:scale-95">
                <Zap className="w-4 h-4 text-amber-300" /> AI Auto-Source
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
              <div key={i} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex items-center gap-3 group">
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
        <div className="w-64 bg-white border-r border-slate-200 p-5 overflow-y-auto hidden md:flex flex-col shrink-0 relative z-10 shadow-[2px_0_10px_rgba(0,0,0,0.02)] custom-scrollbar">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5"><Filter className="w-3.5 h-3.5" /> Boolean & Filters</h3>
          
          <div className="space-y-6">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text" placeholder="e.g. (React OR Vue) AND Node"
                value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono outline-none focus:bg-white focus:border-blue-500 transition-all placeholder:font-sans"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-900 mb-2 block">Talent Pool</label>
              <select 
                value={activePool} onChange={(e) => setActivePool(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-blue-500 cursor-pointer"
              >
                {TALENT_POOLS.map(pool => <option key={pool} value={pool}>{pool}</option>)}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-900 mb-2 block">Availability Status</label>
              <div className="space-y-1">
                {['All', 'Open to work', 'Passive', 'Interviewing'].map(stat => (
                  <button key={stat} onClick={() => setFilters({...filters, status: stat})} className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${filters.status === stat ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50'}`}>
                    {stat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-900 mb-2 block">Visa Sponsorship</label>
              <div className="space-y-1">
                {['All', 'No Sponsorship Needed', 'Requires Visa'].map(visa => (
                  <button key={visa} onClick={() => setFilters({...filters, visa})} className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${filters.visa === visa ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50'}`}>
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
          <div className="shrink-0 p-4 lg:px-8 border-b border-slate-200/60 bg-white/50 backdrop-blur-md flex justify-between items-center z-10">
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
            
            <div className="flex items-center bg-slate-200/50 p-1 rounded-xl">
              <button onClick={() => setViewMode('grid')} className={`p-1.5 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}><LayoutGrid className="w-4 h-4" /></button>
              <button onClick={() => setViewMode('list')} className={`p-1.5 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}><List className="w-4 h-4" /></button>
            </div>
          </div>

          {/* Loading Overlay */}
          {isLoading && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/60 backdrop-blur-sm mt-16">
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
                    <div key={candidate.id} onClick={() => setFocusedCandidate(candidate)} className={`bg-white rounded-3xl border transition-all cursor-pointer group flex flex-col relative overflow-hidden ${isSelected ? 'border-blue-500 shadow-md ring-1 ring-blue-500/10' : 'border-slate-200 shadow-sm hover:shadow-md hover:border-blue-300'}`}>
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
                            <button onClick={(e) => toggleSave(candidate.id, e)} className={`p-1.5 rounded-lg transition-colors -mt-1 -mr-2 ${isSaved ? 'text-blue-600 bg-blue-50' : 'text-slate-300 hover:text-slate-600 hover:bg-slate-100'}`}>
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
                            candidate.status === 'Interviewing' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-50 text-slate-600 border-slate-200'}`}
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
                          {candidate.skills.slice(0, 3).map((skill, idx) => <span key={idx} className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-[10px] font-bold">{skill}</span>)}
                          {candidate.skills.length > 3 && <span className="bg-slate-50 border border-slate-200 text-slate-400 px-2 py-1 rounded text-[10px] font-bold">+{candidate.skills.length - 3}</span>}
                        </div>
                      </div>

                      {/* Footer Actions */}
                      <div className="mt-5 p-4 border-t border-slate-100 bg-slate-50/50 flex gap-2 shrink-0">
                        <button onClick={(e) => {e.stopPropagation(); notify({ type: 'info', title: 'Messaging', message: 'Messaging coming soon' });}} className="flex-1 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-black rounded-xl hover:bg-slate-50 transition-colors shadow-sm flex items-center justify-center gap-1.5">
                          <Mail className="w-3.5 h-3.5" /> Message
                        </button>
                        <button onClick={(e) => handleInviteToJob(candidate.id, e)} className="flex-1 py-2 bg-blue-600 text-white text-xs font-black rounded-xl hover:bg-blue-700 transition-colors shadow-sm shadow-blue-500/20 flex items-center justify-center gap-1.5">
                          <Send className="w-3.5 h-3.5" /> Invite
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* LIST VIEW */}
            {viewMode === 'list' && (
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-w-[1000px]">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-4 w-12 text-center"><input type="checkbox" checked={selectedIds.size === candidates.length && candidates.length > 0} onChange={toggleSelectAll} className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer" /></th>
                      <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Candidate Profile</th>
                      <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Current Status</th>
                      <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Logistics</th>
                      <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Top Skills</th>
                      <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {candidates.map((candidate) => (
                      <tr key={candidate.id} onClick={() => setFocusedCandidate(candidate)} className="hover:bg-slate-50 transition-colors cursor-pointer group">
                        <td className="px-4 py-4 text-center" onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={selectedIds.has(candidate.id)} onChange={(e) => toggleSelect(candidate.id, e as any)} className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer" /></td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 shadow-inner ${candidate.avatarColor}`}>{candidate.avatarInitials}</div>
                            <div>
                              <p className="text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors">{candidate.name}</p>
                              <p className="text-xs font-bold text-slate-500 mt-0.5">{candidate.headline}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`px-2 py-0.5 text-[9px] font-black uppercase tracking-wider rounded border block w-max mb-1.5 ${candidate.status === 'Open to work' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : candidate.status === 'Interviewing' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                            {candidate.status}
                          </span>
                          <span className="text-[10px] font-bold text-indigo-700 flex items-center gap-1"><Sparkles className="w-3 h-3" /> {candidate.matchScore}% Match</span>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-col gap-1 text-xs font-bold text-slate-600">
                            <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-slate-400" /> {candidate.location}</span>
                            <span className="flex items-center gap-1.5"><Briefcase className="w-3.5 h-3.5 text-slate-400" /> {candidate.experience} Yrs</span>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-1.5">
                            {candidate.skills.slice(0, 3).map((skill, idx) => <span key={idx} className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-[10px] font-bold">{skill}</span>)}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <button className="px-4 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-lg shadow-sm hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-all flex items-center gap-1.5 ml-auto">
                            Inspect <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!isLoading && candidates.length === 0 && (
              <div className="text-center py-16 bg-white border border-slate-200 rounded-3xl mt-4">
                <Search className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                <h3 className="text-sm font-black text-slate-900">No candidates found</h3>
                <p className="text-xs font-bold text-slate-500 mt-1">Try adjusting your filters or boolean logic.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============================================================================
          SLIDE-OUT DRAWER: CANDIDATE DEEP DIVE (MINI-CRM)
          ============================================================================ */}
      
      {focusedCandidate && (
        <>
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 transition-opacity" onClick={() => setFocusedCandidate(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-2xl bg-white shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            
            {/* Drawer Header Profile */}
            <div className="p-8 border-b border-slate-100 bg-slate-50 shrink-0 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-400 to-indigo-600 opacity-5 blur-3xl rounded-full pointer-events-none"></div>
              
              <div className="flex justify-between items-start mb-6 relative z-10">
                <div className={`w-20 h-20 rounded-2xl flex items-center justify-center font-black text-3xl shadow-md border-4 border-white ${focusedCandidate.avatarColor}`}>
                  {focusedCandidate.avatarInitials}
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={(e) => toggleSave(focusedCandidate.id, e)} className="p-2.5 bg-white border border-slate-200 rounded-full hover:bg-slate-50 transition-colors shadow-sm text-slate-400">
                    <Bookmark className={`w-5 h-5 ${savedIds.has(focusedCandidate.id) ? 'fill-blue-600 text-blue-600' : ''}`} />
                  </button>
                  <button onClick={() => setFocusedCandidate(null)} className="p-2.5 bg-white border border-slate-200 rounded-full hover:bg-slate-50 transition-colors shadow-sm text-slate-400">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-1">
                  <h2 className="text-2xl font-black text-slate-900 leading-tight">{focusedCandidate.name}</h2>
                  <span className={`px-2 py-0.5 border rounded flex items-center gap-1 text-[10px] font-black uppercase tracking-wider ${focusedCandidate.status === 'Open to work' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                    {focusedCandidate.status}
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-500">{focusedCandidate.headline}</p>
                <div className="flex flex-wrap gap-4 mt-4 text-xs font-bold text-slate-600">
                  <span className="flex items-center gap-1.5"><Building2 className="w-4 h-4 text-slate-400" /> {focusedCandidate.currentCompany}</span>
                  <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-slate-400" /> {focusedCandidate.location}</span>
                  <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-slate-400" /> Last active: {focusedCandidate.lastActive}</span>
                </div>
              </div>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-8 space-y-8 bg-[var(--body-bg)]">
              
              {/* AI Analysis Block */}
              <div className="bg-indigo-900 text-white p-6 rounded-3xl shadow-lg border border-indigo-800 relative overflow-hidden">
                <div className="absolute right-0 top-0 p-4 opacity-20"><Sparkles className="w-24 h-24 text-indigo-400" /></div>
                <div className="relative z-10">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-16 h-16 rounded-full border-4 border-indigo-500 flex items-center justify-center bg-indigo-900 text-xl font-black text-emerald-400 shadow-inner">
                      {focusedCandidate.matchScore}
                    </div>
                    <div>
                      <h3 className="text-sm font-black uppercase tracking-wider text-indigo-300">AI Match Analysis</h3>
                      <p className="text-lg font-bold">Highly Recommended</p>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-indigo-100 leading-relaxed bg-white/10 p-4 rounded-2xl border border-white/10">
                    "{focusedCandidate.aiSummary}"
                  </p>
                </div>
              </div>

              {/* Logistics Grid */}
              <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">Logistics & Expectations</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Expected Comp</span>
                    <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5"><DollarSign className="w-4 h-4 text-emerald-500" /> {focusedCandidate.expectedSalary}</span>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Experience</span>
                    <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5"><Briefcase className="w-4 h-4 text-blue-500" /> {focusedCandidate.experience} Years</span>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Visa Requirement</span>
                    <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5"><Globe className="w-4 h-4 text-purple-500" /> {focusedCandidate.visaRequired ? 'Sponsorship Required' : 'Authorized to Work'}</span>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Education</span>
                    <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5"><GraduationCap className="w-4 h-4 text-amber-500" /> {focusedCandidate.education}</span>
                  </div>
                </div>
              </div>

              {/* Skills */}
              <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">Verified Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {focusedCandidate.skills.map((skill, idx) => (
                    <span key={idx} className="px-4 py-2 bg-blue-50 text-blue-700 rounded-xl text-xs font-bold border border-blue-100 flex items-center gap-1.5">
                      <Code className="w-3.5 h-3.5" /> {skill}
                    </span>
                  ))}
                </div>
              </div>
              
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-6 border-t border-slate-200 bg-white shrink-0 flex gap-4">
              <button className="px-6 py-3.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2">
                <FileText className="w-4 h-4" /> View Full Resume
              </button>
              <button 
                onClick={() => handleInviteToJob(focusedCandidate.id)}
                disabled={isInviting}
                className="flex-1 py-3.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-black rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
              >
                <Send className="w-4 h-4" /> {isInviting ? 'Sending...' : 'Send Invite Request'}
              </button>
            </div>

          </div>
        </>
      )}

    </div>
  );
}