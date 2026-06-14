import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  Plus, 
  LayoutGrid, 
  List as ListIcon, 
  MoreVertical, 
  Calendar, 
  Clock, 
  Building2, 
  MapPin, 
  DollarSign, 
  Briefcase,
  FileText,
  MessageSquare,
  Sparkles,
  CheckCircle2,
  X,
  ChevronRight,
  TrendingUp,
  AlertCircle
} from 'lucide-react';

// ============================================================================
// 1. EXTENSIVE MOCK DATA
// ============================================================================

type AppStatus = 'Saved' | 'Applied' | 'Interviewing' | 'Offered' | 'Rejected';

const APPLICATIONS_DATA = [
  {
    id: 'APP-092',
    company: 'FinTech Global Ltd.',
    role: 'Senior Full-Stack Engineer',
    location: 'London, UK',
    salary: '£85,000 - £110,000',
    status: 'Interviewing' as AppStatus,
    appliedDate: '2026-06-01',
    lastUpdate: '2 hours ago',
    matchScore: 98,
    logoGradient: 'from-blue-500 to-cyan-500',
    nextStep: { title: 'System Design Interview', date: '2026-06-18T14:00:00' },
    notes: 'Focus on PostgreSQL optimization and distributed systems. Review CAP theorem.',
    history: [
      { type: 'interview', text: 'Technical Screen passed', date: '2026-06-12' },
      { type: 'system', text: 'Application submitted', date: '2026-06-01' }
    ],
    documents: ['Justus_CV_Tech_V3.pdf', 'Cover_Letter_FinTech.pdf']
  },
  {
    id: 'APP-093',
    company: 'HealthSync Innovations',
    role: 'Frontend Architect',
    location: 'Toronto, Canada (Remote)',
    salary: '$130,000 - $160,000 CAD',
    status: 'Applied' as AppStatus,
    appliedDate: '2026-06-10',
    lastUpdate: '3 days ago',
    matchScore: 94,
    logoGradient: 'from-emerald-400 to-teal-500',
    nextStep: { title: 'Awaiting Recruiter Review', date: null },
    notes: 'Referred by Sarah Jenkins from the React Nairobi meetup.',
    history: [
      { type: 'system', text: 'Application submitted via Greenhouse', date: '2026-06-10' }
    ],
    documents: ['Justus_CV_Frontend_Master.pdf']
  },
  {
    id: 'APP-088',
    company: 'CloudScale Systems',
    role: 'DevOps & Platform Engineer',
    location: 'Amsterdam, Netherlands',
    salary: '€75,000 - €95,000',
    status: 'Offered' as AppStatus,
    appliedDate: '2026-05-15',
    lastUpdate: '1 day ago',
    matchScore: 82,
    logoGradient: 'from-orange-400 to-rose-500',
    nextStep: { title: 'Offer Deadline', date: '2026-06-20T17:00:00' },
    notes: 'Negotiating relocation package. Requested extra €3k for shipping.',
    history: [
      { type: 'email', text: 'Official Offer Letter Received', date: '2026-06-13' },
      { type: 'interview', text: 'Final Culture Fit Interview', date: '2026-06-08' },
      { type: 'interview', text: 'Technical Assessment (Pass)', date: '2026-05-28' },
      { type: 'system', text: 'Application submitted', date: '2026-05-15' }
    ],
    documents: ['Justus_CV_Tech_V3.pdf', 'CloudScale_Offer_Letter.pdf']
  },
  {
    id: 'APP-094',
    company: 'DesignCo Agency',
    role: 'React UI/UX Developer',
    location: 'Berlin, Germany',
    salary: '€65,000 - €80,000',
    status: 'Saved' as AppStatus,
    appliedDate: null,
    lastUpdate: '5 hours ago',
    matchScore: 88,
    logoGradient: 'from-purple-500 to-pink-500',
    nextStep: { title: 'Draft Custom Cover Letter', date: '2026-06-15T10:00:00' },
    notes: 'Need to update portfolio with the latest Three.js animations before applying.',
    history: [
      { type: 'system', text: 'Job saved to pipeline', date: '2026-06-14' }
    ],
    documents: []
  },
  {
    id: 'APP-085',
    company: 'Stripe',
    role: 'Backend Engineer',
    location: 'Dublin, Ireland',
    salary: '€90,000 - €120,000',
    status: 'Rejected' as AppStatus,
    appliedDate: '2026-05-01',
    lastUpdate: '2 weeks ago',
    matchScore: 75,
    logoGradient: 'from-slate-700 to-slate-900',
    nextStep: null,
    notes: 'Failed algorithm round. Need to grind more LeetCode Dynamic Programming.',
    history: [
      { type: 'email', text: 'Rejection email received', date: '2026-05-28' },
      { type: 'interview', text: 'Technical Phone Screen', date: '2026-05-25' },
      { type: 'system', text: 'Application submitted', date: '2026-05-01' }
    ],
    documents: ['Justus_CV_Tech_V3.pdf']
  }
];

