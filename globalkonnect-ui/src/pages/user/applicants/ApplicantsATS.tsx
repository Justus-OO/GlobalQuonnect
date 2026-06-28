import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, Filter, ChevronDown, Mail, FileText, 
  MoreHorizontal, Star, Briefcase, Calendar, 
  CheckCircle2, XCircle, Clock, Video, Sparkles,
  MapPin, Phone, MessageSquare, Download, X,
  ThumbsUp, ThumbsDown, AlertTriangle, Shield,
  ArrowRight, GripVertical, Plus, Loader2
} from 'lucide-react';
import { recruiterATSService, type Applicant, type ATSJobOption } from '../../../api/recruiter.service';
import { notify } from '../../../utils/ui';

// ============================================================================
// 1. TYPES & CONSTANTS
// ============================================================================

type PipelineStage = 'Sourced' | 'Screening' | 'Interview' | 'Offer' | 'Rejected';

const STAGES: { name: PipelineStage; color: string; icon: React.ReactNode; bg: string }[] = [
  { name: 'Sourced', color: 'border-blue-500', bg: 'bg-blue-50', icon: <Search className="w-4 h-4 text-blue-600" /> },
  { name: 'Screening', color: 'border-amber-500', bg: 'bg-amber-50', icon: <Clock className="w-4 h-4 text-amber-600" /> },
  { name: 'Interview', color: 'border-purple-500', bg: 'bg-purple-50', icon: <Video className="w-4 h-4 text-purple-600" /> },
  { name: 'Offer', color: 'border-emerald-500', bg: 'bg-emerald-50', icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" /> },
  { name: 'Rejected', color: 'border-rose-500', bg: 'bg-rose-50', icon: <XCircle className="w-4 h-4 text-rose-600" /> },
];

// ============================================================================
// 2. MAIN COMPONENT
// ============================================================================

export default function ApplicantsATS() {
  // --- Data States ---
  const [jobOptions, setJobOptions] = useState<ATSJobOption[]>([]);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [selectedJob, setSelectedJob] = useState<string>('');
  
  // --- Loading States ---
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);
  const [isLoadingApplicants, setIsLoadingApplicants] = useState(false);
  const [isUpdatingStage, setIsUpdatingStage] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false); // NEW: AI Loading State

  // --- UI & Filter States ---
  const [searchQuery, setSearchQuery] = useState('');
  const [minMatchScore, setMinMatchScore] = useState<number>(0);
  
  // --- Drawer States ---
  const [focusedApplicant, setFocusedApplicant] = useState<Applicant | null>(null);
  const [drawerTab, setDrawerTab] = useState<'ai' | 'resume' | 'scorecard'>('ai');
  const [targetStage, setTargetStage] = useState<PipelineStage | ''>('');

  // --- 1. Fetch Jobs on Mount ---
  useEffect(() => {
    const loadJobs = async () => {
      setIsLoadingJobs(true);
      try {
        const jobs = await recruiterATSService.getJobDropdown();
        setJobOptions(jobs);
        if (jobs.length > 0) {
          setSelectedJob(jobs[0].id);
        }
      } catch (error) {
        console.error("Failed to load ATS jobs", error);
      } finally {
        setIsLoadingJobs(false);
      }
    };
    loadJobs();
  }, []);

  // --- 2. Fetch Applicants when Selected Job Changes ---
  useEffect(() => {
    if (!selectedJob) return;
    
    const loadApplicants = async () => {
      setIsLoadingApplicants(true);
      try {
        const data = await recruiterATSService.getApplicants(selectedJob);
        // Normalize 'New' to 'Sourced' if backend returns it
        const normalized = data.map(app => ({
          ...app,
          stage: app.stage === 'New' ? 'Sourced' : app.stage
        }));
        setApplicants(normalized as Applicant[]);
      } catch (error) {
        console.error("Failed to load applicants", error);
      } finally {
        setIsLoadingApplicants(false);
      }
    };
    loadApplicants();
  }, [selectedJob]);

  // --- Filtering Logic ---
  const filteredApplicants = useMemo(() => {
    return applicants.filter(app => {
      const matchesSearch = app.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            app.currentRole.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesScore = app.matchScore >= minMatchScore;
      return matchesSearch && matchesScore;
    });
  }, [applicants, searchQuery, minMatchScore]);

  // --- API Handlers ---
  const handleStageChange = async (applicantId: string, newStage: PipelineStage) => {
    if (isUpdatingStage) return;
    setIsUpdatingStage(true);

    // Optimistic Update
    const previousState = [...applicants];
    setApplicants(prev => prev.map(app => app.id === applicantId ? { ...app, stage: newStage } : app));

    if (focusedApplicant && focusedApplicant.id === applicantId) {
      setFocusedApplicant({ ...focusedApplicant, stage: newStage });
    }

    try {
      await recruiterATSService.updateStage(applicantId, newStage);
      setTargetStage('');
    } catch (error) {
      console.error("Failed to update stage:", error);
      notify({ type: 'error', title: 'Update failed', message: 'Failed to update candidate stage. Reverting.' });
      setApplicants(previousState); // Revert on failure
    } finally {
      setIsUpdatingStage(false);
    }
  };

  const handleDownloadResume = async (applicantId: string) => {
    setIsDownloading(true);
    try {
      const response = await recruiterATSService.getResumeUrl(applicantId);
      if (response.url) {
        window.open(response.url, '_blank');
      } else {
        notify({ type: 'warning', title: 'Not found', message: 'Resume not found for this candidate.' });
      }
    } catch (error) {
      console.error("Failed to load resume:", error);
      notify({ type: 'error', title: 'Load failed', message: 'Error retrieving resume. It may not have been attached.' });
    } finally {
      setIsDownloading(false);
    }
  };

  // --- NEW: AI Analysis Handler ---
  const handleRunAIAnalysis = async () => {
    if (!focusedApplicant) return;
    setIsAnalyzing(true);
    try {
      const result = await recruiterATSService.analyzeApplicant(focusedApplicant.id);

      // Map the Go AIScreeningResult struct to our frontend aiAnalysis structure
      const updatedAiAnalysis = {
        summary: result.summary,
        pros: result.strengths || [],
        cons: result.gaps_and_weaknesses || [],
      };

      const updatedMatchScore = result.match_score;
      const autoAdvance = result.automated_action === 'AUTO_ADVANCE';

      // 1. Update the focused drawer applicant
      setFocusedApplicant(prev => prev ? {
        ...prev,
        matchScore: updatedMatchScore,
        aiAnalysis: updatedAiAnalysis,
        // If the backend auto-advanced them, mirror it instantly in the UI
        stage: autoAdvance && prev.stage === 'Sourced' ? 'Screening' : prev.stage
      } : null);

      // 2. Update the main Kanban board state
      setApplicants(prev => prev.map(app => 
        app.id === focusedApplicant.id ? { 
          ...app, 
          matchScore: updatedMatchScore, 
          aiAnalysis: updatedAiAnalysis,
          stage: autoAdvance && app.stage === 'Sourced' ? 'Screening' : app.stage
        } : app
      ));

      notify({ type: 'success', title: 'Analysis Complete', message: 'Gemini successfully evaluated this candidate.' });
    } catch (error) {
      console.error("AI Analysis failed:", error);
      notify({ type: 'error', title: 'Analysis Failed', message: 'Could not complete AI screening.' });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // --- Drag & Drop Handlers ---
  const handleDragStart = (e: React.DragEvent, applicantId: string) => {
    e.dataTransfer.setData('applicantId', applicantId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // Necessary to allow dropping
  };

  const handleDrop = (e: React.DragEvent, stageName: PipelineStage) => {
    e.preventDefault();
    const applicantId = e.dataTransfer.getData('applicantId');
    const applicant = applicants.find(a => a.id === applicantId);
    
    if (applicant && applicant.stage !== stageName) {
      handleStageChange(applicantId, stageName);
    }
  };

  // --- Render Helpers ---
  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    if (score >= 75) return 'text-blue-700 bg-blue-50 border-blue-200';
    return 'text-amber-700 bg-amber-50 border-amber-200';
  };

  if (isLoadingJobs) {
    return (
      <div className="flex-1 h-[calc(100vh-4rem)] flex items-center justify-center bg-[rgba(var(--accent-success-rgb),0.3)]">
        <div className="flex flex-col items-center gap-4 animate-pulse">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-black text-slate-500 tracking-widest uppercase">Initializing Pipeline...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-[rgba(var(--accent-success-rgb),0.3)] font-sans relative">
      
      {/* --- HEADER & ACTIVE JOB CONTEXT --- */}
      <div className="shrink-0 theme-surface border-b theme-border z-10 relative">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-50/50 to-indigo-50/50 pointer-events-none"></div>
        <div className="relative p-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                Applicant Tracking System
              </h1>
              <p className="text-sm font-bold text-slate-500 mt-1">Manage the end-to-end recruitment pipeline.</p>
            </div>
            
            {/* Job Selector Context */}
            <div className="flex items-center gap-3 theme-surface p-2 rounded-2xl border theme-border shadow-sm relative group">
              <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 shrink-0">
                <Briefcase className="w-5 h-5" />
              </div>
              <div className="pr-4">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Active Pipeline View</p>
                <select 
                  value={selectedJob} 
                  onChange={(e) => setSelectedJob(e.target.value)}
                  className="text-sm font-black text-slate-900 outline-none bg-transparent cursor-pointer hover:text-blue-600 transition-colors w-[220px] truncate appearance-none"
                >
                  {jobOptions.length === 0 ? (
                    <option value="" disabled>No Active Jobs Found</option>
                  ) : (
                    jobOptions.map(job => (
                      <option key={job.id} value={job.id}>{job.label}</option>
                    ))
                  )}
                </select>
              </div>
              <div className="pr-3 text-slate-300 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2"><ChevronDown className="w-4 h-4" /></div>
            </div>
          </div>

          {/* Quick Metrics Ribbon */}
          <div className="flex gap-6 mt-6 pt-6 border-t theme-border overflow-x-auto custom-scrollbar">
            <div className="flex items-center gap-2 shrink-0">
              <span className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-black text-sm">{filteredApplicants.length}</span>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Active</span>
            </div>
            <div className="w-px h-8 bg-[var(--color-surface-alt)] shrink-0"></div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="w-8 h-8 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center font-black text-sm">
                {filteredApplicants.filter(a => a.stage === 'Interview').length}
              </span>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Interviews Scheduled</span>
            </div>
            <div className="w-px h-8 bg-[var(--color-surface-alt)] shrink-0"></div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center font-black text-sm">
                {filteredApplicants.filter(a => a.stage === 'Offer').length}
              </span>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Offers Pending</span>
            </div>
          </div>
        </div>
      </div>

      {/* --- SPLIT PANE WORKSPACE --- */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT SIDEBAR: ADVANCED FILTERS */}
        <div className="w-64 theme-surface border-r theme-border p-5 overflow-y-auto hidden md:block shrink-0 relative z-10 shadow-[2px_0_10px_rgba(0,0,0,0.02)]">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5"><Filter className="w-3.5 h-3.5" /> Funnel Filters</h3>
          
          <div className="space-y-6">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text" placeholder="Search by name..."
                value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 theme-panel border theme-border rounded-xl text-xs font-semibold outline-none focus:theme-surface focus:border-blue-500 transition-all"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-bold text-slate-900 block flex items-center gap-1"><Sparkles className="w-3.5 h-3.5 text-indigo-500" /> Min AI Match Score</label>
                <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">{minMatchScore}%</span>
              </div>
              <input 
                type="range" min="0" max="100" step="5" 
                value={minMatchScore} onChange={(e) => setMinMatchScore(parseInt(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* RIGHT PANE: KANBAN BOARD */}
        <div className="flex-1 overflow-x-auto overflow-y-hidden p-6 custom-scrollbar bg-[var(--body-bg)] relative">
          
          {isLoadingApplicants && (
            <div className="absolute inset-0 z-20 flex items-center justify-center theme-surface/50 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-3 animate-pulse">
                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-xs font-black text-slate-500 uppercase tracking-widest">Loading Candidates...</p>
              </div>
            </div>
          )}

          <div className="flex gap-5 h-full min-w-max items-start">
            
            {STAGES.map((stage) => {
              const stageApplicants = filteredApplicants.filter(app => app.stage === stage.name);
              
              return (
                <div 
                  key={stage.name} 
                  className="w-[340px] flex flex-col h-full max-h-full"
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, stage.name)}
                >
                  
                  {/* Kanban Column Header */}
                  <div className={`px-4 py-3 rounded-t-2xl border border-b-0 theme-border border-t-4 ${stage.color} ${stage.bg} shrink-0 flex justify-between items-center`}>
                    <div className="flex items-center gap-2">
                      {stage.icon}
                      <h3 className="text-sm font-black text-slate-900">{stage.name}</h3>
                    </div>
                    <span className="theme-surface border theme-border text-slate-700 text-[10px] font-black px-2 py-0.5 rounded-full shadow-sm">
                      {stageApplicants.length}
                    </span>
                  </div>

                  {/* Kanban Column Body */}
                  <div className={`flex-1 theme-input/50 border border-t-0 theme-border rounded-b-2xl p-2.5 overflow-y-auto custom-scrollbar space-y-2.5 transition-colors`}>
                    
                    {stageApplicants.length === 0 ? (
                      <div className="text-center py-10 text-xs font-bold text-slate-400 border-2 border-dashed theme-border rounded-xl theme-surface/40">
                        Drop candidates here
                      </div>
                    ) : (
                      stageApplicants.map((applicant) => (
                        
                        // --- CANDIDATE CARD (DRAGGABLE) ---
                        <div 
                          key={applicant.id} 
                          draggable
                          onDragStart={(e) => handleDragStart(e, applicant.id)}
                          onClick={() => setFocusedApplicant(applicant)}
                          className={`theme-surface p-4 rounded-xl shadow-sm border theme-border hover:border-blue-400 hover:shadow-md transition-all cursor-grab active:cursor-grabbing group relative overflow-hidden ${isUpdatingStage ? 'opacity-50 pointer-events-none' : ''}`}
                        >
                          {/* Drag Handle Illusion */}
                          <div className="absolute left-0 top-0 bottom-0 w-1.5 theme-input group-hover:bg-blue-100 transition-colors flex items-center justify-center">
                            <GripVertical className="w-3 h-3 text-slate-300 opacity-0 group-hover:opacity-100" />
                          </div>

                          <div className="pl-2">
                            <div className="flex justify-between items-start mb-3">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm shadow-inner ${applicant.avatarColor}`}>
                                  {applicant.avatarInitials}
                                </div>
                                <div>
                                  <h4 className="text-sm font-black text-slate-900 leading-tight group-hover:text-blue-600 transition-colors">{applicant.name}</h4>
                                  <p className="text-[10px] font-bold text-slate-500 mt-0.5 truncate max-w-[160px]">{applicant.currentRole}</p>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-col gap-2 mb-3">
                              <div className="flex items-center gap-2">
                                <span className={`px-2 py-0.5 border rounded flex items-center gap-1 text-[9px] font-black uppercase tracking-wider ${getScoreColor(applicant.matchScore)}`}>
                                  <Sparkles className="w-2.5 h-2.5 fill-current" /> {applicant.matchScore}% Match
                                </span>
                                <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1"><Briefcase className="w-3 h-3" /> {applicant.experience}</span>
                              </div>
                              {applicant.interviewDate && (
                                <span className="bg-purple-50 border border-purple-100 text-purple-700 text-[10px] font-bold px-2 py-1 rounded-md flex items-center gap-1.5 w-max">
                                  <Video className="w-3 h-3" /> {applicant.interviewDate}
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap gap-1 mb-3">
                              {applicant.skills.slice(0,3).map(s => <span key={s} className="theme-panel text-slate-600 text-[9px] font-bold px-1.5 py-0.5 rounded border theme-border">{s}</span>)}
                            </div>

                            <div className="flex items-center justify-between pt-3 border-t theme-border">
                              <span className="flex items-center gap-1 text-[9px] font-black text-slate-400 uppercase tracking-wider">
                                <Clock className="w-3 h-3" /> App: {applicant.appliedDate}
                              </span>
                              
                              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors" title="View Resume" onClick={(e) => { e.stopPropagation(); handleDownloadResume(applicant.id); }}>
                                  <FileText className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
            
          </div>
        </div>
      </div>

      {/* ============================================================================
          SLIDE-OUT DRAWER: CANDIDATE DOSSIER
          ============================================================================ */}
      
      {focusedApplicant && (
        <>
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 transition-opacity" onClick={() => setFocusedApplicant(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-3xl theme-surface shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            
            {/* Drawer Header Profile */}
            <div className="p-6 border-b theme-border theme-surface shrink-0 relative overflow-hidden">
              <div className="flex justify-between items-start mb-4 relative z-10">
                <div className="flex items-center gap-4">
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center font-black text-2xl shadow-inner border-2 border-white ${focusedApplicant.avatarColor}`}>
                    {focusedApplicant.avatarInitials}
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-900 leading-tight flex items-center gap-2">
                      {focusedApplicant.name} 
                    </h2>
                    <p className="text-sm font-bold text-slate-500 mt-1 flex items-center gap-1.5"><Briefcase className="w-3.5 h-3.5" /> {focusedApplicant.currentRole}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button className="px-4 py-2 theme-panel border theme-border text-slate-700 text-xs font-bold rounded-lg hover:bg-[var(--color-input)] transition-colors shadow-sm flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" /> Contact
                  </button>
                  <button onClick={() => setFocusedApplicant(null)} className="p-2 theme-surface border theme-border rounded-lg hover:bg-[var(--color-panel)] transition-colors shadow-sm text-slate-400">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-4 text-xs font-bold text-slate-600 relative z-10">
                <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-slate-400" /> {focusedApplicant.location}</span>
                <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-slate-400" /> {focusedApplicant.experience} Experience</span>
                <span className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5 text-slate-400" /> Expected: {focusedApplicant.expectedSalary}</span>
              </div>
            </div>

            {/* Sub-Navigation Tabs */}
            <div className="flex border-b theme-border px-6 shrink-0 theme-panel">
              {[
                { id: 'ai', label: 'AI Evaluation', icon: Sparkles },
                { id: 'resume', label: 'Resume & Details', icon: FileText },
                { id: 'scorecard', label: 'Interview Scorecard', icon: CheckCircle2 }
              ].map(tab => (
                <button 
                  key={tab.id} onClick={() => setDrawerTab(tab.id as any)}
                  className={`py-4 px-5 text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 border-b-4 ${drawerTab === tab.id ? 'border-blue-600 text-blue-600 theme-surface' : 'border-transparent text-slate-400 hover:text-slate-700 hover:bg-[var(--color-input)]'}`}
                >
                  <tab.icon className="w-4 h-4" /> {tab.label}
                </button>
              ))}
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 md:p-8 bg-[var(--body-bg)]">
              
              {/* TAB: AI EVALUATION */}
              {drawerTab === 'ai' && (
                <div className="space-y-6 animate-in fade-in">
                  
                  {/* NEW: Determine if Analysis is Pending */}
                  {focusedApplicant.aiAnalysis.summary.includes("pending") ? (
                    <div className="bg-slate-50 border border-slate-200 rounded-3xl p-12 text-center flex flex-col items-center shadow-sm">
                      <Sparkles className="w-12 h-12 text-indigo-300 mb-4" />
                      <h3 className="text-lg font-black text-slate-900 mb-2">AI Screening Pending</h3>
                      <p className="text-sm font-medium text-slate-500 mb-6 max-w-md">
                        Run the GlobalKonnect Trust Engine to analyze this candidate's resume against the job requirements, extracting strengths, gaps, and generating an overall match score.
                      </p>
                      <button 
                        onClick={handleRunAIAnalysis}
                        disabled={isAnalyzing}
                        className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg flex items-center gap-2 disabled:opacity-50"
                      >
                        {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        {isAnalyzing ? 'Analyzing Applicant...' : 'Run AI Analysis'}
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Existing Completed AI Block */}
                      <div className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-3xl p-8 relative overflow-hidden text-white shadow-xl">
                        <div className="absolute top-0 right-0 p-6 opacity-10"><Sparkles className="w-32 h-32 text-indigo-300" /></div>
                        <div className="relative z-10 flex items-center gap-6 mb-6">
                          <div className="w-20 h-20 rounded-full border-4 border-indigo-500/50 flex items-center justify-center bg-indigo-950 text-2xl font-black text-emerald-400 shadow-inner shrink-0">
                            {focusedApplicant.matchScore}%
                          </div>
                          <div>
                            <h3 className="text-sm font-black uppercase tracking-wider text-indigo-300 mb-1">GlobalKonnect Trust Engine</h3>
                            <p className="text-xl font-bold">Analysis Complete</p>
                          </div>
                        </div>
                        <p className="text-sm font-medium text-indigo-100 leading-relaxed bg-white/5 backdrop-blur-sm p-5 rounded-2xl border border-white/10 relative z-10">
                          "{focusedApplicant.aiAnalysis.summary}"
                        </p>
                      </div>

                      {/* Pros / Cons Split */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="theme-surface p-6 rounded-3xl border theme-border shadow-sm">
                          <h4 className="text-xs font-black text-emerald-700 uppercase tracking-wider mb-4 flex items-center gap-2"><ThumbsUp className="w-4 h-4" /> Strengths</h4>
                          <ul className="space-y-3">
                            {focusedApplicant.aiAnalysis.pros.map((pro, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm font-semibold text-slate-700">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" /> {pro}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="theme-surface p-6 rounded-3xl border theme-border shadow-sm">
                          <h4 className="text-xs font-black text-rose-700 uppercase tracking-wider mb-4 flex items-center gap-2"><ThumbsDown className="w-4 h-4" /> Areas of Concern</h4>
                          <ul className="space-y-3">
                            {focusedApplicant.aiAnalysis.cons.map((con, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm font-semibold text-slate-700">
                                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" /> {con}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* TAB: RESUME */}
              {drawerTab === 'resume' && (
                <div className="theme-surface p-8 rounded-3xl border theme-border shadow-sm min-h-full animate-in fade-in flex flex-col items-center justify-center text-center">
                  <FileText className="w-16 h-16 text-slate-200 mb-4" />
                  <h3 className="text-lg font-black text-slate-900">Resume Access</h3>
                  <p className="text-sm font-medium text-slate-500 mt-2 mb-6">Download the original PDF submitted by the candidate.</p>
                  <button 
                    onClick={() => handleDownloadResume(focusedApplicant.id)}
                    disabled={isDownloading}
                    className="px-5 py-2.5 bg-blue-50 text-blue-700 font-black text-xs uppercase tracking-wider rounded-xl hover:bg-blue-100 transition-colors flex items-center gap-2 disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" /> {isDownloading ? 'Fetching...' : 'Download Original PDF'}
                  </button>
                </div>
              )}

              {/* TAB: SCORECARD */}
              {drawerTab === 'scorecard' && (
                <div className="theme-surface p-8 rounded-3xl border theme-border shadow-sm min-h-full animate-in fade-in flex flex-col items-center justify-center text-center">
                  <CheckCircle2 className="w-16 h-16 text-slate-200 mb-4" />
                  <h3 className="text-lg font-black text-slate-900">Interview Scorecard</h3>
                  <p className="text-sm font-medium text-slate-500 mt-2 mb-6 max-w-sm">Collaborative grading and feedback from the hiring team will appear here after the first interview.</p>
                  <button className="px-5 py-2.5 bg-slate-900 text-white font-black text-xs uppercase tracking-wider rounded-xl hover:bg-slate-800 transition-colors flex items-center gap-2 shadow-md">
                    <Plus className="w-4 h-4" /> Create Scorecard Template
                  </button>
                </div>
              )}

            </div>

            {/* Drawer Footer Actions (Pipeline Movement) */}
            <div className="p-6 border-t theme-border theme-surface shrink-0 flex items-center justify-between">
              <button 
                onClick={() => handleStageChange(focusedApplicant.id, 'Rejected')}
                disabled={isUpdatingStage || focusedApplicant.stage === 'Rejected'}
                className="px-4 py-3 text-rose-600 hover:bg-rose-50 text-sm font-bold rounded-xl transition-all flex items-center gap-2 disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" /> Reject
              </button>
              
              <div className="flex gap-3">
                <select 
                  value={targetStage}
                  onChange={(e) => setTargetStage(e.target.value as PipelineStage)}
                  className="px-4 py-3 theme-panel border theme-border rounded-xl text-sm font-bold text-slate-700 outline-none cursor-pointer"
                >
                  <option value="" disabled>Select New Stage...</option>
                  {STAGES.map(s => <option key={s.name} value={s.name} disabled={focusedApplicant.stage === s.name}>Move to {s.name}</option>)}
                </select>
                <button 
                  onClick={() => { if(targetStage) handleStageChange(focusedApplicant.id, targetStage as PipelineStage); }}
                  disabled={!targetStage || isUpdatingStage}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-black rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center gap-2 active:scale-95 disabled:opacity-50"
                >
                  Update Stage <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

          </div>
        </>
      )}

    </div>
  );
}