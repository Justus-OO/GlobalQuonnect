import React, { useState, useMemo } from 'react';
import { 
  Search as SearchIcon, 
  MapPin, 
  Filter, 
  Bookmark, 
  Share2, 
  Briefcase, 
  DollarSign, 
  Globe, 
  Clock, 
  CheckCircle2,
  Building2,
  PlaneTakeoff,
  Zap,
  Sparkles,
  TrendingUp,
  MoreHorizontal,
  ChevronRight,
  Info
} from 'lucide-react';

// ============================================================================
// 1. EXTENSIVE MOCK DATA
// ============================================================================

const JOB_RESULTS = [
  {
    id: 'JB-2026-001',
    title: 'Senior Full-Stack Engineer (React/Node)',
    company: 'FinTech Global Ltd.',
    location: 'London, United Kingdom',
    salary: '£85,000 - £110,000',
    salaryMin: 85000,
    salaryMax: 110000,
    marketAvg: 95000,
    currency: '£',
    type: 'Full-time',
    workModel: 'Hybrid (3 days in office)',
    postedAt: '2 hours ago',
    matchScore: 98,
    sponsorship: true,
    relocation: 'Full Package Provided',
    logoGradient: 'from-blue-500 to-cyan-500',
    culture: ['Engineering Driven', 'Fast-paced', 'Scale-up'],
    about: 'We are revolutionizing cross-border payments. We process over $10B daily and are looking for a Senior Engineer to lead our new merchant dashboard team. You will be instrumental in architecting systems that handle high-frequency transactions with zero downtime.',
    requirements: [
      '5+ years experience with React.js and modern state management (Zustand/Redux)',
      'Strong backend experience with Node.js or NestJS in microservices',
      'Experience building high-throughput financial systems',
      'PostgreSQL optimization and indexing at scale'
    ],
    benefits: ['Tier 2 Visa Sponsorship', '£5k Relocation Budget', 'Private Healthcare', '28 days holiday + Bank Holidays', 'Annual learning stipend (£1,500)'],
    aiAnalysis: {
      strengths: ['React.js (Expert)', 'NestJS (Advanced)', 'PostgreSQL (Advanced)'],
      gaps: ['Financial systems experience (Intermediate)'],
      summary: 'Your core stack perfectly aligns with their immediate needs. Your lack of direct fintech experience is mitigated by your strong distributed systems background.'
    }
  },
  {
    id: 'JB-2026-002',
    title: 'Frontend Architect (Tailwind/Next.js)',
    company: 'HealthSync Innovations',
    location: 'Toronto, Canada',
    salary: '$130,000 - $160,000',
    salaryMin: 130000,
    salaryMax: 160000,
    marketAvg: 140000,
    currency: '$',
    type: 'Full-time',
    workModel: 'Remote (Within EST)',
    postedAt: '5 hours ago',
    matchScore: 94,
    sponsorship: true,
    relocation: 'Visa Assistance Only',
    logoGradient: 'from-emerald-400 to-teal-500',
    culture: ['Mission Driven', 'Work-Life Balance', 'Healthcare'],
    about: 'HealthSync is building the next generation of patient-care platforms used by over 500 hospitals across North America. We need an architect to establish our frontend design system and lead the migration from legacy Angular to Next.js.',
    requirements: [
      'Expert level knowledge of React and Next.js (App Router)',
      'Deep understanding of CSS, Tailwind v4, and accessibility (WCAG 2.1 AA)',
      'Experience migrating legacy SPAs to modern architectures',
      'Track record of mentoring mid-level engineers'
    ],
    benefits: ['Global Employer of Record (Remote)', 'Stock Options (0.1%)', 'Home Office Stipend ($1,000)', 'Unlimited PTO (Minimum 3 weeks mandated)'],
    aiAnalysis: {
      strengths: ['Tailwind CSS (Expert)', 'React.js (Expert)'],
      gaps: ['Next.js App Router specific experience', 'Angular migration experience'],
      summary: 'Strong technical fit. Emphasize your experience building scalable UI components to compensate for the lack of specific Angular migration history.'
    }
  },
  {
    id: 'JB-2026-003',
    title: 'DevOps & Platform Engineer',
    company: 'CloudScale Systems',
    location: 'Amsterdam, Netherlands',
    salary: '€75,000 - €95,000',
    salaryMin: 75000,
    salaryMax: 95000,
    marketAvg: 80000,
    currency: '€',
    type: 'Contract',
    workModel: 'On-site',
    postedAt: '1 day ago',
    matchScore: 82,
    sponsorship: false,
    relocation: 'None',
    logoGradient: 'from-orange-400 to-rose-500',
    culture: ['Infrastructure', 'Agile', 'Consultancy'],
    about: 'Join our core infrastructure team to help scale our Kubernetes clusters across AWS and GCP. You will be responsible for defining our CI/CD pipelines, establishing observability standards, and improving overall developer experience for our 50+ engineering teams.',
    requirements: [
      'Strong background in Docker, Kubernetes, and Terraform',
      'Experience with AWS (EKS) or Google Cloud (GKE)',
      'Proficiency in Python or Go for infrastructure automation',
      'Experience with Datadog or Prometheus/Grafana stack'
    ],
    benefits: ['30% Ruling Tax Benefit Eligibility', 'Free daily catered lunches', 'NS Business Card (Fully paid commute)', 'Latest hardware of choice'],
    aiAnalysis: {
      strengths: ['Docker (Advanced)', 'CI/CD Pipelines (Intermediate)'],
      gaps: ['Kubernetes (Beginner)', 'Go/Python (Beginner)'],
      summary: 'This is a stretch role based on your current profile. Your Docker experience is relevant, but you will need to demonstrate rapid learning capabilities for K8s and Terraform.'
    }
  }
];

