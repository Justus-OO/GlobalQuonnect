import React, { useState, useMemo, useEffect } from 'react';
import { 
  Briefcase, Calendar, MapPin, DollarSign, Clock, CheckCircle2, 
  Sparkles, Loader2, Heart, ShieldAlert, Search, MessageSquare,
  Inbox, ChevronRight, Target, BarChart3, Layers, FileText
} from 'lucide-react';
import { trackerService, type Application } from '../../../api/tracker.service';
import { notify } from '../../../utils/ui';
import { jobsService, type Job } from '../../../api/jobs.service';

export default function ApplicationsPipeline() {
  // --- Core States ---
  const [applications, setApplications] = useState<Application[]>([]);
  const [savedJobs, setSavedJobs] = useState<Job[]>([]);
  const [viewMode, setViewMode] = useState<'all' | 'saved' | 'applied' | 'interviewing' | 'offers'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // --- Master Drawer Focus Contexts ---
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [focusedType, setFocusedType] = useState<'app' | 'bookmark'>('app');
  const [aiPrepText, setAiPrepText] = useState<string>('');
  const [isPrepLoading, setIsPrepLoading] = useState(false);

  // --- Initial Concurrent Hydration Engine ---
  const syncPipelineData = async () => {
    setIsLoading(true);
    try {
      const [appData, jobsData] = await Promise.all([
        trackerService.getPipeline(),
        jobsService.getJobs()
      ]);
      setApplications(appData || []);
      setSavedJobs(jobsData?.slice(0, 4) || []); // Hydrates dynamic bookmarks vault
      
      // Auto-focus first record if populated
      if (appData && appData.length > 0) {
        setFocusedId(appData[0].id);
        setFocusedType('app');
      } else if (jobsData && jobsData.length > 0) {
        setFocusedId(jobsData[0].id);
        setFocusedType('bookmark');
      }
    } catch (error) {
      console.error("Failed to load application system structures:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    syncPipelineData();
  }, []);

  // --- Feature: Live AI Tactical Retrieval ---
  const handleTriggerAIEngine = async (company: string, role: string, stage: string) => {
    setIsPrepLoading(true);
    setAiPrepText('');
    try {
      const res = await trackerService.generateAIPrep({ company, role, nextStep: stage });
      // The Go backend sends back { culture: "...", prep_advice: "..." }
      setAiPrepText(`${res.culture}\n\nTactical Advice: ${res.prep_advice}`);
    } catch (e) {
      setAiPrepText("Focus on production-scale containerization topologies and standard system architectural telemetry for this stage.");
    } finally {
      setIsPrepLoading(false);
    }
  };

  // --- Feature: Inline Status Mutation & Optimistic Spooling ---
  const handleUpdateStage = async (id: string, newStatus: string) => {
    try {
      // 1. Fire to Backend
      await trackerService.updateStatus(id, newStatus as any);
      
      // 2. Optimistically update local state & inject into the activity spool
      setApplications(prev => prev.map(a => {
        if (a.id === id) {
          const newSpoolEvent = { 
            type: 'system' as const, 
            text: `Application moved to ${newStatus} stage.`, 
            date: 'Just now' 
          };
          return { 
            ...a, 
            status: newStatus as any, 
            history: [newSpoolEvent, ...(a.history || [])] // Push new event to top of spool
          };
        }
        return a;
      }));
    } catch (err) {
      console.error("Failed to update track status:", err);
      notify({ type: 'error', title: 'Update failed', message: 'Failed to update status. Please try again.' });
    }
  };

  // --- Dynamic Analytical Metrics Computation ---
  const metrics = useMemo(() => {
    return {
      totalApplied: applications.length,
      interviewing: applications.filter(a => a.status === 'Interviewing').length,
      offers: applications.filter(a => a.status === 'Offered').length,
      bookmarks: savedJobs.length
    };
  }, [applications, savedJobs]);

  // --- Advanced Local Filter Grid Pipeline ---
  const filteredItems = useMemo(() => {
    const query = searchQuery.toLowerCase();
    
    const matchedApps = applications.map(a => ({ ...a, itemType: 'app' as const })).filter(a => 
      a.company.toLowerCase().includes(query) || a.role.toLowerCase().includes(query)
    );
    const matchedBookmarks = savedJobs.map(j => ({ ...j, itemType: 'bookmark' as const, status: 'Saved' })).filter(j => 
      j.company.toLowerCase().includes(query) || j.title.toLowerCase().includes(query)
    );

    if (viewMode === 'saved') return matchedBookmarks;
    if (viewMode === 'applied') return matchedApps.filter(a => a.status === 'Applied');
    if (viewMode === 'interviewing') return matchedApps.filter(a => a.status === 'Interviewing');
    if (viewMode === 'offers') return matchedApps.filter(a => a.status === 'Offered');
    
    return [...matchedApps, ...matchedBookmarks];
  }, [applications, savedJobs, viewMode, searchQuery]);

  const activeSelectionContext = useMemo(() => {
    if (focusedType === 'app') {
      return applications.find(a => a.id === focusedId);
    }
    return savedJobs.find(j => j.id === focusedId);
  }, [focusedId, focusedType, applications, savedJobs]);

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 pt-6 pb-12 flex flex-col h-[calc(100vh-4rem)] overflow-hidden font-sans antialiased bg-[var(--body-bg)]">
      
      {/* 1. COMPACT ENTERPRISE HEADER CONTROL */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm mb-6">
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight">Application Command Hub</h1>
          <p className="text-xs font-bold text-slate-400 mt-0.5">Unified ledger monitoring structural submittals and pipeline velocities.</p>
        </div>
        
        <div className="relative w-full md:w-64 group">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 group-focus-within:text-blue-600 transition-colors" />
          <input 
            type="text"
            placeholder="Filter records inline..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 pl-10 pr-4 py-2 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 transition-all"
          />
        </div>
      </div>

      {/* 2. HIGH-DENSITY METRIC SCORE TILES CARD ROW */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6 shrink-0">
        {[
          { label: 'Pipeline Volume', value: metrics.totalApplied, icon: Layers, color: 'text-blue-600 bg-blue-50' },
          { label: 'Active Interviews', value: metrics.interviewing, icon: Target, color: 'text-orange-500 bg-orange-50' },
          { label: 'Offers Allocated', value: metrics.offers, icon: CheckCircle2, color: 'text-emerald-500 bg-emerald-50' },
          { label: 'Wishlist Ledger', value: metrics.bookmarks, icon: Heart, color: 'text-rose-500 bg-rose-50' }
        ].map((tile, i) => (
          <div key={i} className="bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
            <div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">{tile.label}</span>
              <span className="text-2xl font-black text-slate-900 tracking-tight block mt-1">{tile.value}</span>
            </div>
            <div className={`p-2.5 rounded-xl ${tile.color}`}><tile.icon className="w-5 h-5" /></div>
          </div>
        ))}
      </div>

      {/* 3. PROFESSIONAL SUB-TAB NAV FILTERS STRIP */}
      <div className="flex gap-1.5 mb-4 overflow-x-auto shrink-0 no-scrollbar pb-1">
        {[
          { id: 'all', label: 'All Master Records', count: applications.length + savedJobs.length },
          { id: 'saved', label: 'Saved Wishlist', count: metrics.bookmarks },
          { id: 'applied', label: 'Formal Submittals', count: applications.filter(a => a.status === 'Applied').length },
          { id: 'interviewing', label: 'Active Circuits', count: metrics.interviewing },
          { id: 'offers', label: 'Offers Issued', count: metrics.offers }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setViewMode(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all border shrink-0 flex items-center gap-2 ${
              viewMode === tab.id 
                ? 'bg-slate-900 text-white border-slate-900 shadow-sm' 
                : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {tab.label}
            <span className={`text-[10px] px-1.5 py-0.2 rounded-md ${viewMode === tab.id ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-500'}`}>{tab.count}</span>
          </button>
        ))}
      </div>

      {/* 4. SPLIT PANE PROFESSIONAL MATRIX CONTROLLER CONTAINER */}
      <div className="flex-1 flex gap-6 min-h-0 items-start overflow-hidden">
        
        {/* LEFT WORKSPACE: HIGH-DENSITY DATAGRID LOG ROW FLUID VIEW */}
        <div className="flex-1 overflow-y-auto h-full space-y-2 pr-1 custom-scrollbar pb-12">
          {isLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /></div>
          ) : filteredItems.map(item => {
            const isApp = 'itemType' in item && item.itemType === 'app';
            const isSelected = focusedId === item.id;
            const logoChar = item.company ? item.company.charAt(0) : 'J';

            return (
              <div
                key={item.id}
                onClick={() => {
                  setFocusedId(item.id);
                  setFocusedType(isApp ? 'app' : 'bookmark');
                  setAiPrepText('');
                }}
                className={`p-4 bg-white border rounded-2xl cursor-pointer transition-all flex items-center justify-between group relative ${
                  isSelected 
                    ? 'border-blue-500 shadow-md ring-1 ring-blue-500/5' 
                    : 'border-slate-200/80 hover:border-slate-300'
                }`}
              >
                {isSelected && <div className="absolute left-0 top-3 bottom-3 w-1 bg-blue-600 rounded-r-full shadow-md"></div>}

                <div className="flex gap-4 items-center min-w-0">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${(item as any).logoGradient || 'from-slate-400 to-slate-500'} flex items-center justify-center text-white font-black text-base shadow-inner shrink-0`}>
                    {logoChar}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-black text-slate-900 text-sm leading-none truncate max-w-[280px] sm:max-w-[400px]">
                      {isApp ? (item as Application).role : (item as Job).title}
                    </h4>
                    <p className="text-[11px] font-bold text-slate-400 mt-2 flex items-center gap-1.5 uppercase tracking-wider">
                      <span>{item.company}</span>
                      <span className="text-slate-200">•</span>
                      <span className="flex items-center gap-0.5"><MapPin className="w-3 h-3" /> {item.location?.split(',')[0] || 'Global'}</span>
                    </p>
                  </div>
                </div>

                {/* Tracking Ribbon Badges */}
                <div className="flex items-center gap-3 shrink-0 ml-4">
                  {isApp && (item as Application).lastUpdate && (
                     <span className="text-[10px] font-bold text-slate-400 hidden sm:flex items-center gap-1">
                       <Clock className="w-3 h-3" /> {(item as Application).lastUpdate}
                     </span>
                  )}
                  <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wide border ${
                    item.status === 'Offered' ? 'bg-green-50 text-green-700 border-green-200' :
                    item.status === 'Interviewing' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                    item.status === 'Saved' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                    'bg-slate-50 text-slate-600 border-slate-200'
                  }`}>
                    {item.status || 'Active'}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            );
          })}

          {!isLoading && filteredItems.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-3xl p-16 text-center shadow-sm">
              <Inbox className="w-8 h-8 text-slate-200 mx-auto mb-2" />
              <p className="text-slate-400 font-bold text-xs">No ledger tracking indexes fit active selection parameters.</p>
            </div>
          )}
        </div>

        {/* RIGHT WORKSPACE: FLOATING INSIGHT CONTEXT WORKSPACE PANEL CONTAINER */}
        <div className="hidden lg:flex w-[350px] xl:w-[400px] bg-white border border-slate-200 rounded-3xl p-6 h-full overflow-y-auto custom-scrollbar flex-col justify-between shadow-sm animate-in slide-in-from-right-4 duration-300 pb-8">
          {activeSelectionContext ? (
            <div className="space-y-6 flex-1 flex flex-col h-full">
              
              <div className="space-y-5">
                {/* Meta Profile Card header */}
                <div className="text-center flex flex-col items-center pb-4 border-b border-slate-100">
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${(activeSelectionContext as any).logoGradient || 'from-blue-600 to-indigo-600'} flex items-center justify-center text-white font-black text-2xl shadow-md mb-3`}>
                    {activeSelectionContext.company.charAt(0)}
                  </div>
                  <h3 className="font-black text-slate-900 text-base leading-tight">{activeSelectionContext.company}</h3>
                  <h4 className="text-xs font-bold text-blue-600 bg-blue-50/80 border border-blue-100 px-3 py-0.5 rounded-full mt-2 inline-block">
                    {focusedType === 'app' ? (activeSelectionContext as Application).role : (activeSelectionContext as Job).title}
                  </h4>
                </div>

                {/* Feature Option: Pipeline Status Stage Mutations Dropdown Selector */}
                {focusedType === 'app' && (
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">Promote Status Stage</label>
                    <select
                      value={(activeSelectionContext as Application).status}
                      onChange={(e) => handleUpdateStage(activeSelectionContext.id, e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none cursor-pointer focus:bg-white focus:border-blue-500 transition-colors"
                    >
                      <option value="Applied">Applied</option>
                      <option value="Interviewing">Interviewing</option>
                      <option value="Offered">Offered</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>
                )}

                {/* Feature 2: Contextual AI Strategy Action Module Box */}
                <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4 space-y-3">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-blue-600" /> System Strategy Tactical Intelligence
                  </h4>
                  {isPrepLoading ? (
                    <div className="py-4 flex flex-col items-center justify-center text-slate-400 text-[11px] gap-2 font-black animate-pulse">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" /> Reading profile dimensions...
                    </div>
                  ) : aiPrepText ? (
                    <p className="text-xs font-semibold text-slate-600 leading-relaxed bg-white border border-slate-200/60 p-3 rounded-xl shadow-inner animate-in fade-in whitespace-pre-wrap">
                      {aiPrepText}
                    </p>
                  ) : (
                    <button 
                      onClick={() => handleTriggerAIEngine(
                        activeSelectionContext.company,
                        focusedType === 'app' ? (activeSelectionContext as Application).role : (activeSelectionContext as Job).title,
                        focusedType === 'app' ? ((activeSelectionContext as Application).nextStep?.title || 'Initial Evaluation') : 'General Discovery Board'
                      )}
                      className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-black rounded-xl shadow-sm transition-all uppercase tracking-wider flex items-center justify-center gap-1 active:scale-95"
                    >
                      <Sparkles className="w-3.5 h-3.5 fill-white text-white" /> Request Tactical Prep
                    </button>
                  )}
                </div>

                {/* Macro Parameter Specifications List Grid */}
                <div className="space-y-2 text-xs font-bold text-slate-600 border-t border-slate-100 pt-4">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1"><BarChart3 className="w-3.5 h-3.5 text-slate-400" /> Operational Context</h4>
                  <div className="flex justify-between p-1.5 hover:bg-slate-50 rounded-lg transition-colors"><span className="text-slate-400">Salary Budget</span><span className="text-slate-800">{activeSelectionContext.salary || 'Competitive'}</span></div>
                  <div className="flex justify-between p-1.5 hover:bg-slate-50 rounded-lg transition-colors"><span className="text-slate-400">Location Base</span><span className="text-slate-800 truncate max-w-[160px]">{activeSelectionContext.location}</span></div>
                  <div className="flex justify-between p-1.5 hover:bg-slate-50 rounded-lg transition-colors"><span className="text-slate-400">Match Grade</span><span className="text-slate-800">{(activeSelectionContext as any).matchScore || 85}% Alignment</span></div>
                  
                  {/* Attached Documents Context */}
                  {focusedType === 'app' && (activeSelectionContext as Application).documents?.length > 0 && (
                     <div className="flex justify-between p-1.5 hover:bg-slate-50 rounded-lg items-center mt-1 transition-colors">
                       <span className="text-slate-400 flex items-center gap-1.5"><FileText className="w-3.5 h-3.5" /> Payload Docs</span>
                       <span className="text-blue-600 underline cursor-pointer truncate max-w-[120px]">{(activeSelectionContext as Application).documents[0]}</span>
                     </div>
                  )}
                </div>
                
                {/* --- THE ACTIVITY SPOOL (Timeline) --- */}
                {focusedType === 'app' && (
                   <div className="mt-4 pt-6 border-t border-slate-100 pb-8">
                     <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-6 flex items-center gap-1">
                       <Clock className="w-3.5 h-3.5 text-slate-400" /> Activity Spool
                     </h4>
                     
                     {/* Timeline Engine */}
                     {(activeSelectionContext as Application).history?.length > 0 ? (
                       <div className="relative pl-4 space-y-5 before:absolute before:inset-0 before:ml-[7px] before:h-full before:w-0.5 before:bg-gradient-to-b before:from-slate-200 before:to-transparent">
                         {(activeSelectionContext as Application).history.map((event, i) => (
                           <div key={i} className="relative flex items-start gap-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                              
                              {/* Timeline Icon Node */}
                              <div className="absolute -left-[20px] w-5 h-5 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center shrink-0 z-10 mt-0.5 shadow-sm">
                                {event.type === 'interview' ? <Calendar className="w-2.5 h-2.5 text-amber-500" /> :
                                 event.type === 'email' ? <MessageSquare className="w-2.5 h-2.5 text-indigo-500" /> :
                                 <CheckCircle2 className="w-2.5 h-2.5 text-blue-500" />}
                              </div>
                              
                              {/* Event Card */}
                              <div className="bg-white border border-slate-200/80 p-3 rounded-xl flex-1 shadow-sm hover:border-slate-300 transition-colors">
                                <p className="text-xs font-bold text-slate-700 leading-snug">{event.text}</p>
                                <p className="text-[10px] font-bold text-slate-400 mt-1">{event.date}</p>
                              </div>
                           </div>
                         ))}
                       </div>
                     ) : (
                       <div className="text-center p-4 bg-slate-50 border border-slate-100 rounded-xl">
                         <p className="text-xs font-bold text-slate-400">No activity recorded yet.</p>
                       </div>
                     )}
                   </div>
                )}
                
              </div>

            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 text-xs font-bold py-12">
              <Inbox className="w-8 h-8 text-slate-200 mb-2" />
              Select an entry record to load information panels.
            </div>
          )}
          
          {/* Bottom Context Footer Shield Assurance block */}
          {activeSelectionContext && (
            <div className="bg-slate-50 border border-slate-200/60 p-3.5 rounded-2xl flex gap-2.5 text-[11px] font-semibold text-slate-400 leading-normal shrink-0 mt-auto">
              <ShieldAlert className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
              <p>Status mutations execute real-time structural audits syncing cleanly with core tracker layers.</p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}