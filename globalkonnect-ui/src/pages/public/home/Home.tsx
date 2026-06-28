import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, MapPin, Briefcase, DollarSign, Globe, 
  Flame, Heart, Target, Filter, TrendingUp, 
  Users, Activity, ChevronDown, XCircle, Loader2,
  ArrowRight, ShieldCheck, Zap
} from 'lucide-react';

// --- Import your exact API service, interfaces, and Auth context ---
import { jobsService, type Job } from '../../../api/jobs.service';
import { useAuth } from '../../../context/AuthContext';

// ==========================================
// CONFIGURATION & SEO CONSTANTS
// ==========================================

const NAV_LINKS = [
  { label: 'Explore Careers', href: '/jobs', active: true },
  { label: 'Market Insights', href: '/insights', active: false },
  { label: 'Talent Network', href: '/network', active: false },
];

const ADVANCED_FILTERS = [
  { id: 'workModel', title: 'Work Model', options: ['Remote', 'Hybrid', 'On-site'] },
  { id: 'type', title: 'Employment Type', options: ['Full-time', 'Contract', 'Freelance'] }
];

const VALUE_PROPS = [
  {
    icon: <Zap className="w-6 h-6 text-blue-600" />,
    title: "AI-Powered Matching",
    description: "Skip the noise. Our algorithms screen live global roles to score your perfect alignment score instantly."
  },
  {
    icon: <Globe className="w-6 h-6 text-indigo-600" />,
    title: "Borderless Logistics",
    description: "Filter verified companies explicitly offering international visa sponsorships and relocation packages."
  },
  {
    icon: <ShieldCheck className="w-6 h-6 text-emerald-600" />,
    title: "Real-Time Pipeline",
    description: "Direct server connection ensures zero stale postings. If it's closed out in the market, it's gone from our deck."
  }
];

// ==========================================
// SUB-COMPONENTS
// ==========================================

interface JobCardProps {
  job: Job;
  isSaved: boolean;
  onToggleBookmark: (jobId: string, e: React.MouseEvent) => void;
  onJobClick: (jobId: string) => void;
}

