import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  Search as SearchIcon, MapPin, Filter, Bookmark, Share2, Briefcase, 
  DollarSign, Globe, Clock, CheckCircle2, Building2, Zap, Sparkles, 
  TrendingUp, MoreHorizontal, ChevronRight, Info, Loader2, ShieldCheck, 
  HelpCircle, Heart, Flame, Landmark, Scale, AlertCircle, ExternalLink, 
  CalendarX, Send, Coffee, Plane, Laptop, Target, Users, Settings, X, Sliders, CreditCard
} from 'lucide-react';

import ApplyModal from '../../../components/modals/ApplyModal';
import CoverLetterModal from '../../../components/modals/CoverLetterModal';
import { jobsService, type Job } from '../../../api/jobs.service';
import { notify, setLoading } from '../../../utils/ui';

export default function AdvancedSearch() {
  const location = useLocation();
  const navigate = useNavigate();

  // --- Core State ---
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // --- Filter Frameworks ---
  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('Highly Matched');
  
  // --- New Feature States ---
  const [savedJobIds, setSavedJobIds] = useState<string[]>([]);
  const [appliedJobIds, setAppliedJobIds] = useState<Record<string, string>>({});
  const [salaryCalculatorOpen, setSalaryCalculatorOpen] = useState(false);
  const [userTaxBracket, setUserTaxBracket] = useState(30);
  const [isApplying, setIsApplying] = useState(false);

  // --- Settings & Preferences Modal ---
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [minMatchThreshold, setMinMatchThreshold] = useState(70);
  const [preferredCurrency, setPreferredCurrency] = useState('USD ($)');
  const [aiDraftTone, setAiDraftTone] = useState('Professional');

  // --- UI Layout Navigation ---
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [detailTab, setDetailTab] = useState<'deep-dive' | 'culture' | 'relocation'>('deep-dive');
  
  // --- Modal Visibility ---
  const [isApplyModalOpen, setApplyModalOpen] = useState(false);
  const [isAiModalOpen, setAiModalOpen] = useState(false);

  // --- Fetch Core Data Engine ---
  const fetchJobs = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await jobsService.getJobs({
        search: searchQuery,
        location: locationQuery,
        filter: activeFilter === 'All' || activeFilter === 'Bookmarks' || activeFilter === 'Highly Matched' ? '' : activeFilter
      });
      
      let finalData = data || [];
      if (activeFilter === 'Bookmarks') {
        finalData = finalData.filter(j => savedJobIds.includes(j.id));
      } else if (activeFilter === 'Highly Matched') {
        finalData = finalData.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
      }

      // Apply settings threshold filter if active
      finalData = finalData.filter(j => (j.matchScore || 0) >= minMatchThreshold || activeFilter !== 'Highly Matched');

      setJobs(finalData);
      
      const params = new URLSearchParams(location.search);
      const targetJobId = params.get('selected');
      
      if (targetJobId && finalData.length > 0) {
        const targetJob = finalData.find(j => j.id === targetJobId);
        setSelectedJob(targetJob || finalData[0]);
      } else if (finalData.length > 0) {
        setSelectedJob(finalData[0]);
      } else {
        setSelectedJob(null);
      }
    } catch (error) {
      console.error("Failed to fetch jobs:", error);
      setJobs([]);
      setSelectedJob(null);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, locationQuery, activeFilter, minMatchThreshold, savedJobIds, location.search]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    fetchJobs();
  };

  const handleToggleBookmark = (jobId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedJobIds(prev => {
      const isSaved = prev.includes(jobId);
      if (isSaved) notify({ type: 'info', title: 'Removed', message: 'Job removed from bookmarks.' });
      else notify({ type: 'success', title: 'Saved', message: 'Job added to bookmarks.' });
      return isSaved ? prev.filter(id => id !== jobId) : [...prev, jobId];
    });
  };

  const handleApplicationSuccess = (jobId: string) => {
    setAppliedJobIds(prev => ({
      ...prev,
      [jobId]: 'Applied'
    }));
    setApplyModalOpen(false);
  };

  // --- APPLICATION LOGIC WITH CREDIT GATE (HTTP 402) ---
  const handleApplyClick = async () => {
    if (!selectedJob || !selectedJob.isActive) return;

    if (selectedJob.applicationMethod === 'EXTERNAL') {
      setIsApplying(true);
      setLoading(true);
      try {
        const response = await jobsService.applyForJob(selectedJob.id, {});
        handleApplicationSuccess(selectedJob.id);
        
        const targetUrl = response?.applyTarget || selectedJob.applyTarget;
        if (targetUrl) {
          window.open(targetUrl, '_blank', 'noopener,noreferrer');
          notify({ type: 'success', title: 'Redirecting...', message: 'Opening secure portal.' });
        } else {
          notify({ type: 'warning', title: 'Redirect unavailable', message: 'No external link is available for this listing.' });
        }
      } catch (error: any) {
        // INTERCEPT 402 PAYMENT REQUIRED FOR INSUFFICIENT CREDITS
        if (error.response?.status === 402) {
          notify({ 
            type: 'error', 
            title: 'Credits Required', 
            message: error.response?.data?.error || 'You have run out of application credits. Upgrade to continue applying.' 
          });
          // Redirect the user to the billing portal so they can buy more credits/subscribe
          navigate('/billing/upgrade'); 
        } else {
          notify({ type: 'error', title: 'Redirect failed', message: 'We could not open the external application link.' });
        }
      } finally {
        setIsApplying(false);
        setLoading(false);
      }
    } else {
      // For Internal roles, open the Modal (the 402 check also exists inside ApplyModal)
      setApplyModalOpen(true);
    }
  };

  const handleSaveSettings = () => {
    setIsSettingsOpen(false);
    notify({ type: 'success', title: 'Preferences Saved', message: 'Discovery settings and AI thresholds updated.' });
    fetchJobs();
  };

  const simulatedTakeHomePay = useMemo(() => {
    if (!selectedJob) return "0";
    const digits = selectedJob.salary.replace(/[^0-9]/g, '');
    if (!digits) return "Competitive";
    const numericSalary = parseInt(digits.substring(0, 6)) || 120000;
    const monthlyNet = (numericSalary * (1 - userTaxBracket / 100)) / 12;
    return monthlyNet.toLocaleString(undefined, { maximumFractionDigits: 0 });
  }, [selectedJob, userTaxBracket]);

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] font-sans bg-[var(--body-bg)] overflow-hidden animate-in fade-in duration-500">
      
      {/* --- Search Action Header (Glassmorphism) --- */}
      <form onSubmit={handleSearch} className="bg-[var(--color-surface)]/80 backdrop-blur-xl p-2.5 rounded-3xl shadow-sm border border-[var(--color-border)]/50 mb-6 flex flex-col md:flex-row gap-2 items-center shrink-0 w-full relative z-20 transition-all hover:shadow-md">
        <div className="flex-1 flex items-center gap-3 px-4 py-2.5 border-r border-transparent md:border-[var(--color-border)]/50 w-full group">
          <SearchIcon className="w-5 h-5 text-[var(--color-muted)] group-focus-within:text-[var(--color-primary)] transition-colors shrink-0" />
          <input 
            type="text" 
            placeholder="Search matching roles, tech stacks, or companies..." 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)} 
            className="w-full bg-transparent outline-none text-sm text-[var(--color-text)] placeholder-[var(--color-muted)] font-bold transition-all" 
          />
        </div>
        <div className="flex-1 flex items-center gap-3 px-4 py-2.5 w-full group">
          <MapPin className="w-5 h-5 text-[var(--color-muted)] group-focus-within:text-[var(--color-primary)] transition-colors shrink-0" />
          <input 
            type="text" 
            placeholder="Target cities, visa-friendly countries, or 'Remote'..." 
            value={locationQuery} 
            onChange={(e) => setLocationQuery(e.target.value)} 
            className="w-full bg-transparent outline-none text-sm text-[var(--color-text)] placeholder-[var(--color-muted)] font-bold transition-all" 
          />
        </div>
        <button type="submit" className="w-full md:w-auto px-8 py-3.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-strong)] text-white text-xs font-black rounded-2xl shadow-lg shadow-[var(--color-primary)]/20 transition-all uppercase tracking-wider shrink-0 transform active:scale-95 flex items-center justify-center gap-2">
          Discover <ChevronRight className="w-4 h-4" />
        </button>
      </form>

      {/* --- Filter Strip Matrices --- */}
      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2 shrink-0 w-full px-1 no-scrollbar relative z-10">
        <button 
          onClick={() => setIsSettingsOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl text-xs font-black text-[var(--color-text)] hover:border-[var(--color-primary)] hover:shadow-sm shrink-0 transition-all group"
        >
          <Sliders className="w-3.5 h-3.5 text-[var(--color-primary)] transition-transform group-hover:rotate-45" /> Discovery Settings
        </button>
        <div className="h-6 w-px bg-[var(--color-border)]/50 mx-2 shrink-0"></div>
        {['Highly Matched', 'Visa Sponsored', 'Remote', 'All', 'Bookmarks'].map((filter) => {
          const isSelected = activeFilter === filter;
          return (
            <button 
              key={filter} 
              onClick={() => setActiveFilter(filter)} 
              className={`px-5 py-2.5 rounded-2xl text-xs font-black shrink-0 transition-all duration-300 border relative overflow-hidden group flex items-center gap-2 ${
                isSelected 
                  ? 'text-white border-[var(--color-primary)] shadow-md shadow-[var(--color-primary)]/20' 
                  : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-text)] hover:shadow-sm'
              }`}
            >
              {isSelected && <div className="absolute inset-0 bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-strong)] animate-in fade-in" />}
              {filter === 'Highly Matched' && <Sparkles className={`w-3.5 h-3.5 relative z-10 ${isSelected ? 'text-white' : 'text-amber-500'}`} />}
              {filter === 'Visa Sponsored' && <Globe className={`w-3.5 h-3.5 relative z-10 ${isSelected ? 'text-white' : 'text-blue-500'}`} />}
              <span className="relative z-10">{filter}</span>
              {filter === 'Bookmarks' && savedJobIds.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-[var(--color-danger)] text-white w-4 h-4 rounded-full text-[9px] flex items-center justify-center font-black shadow-sm ring-2 ring-[var(--color-surface)] z-10">
                  {savedJobIds.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* --- Core Dual Pane Window Segment split --- */}
      <div className="flex-1 min-h-0 flex gap-6 lg:gap-8 w-full px-1 overflow-hidden pb-4">
        
        {/* LEFT COMPONENT: CURATED MATCH CARDS */}
        <div className="w-full lg:w-[380px] xl:w-[420px] flex flex-col gap-4 overflow-y-auto pr-2 shrink-0 h-full pb-8 custom-scrollbar">
          {isLoading ? (
            <div className="bg-[var(--color-surface)] rounded-3xl border border-[var(--color-border)] p-12 text-center shadow-sm shrink-0 flex flex-col items-center justify-center h-48 animate-pulse">
              <Loader2 className="w-8 h-8 text-[var(--color-primary)] animate-spin mb-4" />
              <h3 className="text-sm font-black text-[var(--color-text)] tracking-wide">Curating your matches...</h3>
            </div>
          ) : jobs.length === 0 ? (
            <div className="bg-[var(--color-surface)] rounded-3xl border border-[var(--color-border)] p-12 text-center shadow-sm shrink-0 flex flex-col items-center justify-center h-48">
              <div className="w-12 h-12 rounded-full bg-[var(--color-surface-alt)] flex items-center justify-center mb-3">
                <Target className="w-5 h-5 text-[var(--color-muted)]" />
              </div>
              <h3 className="text-xs font-black text-[var(--color-muted)] uppercase tracking-wider">No matches in this criteria</h3>
            </div>
          ) : (
            jobs.map((job) => {
              const isSelected = selectedJob?.id === job.id;
              const isSaved = savedJobIds.includes(job.id);
              const appliedStatus = appliedJobIds[job.id];
              const isExpired = !job.isActive;
              const isHighMatch = job.matchScore && job.matchScore >= 85;

              return (
                <div 
                  key={job.id} 
                  onClick={() => setSelectedJob(job)} 
                  className={`shrink-0 p-5 rounded-3xl border transition-all duration-300 cursor-pointer relative overflow-hidden group flex flex-col gap-4 ${
                    isSelected 
                      ? 'bg-[var(--color-surface)] border-[var(--color-primary)] shadow-xl shadow-[var(--color-primary)]/10 ring-2 ring-[var(--color-primary)]/20' 
                      : 'bg-[var(--color-surface)] border-[var(--color-border)] shadow-sm hover:border-[var(--color-primary)]/40 hover:shadow-md'
                  } ${isExpired ? 'opacity-60 grayscale-[40%]' : ''}`}
                >
                  {/* Curated Match Header */}
                  <div className="flex justify-between items-start w-full">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${job.logoGradient || 'from-slate-700 to-slate-900'} flex items-center justify-center text-white font-black text-lg shadow-md shrink-0`}>
                        {job.company.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-black text-[var(--color-text)] text-xs uppercase tracking-widest leading-none">{job.company}</h4>
                        <p className="text-[10px] font-bold text-[var(--color-muted)] mt-1 flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {job.location.split(',')[0]}
                        </p>
                      </div>
                    </div>

                    {/* AI Match Badge */}
                    <div className="flex flex-col items-end">
                      <button 
                        onClick={(e) => handleToggleBookmark(job.id, e)}
                        className={`p-1.5 rounded-full mb-1 transition-colors z-10 ${isSaved ? 'text-[var(--color-danger)] bg-[var(--color-danger)]/10' : 'text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-alt)]'}`}
                      >
                        <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                      </button>
                      <div className={`px-2.5 py-1 rounded-lg text-[10px] font-black border flex items-center gap-1 shadow-sm ${
                        isHighMatch ? 'bg-[var(--color-success-bg)] text-[var(--color-success)] border-[var(--color-success)]/20' : 'bg-[var(--color-surface-alt)] text-[var(--color-text)] border-[var(--color-border)]'
                      }`}>
                        {isHighMatch && <Flame className="w-3 h-3" />} {job.matchScore}% Match
                      </div>
                    </div>
                  </div>

                  {/* Role Title */}
                  <div>
                    <h3 className={`font-black text-lg tracking-tight leading-tight transition-colors pr-4 ${isSelected ? 'text-[var(--color-primary)]' : 'text-[var(--color-text)]'}`}>
                      {job.title}
                    </h3>
                  </div>

                  {/* Highlights Strip */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span className="bg-[var(--color-surface-alt)] border border-[var(--color-border)] text-[var(--color-text)] px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-[var(--color-muted)]" /> {job.workModel}
                    </span>
                    <span className="bg-[var(--color-surface-alt)] border border-[var(--color-border)] text-[var(--color-text)] px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-[var(--color-muted)]" /> {job.salary.split(' ')[0]}
                    </span>
                    {job.sponsorship && (
                      <span className="bg-blue-50 text-blue-600 border border-blue-200 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5" /> Visa
                      </span>
                    )}
                  </div>

                  {/* Status Overlay */}
                  {(appliedStatus || isExpired) && (
                    <div className="absolute inset-x-0 bottom-0 p-2 bg-[var(--color-surface)]/90 backdrop-blur-sm border-t border-[var(--color-border)] flex justify-center">
                       {appliedStatus && <span className="text-[10px] font-black text-[var(--color-success)] flex items-center gap-1 uppercase tracking-wider"><CheckCircle2 className="w-3 h-3" /> Application Submitted</span>}
                       {isExpired && !appliedStatus && <span className="text-[10px] font-black text-[var(--color-danger)] flex items-center gap-1 uppercase tracking-wider"><CalendarX className="w-3 h-3" /> Position Closed</span>}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* RIGHT COLUMN: ~80% SCALED DEEP DIVE PANEL */}
        {!isLoading && selectedJob && (
          <div className="hidden lg:flex flex-col flex-1 bg-[var(--color-surface)] rounded-3xl border border-[var(--color-border)] shadow-xl shadow-slate-200/20 overflow-hidden h-full relative animate-in slide-in-from-right-8 duration-500">
            
            {/* Header Area (~80% Scaled Text) */}
            <div className="p-6 pb-0 border-b border-[var(--color-border)] shrink-0 bg-gradient-to-b from-[var(--color-surface-alt)]/50 to-[var(--color-surface)] z-10 relative">
              <div className="flex items-start justify-between relative z-10">
                <div className="flex gap-4 items-center">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${selectedJob.logoGradient || 'from-slate-700 to-slate-900'} flex items-center justify-center text-white font-black text-xl shadow-md ring-2 ring-white`}>
                    {selectedJob.company.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-[var(--color-primary)] font-black text-[10px] uppercase tracking-widest">{selectedJob.company}</p>
                      {appliedJobIds[selectedJob.id] && <span className="text-[8px] font-black bg-[var(--color-success)] text-white px-2 py-0.5 rounded-full uppercase shadow-sm">Submitted</span>}
                    </div>
                    <h1 className="text-lg lg:text-xl font-black text-[var(--color-text)] tracking-tight leading-none mb-1.5">{selectedJob.title}</h1>
                    <p className="text-xs font-bold text-[var(--color-muted)] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" /> {selectedJob.location} <span className="text-[var(--color-border)]">|</span> <Clock className="w-3.5 h-3.5" /> Posted {selectedJob.postedAt || 'Recently'}
                    </p>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <button className="p-2.5 border border-[var(--color-border)] rounded-xl shadow-sm bg-[var(--color-surface)] text-[var(--color-muted)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)]/30 transition-all">
                    <Share2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Tabs (~80% Scaled Text) */}
              <div className="flex gap-6 mt-6 relative z-10">
                {[
                  { id: 'deep-dive', label: 'Match Deep Dive', icon: <Target className="w-3.5 h-3.5 mr-1" /> },
                  { id: 'culture', label: 'Culture & Perks', icon: <Coffee className="w-3.5 h-3.5 mr-1" /> },
                  { id: 'relocation', label: 'Visa & Relocation', icon: <Plane className="w-3.5 h-3.5 mr-1" /> }
                ].map(tab => (
                  <button 
                    key={tab.id}
                    onClick={() => setDetailTab(tab.id as any)} 
                    className={`pb-3 px-1 font-black text-[10px] uppercase tracking-wider border-b-2 transition-all flex items-center relative ${
                      detailTab === tab.id 
                        ? 'border-[var(--color-primary)] text-[var(--color-primary)]' 
                        : 'border-transparent text-[var(--color-muted)] hover:text-[var(--color-text)]'
                    }`}
                  >
                    {tab.icon} {tab.label}
                    {detailTab === tab.id && (
                      <div className="absolute -bottom-px left-0 w-full h-[2px] bg-[var(--color-primary)] shadow-[0_0_8px_var(--color-primary)]" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Content Area (~80% Scaled Text) */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-[var(--body-bg)] relative">
              
              {/* TAB 1: DEEP DIVE */}
              {detailTab === 'deep-dive' && (
                <div className="space-y-5 animate-in fade-in duration-300">
                  {/* AI Match Overview Banner */}
                  <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 shadow-sm flex flex-col md:flex-row items-center gap-6">
                    <div className="flex flex-col items-center shrink-0">
                      <div className="w-20 h-20 rounded-full border-[5px] border-[var(--color-surface-alt)] flex items-center justify-center bg-[var(--color-surface)] text-[var(--color-primary)] text-xl font-black relative shadow-sm">
                        {selectedJob.matchScore}%
                        <svg className="absolute inset-0 w-full h-full transform -rotate-90 pointer-events-none">
                          <circle cx="35" cy="35" r="32" stroke="currentColor" strokeWidth="5" fill="transparent" className="text-[var(--color-primary)]" strokeDasharray={`${(selectedJob.matchScore / 100) * 201} 201`} />
                        </svg>
                      </div>
                      <span className="text-[9px] font-black uppercase text-[var(--color-muted)] mt-2 tracking-widest">AI Fit Index</span>
                    </div>

                    <div className="flex-1 space-y-3">
                      <p className="text-[var(--color-text)] font-semibold leading-relaxed text-xs">
                        {selectedJob.aiAnalysis?.summary || "Your profile is a strong mathematical fit for this role. Your experience aligns closely with the core technical requirements."}
                      </p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <div>
                          <h4 className="text-[9px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-1.5 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-[var(--color-success)]" /> Top Strengths
                          </h4>
                          <ul className="space-y-1">
                            {(selectedJob.aiAnalysis?.strengths || ["React/TypeScript", "System Architecture", "Remote Collaboration"]).map((s, i) => (
                              <li key={i} className="text-[10px] font-bold text-[var(--color-text)] bg-[var(--color-surface-alt)] px-2.5 py-1 rounded-md border border-[var(--color-border)]">{s}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h4 className="text-[9px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-1.5 flex items-center gap-1">
                            <HelpCircle className="w-3 h-3 text-amber-500" /> Potential Gaps
                          </h4>
                          <ul className="space-y-1">
                            {(selectedJob.aiAnalysis?.gaps || ["CI/CD Pipelines", "Direct Team Management"]).map((g, i) => (
                              <li key={i} className="text-[10px] font-bold text-[var(--color-text)] bg-[var(--color-surface-alt)] px-2.5 py-1 rounded-md border border-[var(--color-border)]">{g}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Standard Job Description (~80% Scaled Text) */}
                  <div className="bg-[var(--color-surface)] p-6 rounded-2xl border border-[var(--color-border)] shadow-sm">
                    <h2 className="text-xs font-black text-[var(--color-text)] uppercase tracking-widest mb-4 border-b border-[var(--color-border)] pb-3 flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-[var(--color-primary)]" /> The Role
                    </h2>
                    <div 
                      className="text-[var(--color-text)] opacity-90 leading-relaxed text-xs font-medium [&>p]:mb-3 [&>ul]:list-disc [&>ul]:pl-4 [&>ul>li]:mb-1 [&>h1]:text-sm [&>h1]:font-black [&>h1]:mb-2 [&>h2]:text-xs [&>h2]:font-bold [&>h2]:mb-1.5 [&>strong]:text-[var(--color-primary-strong)]"
                      dangerouslySetInnerHTML={{ __html: selectedJob.about }}
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: COMPANY CULTURE & PERKS */}
              {detailTab === 'culture' && (
                <div className="space-y-5 animate-in fade-in duration-300">
                  <div className="bg-[var(--color-surface)] p-6 rounded-2xl border border-[var(--color-border)] shadow-sm">
                    <h3 className="text-sm font-black text-[var(--color-text)] mb-1">Life at {selectedJob.company}</h3>
                    <p className="text-xs font-medium text-[var(--color-muted)] mb-6">This data is aggregated from platform insights and company profiles.</p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="p-4 border border-[var(--color-border)] rounded-xl bg-[var(--color-surface-alt)] flex items-start gap-3">
                        <div className="p-2 bg-blue-50 text-blue-600 rounded-lg shrink-0"><Laptop className="w-4 h-4" /></div>
                        <div>
                          <h4 className="font-bold text-[var(--color-text)] text-xs mb-0.5">Modern Equipment</h4>
                          <p className="text-[10px] text-[var(--color-muted)] font-medium">Top-tier MacBook Pros and WFH stipends provided on day one.</p>
                        </div>
                      </div>
                      <div className="p-4 border border-[var(--color-border)] rounded-xl bg-[var(--color-surface-alt)] flex items-start gap-3">
                        <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg shrink-0"><TrendingUp className="w-4 h-4" /></div>
                        <div>
                          <h4 className="font-bold text-[var(--color-text)] text-xs mb-0.5">Growth Budget</h4>
                          <p className="text-[10px] text-[var(--color-muted)] font-medium">Annual learning & development budgets for courses and conferences.</p>
                        </div>
                      </div>
                      <div className="p-4 border border-[var(--color-border)] rounded-xl bg-[var(--color-surface-alt)] flex items-start gap-3">
                        <div className="p-2 bg-purple-50 text-purple-600 rounded-lg shrink-0"><Users className="w-4 h-4" /></div>
                        <div>
                          <h4 className="font-bold text-[var(--color-text)] text-xs mb-0.5">Global Retreats</h4>
                          <p className="text-[10px] text-[var(--color-muted)] font-medium">The entire team meets globally once a year for strategic planning.</p>
                        </div>
                      </div>
                      <div className="p-4 border border-[var(--color-border)] rounded-xl bg-[var(--color-surface-alt)] flex items-start gap-3">
                        <div className="p-2 bg-rose-50 text-rose-600 rounded-lg shrink-0"><Heart className="w-4 h-4" /></div>
                        <div>
                          <h4 className="font-bold text-[var(--color-text)] text-xs mb-0.5">Comprehensive Health</h4>
                          <p className="text-[10px] text-[var(--color-muted)] font-medium">Premium health, dental, and vision coverage for you and dependents.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: RELOCATION & VISA */}
              {detailTab === 'relocation' && (
                <div className="space-y-5 animate-in fade-in duration-300">
                  <div className={`p-6 rounded-2xl border shadow-sm flex flex-col md:flex-row items-center gap-5 ${selectedJob.sponsorship ? 'bg-blue-50/50 border-blue-200' : 'bg-[var(--color-surface)] border-[var(--color-border)]'}`}>
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${selectedJob.sponsorship ? 'bg-blue-100 text-blue-600' : 'bg-[var(--color-surface-alt)] text-[var(--color-muted)]'}`}>
                      <Globe className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className={`text-sm font-black mb-1 ${selectedJob.sponsorship ? 'text-blue-900' : 'text-[var(--color-text)]'}`}>
                        {selectedJob.sponsorship ? 'Global Visa Sponsorship Supported' : 'Local Candidates / No Sponsorship'}
                      </h3>
                      <p className={`text-xs font-medium ${selectedJob.sponsorship ? 'text-blue-700' : 'text-[var(--color-muted)]'}`}>
                        {selectedJob.sponsorship 
                          ? `${selectedJob.company} has a dedicated relocation team and will sponsor employment visas for successful international candidates.` 
                          : 'This company currently requires candidates to have independent work authorization in the target country.'}
                      </p>
                    </div>
                  </div>

                  <div className="bg-[var(--color-surface)] p-6 rounded-2xl border border-[var(--color-border)] shadow-sm space-y-5 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-[var(--color-primary)]/5 rounded-bl-full pointer-events-none"></div>
                    
                    <div className="flex justify-between items-start relative z-10">
                      <div>
                        <h3 className="text-sm font-black text-[var(--color-text)] flex items-center gap-1.5">
                          <Landmark className="w-4 h-4 text-emerald-500" /> Take-Home Simulator
                        </h3>
                        <p className="text-[10px] font-medium text-[var(--color-muted)] mt-1">Estimate your monthly net income based on target country tax rates.</p>
                      </div>
                      <button 
                        onClick={() => setSalaryCalculatorOpen(!salaryCalculatorOpen)}
                        className="text-[10px] font-black bg-[var(--color-surface-alt)] hover:bg-[var(--color-border)] text-[var(--color-text)] px-3 py-1.5 rounded-lg transition-colors border border-[var(--color-border)]"
                      >
                        {salaryCalculatorOpen ? 'Close' : 'Adjust Tax %'}
                      </button>
                    </div>

                    {salaryCalculatorOpen && (
                      <div className="p-4 bg-[var(--color-surface-alt)] border border-[var(--color-border)] rounded-xl space-y-2 animate-in zoom-in-95">
                        <div className="flex justify-between items-center mb-1">
                          <label className="block text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest">Assumed Regional Tax Bracket</label>
                          <span className="text-xs font-black text-[var(--color-primary-strong)]">{userTaxBracket}%</span>
                        </div>
                        <input 
                          type="range" min={10} max={50} value={userTaxBracket} 
                          onChange={(e) => setUserTaxBracket(parseInt(e.target.value))}
                          className="w-full accent-[var(--color-primary)] cursor-pointer h-1.5 bg-[var(--color-border)] rounded-lg appearance-none"
                        />
                      </div>
                    )}

                    <div className="p-5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl flex justify-between items-center shadow-md shadow-emerald-600/20 relative z-10">
                      <div>
                        <span className="text-[10px] font-black uppercase text-emerald-100 tracking-widest">Estimated Monthly Net</span>
                        <h4 className="text-2xl font-black tracking-tight mt-0.5">${simulatedTakeHomePay} <span className="text-xs font-bold text-emerald-200">/ mo</span></h4>
                      </div>
                      <Scale className="w-8 h-8 text-white/20 shrink-0 transform -rotate-12" />
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Elegant Floating Action Footer (~80% Scaled Text) */}
            <div className="p-4 bg-[var(--color-surface)] border-t border-[var(--color-border)] shrink-0 flex items-center justify-between z-20 shadow-[0_-10px_30px_rgba(0,0,0,0.03)]">
              <div className="flex flex-col">
                <div className={`text-xs font-black tracking-wide flex items-center gap-1 ${selectedJob.isActive ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]'}`}>
                  {selectedJob.isActive ? <CheckCircle2 className="w-3.5 h-3.5" /> : <CalendarX className="w-3.5 h-3.5" />} 
                  {selectedJob.isActive ? 'Actively Hiring' : 'Deadline Passed'}
                </div>
                <div className="text-[10px] font-bold text-[var(--color-muted)] flex items-center gap-1">
                   <Clock className="w-3 h-3" /> Application takes ~2 mins
                </div>
              </div>
              
              <div className="flex gap-2.5">
                <button 
                  onClick={() => setAiModalOpen(true)}
                  disabled={!selectedJob.isActive}
                  className="px-4 py-2.5 bg-[var(--color-surface-alt)] border border-[var(--color-border)] text-[var(--color-text)] text-xs font-black rounded-xl hover:bg-[var(--color-border)] transition-all flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Auto-Draft CV
                </button>
                
                <button 
                  onClick={handleApplyClick}
                  disabled={!selectedJob.isActive || isApplying || appliedJobIds[selectedJob.id] !== undefined}
                  className={`px-6 py-2.5 text-white text-xs font-black rounded-xl shadow-md transition-all flex items-center gap-1.5 transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none ${
                    !selectedJob.isActive 
                      ? 'bg-[var(--color-muted)] shadow-none' 
                      : appliedJobIds[selectedJob.id]
                      ? 'bg-[var(--color-success)] shadow-none'
                      : selectedJob.applicationMethod === 'EXTERNAL'
                      ? 'bg-slate-900 hover:bg-black shadow-slate-900/20'
                      : 'bg-[var(--color-primary)] hover:bg-[var(--color-primary-strong)] shadow-[var(--color-primary)]/30'
                  }`}
                >
                  {isApplying ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Redirecting...</>
                  ) : appliedJobIds[selectedJob.id] ? (
                    <><CheckCircle2 className="w-4 h-4" /> Applied</>
                  ) : !selectedJob.isActive ? (
                    <><CalendarX className="w-4 h-4" /> Closed</>
                  ) : selectedJob.applicationMethod === 'EXTERNAL' ? (
                    <><ExternalLink className="w-4 h-4" /> Apply on Site</>
                  ) : (
                    <><Zap className="w-4 h-4 fill-current" /> 1-Click Apply</>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* --- DISCOVERY SETTINGS POPUP MODAL --- */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-3xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col gap-6">
            
            <div className="flex justify-between items-center border-b border-[var(--color-border)] pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-[var(--color-primary)]/10 text-[var(--color-primary)] rounded-xl">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-[var(--color-text)] leading-none">Discovery Settings</h3>
                  <p className="text-[10px] font-bold text-[var(--color-muted)] mt-1">Configure your AI matching & regional preferences</p>
                </div>
              </div>
              <button onClick={() => setIsSettingsOpen(false)} className="p-1.5 rounded-full text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-5">
              {/* Minimum Match Score Threshold */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-black text-[var(--color-text)]">Min AI Match Threshold</label>
                  <span className="text-xs font-black text-[var(--color-primary)]">{minMatchThreshold}%+</span>
                </div>
                <p className="text-[10px] font-medium text-[var(--color-muted)]">Hide job recommendations that fall below this compatibility index.</p>
                <div className="flex gap-2 pt-1">
                  {[60, 70, 80, 90].map((score) => (
                    <button
                      key={score}
                      onClick={() => setMinMatchThreshold(score)}
                      className={`flex-1 py-2 rounded-xl text-xs font-black border transition-all ${
                        minMatchThreshold === score 
                          ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)] shadow-sm shadow-[var(--color-primary)]/20' 
                          : 'bg-[var(--color-surface-alt)] border-[var(--color-border)] text-[var(--color-text)] hover:border-[var(--color-primary)]/50'
                      }`}
                    >
                      {score}%+
                    </button>
                  ))}
                </div>
              </div>

              {/* Assumed Tax Bracket */}
              <div className="space-y-2 pt-2 border-t border-[var(--color-border)]">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-black text-[var(--color-text)]">Default Regional Tax Bracket</label>
                  <span className="text-xs font-black text-emerald-600">{userTaxBracket}%</span>
                </div>
                <p className="text-[10px] font-medium text-[var(--color-muted)]">Used automatically across all take-home salary estimations.</p>
                <input 
                  type="range" min={10} max={50} value={userTaxBracket} 
                  onChange={(e) => setUserTaxBracket(parseInt(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer h-2 bg-[var(--color-border)] rounded-lg appearance-none mt-1"
                />
              </div>

              {/* Default Currency Display */}
              <div className="space-y-2 pt-2 border-t border-[var(--color-border)]">
                <label className="text-xs font-black text-[var(--color-text)] block">Preferred Display Currency</label>
                <div className="grid grid-cols-3 gap-2">
                  {['USD ($)', 'EUR (€)', 'GBP (£)'].map((curr) => (
                    <button
                      key={curr}
                      onClick={() => setPreferredCurrency(curr)}
                      className={`py-2 rounded-xl text-xs font-black border transition-all ${
                        preferredCurrency === curr 
                          ? 'bg-[var(--color-surface)] border-[var(--color-primary)] text-[var(--color-primary)] ring-1 ring-[var(--color-primary)]' 
                          : 'bg-[var(--color-surface-alt)] border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-text)]'
                      }`}
                    >
                      {curr}
                    </button>
                  ))}
                </div>
              </div>

              {/* Auto-Draft Tone */}
              <div className="space-y-2 pt-2 border-t border-[var(--color-border)]">
                <label className="text-xs font-black text-[var(--color-text)] block">AI Cover Letter Default Tone</label>
                <div className="grid grid-cols-3 gap-2">
                  {['Professional', 'Concise', 'Enthusiastic'].map((tone) => (
                    <button
                      key={tone}
                      onClick={() => setAiDraftTone(tone)}
                      className={`py-2 rounded-xl text-[11px] font-black border transition-all ${
                        aiDraftTone === tone 
                          ? 'bg-purple-500/10 border-purple-500 text-purple-600 dark:text-purple-400 ring-1 ring-purple-500' 
                          : 'bg-[var(--color-surface-alt)] border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-text)]'
                      }`}
                    >
                      {tone}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2 border-t border-[var(--color-border)]">
              <button 
                onClick={() => setIsSettingsOpen(false)} 
                className="flex-1 py-3 bg-[var(--color-surface-alt)] hover:bg-[var(--color-border)] text-[var(--color-text)] text-xs font-black rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveSettings} 
                className="flex-1 py-3 bg-[var(--color-primary)] hover:bg-[var(--color-primary-strong)] text-white text-xs font-black rounded-xl shadow-lg shadow-[var(--color-primary)]/20 transition-all"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedJob && (
        <>
          <ApplyModal 
            isOpen={isApplyModalOpen} 
            onClose={() => setApplyModalOpen(false)} 
            job={selectedJob} 
            onSuccess={() => handleApplicationSuccess(selectedJob.id)} 
          />
          <CoverLetterModal 
            isOpen={isAiModalOpen} 
            onClose={() => setAiModalOpen(false)} 
            job={selectedJob} 
          />
        </>
      )}
    </div>
  );
}