import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, MapPin, Briefcase, DollarSign, Globe, 
  Flame, Heart, Target, Filter, TrendingUp, 
  Users, Activity, ChevronDown, XCircle, Loader2
} from 'lucide-react';

// --- Import your exact API service and interface ---
import { jobsService, type Job } from '../../../api/jobs.service';

// ==========================================
// CONFIGURATION
// ==========================================

const NAV_LINKS = [
  { label: 'Live Pipeline', href: '/jobs', active: true },
  { label: 'Market Insights', href: '/insights', active: false },
  { label: 'Network', href: '/network', active: false },
];

const ADVANCED_FILTERS = [
  {
    id: 'workModel',
    title: 'Work Model',
    options: ['Remote', 'Hybrid', 'On-site'],
  },
  {
    id: 'type',
    title: 'Employment Type',
    options: ['Full-time', 'Contract', 'Freelance'],
  }
];

// ==========================================
// SUB-COMPONENTS & TYPES
// ==========================================

interface JobCardProps {
  job: Job;
  isSaved: boolean;
  onToggleBookmark: (jobId: string, e: React.MouseEvent) => void;
}

const JobCard: React.FC<JobCardProps> = ({ job, isSaved, onToggleBookmark }) => {
  const isHighMatch = job.matchScore >= 90;
  const isHotRole = job.matchScore >= 95; // Computed since isHot isn't in your Job interface

  return (
    <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm hover:border-blue-400 hover:shadow-xl transition-all duration-300 cursor-pointer relative overflow-hidden group flex flex-col h-full w-full">
      {/* Card Header & Logos */}
      <div className="flex justify-between items-start mb-4">
        <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${job.logoGradient || 'from-slate-700 to-slate-900'} flex items-center justify-center text-white font-black text-xl shadow-md shrink-0`}>
          {job.company.charAt(0)}
        </div>

        <div className="flex flex-col items-end gap-2">
          <button 
            onClick={(e) => onToggleBookmark(job.id, e)}
            className={`p-1.5 rounded-full transition-colors z-10 ${isSaved ? 'text-rose-500 bg-rose-50' : 'text-slate-400 hover:text-slate-900 hover:bg-slate-100'}`}
          >
            <Heart className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
          {isHotRole && (
            <div className="px-2 py-1 rounded-md bg-orange-50 text-orange-600 border border-orange-200/50 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shadow-sm">
              <Flame className="w-3 h-3" /> Hot
            </div>
          )}
        </div>
      </div>

      {/* Core Information */}
      <div className="flex-1 space-y-1 mb-4">
        <h4 className="font-bold text-slate-400 text-xs uppercase tracking-widest leading-none">
          {job.company}
        </h4>
        <h3 className="font-black text-lg tracking-tight leading-snug text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2">
          {job.title}
        </h3>
        <p className="text-sm font-medium text-slate-500 flex items-center gap-1.5 pt-1">
          <MapPin className="w-4 h-4 shrink-0" /> <span className="truncate">{job.location}</span>
        </p>
      </div>

      {/* Deep Analytics / Match Data Strip */}
      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`text-sm font-black ${isHighMatch ? 'text-emerald-600' : 'text-blue-600'}`}>
            {job.matchScore || 0}%
          </div>
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-tight">
            AI Fit <br/> Score
          </div>
        </div>
        <div className="h-6 w-px bg-slate-200"></div>
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <Users className="w-4 h-4 text-slate-400" /> Hiring Now
        </div>
      </div>

      {/* Operational Tags */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium mt-auto">
        <span className="bg-white border border-slate-200 text-slate-700 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm">
          <Briefcase className="w-3.5 h-3.5 text-slate-400" /> {job.workModel || 'Flexible'}
        </span>
        <span className="bg-white border border-slate-200 text-slate-700 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm">
          <DollarSign className="w-3.5 h-3.5 text-slate-400" /> {job.salary?.split(' ')[0] || 'Competitive'}
        </span>
        {job.sponsorship && (
          <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm">
            <Globe className="w-3.5 h-3.5" /> Visa
          </span>
        )}
      </div>
    </div>
  );
};

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function Home() {
  // --- Data State ---
  const [baseJobs, setBaseJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savedJobIds, setSavedJobIds] = useState<string[]>([]);

  // --- API Search State ---
  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  
  // --- Client-Side Filter State ---
  const [highlyMatchedOnly, setHighlyMatchedOnly] = useState(false);
  const [visaSponsoredOnly, setVisaSponsoredOnly] = useState(false);
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({
    workModel: [],
    type: []
  });

  // --- API Fetch Logic ---
  const fetchJobsFromServer = async () => {
    setIsLoading(true);
    try {
      const data = await jobsService.getJobs({
        search: searchQuery,
        location: locationQuery,
      });
      setBaseJobs(data || []);
    } catch (error) {
      console.error("Failed to fetch jobs:", error);
      setBaseJobs([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch initial data on mount
  useEffect(() => {
    fetchJobsFromServer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchJobsFromServer();
  };

  // --- Client-Side Filtering Engine ---
  const filteredJobs = useMemo(() => {
    return baseJobs.filter((job) => {
      // 1. Quick Toggles
      const matchesHighScore = !highlyMatchedOnly || (job.matchScore && job.matchScore >= 90);
      const matchesVisa = !visaSponsoredOnly || job.sponsorship === true;

      // 2. Array Filters (OR logic within groups, AND logic across groups)
      const matchesWorkModel = activeFilters.workModel.length === 0 || activeFilters.workModel.includes(job.workModel);
      const matchesType = activeFilters.type.length === 0 || activeFilters.type.includes(job.type);

      return matchesHighScore && matchesVisa && matchesWorkModel && matchesType;
    });
  }, [baseJobs, highlyMatchedOnly, visaSponsoredOnly, activeFilters]);

  // --- Handlers ---
  const handleToggleBookmark = (jobId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedJobIds(prev => prev.includes(jobId) ? prev.filter(id => id !== jobId) : [...prev, jobId]);
  };

  const handleArrayFilterChange = (filterId: string, option: string) => {
    setActiveFilters(prev => {
      const currentList = prev[filterId] || [];
      const updatedList = currentList.includes(option)
        ? currentList.filter(item => item !== option)
        : [...currentList, option];
      return { ...prev, [filterId]: updatedList };
    });
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setLocationQuery('');
    setHighlyMatchedOnly(false);
    setVisaSponsoredOnly(false);
    setActiveFilters({ workModel: [], type: [] });
    // Refetch without text queries
    jobsService.getJobs().then(data => setBaseJobs(data || []));
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-blue-200 selection:text-blue-900">
      
      {/* --- FLUID NAVIGATION --- */}
      <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200 transition-all">
        <div className="w-full px-6 md:px-8 h-20 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl flex items-center justify-center text-white font-black text-lg shadow-lg shadow-blue-600/20">
              G
            </div>
            <span className="font-black text-2xl tracking-tight text-slate-900">GlobalKonnect</span>
          </div>
          
          <nav className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <a 
                key={link.label} 
                href={link.href} 
                className={`text-sm font-bold tracking-wide transition-colors ${
                  link.active ? "text-blue-600" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <button className="text-sm font-bold tracking-wide text-slate-500 hover:text-slate-900 hidden sm:block transition-colors">
              Sign In
            </button>
            <button className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold tracking-wide hover:bg-slate-800 transition-all shadow-md transform active:scale-95 flex items-center gap-2">
              <Target className="w-4 h-4" /> Post Job
            </button>
          </div>
        </div>
      </header>

      {/* --- COMMAND CENTER / DASHBOARD HEADER --- */}
      <main className="pt-28 pb-8 px-6 md:px-8 w-full border-b border-slate-200 bg-white">
        <div className="w-full flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          
          {/* Market Stats Quick View (Dynamically connected to filteredJobs) */}
          <div className="flex flex-wrap items-center gap-4 lg:gap-8">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-emerald-600">
                <Activity className="w-4 h-4 animate-pulse" /> System Live
              </div>
              <p className="text-sm font-medium text-slate-500">Matching engine active</p>
            </div>
            <div className="hidden md:block h-10 w-px bg-slate-200"></div>
            <div className="space-y-1">
              <p className="text-2xl font-black leading-none tracking-tight">{isLoading ? '...' : filteredJobs.length}</p>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Matched Roles</p>
            </div>
            <div className="hidden md:block h-10 w-px bg-slate-200"></div>
            <div className="space-y-1">
              <p className="text-2xl font-black leading-none tracking-tight flex items-center gap-2">
                $115k <TrendingUp className="w-5 h-5 text-emerald-500" />
              </p>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Avg Salary Index</p>
            </div>
          </div>

          {/* High-Contrast Search Component */}
          <form onSubmit={handleSearchSubmit} className="bg-slate-50 p-2 rounded-2xl border border-slate-200 flex flex-col md:flex-row gap-2 items-center flex-1 max-w-4xl w-full shadow-inner focus-within:ring-2 focus-within:ring-blue-100 transition-all">
            <div className="flex-1 flex items-center gap-3 px-4 py-2 border-r border-transparent md:border-slate-200 w-full group">
              <Search className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 transition-colors shrink-0" />
              <input 
                type="text" 
                placeholder="Keywords, skills, or titles..." 
                value={searchQuery} 
                onChange={(e) => setSearchQuery(e.target.value)} 
                className="w-full bg-transparent outline-none text-sm text-slate-900 placeholder-slate-400 font-medium transition-all" 
              />
            </div>
            <div className="flex-1 flex items-center gap-3 px-4 py-2 w-full group">
              <MapPin className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 transition-colors shrink-0" />
              <input 
                type="text" 
                placeholder="City, Country or 'Remote'..." 
                value={locationQuery} 
                onChange={(e) => setLocationQuery(e.target.value)} 
                className="w-full bg-transparent outline-none text-sm text-slate-900 placeholder-slate-400 font-medium transition-all" 
              />
            </div>
            <button type="submit" className="w-full md:w-auto px-8 py-3.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-600/20 transition-all shrink-0">
              Search API
            </button>
          </form>
        </div>
      </main>

      {/* --- FULL WIDTH 12-COLUMN GRID SYSTEM --- */}
      <div className="w-full px-6 md:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 relative items-start">
        
        {/* STICKY LEFT SIDEBAR */}
        <aside className="hidden lg:block lg:col-span-3 xl:col-span-2 space-y-8 sticky top-28 h-[calc(100vh-8rem)] overflow-y-auto pr-4 custom-scrollbar">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-900">
              <Filter className="w-4 h-4 text-blue-600" /> Pipeline Filters
            </div>
            <button onClick={clearAllFilters} className="text-[10px] font-bold text-slate-500 hover:text-blue-600 uppercase tracking-widest transition-colors">
              Clear All
            </button>
          </div>

          {/* Quick Toggles */}
          <div className="space-y-3">
            <label className="flex items-center justify-between cursor-pointer group">
              <span className="text-slate-600 group-hover:text-slate-900 font-bold text-sm transition-colors flex items-center gap-2">
                <Flame className={`w-4 h-4 ${highlyMatchedOnly ? 'text-orange-500' : 'text-slate-400'}`} /> Highly Matched
              </span>
              <input 
                type="checkbox" 
                checked={highlyMatchedOnly}
                onChange={(e) => setHighlyMatchedOnly(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer" 
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer group">
              <span className="text-slate-600 group-hover:text-slate-900 font-bold text-sm transition-colors flex items-center gap-2">
                <Globe className={`w-4 h-4 ${visaSponsoredOnly ? 'text-blue-500' : 'text-slate-400'}`} /> Visa Sponsored
              </span>
              <input 
                type="checkbox" 
                checked={visaSponsoredOnly}
                onChange={(e) => setVisaSponsoredOnly(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer" 
              />
            </label>
          </div>
          
          {/* Array Based Dynamic Filters */}
          {ADVANCED_FILTERS.map((filterGroup) => (
            <div key={filterGroup.id} className="space-y-4 pt-4 border-t border-slate-200">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">{filterGroup.title}</h3>
              <div className="space-y-3">
                {filterGroup.options.map((option) => {
                  const isChecked = activeFilters[filterGroup.id]?.includes(option) || false;
                  return (
                    <label key={option} className="flex items-center gap-3 cursor-pointer group select-none">
                      <input 
                        type="checkbox" 
                        checked={isChecked}
                        onChange={() => handleArrayFilterChange(filterGroup.id, option)}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 transition-all cursor-pointer" 
                      />
                      <span className={`text-sm transition-colors ${isChecked ? 'text-slate-900 font-bold' : 'text-slate-600 font-medium group-hover:text-slate-900'}`}>
                        {option}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </aside>

        {/* RIGHT DYNAMIC FEED */}
        <div className="lg:col-span-9 xl:col-span-10 w-full flex flex-col">
          
          {/* Feed Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full mb-6 gap-4">
            <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              Pipeline Results <span className="text-sm font-bold text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded-full">{filteredJobs.length}</span>
            </h2>
            <button className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm transition-all focus:ring-2 focus:ring-slate-200 outline-none">
              Sort: <span className="font-bold text-slate-900">Match Score</span> <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          {/* Loading / Content / Empty State Logic */}
          {isLoading ? (
            <div className="w-full flex flex-col items-center justify-center py-32 bg-white rounded-2xl border border-slate-200 border-dashed">
              <Loader2 className="w-10 h-10 text-blue-600 animate-spin mb-4" />
              <h3 className="text-lg font-bold text-slate-900">Syncing with pipeline...</h3>
            </div>
          ) : filteredJobs.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5 w-full">
                {filteredJobs.map((job) => (
                  <JobCard 
                    key={job.id} 
                    job={job} 
                    isSaved={savedJobIds.includes(job.id)} 
                    onToggleBookmark={handleToggleBookmark} 
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="w-full flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-slate-200 border-dashed">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                <XCircle className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">No roles match your criteria</h3>
              <p className="text-slate-500 text-sm max-w-sm text-center">Try adjusting your keywords, location, or clearing some of your advanced filters.</p>
              <button 
                onClick={clearAllFilters}
                className="mt-6 px-6 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-600 text-sm font-bold rounded-lg transition-colors"
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}