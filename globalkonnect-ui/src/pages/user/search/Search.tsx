import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search as SearchIcon, MapPin, Filter, Bookmark, Share2, Briefcase, 
  DollarSign, Globe, Clock, CheckCircle2, Building2, Zap, Sparkles, 
  TrendingUp, MoreHorizontal, ChevronRight, Info, Loader2, ShieldCheck, 
  HelpCircle, Heart, Flame, Landmark, Scale, AlertCircle, ExternalLink, CalendarX, Send
} from 'lucide-react';

import ApplyModal from '../../../components/modals/ApplyModal';
import CoverLetterModal from '../../../components/modals/CoverLetterModal';
import { jobsService, type Job } from '../../../api/jobs.service';
import { notify, setLoading } from '../../../utils/ui';

export default function AdvancedSearch() {
  // --- Core State ---
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // --- Filter Frameworks ---
  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  
  // --- New Feature States ---
  const [savedJobIds, setSavedJobIds] = useState<string[]>([]);
  const [appliedJobIds, setAppliedJobIds] = useState<Record<string, string>>({});
  const [salaryCalculatorOpen, setSalaryCalculatorOpen] = useState(false);
  const [userTaxBracket, setUserTaxBudget] = useState(30);
  const [isApplying, setIsApplying] = useState(false);

  // --- UI Layout Navigation ---
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [detailTab, setDetailTab] = useState<'description' | 'ai' | 'insights'>('description');
  
  // --- Modal Visibility ---
  const [isApplyModalOpen, setApplyModalOpen] = useState(false);
  const [isAiModalOpen, setAiModalOpen] = useState(false);

  // --- Fetch Core Data Engine ---
  const fetchJobs = async () => {
    setIsLoading(true);
    try {
      const data = await jobsService.getJobs({
        search: searchQuery,
        location: locationQuery,
        filter: activeFilter === 'All' || activeFilter === 'Bookmarks' ? '' : activeFilter
      });
      
      let finalData = data || [];
      if (activeFilter === 'Bookmarks') {
        finalData = finalData.filter(j => savedJobIds.includes(j.id));
      }

      setJobs(finalData);
      
      if (finalData.length > 0) {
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
  };

  useEffect(() => {
    fetchJobs();
  }, [activeFilter]);

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    fetchJobs();
  };

  const handleToggleBookmark = (jobId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedJobIds(prev => 
      prev.includes(jobId) ? prev.filter(id => id !== jobId) : [...prev, jobId]
    );
  };

  const handleApplicationSuccess = (jobId: string) => {
    setAppliedJobIds(prev => ({
      ...prev,
      [jobId]: 'Applied'
    }));
    setApplyModalOpen(false);
  };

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
        } else {
          notify({
            type: 'warning',
            title: 'Redirect unavailable',
            message: 'No external link is available for this listing.',
          });
        }
      } catch (error) {
        notify({
          type: 'error',
          title: 'Redirect failed',
          message: 'We could not open the external application link. Please try again.',
        });
      } finally {
        setIsApplying(false);
        setLoading(false);
      }
    } else {
      setApplyModalOpen(true);
    }
  };

  const simulatedTakeHomePay = useMemo(() => {
    if (!selectedJob) return "0.00";
    const digits = selectedJob.salary.replace(/[^0-9]/g, '');
    if (!digits) return "Competitive";
    const numericSalary = parseInt(digits.substring(0, 6)) || 120000;
    const monthlyNet = (numericSalary * (1 - userTaxBracket / 100)) / 12;
    return monthlyNet.toLocaleString(undefined, { maximumFractionDigits: 0 });
  }, [selectedJob, userTaxBracket]);

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] font-sans bg-[var(--body-bg)] overflow-hidden animate-in fade-in">
      
      {/* --- Search Action Header --- */}
      <form onSubmit={handleSearch} className="bg-[var(--color-surface)] p-2.5 rounded-3xl shadow-sm border border-slate-200/80 mb-6 flex flex-col md:flex-row gap-2 items-center shrink-0 w-full">
        <div className="flex-1 flex items-center gap-3 px-4 py-2 border-r border-transparent md:border-slate-200/60 w-full">
          <SearchIcon className="w-5 h-5 text-slate-400 shrink-0" />
          <input 
            type="text" 
            placeholder="Job title, technical components, target company stacks..." 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)} 
            className="w-full bg-transparent outline-none text-sm text-slate-900 placeholder-slate-400 font-bold" 
          />
        </div>
        <div className="flex-1 flex items-center gap-3 px-4 py-2 w-full">
          <MapPin className="w-5 h-5 text-slate-400 shrink-0" />
          <input 
            type="text" 
            placeholder="City location query, country context, or 'Remote'..." 
            value={locationQuery} 
            onChange={(e) => setLocationQuery(e.target.value)} 
            className="w-full bg-transparent outline-none text-sm text-slate-900 placeholder-slate-400 font-bold" 
          />
        </div>
        <button type="submit" className="w-full md:w-auto px-7 py-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-black rounded-2xl shadow-md transition-all uppercase tracking-wider shrink-0 transform active:scale-98">
          Search Directory
        </button>
      </form>

      {/* --- Filter Strip Matrices --- */}
      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2 shrink-0 w-full px-2 no-scrollbar">
        <button className="flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-600 hover:bg-slate-50 shrink-0 shadow-sm transition-all">
          <Filter className="w-3.5 h-3.5 text-slate-400" /> Advanced Filter
        </button>
        <div className="h-5 w-px bg-slate-200 mx-1 shrink-0"></div>
        {['All', 'Visa Sponsored', 'Remote', 'Bookmarks'].map((filter) => {
          const isSelected = activeFilter === filter;
          return (
            <button 
              key={filter} 
              onClick={() => setActiveFilter(filter)} 
              className={`px-4 py-2 rounded-xl text-xs font-black shrink-0 transition-all duration-200 border relative ${
                isSelected 
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10 border-blue-600' 
                  : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
              }`}
            >
              {filter}
              {filter === 'Bookmarks' && savedJobIds.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white w-4 h-4 rounded-full text-[9px] flex items-center justify-center font-black animate-bounce">
                  {savedJobIds.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* --- Core Dual Pane Window Segment split --- */}
      <div className="flex-1 min-h-0 flex gap-6 w-full px-2 overflow-hidden pb-4">
        
        {/* LEFT COMPONENT: LIST STRIP (Width Reduced) */}
        <div className="w-full lg:w-[340px] xl:w-[380px] flex flex-col gap-3 overflow-y-auto pr-1 shrink-0 h-full pb-6 custom-scrollbar">
          {isLoading ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center shadow-sm shrink-0 flex flex-col items-center justify-center">
              <Loader2 className="w-7 h-7 text-blue-600 animate-spin mb-3" />
              <h3 className="text-sm font-black text-slate-900">Querying listings metadata...</h3>
            </div>
          ) : jobs.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center shadow-sm shrink-0">
              <Zap className="w-6 h-6 text-slate-300 mx-auto mb-2" />
              <h3 className="text-xs font-black text-slate-400 uppercase">No active listings fit profile rules</h3>
            </div>
          ) : (
            jobs.map((job) => {
              const isSelected = selectedJob?.id === job.id;
              const isSaved = savedJobIds.includes(job.id);
              const appliedStatus = appliedJobIds[job.id];
              const isExpired = !job.isActive;

              return (
                <div 
                  key={job.id} 
                  onClick={() => setSelectedJob(job)} 
                  className={`shrink-0 p-5 rounded-3xl border transition-all duration-200 cursor-pointer relative overflow-hidden group ${
                    isSelected 
                      ? 'bg-white border-blue-200 shadow-md shadow-slate-200/40 ring-1 ring-blue-500/5' 
                      : 'bg-white border-slate-200/60 shadow-sm hover:border-slate-300'
                  } ${isExpired ? 'opacity-60 grayscale-[30%]' : ''}`}
                >
                  {isSelected && <div className="absolute left-0 top-6 bottom-6 w-1.5 bg-blue-600 rounded-r-full shadow-md"></div>}
                  
                  <div className="flex gap-4 items-start">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${job.logoGradient || 'from-slate-400 to-slate-500'} flex items-center justify-center text-white font-black text-base shadow-inner shrink-0`}>
                      {job.company.charAt(0)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start w-full">
                        <div className="flex items-center gap-2">
                          <p className="text-slate-400 font-black text-[10px] tracking-wider uppercase">{job.company}</p>
                          {job.source === 'REMOTIVE' && (
                            <span className="text-[8px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-bold uppercase tracking-widest border border-slate-200">External</span>
                          )}
                        </div>
                        
                        <button 
                          onClick={(e) => handleToggleBookmark(job.id, e)}
                          className={`p-1.5 rounded-lg transition-colors ${isSaved ? 'text-rose-500 bg-rose-50' : 'text-slate-300 hover:text-slate-600 hover:bg-slate-50'}`}
                        >
                          <Heart className="w-3.5 h-3.5 fill-current" />
                        </button>
                      </div>

                      <h3 className={`font-black text-sm tracking-tight mt-1 truncate ${isSelected ? 'text-blue-600' : 'text-slate-900'}`}>{job.title}</h3>
                      
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {appliedStatus && (
                          <span className="inline-flex items-center gap-1 text-[9px] font-black bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md border border-emerald-100 animate-fade-in">
                            <CheckCircle2 className="w-2.5 h-2.5" /> Pipeline: {appliedStatus}
                          </span>
                        )}
                        {isExpired && (
                          <span className="inline-flex items-center gap-1 text-[9px] font-black bg-rose-50 text-rose-700 px-2 py-0.5 rounded-md border border-rose-100 animate-fade-in">
                            <AlertCircle className="w-2.5 h-2.5" /> Expired
                          </span>
                        )}
                      </div>

                      <div className="flex gap-1.5 mt-3 text-[10px] font-bold text-slate-500">
                        <span className="flex items-center"><MapPin className="w-3 h-3 mr-1" /> {job.location.split(',')[0]}</span>
                        <span className="text-slate-300">•</span>
                        <span className="flex items-center"><DollarSign className="w-3 h-3 mr-0.5" /> {job.salary.split(' ')[0]}</span>
                      </div>

                      <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100">
                        <div className="flex gap-1.5">
                          <span className="bg-blue-50/50 text-blue-600 border border-blue-100 px-1.5 py-0.5 rounded text-[9px] font-extrabold">{job.matchScore}% Score</span>
                          {job.sponsorship && <span className="bg-purple-50 text-purple-600 border border-purple-100 px-1.5 py-0.5 rounded text-[9px] font-extrabold">Visa</span>}
                        </div>
                        <span className={`text-[10px] font-bold tracking-wider flex items-center gap-1 ${isExpired ? 'text-rose-400' : 'text-slate-400'}`}>
                          <Clock className="w-3 h-3" /> {isExpired ? 'Closed' : (job.deadline === 'Open' ? 'Open' : `Closes ${job.deadline}`)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* RIGHT COLUMN: DETAIL OPERATIONS DATA OVERVIEW MODULE */}
        {!isLoading && selectedJob && (
          <div className="hidden lg:flex flex-col flex-1 bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden h-full relative">
            
            <div className="p-8 pb-5 border-b border-slate-200/60 shrink-0 bg-white z-10">
              <div className="flex items-start justify-between">
                <div className="flex gap-4 items-center">
                  <div className={`w-14 h-16 rounded-2xl bg-gradient-to-br ${selectedJob.logoGradient || 'from-slate-400 to-slate-500'} flex items-center justify-center text-white font-black text-2xl shadow-md`}>
                    {selectedJob.company.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-slate-400 font-black text-xs uppercase tracking-wider">{selectedJob.company}</p>
                      {appliedJobIds[selectedJob.id] && <span className="text-[9px] font-black bg-emerald-500 text-white px-2 py-0.5 rounded-full uppercase">Submitted</span>}
                      {!selectedJob.isActive && <span className="text-[9px] font-black bg-rose-500 text-white px-2 py-0.5 rounded-full uppercase">Deadline Passed</span>}
                    </div>
                    <h1 className="text-xl font-black text-slate-900 tracking-tight mt-1.5">{selectedJob.title}</h1>
                    <p className="text-xs font-bold text-slate-500 mt-1 flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5" /> {selectedJob.workModel} setup <span className="text-slate-300">•</span> {selectedJob.location}
                    </p>
                  </div>
                </div>
                
                <div className="flex gap-1.5">
                  <button 
                    onClick={(e) => handleToggleBookmark(selectedJob.id, e)}
                    className={`p-2.5 border rounded-xl shadow-sm transition-all ${savedJobIds.includes(selectedJob.id) ? 'bg-rose-50 text-rose-500 border-rose-200' : 'text-slate-400 border-slate-200 hover:bg-slate-50'}`}
                  >
                    <Heart className="w-4 h-4 fill-current" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex border-b border-slate-200/60 px-8 shrink-0 bg-white z-10">
              <button onClick={() => setDetailTab('description')} className={`py-3.5 px-1 font-black text-xs uppercase tracking-wider border-b-2 transition-all mr-6 ${detailTab === 'description' ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>Mandate Profile</button>
              <button onClick={() => setDetailTab('ai')} className={`py-3.5 px-1 font-black text-xs uppercase tracking-wider border-b-2 transition-all flex items-center gap-1.5 ${detailTab === 'ai' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}><Sparkles className="w-3.5 h-3.5 fill-blue-50" /> Alignment Analysis</button>
              <button onClick={() => setDetailTab('insights')} className={`py-3.5 px-1 font-black text-xs uppercase tracking-wider border-b-2 transition-all flex items-center gap-1.5 ${detailTab === 'insights' ? 'border-emerald-600 text-emerald-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}><Landmark className="w-3.5 h-3.5" /> Relocation Insights</button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-8 bg-slate-50/20 relative">
              
              {detailTab === 'description' && (
                <div className="space-y-6 animate-in fade-in">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/60 shadow-sm">
                    <h2 className="text-xs font-black text-slate-900 uppercase tracking-wide mb-3 flex items-center gap-1.5"><Info className="w-3.5 h-3.5 text-blue-500" /> Position Context</h2>
                    
                    {/* HTML Parsing Fix applied here */}
                    <div 
                      className="text-slate-600 leading-relaxed text-sm font-medium [&>p]:mb-4 [&>ul]:list-disc [&>ul]:pl-5 [&>h1]:text-lg [&>h1]:font-bold [&>h2]:font-bold [&>strong]:text-slate-800"
                      dangerouslySetInnerHTML={{ __html: selectedJob.about }}
                    />
                  </div>

                  {selectedJob.requirements && selectedJob.requirements.length > 0 && (
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/60 shadow-sm">
                      <h2 className="text-xs font-black text-slate-900 uppercase tracking-wide mb-3 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Target Requirements</h2>
                      <ul className="space-y-2.5">
                        {selectedJob.requirements.map((req, i) => (
                          <li key={i} className="text-xs font-semibold text-slate-700 flex items-start">
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mr-2.5 mt-1.5 shrink-0"></div>
                            <span>{req}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {detailTab === 'ai' && (
                <div className="space-y-4 animate-in fade-in">
                  <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex flex-col sm:flex-row items-center justify-around gap-6">
                    <div className="flex flex-col items-center text-center">
                      <div className="w-20 h-20 rounded-full border-4 border-slate-100 flex items-center justify-center bg-blue-50/50 text-blue-600 text-lg font-black relative">
                        {selectedJob.matchScore}%
                        <div className="absolute inset-0 rounded-full border-4 border-blue-600 border-t-transparent animate-spin-slow pointer-events-none"></div>
                      </div>
                      <span className="text-[11px] font-black uppercase text-slate-400 mt-2 tracking-wider">Total Match Index</span>
                    </div>
                    <div className="flex-1 space-y-2 text-xs font-bold text-slate-600">
                      <p className="flex items-center gap-1.5 text-slate-800"><Flame className="w-4 h-4 text-orange-500" /> Your technical score ranks high across East African developer hubs.</p>
                      <p className="text-slate-400 font-medium">{selectedJob.aiAnalysis?.summary}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2.5">Profile Fits</h4>
                      {selectedJob.aiAnalysis?.strengths?.map((s, i) => (
                        <div key={i} className="text-xs font-bold text-slate-600 p-2 bg-green-50/40 border border-green-100 rounded-xl mb-1.5 flex gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" /> {s}</div>
                      ))}
                    </div>
                    <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2.5">Skill Gaps</h4>
                      {selectedJob.aiAnalysis?.gaps?.map((g, i) => (
                        <div key={i} className="text-xs font-bold text-slate-600 p-2 bg-amber-50/40 border border-amber-100 rounded-xl mb-1.5 flex gap-2"><HelpCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" /> {g}</div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {detailTab === 'insights' && (
                <div className="space-y-4 animate-in fade-in">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5"><Landmark className="w-4 h-4 text-emerald-500" /> Net Take-Home Estimator</h3>
                        <p className="text-[11px] font-medium text-slate-400 mt-0.5">Calculates estimated monthly payouts after cross-border tax indexing.</p>
                      </div>
                      <button 
                        onClick={() => setSalaryCalculatorOpen(!salaryCalculatorOpen)}
                        className="text-[10px] font-black bg-slate-100 hover:bg-slate-200 text-slate-600 px-2.5 py-1.5 rounded-lg"
                      >
                        {salaryCalculatorOpen ? 'Close Settings' : 'Adjust Tax %'}
                      </button>
                    </div>

                    {salaryCalculatorOpen && (
                      <div className="p-4 bg-slate-50 border border-slate-200/60 rounded-xl space-y-2 animate-in zoom-in-95">
                        <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider">Assumed Regional Income Tax Bracket: {userTaxBracket}%</label>
                        <input 
                          type="range" min={10} max={50} value={userTaxBracket} 
                          onChange={(e) => setUserTaxBudget(parseInt(e.target.value))}
                          className="w-full accent-blue-600 cursor-pointer h-1 bg-slate-200 rounded-lg appearance-none"
                        />
                      </div>
                    )}

                    <div className="p-4 bg-gradient-to-tr from-slate-900 to-indigo-950 text-white rounded-2xl flex justify-between items-center shadow-inner">
                      <div>
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Estimated Monthly Net</span>
                        <h4 className="text-2xl font-black tracking-tight mt-0.5">${simulatedTakeHomePay} <span className="text-xs font-medium text-slate-400">/ mo</span></h4>
                      </div>
                      <Scale className="w-8 h-8 text-white/10 shrink-0" />
                    </div>
                  </div>

                  <div className="p-4 bg-purple-50/60 border border-purple-100 rounded-2xl flex gap-3 text-xs font-semibold text-purple-900 leading-relaxed">
                    <ShieldCheck className="w-5 h-5 text-purple-600 shrink-0" />
                    <div>
                      <h4 className="font-black text-purple-950">Global Visa Sponsorship Framework Active</h4>
                      <p className="mt-0.5 font-medium text-purple-800/80">This company supports international relocations. You can choose to pass document legalizations over to our dedicated sourcing concierge desks inside the checkout wizard overlay panel.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <div className="p-5 border-t border-slate-200/80 bg-white shrink-0 flex items-center justify-between z-20 shadow-lg">
              <div className="flex flex-col gap-0.5">
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Core Listing: {selectedJob.id.substring(0,8)}
                </div>
                <div className={`text-[11px] font-black tracking-wider flex items-center gap-1 ${selectedJob.isActive ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {selectedJob.isActive ? (selectedJob.deadline === 'Open' ? 'Open Pipeline' : `Accepting until ${selectedJob.deadline}`) : 'Deadline Passed'}
                </div>
              </div>
              
              <div className="flex gap-2">
                <button 
                  onClick={() => setAiModalOpen(true)}
                  disabled={!selectedJob.isActive}
                  className="px-5 py-2.5 bg-slate-50 border border-slate-200 text-slate-700 text-xs font-black rounded-xl hover:bg-slate-100 transition-all flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-600 fill-blue-50" /> Draft Cover Letter
                </button>
                
                <button 
                  onClick={handleApplyClick}
                  disabled={!selectedJob.isActive || isApplying}
                  className={`px-6 py-2.5 text-white text-xs font-black rounded-xl shadow-md transition-all flex items-center gap-2 transform active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none ${
                    !selectedJob.isActive 
                      ? 'bg-slate-400 shadow-none' 
                      : selectedJob.applicationMethod === 'EXTERNAL'
                      ? 'bg-slate-900 hover:bg-black shadow-slate-900/20'
                      : 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/20'
                  }`}
                >
                  {isApplying ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Redirecting...</>
                  ) : !selectedJob.isActive ? (
                    <><CalendarX className="w-4 h-4" /> Applications Closed</>
                  ) : selectedJob.applicationMethod === 'EXTERNAL' ? (
                    <><ExternalLink className="w-4 h-4" /> Apply on Company Site</>
                  ) : selectedJob.applicationMethod === 'EMAIL' ? (
                    <><Send className="w-4 h-4" /> Apply via Email Proxy</>
                  ) : (
                    <><Briefcase className="w-4 h-4" /> Apply Now (1-Click)</>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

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