const JobCard: React.FC<JobCardProps> = ({ job, isSaved, onToggleBookmark, onJobClick }) => {
  const isHighMatch = job.matchScore >= 90;
  const isHotRole = job.matchScore >= 95;

  return (
    <article 
      onClick={() => onJobClick(job.id)}
      className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm hover:border-blue-500 hover:shadow-xl transition-all duration-300 cursor-pointer relative overflow-hidden group flex flex-col h-full w-full"
    >
      <div className="flex justify-between items-start mb-4">
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${job.logoGradient || 'from-slate-700 to-slate-900'} flex items-center justify-center text-white font-black text-lg shadow-sm shrink-0`}>
          {job.company.charAt(0)}
        </div>

        <div className="flex flex-col items-end gap-2">
          <button 
            onClick={(e) => onToggleBookmark(job.id, e)}
            className={`p-1.5 rounded-full transition-colors z-10 ${isSaved ? 'text-rose-500 bg-rose-50' : 'text-slate-400 hover:text-slate-900 hover:bg-slate-100'}`}
            aria-label="Bookmark job"
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
          {isHotRole && (
            <span className="px-2 py-0.5 rounded-md bg-orange-50 text-orange-600 border border-orange-200/50 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
              <Flame className="w-3 h-3" /> Hot
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-1 mb-4">
        <span className="font-bold text-slate-400 text-[10px] uppercase tracking-widest block">
          {job.company}
        </span>
        <h3 className="font-extrabold text-base tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2">
          {job.title}
        </h3>
        <div className="text-xs font-medium text-slate-500 flex items-center gap-1 pt-1">
          <MapPin className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{job.location}</span>
        </div>
      </div>

      <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`text-sm font-black ${isHighMatch ? 'text-emerald-600' : 'text-blue-600'}`}>
            {job.matchScore || 0}%
          </div>
          <div className="text-[9px] font-bold text-slate-500 uppercase tracking-wider leading-tight">
            AI Fit Score
          </div>
        </div>
        <div className="h-5 w-px bg-slate-200"></div>
        <div className="flex items-center gap-1 text-xs font-medium text-slate-600">
          <Users className="w-3.5 h-3.5 text-slate-400" /> Hiring
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold mt-auto">
        <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded-md flex items-center gap-1">
          <Briefcase className="w-3 h-3 text-slate-400" /> {job.workModel || 'Flexible'}
        </span>
        <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded-md flex items-center gap-1">
          <DollarSign className="w-3 h-3 text-slate-400" /> {job.salary?.split(' ')[0] || 'Competitive'}
        </span>
      </div>
    </article>
  );
};

// ==========================================
// MAIN HOME LANDING PAGE
// ==========================================

export default function Home() {
  const navigate = useNavigate();
  // Safe destructure in case useAuth throws outside a provider during testing
  const { isAuthenticated } = useAuth?.() || { isAuthenticated: false }; 

  const [baseJobs, setBaseJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savedJobIds, setSavedJobIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  
  const [highlyMatchedOnly, setHighlyMatchedOnly] = useState(false);
  const [visaSponsoredOnly, setVisaSponsoredOnly] = useState(false);
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({
    workModel: [],
    type: [],
    roleLevel: [],
    companyStage: []
  });

  const fetchJobsFromServer = async () => {
    setIsLoading(true);
    try {
      const data = await jobsService.getPublicJobs({
        search: searchQuery,
        location: locationQuery,
        workModel: activeFilters.workModel.join(','),
        roleLevel: activeFilters.roleLevel.join(','),
        companyStage: activeFilters.companyStage.join(','),
        type: activeFilters.type.join(',')
      });
      setBaseJobs(data || []);
    } catch (error) {
      console.error("Failed to fetch jobs:", error);
      setBaseJobs([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchJobsFromServer();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchJobsFromServer();
    document.getElementById('pipeline-feed')?.scrollIntoView({ behavior: 'smooth' });
  };

  const filteredJobs = useMemo(() => {
    return baseJobs.filter((job) => {
      const matchesHighScore = !highlyMatchedOnly || (job.matchScore && job.matchScore >= 90);
      const matchesVisa = !visaSponsoredOnly || job.sponsorship === true;
      const matchesWorkModel = activeFilters.workModel.length === 0 || activeFilters.workModel.includes(job.workModel);
      const matchesType = activeFilters.type.length === 0 || activeFilters.type.includes(job.type);

      return matchesHighScore && matchesVisa && matchesWorkModel && matchesType;
    });
  }, [baseJobs, highlyMatchedOnly, visaSponsoredOnly, activeFilters]);

  // --- SMART ROUTING HANDLERS ---
  const handleJobClick = (jobId: string) => {
    if (isAuthenticated) {
      navigate(`/app/dashboard?selected=${jobId}`);
    } else {
      // Pass the target route to the login page state so it redirects back here upon success
      navigate('/login', { 
        state: { 
          from: { pathname: '/app/dashboard', search: `?selected=${jobId}` } 
        } 
      });
    }
  };

  const handleToggleBookmark = (jobId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent the card click from firing when bookmarking
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setSavedJobIds(prev => prev.includes(jobId) ? prev.filter(id => id !== jobId) : [...prev, jobId]);
  };

  const handleArrayFilterChange = (filterId: string, option: string) => {
    setActiveFilters(prev => {
      const currentList = prev[filterId] || [];
      const updatedList = currentList.includes(option) ? currentList.filter(item => item !== option) : [...currentList, option];
      return { ...prev, [filterId]: updatedList };
    });
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setLocationQuery('');
    setHighlyMatchedOnly(false);
    setVisaSponsoredOnly(false);
    setActiveFilters({ workModel: [], type: [], roleLevel: [], companyStage: [] });
    jobsService.getPublicJobs({}).then(data => setBaseJobs(data || []));
  };

  return (
    <div className="min-h-screen w-screen bg-slate-50 font-sans text-slate-900 antialiased overflow-x-hidden">
      
      {/* --- HEADER NAVIGATION --- */}
      <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="w-full px-6 xl:px-12 h-20 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl flex items-center justify-center text-white font-black text-base shadow-md">
              G
            </div>
            <span className="font-black text-xl tracking-tight">GlobalKonnect</span>
          </div>
          
          <nav className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <a 
                key={link.label} 
                href={link.href} 
                className={`text-sm font-bold tracking-wide transition-colors ${link.active ? "text-blue-600" : "text-slate-500 hover:text-slate-900"}`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <button 
                onClick={() => navigate('/app/dashboard')}
                className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors"
              >
                Go to Dashboard
              </button>
            ) : (
              <button 
                onClick={() => navigate('/login')}
                className="text-sm font-bold text-slate-500 hover:text-slate-900 transition-colors"
              >
                Sign In
              </button>
            )}
            <button 
              onClick={() => navigate('/register')}
              className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-all shadow-sm flex items-center gap-1.5"
            >
              <Target className="w-4 h-4" /> Post Job
            </button>
          </div>
        </div>
      </header>

      {/* --- HIGH-CONVERTING HERO SECTION (SEO TARGET) --- */}
      <main className="pt-20 w-full">
        <section className="w-full bg-gradient-to-b from-white to-slate-50 pt-16 pb-20 px-6 xl:px-12 border-b border-slate-200">
          <div className="w-full text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full border border-blue-100 text-xs font-bold uppercase tracking-wider">
              <Activity className="w-3.5 h-3.5 animate-pulse text-blue-600" /> Intelligent Market Index Active
            </div>
            
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-slate-950 tracking-tight max-w-5xl mx-auto leading-tight">
              Connect to the World’s Leading <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">Remote Tech Pipeline</span>
            </h1>
            
            <p className="text-base sm:text-lg text-slate-600 font-medium max-w-3xl mx-auto leading-relaxed">
              GlobalKonnect algorithmically aggregates, scores, and filters premium international software development positions offering absolute flexibility and verified visa sponsorship pathways.
            </p>

            <div className="pt-6 w-full max-w-5xl mx-auto">
              <form onSubmit={handleSearchSubmit} className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xl flex flex-col md:flex-row gap-2 items-center focus-within:ring-4 focus-within:ring-blue-100 transition-all">
                <div className="flex-1 flex items-center gap-2 px-3 py-2 border-b md:border-b-0 md:border-r border-slate-100 w-full">
                  <Search className="w-5 h-5 text-slate-400 shrink-0" />
                  <input 
                    type="text" 
                    placeholder="Keywords, languages, or target roles..." 
                    value={searchQuery} 
                    onChange={(e) => setSearchQuery(e.target.value)} 
                    className="w-full bg-transparent outline-none text-sm font-medium text-slate-900 placeholder-slate-400" 
                  />
                </div>
                <div className="flex-1 flex items-center gap-2 px-3 py-2 w-full">
                  <MapPin className="w-5 h-5 text-slate-400 shrink-0" />
                  <input 
                    type="text" 
                    placeholder="City or 'Remote'..." 
                    value={locationQuery} 
                    onChange={(e) => setLocationQuery(e.target.value)} 
                    className="w-full bg-transparent outline-none text-sm font-medium text-slate-900 placeholder-slate-400" 
                  />
                </div>
                <button type="submit" className="w-full md:w-auto px-8 py-3 bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold rounded-xl transition-all shadow-md shrink-0 flex items-center justify-center gap-2">
                  Query System <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* --- SYSTEM VALUE PROPS SECTION --- */}
        <section className="w-full px-6 xl:px-12 py-16 grid grid-cols-1 md:grid-cols-3 gap-8 border-b border-slate-200 bg-white">
          {VALUE_PROPS.map((prop, idx) => (
            <div key={idx} className="flex flex-col gap-3 p-6 bg-white rounded-2xl border border-slate-200/60 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center border border-slate-100 shadow-inner">
                {prop.icon}
              </div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">{prop.title}</h2>
              <p className="text-sm text-slate-500 leading-relaxed font-medium">{prop.description}</p>
            </div>
          ))}
        </section>

        {/* --- LIVE MARKET FEED & GRID CONTROL --- */}
        <section id="pipeline-feed" className="w-full px-6 xl:px-12 py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          <aside className="hidden lg:block lg:col-span-3 xl:col-span-2 space-y-6 sticky top-24 bg-white p-5 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-900">
                <Filter className="w-4 h-4 text-blue-600" /> Pipeline Controls
              </div>
              <button onClick={clearAllFilters} className="text-[10px] font-bold text-slate-400 hover:text-blue-600 uppercase tracking-widest transition-colors">
                Reset
              </button>
            </div>

            <div className="space-y-2.5">
              <label className="flex items-center justify-between cursor-pointer group">
                <span className="text-slate-600 group-hover:text-slate-900 font-semibold text-xs transition-colors flex items-center gap-1.5">
                  <Flame className={`w-3.5 h-3.5 ${highlyMatchedOnly ? 'text-orange-500' : 'text-slate-400'}`} /> High Affinity Fit
                </span>
                <input 
                  type="checkbox" 
                  checked={highlyMatchedOnly}
                  onChange={(e) => setHighlyMatchedOnly(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer" 
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer group">
                <span className="text-slate-600 group-hover:text-slate-900 font-semibold text-xs transition-colors flex items-center gap-1.5">
                  <Globe className={`w-3.5 h-3.5 ${visaSponsoredOnly ? 'text-blue-500' : 'text-slate-400'}`} /> Visa Available
                </span>
                <input 
                  type="checkbox" 
                  checked={visaSponsoredOnly}
                  onChange={(e) => setVisaSponsoredOnly(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer" 
                />
              </label>
            </div>
            
            {ADVANCED_FILTERS.map((filterGroup) => (
              <div key={filterGroup.id} className="space-y-2.5 pt-3 border-t border-slate-100">
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{filterGroup.title}</h4>
                <div className="space-y-2">
                  {filterGroup.options.map((option) => {
                    const isChecked = activeFilters[filterGroup.id]?.includes(option) || false;
                    return (
                      <label key={option} className="flex items-center gap-2 cursor-pointer group select-none">
                        <input 
                          type="checkbox" 
                          checked={isChecked}
                          onChange={() => handleArrayFilterChange(filterGroup.id, option)}
                          className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer" 
                        />
                        <span className={`text-xs transition-colors ${isChecked ? 'text-slate-900 font-bold' : 'text-slate-600 font-medium group-hover:text-slate-900'}`}>
                          {option}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </aside>

          <div className="lg:col-span-9 xl:col-span-10 w-full flex flex-col">
            <div className="flex items-center justify-between w-full mb-6 pb-2 border-b border-slate-200">
              <h2 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                Live Opportunity Pipeline <span className="text-xs font-bold text-slate-500 bg-slate-200 px-2 py-0.5 rounded-full">{filteredJobs.length}</span>
              </h2>
              <button className="flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm hover:text-slate-900">
                Sort: <span className="text-blue-600">Match Rank</span> <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {isLoading ? (
              <div className="w-full flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-slate-200 border-dashed">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
                <p className="text-sm font-bold text-slate-600">Refreshing ecosystem nodes...</p>
              </div>
            ) : filteredJobs.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 3xl:grid-cols-6 gap-5 w-full">
                {filteredJobs.map((job) => (
                  <JobCard 
                    key={job.id} 
                    job={job} 
                    isSaved={savedJobIds.includes(job.id)} 
                    onToggleBookmark={handleToggleBookmark} 
                    onJobClick={handleJobClick}
                  />
                ))}
              </div>
            ) : (
              <div className="w-full flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-slate-200 border-dashed text-center px-4">
                <XCircle className="w-8 h-8 text-slate-300 mb-3" />
                <h3 className="text-base font-bold text-slate-900 mb-1">No vacancies align with your configurations</h3>
                <p className="text-slate-400 text-xs max-w-xs mb-4">Loosen filter strictness or update terms to check cached pools.</p>
                <button 
                  onClick={clearAllFilters}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg transition-colors"
                >
                  Clear Active Modifiers
                </button>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}