import React, { useState, useMemo, useEffect } from 'react';
import { 
  Briefcase, Calendar, MapPin, DollarSign, Clock, CheckCircle2, 
  Sparkles, Loader2, Search, Inbox, ChevronRight, Target, 
  BarChart3, Layers, FileText, LayoutGrid, List, MoreVertical, 
  ArrowRight, X, Building2, BrainCircuit
} from 'lucide-react';
import { trackerService, type Application } from '../../../api/tracker.service';
import { notify } from '../../../utils/ui';

const PIPELINE_STAGES = ['Saved', 'Applied', 'Interviewing', 'Offered', 'Rejected'] as const;
type Stage = typeof PIPELINE_STAGES[number];

export default function ApplicationsPipeline() {
  // --- Core States ---
  const [applications, setApplications] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');

  // --- Drawer States ---
  const [focusedApp, setFocusedApp] = useState<Application | null>(null);
  const [drawerTab, setDrawerTab] = useState<'overview' | 'ai_coach' | 'timeline'>('overview');
  const [aiPrepText, setAiPrepText] = useState<string>('');
  const [isPrepLoading, setIsPrepLoading] = useState(false);

  // --- Hydration ---
  const fetchPipeline = async () => {
    setIsLoading(true);
    try {
      const appData = await trackerService.getPipeline();
      setApplications(appData || []);
    } catch (error) {
      console.error("Failed to load applications:", error);
      notify({ type: 'error', title: 'Error', message: 'Failed to load your pipeline.' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPipeline();
  }, []);

  // --- Actions ---
  const handleUpdateStage = async (id: string, newStatus: Stage, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    
    setApplications(prev => prev.map(a => {
      if (a.id === id) {
        return { 
          ...a, 
          status: newStatus, 
          history: [{ type: 'system', text: `Moved to ${newStatus}`, date: 'Just now' }, ...(a.history || [])] 
        };
      }
      return a;
    }));

    if (focusedApp?.id === id) {
      setFocusedApp(prev => prev ? { ...prev, status: newStatus } : null);
    }

    try {
      await trackerService.updateStatus(id, newStatus as any);
      notify({ type: 'success', title: 'Pipeline Updated', message: `Application moved to ${newStatus}` });
    } catch (err) {
      notify({ type: 'error', title: 'Update failed', message: 'Reverting changes.' });
      fetchPipeline(); 
    }
  };

  const handleTriggerAICoach = async () => {
    if (!focusedApp) return;
    setIsPrepLoading(true);
    try {
      const res = await trackerService.generateAIPrep({ 
        company: focusedApp.company, 
        role: focusedApp.role, 
        nextStep: focusedApp.nextStep?.title || 'General Interview' 
      });
      setAiPrepText(res.prepText);
    } catch (e) {
      setAiPrepText("Focus on demonstrating strong problem-solving skills and cultural alignment. Review the job description thoroughly and prepare STAR method responses for behavioral questions.");
    } finally {
      setIsPrepLoading(false);
    }
  };

  // --- Derived Data ---
  const filteredApps = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return applications.filter(a => 
      a.company.toLowerCase().includes(query) || 
      a.role.toLowerCase().includes(query)
    );
  }, [applications, searchQuery]);

  const metrics = useMemo(() => ({
    total: applications.length,
    active: applications.filter(a => ['Applied', 'Interviewing'].includes(a.status)).length,
    offers: applications.filter(a => a.status === 'Offered').length,
    saved: applications.filter(a => a.status === 'Saved').length
  }), [applications]);

  // --- Renders ---
  const renderMatchScore = (score: number) => {
    let color = 'text-emerald-600 bg-emerald-50 border-emerald-200';
    if (score < 70) color = 'text-amber-600 bg-amber-50 border-amber-200';
    if (score < 50) color = 'text-rose-600 bg-rose-50 border-rose-200';
    return <span className={`px-2 py-0.5 rounded-md border text-[10px] font-black ${color}`}>{score}% Match</span>;
  };

  const renderBoardColumn = (stage: Stage) => {
    const columnApps = filteredApps.filter(a => a.status === stage);
    
    return (
      <div key={stage} className="flex flex-col min-w-[300px] max-w-[350px] flex-1 rounded-2xl theme-surface border theme-border overflow-hidden">
        <div className="p-4 border-b theme-border theme-panel/50 backdrop-blur-sm flex justify-between items-center">
          <h3 className="font-black text-slate-800 text-sm tracking-wide uppercase">{stage}</h3>
          <span className="theme-surface px-2 py-1 rounded-lg text-xs font-black text-slate-500 shadow-sm border theme-border">{columnApps.length}</span>
        </div>
        
        <div className="p-3 flex-1 overflow-y-auto custom-scrollbar space-y-3">
          {columnApps.length === 0 ? (
            <div className="h-24 flex items-center justify-center border-2 border-dashed theme-border rounded-xl">
              <span className="text-xs font-bold text-slate-400">Empty</span>
            </div>
          ) : columnApps.map(app => (
            <div 
              key={app.id} 
              onClick={() => { setFocusedApp(app); setDrawerTab('overview'); setAiPrepText(''); }}
              className="theme-surface p-4 rounded-xl shadow-sm border theme-border hover:shadow-md hover:border-blue-400 transition-all cursor-pointer group"
            >
              <div className="flex justify-between items-start mb-3">
                <div className={`w-10 h-10 rounded-lg bg-linear-to-br ${app.logoGradient || 'from-slate-700 to-slate-900'} flex items-center justify-center text-white font-black shadow-inner shrink-0`}>
                  {app.company.charAt(0)}
                </div>
                
                <div className="relative group/menu">
                  <button onClick={(e) => e.stopPropagation()} className="p-1 text-slate-400 hover:theme-panel rounded-md transition-colors"><MoreVertical className="w-4 h-4" /></button>
                  <div className="absolute right-0 top-full mt-1 w-36 theme-surface border theme-border shadow-xl rounded-xl opacity-0 invisible group-hover/menu:opacity-100 group-hover/menu:visible transition-all z-20 overflow-hidden">
                    <div className="px-3 py-2 text-[10px] font-black text-slate-400 uppercase tracking-wider theme-panel border-b theme-border">Move to...</div>
                    {PIPELINE_STAGES.filter(s => s !== stage).map(s => (
                      <button key={s} onClick={(e) => handleUpdateStage(app.id, s, e)} className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors flex items-center justify-between">
                        {s} <ArrowRight className="w-3 h-3 opacity-50" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-black text-slate-900 text-sm leading-tight truncate" title={app.role}>{app.role}</h4>
                <p className="text-xs font-bold text-slate-500 mt-1 truncate">{app.company}</p>
              </div>

              <div className="mt-4 pt-3 border-t theme-border/50 flex items-center justify-between">
                {renderMatchScore(app.matchScore)}
                <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {app.appliedDate || 'Not Applied'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full flex flex-col h-[calc(100vh-4rem)] overflow-hidden font-sans bg-(--body-bg) relative">
      
      {/* --- HEADER & CONTROLS --- */}
      <div className="shrink-0 theme-surface border-b theme-border px-6 py-6 lg:px-10 z-10 shadow-sm relative">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-600/20"><Layers className="w-6 h-6" /></div>
              Career Pipeline
            </h1>
            <p className="text-sm font-bold text-slate-500 mt-2">Track, manage, and ace your applications all in one place.</p>
          </div>

          <div className="flex gap-3 sm:gap-6 theme-panel p-2 rounded-2xl border theme-border">
            <div className="px-4 py-2 text-center border-r theme-border">
              <p className="text-xl font-black text-slate-900 leading-none">{metrics.active}</p>
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider mt-1">Active</p>
            </div>
            <div className="px-4 py-2 text-center border-r theme-border">
              <p className="text-xl font-black text-blue-600 leading-none">{metrics.offers}</p>
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider mt-1">Offers</p>
            </div>
            <div className="px-4 py-2 text-center">
              <p className="text-xl font-black text-slate-900 leading-none">{metrics.saved}</p>
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider mt-1">Saved</p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="relative w-full sm:w-96 group">
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-blue-600 transition-colors" />
            <input 
              type="text" placeholder="Search companies or roles..."
              value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 theme-surface border theme-border rounded-xl text-sm font-bold text-slate-700 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all shadow-sm"
            />
          </div>

          <div className="flex theme-input p-1 rounded-xl shadow-inner w-full sm:w-auto">
            <button onClick={() => setViewMode('board')} className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-sm font-black flex items-center justify-center gap-2 transition-all ${viewMode === 'board' ? 'theme-surface text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              <LayoutGrid className="w-4 h-4" /> Board
            </button>
            <button onClick={() => setViewMode('list')} className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-sm font-black flex items-center justify-center gap-2 transition-all ${viewMode === 'list' ? 'theme-surface text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              <List className="w-4 h-4" /> List
            </button>
          </div>
        </div>
      </div>

      {/* --- MAIN WORKSPACE --- */}
      <div className="flex-1 overflow-hidden relative">
        {isLoading ? (
          <div className="h-full flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-blue-500" /></div>
        ) : filteredApps.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-8">
            <div className="w-20 h-20 theme-panel rounded-full flex items-center justify-center mb-4"><Inbox className="w-10 h-10 text-slate-300" /></div>
            <h3 className="text-xl font-black text-slate-900 mb-2">No applications found</h3>
            <p className="text-slate-500 font-medium max-w-sm">You haven't saved or applied to any roles matching this criteria yet.</p>
          </div>
        ) : viewMode === 'board' ? (
          
          <div className="h-full flex gap-6 p-6 lg:px-10 overflow-x-auto overflow-y-hidden custom-scrollbar items-start pb-10">
            {PIPELINE_STAGES.map(stage => renderBoardColumn(stage))}
          </div>

        ) : (
          
          <div className="h-full p-6 lg:px-10 overflow-y-auto custom-scrollbar">
            <div className="theme-surface rounded-2xl shadow-sm border theme-border overflow-hidden">
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead className="theme-panel border-b theme-border">
                  <tr>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider">Company & Role</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider">Logistics</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y theme-border/50">
                  {filteredApps.map(app => (
                    <tr key={app.id} onClick={() => { setFocusedApp(app); setDrawerTab('overview'); setAiPrepText(''); }} className="hover:theme-panel transition-colors cursor-pointer group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-lg bg-linear-to-br ${app.logoGradient || 'from-slate-700 to-slate-900'} flex items-center justify-center text-white font-black shadow-inner shrink-0`}>{app.company.charAt(0)}</div>
                          <div>
                            <h4 className="font-black text-slate-900 text-sm group-hover:text-blue-600 transition-colors">{app.role}</h4>
                            <p className="text-xs font-bold text-slate-500">{app.company}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-slate-400" /> {app.location}</p>
                          <p className="text-xs font-bold text-emerald-600 flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5 text-emerald-400" /> {app.salary}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${
                          app.status === 'Offered' ? 'bg-green-50 text-green-700 border-green-200' :
                          app.status === 'Interviewing' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                          app.status === 'Saved' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                          'theme-panel text-slate-600 theme-border'
                        }`}>{app.status}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><ChevronRight className="w-5 h-5" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* --- SLIDE-OUT DRAWER --- */}
      {focusedApp && (
        <>
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 transition-opacity" onClick={() => setFocusedApp(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full sm:w-[450px] lg:w-[500px] theme-surface shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            
            <div className="shrink-0 bg-slate-900 pt-8 pb-6 px-8 relative overflow-hidden text-white">
              <div className={`absolute inset-0 bg-linear-to-br ${focusedApp.logoGradient || 'from-blue-600/40 to-purple-600/40'} opacity-50 mix-blend-overlay`}></div>
              <button onClick={() => setFocusedApp(null)} className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors z-10"><X className="w-5 h-5" /></button>
              
              <div className="relative z-10">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center font-black text-2xl shadow-inner">
                    {focusedApp.company.charAt(0)}
                  </div>
                  <div>
                    <h2 className="text-xl font-black leading-tight">{focusedApp.role}</h2>
                    <p className="text-sm font-semibold text-slate-300 flex items-center gap-1 mt-1"><Building2 className="w-4 h-4" /> {focusedApp.company}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  {renderMatchScore(focusedApp.matchScore)}
                  <span className="px-2.5 py-1 bg-white/10 backdrop-blur-md rounded-md border border-white/20 text-[10px] font-black uppercase tracking-wider">{focusedApp.status}</span>
                </div>
              </div>
            </div>

            <div className="flex border-b theme-border px-6 shrink-0 theme-panel">
              {[
                { id: 'overview', label: 'Details & Actions' },
                { id: 'ai_coach', label: 'AI Interview Coach' },
                { id: 'timeline', label: 'Activity Spool' }
              ].map(tab => (
                <button 
                  key={tab.id} onClick={() => setDrawerTab(tab.id as any)}
                  className={`py-4 px-4 text-xs font-black uppercase tracking-wider transition-all border-b-2 ${drawerTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-(--body-bg)">
              
              {drawerTab === 'overview' && (
                <div className="space-y-6 animate-in fade-in">
                  
                  <div className="theme-surface p-5 rounded-2xl border theme-border shadow-sm">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Update Application Stage</label>
                    <div className="grid grid-cols-2 gap-2">
                      {PIPELINE_STAGES.map(s => (
                        <button 
                          key={s} onClick={() => handleUpdateStage(focusedApp.id, s)}
                          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border ${focusedApp.status === s ? 'bg-blue-50 border-blue-200 text-blue-700 shadow-sm ring-1 ring-blue-500/10' : 'theme-surface theme-border text-slate-600 hover:theme-panel'}`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="theme-surface p-5 rounded-2xl border theme-border shadow-sm space-y-3">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider border-b theme-border pb-2 mb-2">Logistics</h4>
                    <div className="flex justify-between items-center text-sm"><span className="text-slate-500 font-medium">Location</span><span className="font-bold text-slate-900">{focusedApp.location}</span></div>
                    <div className="flex justify-between items-center text-sm"><span className="text-slate-500 font-medium">Target Salary</span><span className="font-bold text-emerald-600">{focusedApp.salary}</span></div>
                    <div className="flex justify-between items-center text-sm"><span className="text-slate-500 font-medium">Applied On</span><span className="font-bold text-slate-900">{focusedApp.appliedDate || 'Not yet'}</span></div>
                  </div>

                  {focusedApp.documents?.length > 0 && (
                    <div className="theme-surface p-5 rounded-2xl border theme-border shadow-sm">
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-3">Submitted Payload</h4>
                      <div className="flex items-center gap-3 p-3 bg-blue-50/50 border border-blue-100 rounded-xl">
                        <FileText className="w-5 h-5 text-blue-500 shrink-0" />
                        <span className="text-sm font-bold text-blue-900 truncate">{focusedApp.documents[0]}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {drawerTab === 'ai_coach' && (
                <div className="space-y-6 animate-in fade-in">
                  <div className="bg-linear-to-br from-indigo-900 to-slate-900 p-6 rounded-3xl text-white shadow-xl relative overflow-hidden">
                    <div className="absolute -top-10 -right-10 opacity-20"><BrainCircuit className="w-40 h-40" /></div>
                    <div className="relative z-10">
                      <h3 className="text-lg font-black mb-2 flex items-center gap-2"><Sparkles className="w-5 h-5 text-indigo-400" /> Tactical Intelligence</h3>
                      <p className="text-xs text-indigo-200 font-medium leading-relaxed mb-6">Generate bespoke interview strategy tailored to {focusedApp.company}'s culture and this specific role.</p>
                      
                      {isPrepLoading ? (
                        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/10 flex flex-col items-center justify-center text-center">
                          <Loader2 className="w-6 h-6 animate-spin text-indigo-400 mb-3" />
                          <p className="text-xs font-bold text-indigo-100">Analyzing company telemetry & stage parameters...</p>
                        </div>
                      ) : aiPrepText ? (
                        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/10 shadow-inner">
                          <p className="text-sm font-semibold text-white leading-relaxed whitespace-pre-wrap">{aiPrepText}</p>
                        </div>
                      ) : (
                        <button onClick={handleTriggerAICoach} className="w-full py-3 bg-indigo-500 hover:bg-indigo-600 text-white font-black text-sm rounded-xl shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2">
                          <Target className="w-4 h-4" /> Generate Strategy Profile
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {drawerTab === 'timeline' && (
                <div className="animate-in fade-in theme-surface p-6 rounded-3xl border theme-border shadow-sm">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-6 flex items-center gap-1.5"><Clock className="w-4 h-4" /> Application History</h4>
                  {focusedApp.history?.length > 0 ? (
                    <div className="relative pl-5 space-y-6 before:absolute before:inset-0 before:ml-[9px] before:h-full before:w-0.5 before:bg-linear-to-b before:from-slate-200 before:to-transparent">
                      {focusedApp.history.map((event: any, i) => (
                        <div key={i} className="relative flex items-start gap-4">
                          <div className="absolute -left-[25px] w-6 h-6 rounded-full theme-surface border-2 border-blue-500 flex items-center justify-center shrink-0 z-10 shadow-sm">
                            <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                          </div>
                          <div className="theme-panel border theme-border p-3.5 rounded-xl flex-1 shadow-sm hover:border-blue-300 transition-colors">
                            <p className="text-xs font-bold text-slate-800 leading-snug">{event.text}</p>
                            <p className="text-[10px] font-black text-slate-400 uppercase mt-1.5 tracking-wider">{event.date}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Inbox className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                      <p className="text-xs font-bold text-slate-400">No activity recorded yet.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
            
          </div>
        </>
      )}

    </div>
  );
}