const COLUMNS: AppStatus[] = ['Saved', 'Applied', 'Interviewing', 'Offered'];

// ============================================================================
// 2. MAIN COMPONENT
// ============================================================================

export default function ApplicationsSearch() {
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedApp, setSelectedApp] = useState<typeof APPLICATIONS_DATA[0] | null>(null);

  // Derived Metrics
  const metrics = useMemo(() => {
    return {
      totalActive: APPLICATIONS_DATA.filter(a => a.status !== 'Rejected' && a.status !== 'Saved').length,
      interviews: APPLICATIONS_DATA.filter(a => a.status === 'Interviewing').length,
      offers: APPLICATIONS_DATA.filter(a => a.status === 'Offered').length,
      saved: APPLICATIONS_DATA.filter(a => a.status === 'Saved').length,
    };
  }, []);

  // Filtered Data
  const filteredApps = useMemo(() => {
    return APPLICATIONS_DATA.filter(app => 
      app.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.role.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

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
        
        {/* KANBAN VIEW */}
        {viewMode === 'kanban' && (
          <div className="flex gap-6 h-full overflow-x-auto pb-4 custom-scrollbar snap-x">
            {COLUMNS.map(column => {
              const columnApps = filteredApps.filter(app => app.status === column);
              
              return (
                <div key={column} className="flex-none w-80 lg:w-96 flex flex-col snap-start">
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
                        onClick={() => setSelectedApp(app)}
                        className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all cursor-pointer group active:scale-95"
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${app.logoGradient} flex items-center justify-center text-white font-bold text-lg shadow-sm`}>
                            {app.company.charAt(0)}
                          </div>
                          <span className="text-xs font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded-md border border-slate-100">{app.id}</span>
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
                          <span className="flex items-center gap-1 text-slate-600"><MapPin className="w-3.5 h-3.5" /> {app.location.split(',')[0]}</span>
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
                          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${app.logoGradient} flex items-center justify-center text-white font-bold text-lg shadow-sm shrink-0`}>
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

      </div>

      {/* --- SLIDE-OUT DETAILS PANEL (Simulated Drawer) --- */}
      {/* Background Overlay */}
      {selectedApp && (
        <div 
          className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 transition-opacity"
          onClick={() => setSelectedApp(null)}
        ></div>
      )}
      
      {/* The Panel */}
      <div className={`fixed top-0 right-0 h-full w-full max-w-xl bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col ${selectedApp ? 'translate-x-0' : 'translate-x-full'}`}>
        
        {selectedApp && (
          <>
            {/* Panel Header */}
            <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-start shrink-0 relative overflow-hidden">
              <div className={`absolute top-0 right-0 w-64 h-64 bg-gradient-to-br ${selectedApp.logoGradient} opacity-5 blur-3xl -mr-10 -mt-10 rounded-full pointer-events-none`}></div>
              
              <div className="relative z-10 flex gap-4 items-center">
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${selectedApp.logoGradient} flex items-center justify-center text-white font-bold text-3xl shadow-sm`}>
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
                  <div className="space-y-4">
                    <div className="bg-white/10 p-4 rounded-xl border border-white/5">
                      <p className="text-sm font-bold text-blue-300 mb-1">Company Culture</p>
                      <p className="text-sm text-slate-300 leading-relaxed">Based on recent employee reviews, {selectedApp.company} highly values ownership and rapid iteration. Emphasize times you delivered features end-to-end.</p>
                    </div>
                    {selectedApp.nextStep && (
                      <div className="bg-amber-500/10 p-4 rounded-xl border border-amber-500/20">
                        <p className="text-sm font-bold text-amber-400 mb-1">Upcoming: {selectedApp.nextStep.title}</p>
                        <p className="text-sm text-slate-300 leading-relaxed">{selectedApp.notes}</p>
                        <button className="mt-3 text-xs font-bold bg-white text-slate-900 px-4 py-2 rounded-lg hover:bg-slate-100 transition-colors w-full">Generate Mock Technical Questions</button>
                      </div>
                    )}
                  </div>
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
                {selectedApp.documents.length > 0 ? (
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
                  {selectedApp.history.map((event, i) => (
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