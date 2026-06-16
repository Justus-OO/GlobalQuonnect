import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, Filter, Plus, LayoutGrid, List as ListIcon, 
  MoreVertical, Calendar, Clock, Building2, MapPin, 
  DollarSign, Briefcase, FileText, MessageSquare, Bookmark,
  Sparkles, CheckCircle2, X, ChevronRight, Loader2
} from 'lucide-react';
import { trackerService, type Application } from '../../../api/tracker.service';

const COLUMNS: Application['status'][] = ['Saved', 'Applied', 'Interviewing', 'Offered'];

export default function ApplicationsSearch() {
  // --- Live Data States ---
  const [applications, setApplications] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // --- UI States ---
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  
  // --- AI States ---
  const [aiPrep, setAiPrep] = useState<{culture: string, prep_advice: string} | null>(null);
  const [isPrepLoading, setIsPrepLoading] = useState(false);

  // --- 1. Load Pipeline on Mount ---
  useEffect(() => {
    const fetchPipeline = async () => {
      try {
        const data = await trackerService.getPipeline();
        setApplications(data || []);
      } catch (error) {
        console.error("Failed to load pipeline:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchPipeline();
  }, []);

  // Clear AI prep when selecting a new app
  useEffect(() => {
    setAiPrep(null);
  }, [selectedApp?.id]);

  // --- 2. Dynamic Metrics ---
  const metrics = useMemo(() => {
    return {
      totalActive: applications.filter(a => a.status !== 'Rejected' && a.status !== 'Saved').length,
      interviews: applications.filter(a => a.status === 'Interviewing').length,
      offers: applications.filter(a => a.status === 'Offered').length,
      saved: applications.filter(a => a.status === 'Saved').length,
    };
  }, [applications]);

  // --- 3. Filtered Data ---
  const filteredApps = useMemo(() => {
    return applications.filter(app => 
      app.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.role.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery, applications]);

  // --- 4. Handlers ---
  const handleStatusChange = async (appId: string, newStatus: Application['status']) => {
    // Optimistic UI update
    setApplications(prev => prev.map(app => 
      app.id === appId ? { ...app, status: newStatus } : app
    ));
    
    // Update drawer if it is currently open
    if (selectedApp?.id === appId) {
      setSelectedApp(prev => prev ? { ...prev, status: newStatus } : null);
    }

    try {
      await trackerService.updateStatus(appId, newStatus);
    } catch (error) {
      console.error("Failed to update status", error);
    }
  };

  const handleGeneratePrep = async () => {
    if (!selectedApp) return;
    setIsPrepLoading(true);
    try {
      const response = await trackerService.generateAiPrep(
        selectedApp.company, 
        selectedApp.role, 
        selectedApp.nextStep?.title || 'General Interview'
      );
      setAiPrep(response);
    } catch (error) {
      console.error("AI Prep failed", error);
    } finally {
      setIsPrepLoading(false);
    }
  };

  // Drag and Drop Helpers
  const handleDragStart = (e: React.DragEvent, appId: string) => {
    e.dataTransfer.setData('appId', appId);
  };

  const handleDrop = (e: React.DragEvent, targetStatus: Application['status']) => {
    e.preventDefault();
    const appId = e.dataTransfer.getData('appId');
    if (appId) {
      handleStatusChange(appId, targetStatus);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // Required to allow dropping
  };

  return (
    <div className="flex flex-col h-full min-h-[850px] animate-in fade-in duration-500 font-sans bg-[#f8fafc] relative overflow-hidden">
      
      {/* --- PAGE HEADER & METRICS --- */}
      <div className="px-8 pt-8 pb-4 shrink-0 max-w-[1600px] w-full mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Application Pipeline</h1>
            <p className="text-slate-500 font-medium mt-1">Manage and track your global job applications.</p>
          </div>
          <button className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-lg transition-all flex items-center gap-2 transform active:scale-95">
            <Plus className="w-5 h-5" /> Manual Entry
          </button>
        </div>

        {/* Top KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
              <Briefcase className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Active Apps</p>
              <h3 className="text-2xl font-extrabold text-slate-900">{metrics.totalActive}</h3>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center shrink-0">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Interviews</p>
              <h3 className="text-2xl font-extrabold text-slate-900">{metrics.interviews}</h3>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Offers</p>
              <h3 className="text-2xl font-extrabold text-slate-900">{metrics.offers}</h3>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 bg-slate-100 text-slate-600 rounded-xl flex items-center justify-center shrink-0">
              <Bookmark className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Saved Roles</p>
              <h3 className="text-2xl font-extrabold text-slate-900">{metrics.saved}</h3>
            </div>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex flex-1 items-center gap-2 px-3 w-full sm:w-auto">
            <Search className="w-5 h-5 text-slate-400 shrink-0" />
            <input 
              type="text" 
              placeholder="Search companies or roles..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-400 font-medium py-2"
            />
          </div>
          
          <div className="flex items-center gap-2 w-full sm:w-auto px-2">
            <div className="h-8 w-px bg-slate-200 mx-2 hidden sm:block"></div>
            <button className="p-2.5 text-slate-600 hover:bg-slate-50 rounded-xl font-medium text-sm flex items-center gap-2 border border-slate-200 hover:border-slate-300 transition-all">
              <Filter className="w-4 h-4" /> Filter
            </button>
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/60">
              <button 
                onClick={() => setViewMode('kanban')}
                className={`p-2 rounded-lg transition-all ${viewMode === 'kanban' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-900'}`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button 
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-900'}`}
              >
                <ListIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* --- MAIN CONTENT AREA --- */}
      <div className="flex-1 min-h-0 px-8 pb-8 max-w-[1600px] w-full mx-auto relative">
        
        {isLoading ? (
          <div className="h-full flex flex-col items-center justify-center">
            <Loader2 className="w-10 h-10 animate-spin text-blue-600 mb-4" />
            <p className="text-slate-500 font-bold">Loading pipeline...</p>
          </div>
        ) : (
          <>
            {/* KANBAN VIEW */}
            {viewMode === 'kanban' && (
              <div className="flex gap-6 h-full overflow-x-auto pb-4 custom-scrollbar snap-x">
                {COLUMNS.map(column => {
                  const columnApps = filteredApps.filter(app => app.status === column);
                  
                  return (
                    <div 
                      key={column} 
                      className="flex-none w-80 lg:w-96 flex flex-col snap-start"
                      onDrop={(e) => handleDrop(e, column)}
                      onDragOver={handleDragOver}
                    >
                      {/* Column Header */}
                      <div className="flex items-center justify-between mb-4 px-1">
                        <h3 className="font-bold text-slate-700 uppercase tracking-wider text-sm flex items-center gap-2">
                          {column === 'Saved' && <div className="w-2 h-2 rounded-full bg-slate-400"></div>}
                          {column === 'Applied' && <div className="w-2 h-2 rounded-full bg-blue-400"></div>}
                          {column === 'Interviewing' && <div className="w-2 h-2 rounded-full bg-amber-400"></div>}
                          {column === 'Offered' && <div className="w-2 h-2 rounded-full bg-emerald-400"></div>}
                          {column}
                        </h3>
                        <span className="bg-white border border-slate-200 text-slate-600 text-xs font-bold px-2.5 py-0.5 rounded-full shadow-sm">
                          {columnApps.length}
                        </span>
                      </div>

                      {/* Cards Container */}
                      <div className="flex-1 bg-slate-100/50 rounded-[2rem] border border-slate-200/60 p-3 overflow-y-auto custom-scrollbar flex flex-col gap-3 min-h-[200px]">
                        {columnApps.map(app => (
                          <div 
                            key={app.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, app.id)}
                            onClick={() => setSelectedApp(app)}
                            className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all cursor-pointer group active:scale-95"
                          >
                            <div className="flex justify-between items-start mb-3">
                              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${app.logoGradient || 'from-slate-400 to-slate-600'} flex items-center justify-center text-white font-bold text-lg shadow-sm`}>
                                {app.company.charAt(0)}
                              </div>
                              <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded-md border border-slate-100 uppercase truncate max-w-[80px]">{app.id.substring(0,8)}</span>
                            </div>
                            
                            <h4 className="font-extrabold text-slate-900 text-base leading-tight group-hover:text-blue-600 transition-colors">{app.role}</h4>
                            <p className="text-slate-500 font-medium text-sm mt-1">{app.company}</p>
                            
                            {app.nextStep && (
                              <div className="mt-4 pt-4 border-t border-slate-100">
                                <div className="flex items-start gap-2 text-xs font-bold text-slate-700 bg-amber-50 text-amber-900 p-2.5 rounded-xl border border-amber-100">
                                  <Calendar className="w-4 h-4 text-amber-600 shrink-0" />
                                  <span className="leading-tight">Next: {app.nextStep.title}</span>
                                </div>
                              </div>
                            )}
                            
                            <div className="flex justify-between items-center mt-4 text-xs font-medium text-slate-400">
                              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {app.lastUpdate}</span>
                              <span className="flex items-center gap-1 text-slate-600"><MapPin className="w-3.5 h-3.5" /> {app.location?.split(',')[0]}</span>
                            </div>
                          </div>
                        ))}

                        {columnApps.length === 0 && (
                          <div className="h-24 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center text-sm text-slate-400 font-medium">
                            Drop to move here
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* LIST VIEW (Data Table) */}
            {viewMode === 'list' && (
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden h-full flex flex-col">
                <div className="overflow-x-auto flex-1">
                  <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50 sticky top-0 z-10">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Company & Role</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Next Step</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Applied Date</th>
                        <th className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-100">
                      {filteredApps.map((app) => (
                        <tr key={app.id} onClick={() => setSelectedApp(app)} className="hover:bg-slate-50 transition-colors cursor-pointer group">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-4">
                              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${app.logoGradient || 'from-slate-400 to-slate-600'} flex items-center justify-center text-white font-bold text-lg shadow-sm shrink-0`}>
                                {app.company.charAt(0)}
                              </div>
                              <div>
                                <div className="font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors">{app.role}</div>
                                <div className="text-sm font-medium text-slate-500">{app.company}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border
                              ${app.status === 'Offered' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 
                                app.status === 'Interviewing' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                                app.status === 'Applied' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                app.status === 'Rejected' ? 'bg-red-50 text-red-700 border-red-200' :
                                'bg-slate-100 text-slate-700 border-slate-200'
                              }`}>
                              {app.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {app.nextStep ? (
                              <div className="text-sm font-bold text-slate-700 flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-amber-500" /> {app.nextStep.title}
                              </div>
                            ) : (
                              <span className="text-sm text-slate-400 font-medium">No actions scheduled</span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-500">
                            {app.appliedDate || 'Not applied yet'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <button className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors">
                              <MoreVertical className="w-5 h-5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

      </div>

      {/* --- SLIDE-OUT DETAILS PANEL --- */}
      {selectedApp && (
        <div 
          className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 transition-opacity"
          onClick={() => setSelectedApp(null)}
        ></div>
      )}
      
      <div className={`fixed top-0 right-0 h-full w-full max-w-xl bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col ${selectedApp ? 'translate-x-0' : 'translate-x-full'}`}>
        
        {selectedApp && (
          <>
            {/* Panel Header */}
            <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-start shrink-0 relative overflow-hidden">
              <div className={`absolute top-0 right-0 w-64 h-64 bg-gradient-to-br ${selectedApp.logoGradient || 'from-slate-400 to-slate-600'} opacity-5 blur-3xl -mr-10 -mt-10 rounded-full pointer-events-none`}></div>
              
              <div className="relative z-10 flex gap-4 items-center">
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${selectedApp.logoGradient || 'from-slate-400 to-slate-600'} flex items-center justify-center text-white font-bold text-3xl shadow-sm`}>
                  {selectedApp.company.charAt(0)}
                </div>
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900 leading-tight">{selectedApp.role}</h2>
                  <p className="text-slate-600 font-medium flex items-center gap-2 mt-1">
                    <Building2 className="w-4 h-4" /> {selectedApp.company}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedApp(null)}
                className="p-2 text-slate-400 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded-full shadow-sm transition-all relative z-10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Panel Scrollable Content */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8 bg-white">
              
              {/* Status Banner */}
              <div className={`p-4 rounded-2xl border flex items-center justify-between
                ${selectedApp.status === 'Offered' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 
                  selectedApp.status === 'Interviewing' ? 'bg-amber-50 border-amber-200 text-amber-900' :
                  selectedApp.status === 'Applied' ? 'bg-blue-50 border-blue-200 text-blue-900' :
                  selectedApp.status === 'Rejected' ? 'bg-red-50 border-red-200 text-red-900' :
                  'bg-slate-50 border-slate-200 text-slate-900'
                }`}>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider opacity-80 mb-0.5">Current Status</p>
                  <p className="font-extrabold text-lg">{selectedApp.status}</p>
                </div>
                {selectedApp.status === 'Interviewing' && <Calendar className="w-8 h-8 opacity-50" />}
                {selectedApp.status === 'Offered' && <Sparkles className="w-8 h-8 opacity-50" />}
              </div>

              {/* AI Interview Prep Panel */}
              {selectedApp.status !== 'Saved' && selectedApp.status !== 'Rejected' && (
                <div className="p-6 bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl border border-slate-700 shadow-lg text-white">
                  <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-blue-400" /> AI Strategy & Prep
                  </h3>
                  
                  {aiPrep ? (
                    <div className="space-y-4 animate-in fade-in duration-500">
                      <div className="bg-white/10 p-4 rounded-xl border border-white/5">
                        <p className="text-sm font-bold text-blue-300 mb-1">Company Culture</p>
                        <p className="text-sm text-slate-300 leading-relaxed">{aiPrep.culture}</p>
                      </div>
                      <div className="bg-amber-500/10 p-4 rounded-xl border border-amber-500/20">
                        <p className="text-sm font-bold text-amber-400 mb-1">Upcoming: {selectedApp.nextStep?.title || 'Interview'}</p>
                        <p className="text-sm text-slate-300 leading-relaxed">{aiPrep.prep_advice}</p>
                        <button className="mt-3 text-xs font-bold bg-white text-slate-900 px-4 py-2 rounded-lg hover:bg-slate-100 transition-colors w-full">Generate Mock Questions</button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white/10 p-5 rounded-xl border border-white/5 text-center">
                      <button 
                        onClick={handleGeneratePrep}
                        disabled={isPrepLoading}
                        className="text-sm font-bold bg-white text-slate-900 px-4 py-2.5 rounded-lg hover:bg-slate-100 transition-colors w-full flex items-center justify-center gap-2 disabled:opacity-70"
                      >
                        {isPrepLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        {isPrepLoading ? 'Analyzing Role...' : 'Generate AI Strategy'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Role Details */}
              <div>
                <h3 className="text-lg font-bold text-slate-900 mb-4">Job Details</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                    <MapPin className="w-5 h-5 text-slate-400 mb-2" />
                    <p className="text-xs font-bold text-slate-500 uppercase">Location</p>
                    <p className="font-semibold text-slate-900 mt-0.5">{selectedApp.location}</p>
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                    <DollarSign className="w-5 h-5 text-slate-400 mb-2" />
                    <p className="text-xs font-bold text-slate-500 uppercase">Target Salary</p>
                    <p className="font-semibold text-slate-900 mt-0.5">{selectedApp.salary}</p>
                  </div>
                </div>
              </div>

              {/* Documents */}
              <div>
                <h3 className="text-lg font-bold text-slate-900 mb-4 flex justify-between items-center">
                  Submitted Documents
                  <button className="text-sm text-blue-600 font-bold hover:underline">Add New</button>
                </h3>
                {selectedApp.documents?.length > 0 ? (
                  <div className="space-y-3">
                    {selectedApp.documents.map((doc, i) => (
                      <div key={i} className="flex items-center justify-between p-3 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors group">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5" />
                          </div>
                          <p className="text-sm font-bold text-slate-700 truncate max-w-[200px]">{doc}</p>
                        </div>
                        <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-blue-600 transition-colors" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 bg-slate-50 p-4 rounded-xl border border-slate-100 text-center font-medium">No documents attached.</p>
                )}
              </div>

              {/* Activity Timeline */}
              <div>
                <h3 className="text-lg font-bold text-slate-900 mb-6">Activity History</h3>
                <div className="relative pl-6 space-y-6 before:absolute before:inset-0 before:ml-[11px] before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
                  {selectedApp.history?.map((event, i) => (
                    <div key={i} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                      <div className="flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-slate-200 text-slate-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 absolute -left-[11px]">
                        {event.type === 'interview' && <Calendar className="w-3 h-3" />}
                        {event.type === 'email' && <MessageSquare className="w-3 h-3" />}
                        {event.type === 'system' && <CheckCircle2 className="w-3 h-3 text-blue-600" />}
                      </div>
                      <div className="w-full">
                        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm ml-4">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-slate-900 text-sm">{event.text}</span>
                            <span className="text-xs font-bold text-slate-400">{event.date}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Panel Sticky Footer */}
            <div className="p-6 border-t border-slate-100 bg-white shrink-0 flex gap-3">
              <button className="flex-1 py-3.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold rounded-xl transition-all shadow-sm">
                Edit Details
              </button>
              <button className="flex-1 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg transition-all focus:ring-4 focus:ring-blue-600/30">
                Update Status
              </button>
            </div>
          </>
        )}
      </div>

    </div>
  );
}