export default function AdvancedSearch() {
  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [selectedJob, setSelectedJob] = useState(JOB_RESULTS[0]);
  const [detailTab, setDetailTab] = useState<'description' | 'ai'>('description');

  // Simulated filtering
  const filteredJobs = useMemo(() => {
    return JOB_RESULTS.filter(job => {
      const matchesTitle = job.title.toLowerCase().includes(searchQuery.toLowerCase()) || job.company.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesLocation = job.location.toLowerCase().includes(locationQuery.toLowerCase());
      const matchesVisa = activeFilter === 'Visa Sponsored' ? job.sponsorship : true;
      const matchesRemote = activeFilter === 'Remote' ? job.workModel.includes('Remote') : true;
      
      return matchesTitle && matchesLocation && matchesVisa && matchesRemote;
    });
  }, [searchQuery, locationQuery, activeFilter]);

  return (
    <div className="flex flex-col h-full min-h-[850px] animate-in fade-in duration-500 font-sans bg-[#f8fafc]">
      
      {/* --- 1. HERO SEARCH BAR (Glassmorphism) --- */}
      <div className="bg-white/70 backdrop-blur-xl p-3 rounded-full shadow-sm border border-slate-200/60 mb-6 flex flex-col md:flex-row gap-2 relative z-20 items-center shrink-0 max-w-5xl mx-auto w-full">
        
        {/* Keyword Input */}
        <div className="flex-1 flex items-center gap-3 px-5 py-3 border-r border-transparent md:border-slate-200/50 w-full group">
          <SearchIcon className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 transition-colors shrink-0" />
          <input 
            type="text" 
            placeholder="Job title, keywords, or company" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-400 font-medium"
          />
        </div>

        {/* Location Input */}
        <div className="flex-1 flex items-center gap-3 px-5 py-3 w-full group">
          <MapPin className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 transition-colors shrink-0" />
          <input 
            type="text" 
            placeholder="City, country, or 'Remote'" 
            value={locationQuery}
            onChange={(e) => setLocationQuery(e.target.value)}
            className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-400 font-medium"
          />
        </div>

        {/* Search Action */}
        <button className="w-full md:w-auto px-8 py-3.5 bg-gradient-to-r from-slate-900 to-slate-800 hover:from-slate-800 hover:to-slate-700 text-white font-bold rounded-full shadow-lg hover:shadow-xl transition-all focus:ring-4 focus:ring-slate-900/20 shrink-0 transform active:scale-95">
          Find Jobs
        </button>
      </div>

      {/* --- 2. FILTER CHIPS --- */}
      <div className="flex items-center gap-3 mb-6 overflow-x-auto pb-2 custom-scrollbar shrink-0 max-w-5xl mx-auto w-full px-2">
        <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-full text-sm font-semibold text-slate-700 hover:bg-slate-50 shrink-0 shadow-sm transition-all hover:border-slate-300">
          <Filter className="w-4 h-4" /> All Filters
        </button>
        <div className="h-6 w-px bg-slate-300 mx-1 shrink-0"></div>
        {['All', 'Visa Sponsored', 'Remote', 'Relocation Package', 'Senior Level'].map((filter) => (
          <button
            key={filter}
            onClick={() => setActiveFilter(filter)}
            className={`px-5 py-2 rounded-full text-sm font-bold shrink-0 transition-all duration-300 ${
              activeFilter === filter 
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20 border border-transparent' 
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300 shadow-sm'
            }`}
          >
            {filter}
          </button>
        ))}
      </div>

      {/* --- 3. SPLIT PANE RESULTS SECTION --- */}
      <div className="flex-1 min-h-0 flex gap-6 pb-6 w-full max-w-[1400px] mx-auto">
        
        {/* LEFT COLUMN: Scrollable Job List */}
        <div className="w-full lg:w-[420px] xl:w-[480px] flex flex-col gap-4 overflow-y-auto custom-scrollbar pr-2 shrink-0 h-full pb-10">
          
          <div className="flex items-center justify-between px-2 mb-2 shrink-0">
            <h2 className="font-bold text-slate-800 text-lg">Top Matches</h2>
            <span className="text-sm font-medium text-slate-500">{filteredJobs.length} results</span>
          </div>

          {filteredJobs.length === 0 && (
            <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center shadow-sm shrink-0">
              <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Zap className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">No jobs found</h3>
              <p className="text-slate-500 mt-2 text-sm">Try adjusting your search criteria or removing filters.</p>
            </div>
          )}

          {filteredJobs.map((job) => (
            <div 
              key={job.id} 
              onClick={() => setSelectedJob(job)}
              className={`shrink-0 p-5 rounded-3xl border transition-all duration-300 cursor-pointer relative overflow-hidden group ${
                selectedJob?.id === job.id 
                  ? 'bg-white border-blue-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)] ring-1 ring-blue-500/20' 
                  : 'bg-white border-slate-200/80 shadow-sm hover:shadow-md hover:border-slate-300'
              }`}
            >
              {/* Active Indicator Line */}
              {selectedJob?.id === job.id && (
                <div className="absolute left-0 top-6 bottom-6 w-1.5 bg-blue-600 rounded-r-full shadow-[0_0_10px_rgba(37,99,235,0.5)]"></div>
              )}

              <div className="flex justify-between items-start mb-4">
                <div className="flex gap-3 items-center">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${job.logoGradient} flex items-center justify-center text-white font-bold text-xl shadow-inner`}>
                    {job.company.charAt(0)}
                  </div>
                  <div>
                    <p className="text-slate-500 font-semibold text-xs tracking-wide uppercase">{job.company}</p>
                    <div className="flex gap-2 mt-1">
                      {job.culture.slice(0,1).map((c, i) => (
                        <span key={i} className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full font-medium">{c}</span>
                      ))}
                    </div>
                  </div>
                </div>
                
                {/* Quick Actions (Appear on hover) */}
                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                   <button className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors">
                     <MoreHorizontal className="w-5 h-5" />
                   </button>
                </div>
              </div>

              <h3 className={`font-bold text-lg leading-tight mb-3 transition-colors ${selectedJob?.id === job.id ? 'text-blue-900' : 'text-slate-900 group-hover:text-blue-600'}`}>
                {job.title}
              </h3>

              <div className="space-y-2.5 mb-5">
                <div className="flex items-center text-slate-600 text-sm font-medium">
                  <MapPin className="w-4 h-4 mr-2.5 text-slate-400" /> {job.location}
                </div>
                <div className="flex items-center text-slate-600 text-sm font-medium">
                  <DollarSign className="w-4 h-4 mr-2.5 text-slate-400" /> {job.salary}
                </div>
                <div className="flex items-center text-slate-600 text-sm font-medium">
                  <Briefcase className="w-4 h-4 mr-2.5 text-slate-400" /> {job.workModel}
                </div>
              </div>

              <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
                <div className="flex gap-2">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border ${job.matchScore >= 90 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                    <Sparkles className="w-3 h-3" /> {job.matchScore}% Match
                  </span>
                  {job.sponsorship && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-100 text-xs font-bold">
                      Visa
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {job.postedAt}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* RIGHT COLUMN: Sticky Job Details Pane */}
        {selectedJob && (
          <div className="hidden lg:flex flex-col flex-1 bg-white rounded-[2rem] border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden h-full relative">
            
            {/* Header Area */}
            <div className="p-8 pb-6 border-b border-slate-100 relative shrink-0 bg-white z-10">
              {/* Decorative background flare */}
              <div className={`absolute top-0 right-0 w-96 h-96 bg-gradient-to-br ${selectedJob.logoGradient} opacity-[0.03] blur-3xl rounded-full pointer-events-none -translate-y-1/2 translate-x-1/4`}></div>
              
              <div className="relative z-10">
                <div className="flex items-start justify-between mb-6">
                  <div className={`w-20 h-20 rounded-[1.5rem] bg-gradient-to-br ${selectedJob.logoGradient} flex items-center justify-center text-white font-bold text-4xl shadow-lg ring-4 ring-white`}>
                    {selectedJob.company.charAt(0)}
                  </div>
                  <div className="flex gap-2">
                    <button className="p-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors tooltip hover:border-slate-300 shadow-sm bg-white" title="Share">
                      <Share2 className="w-5 h-5" />
                    </button>
                    <button className="p-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors tooltip hover:border-slate-300 shadow-sm bg-white" title="Save">
                      <Bookmark className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">{selectedJob.title}</h1>
                <div className="flex items-center gap-3 text-lg text-slate-600 font-medium">
                  <Building2 className="w-5 h-5 text-slate-400" /> {selectedJob.company}
                  <span className="text-slate-300">•</span>
                  <a href="#" className="text-blue-600 hover:underline text-sm font-semibold flex items-center">View Company Profile <ChevronRight className="w-4 h-4 ml-0.5" /></a>
                </div>

                {/* Tag Cluster */}
                <div className="flex flex-wrap items-center gap-3 mt-6">
                  <div className="flex items-center text-slate-700 font-semibold bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200/60">
                    <MapPin className="w-4 h-4 mr-2 text-slate-500" /> {selectedJob.location}
                  </div>
                  <div className="flex items-center text-slate-700 font-semibold bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200/60">
                    <Briefcase className="w-4 h-4 mr-2 text-slate-500" /> {selectedJob.type}
                  </div>
                  <div className="flex items-center text-slate-700 font-semibold bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200/60">
                    <Globe className="w-4 h-4 mr-2 text-slate-500" /> {selectedJob.workModel}
                  </div>
                </div>

              </div>
            </div>

            {/* Detail Tabs */}
            <div className="flex border-b border-slate-100 px-8 shrink-0 bg-white z-10">
              <button 
                onClick={() => setDetailTab('description')}
                className={`py-4 px-2 font-bold text-sm border-b-2 transition-colors ${detailTab === 'description' ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-700'} mr-6`}
              >
                Job Description
              </button>
              <button 
                onClick={() => setDetailTab('ai')}
                className={`py-4 px-2 font-bold text-sm border-b-2 transition-colors flex items-center gap-1.5 ${detailTab === 'ai' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                <Sparkles className={`w-4 h-4 ${detailTab === 'ai' ? 'text-blue-600' : 'text-slate-400'}`} /> AI Match Analysis
              </button>
            </div>

            {/* Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-8 bg-white relative">
              
              {detailTab === 'description' ? (
                <div className="animate-in fade-in duration-300">
                  
                  {/* Market Salary Insights Widget */}
                  <div className="mb-10 p-6 rounded-2xl bg-gradient-to-br from-slate-50 to-white border border-slate-200 shadow-sm">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="font-bold text-slate-900 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-emerald-500" /> Salary Insights</h3>
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider bg-slate-100 px-2 py-1 rounded-md">{selectedJob.location}</span>
                    </div>
                    <div className="flex items-end gap-2 mb-2">
                      <span className="text-3xl font-extrabold text-slate-900">{selectedJob.salary}</span>
                      <span className="text-sm font-medium text-slate-500 mb-1">/ year</span>
                    </div>
                    
                    {/* Visual Salary Bar */}
                    <div className="relative h-2 bg-slate-100 rounded-full mt-6 mb-2">
                      {/* Market Average Marker */}
                      <div className="absolute top-0 bottom-0 w-0.5 bg-slate-400 z-10" style={{ left: '40%' }}>
                        <div className="absolute -top-6 -translate-x-1/2 text-[10px] font-bold text-slate-500 whitespace-nowrap">Market Avg</div>
                      </div>
                      {/* Range Bar */}
                      <div className="absolute top-0 bottom-0 bg-emerald-400 rounded-full opacity-30" style={{ left: '20%', right: '10%' }}></div>
                      {/* Exact Offer Bar (Simulated) */}
                      <div className="absolute top-0 bottom-0 bg-emerald-500 rounded-full" style={{ left: '30%', right: '20%' }}></div>
                    </div>
                    <p className="text-xs text-slate-500 font-medium flex items-center gap-1 mt-3">
                      <Info className="w-3 h-3" /> This role pays approximately 15% above the local market average.
                    </p>
                  </div>

                  <div className="mb-10">
                    <h2 className="text-xl font-bold text-slate-900 mb-4">About the Role</h2>
                    <p className="text-slate-600 leading-relaxed text-[15px]">{selectedJob.about}</p>
                  </div>

                  <div className="mb-10">
                    <h2 className="text-xl font-bold text-slate-900 mb-4">What You'll Need</h2>
                    <ul className="space-y-3.5">
                      {selectedJob.requirements.map((req, i) => (
                        <li key={i} className="flex items-start">
                          <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center mr-3 mt-0.5 shrink-0">
                            <CheckCircle2 className="w-4 h-4 text-blue-600" />
                          </div>
                          <span className="text-slate-700 leading-relaxed text-[15px]">{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mb-8 p-6 bg-[#f8fafc] rounded-2xl border border-slate-200/60">
                    <h2 className="text-lg font-bold text-slate-900 mb-4">Benefits & Perks</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {selectedJob.benefits.map((benefit, i) => (
                        <div key={i} className="flex items-center text-slate-700 font-medium text-[15px] bg-white p-3 rounded-xl shadow-sm border border-slate-100">
                          <div className="w-2 h-2 rounded-full bg-indigo-500 mr-3 shrink-0"></div>
                          {benefit}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                /* AI Analysis Tab Content */
                <div className="animate-in fade-in duration-300">
                  <div className="p-6 bg-blue-50/50 rounded-2xl border border-blue-100 mb-8">
                    <h3 className="font-bold text-blue-900 text-lg mb-2 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-blue-600" /> Match Summary
                    </h3>
                    <p className="text-blue-800/80 leading-relaxed">{selectedJob.aiAnalysis.summary}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-6 border border-emerald-100 bg-white rounded-2xl shadow-sm">
                      <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                        <div className="w-2 h-2 bg-emerald-500 rounded-full"></div> Profile Strengths
                      </h4>
                      <ul className="space-y-3">
                        {selectedJob.aiAnalysis.strengths.map((s, i) => (
                          <li key={i} className="text-sm font-medium text-slate-600 flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                    
                    <div className="p-6 border border-amber-100 bg-white rounded-2xl shadow-sm">
                      <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                        <div className="w-2 h-2 bg-amber-500 rounded-full"></div> Skill Gaps
                      </h4>
                      <ul className="space-y-3">
                        {selectedJob.aiAnalysis.gaps.map((g, i) => (
                          <li key={i} className="text-sm font-medium text-slate-600 flex items-center gap-2">
                            <div className="w-1.5 h-1.5 bg-amber-400 rounded-full shrink-0 ml-1.5 mr-0.5"></div> {g}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
              
            </div>
            
            {/* Sticky Bottom Action Bar */}
            <div className="p-6 border-t border-slate-100 bg-white/90 backdrop-blur-md shrink-0 flex items-center justify-between z-20">
              <div className="text-sm font-medium text-slate-500">
                Posted {selectedJob.postedAt} • ID: {selectedJob.id}
              </div>
              <div className="flex gap-3">
                <button className="px-6 py-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold rounded-xl transition-all shadow-sm focus:ring-4 focus:ring-slate-100 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-600" /> Draft Cover Letter
                </button>
                <button className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-[0_4px_14px_0_rgb(37,99,235,0.39)] hover:shadow-[0_6px_20px_rgba(37,99,235,0.23)] transition-all focus:ring-4 focus:ring-blue-600/30 transform active:scale-95">
                  Apply Now
                </button>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}