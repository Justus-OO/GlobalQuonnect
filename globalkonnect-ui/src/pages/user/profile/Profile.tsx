import React, { useState } from 'react';
import { 
  User, Briefcase, Mail, ShieldCheck, Sparkles, Plus, 
  CheckCircle2, Globe, FileText, ArrowUpRight, Grid, 
  Users, CreditCard, ChevronRight, MessageSquare, ExternalLink,
  MapPin, Settings
} from 'lucide-react';

// ============================================================================
// 1. EXTENSIVE MOCK NETWORK & PROFILE DATA
// ============================================================================

const CURRENT_USER = {
  name: 'Justus Onyiego',
  headline: 'Full-Stack Software Developer | React & NestJS',
  location: 'Nairobi, Kenya',
  avatarGradient: 'from-blue-600 to-indigo-600',
  isPremium: false,
  metrics: { connections: '1,240', views: '342', matches: '98%' }
};

const INITIAL_CONNECTIONS = [
  { id: 1, name: 'Sarah Jenkins', role: 'Technical Recruiter', company: 'FinTech Global Ltd.', isFollowing: true, avatarInit: 'S', grad: 'from-pink-500 to-rose-500' },
  { id: 2, name: 'Marcus Thorne', role: 'VP Engineering', company: 'CloudScale Systems', isFollowing: false, avatarInit: 'M', grad: 'from-orange-400 to-amber-500' },
  { id: 3, name: 'Tyrone Kweli', role: 'Frontend Team Lead', company: 'Moonlight PMS', isFollowing: true, avatarInit: 'T', grad: 'from-emerald-400 to-teal-500' },
  { id: 4, name: 'Elena Rostova', role: 'Senior Architect', company: 'HealthSync Innovations', isFollowing: false, avatarInit: 'E', grad: 'from-purple-500 to-indigo-500' }
];

const EXPERIENCE = [
  { company: 'Turnkey Africa Ltd', role: 'Software Developer', duration: 'May 2025 - Sep 2025', desc: 'Engineered robust core system features using Java and Spring Boot backend services paired with React frontend views.' },
  { company: 'InvenStock LLC', role: 'Full-Stack Developer', duration: '2025 - Present', desc: 'Architected inventory tracking dashboard infrastructure using Node.js, Next.js, and automated deployment matrices.' }
];

// ============================================================================
// 2. MAIN COMPONENT SUITE
// ============================================================================

export default function MasterProfileRoute() {
  const [activeTab, setActiveTab] = useState<'overview' | 'network' | 'premium'>('overview');
  const [connections, setConnections] = useState(INITIAL_CONNECTIONS);

  const toggleFollow = (id: number) => {
    setConnections(prev => prev.map(conn => 
      conn.id === id ? { ...conn, isFollowing: !conn.isFollowing } : conn
    ));
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 pb-16 font-sans bg-[#f8fafc]">
      
      {/* --- EXECUTIVE COVER BANNER --- */}
      <div className="bg-white rounded-[2.5rem] border border-slate-200/80 shadow-sm overflow-hidden relative">
        <div className="h-40 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 relative">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_1px]"></div>
        </div>
        
        <div className="px-8 pb-8 relative flex flex-col md:flex-row justify-between items-start md:items-end gap-6 -mt-12 z-10">
          <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-end">
            <div className={`w-28 h-28 rounded-3xl bg-gradient-to-br ${CURRENT_USER.avatarGradient} flex items-center justify-center text-white font-extrabold text-4xl shadow-xl ring-4 ring-white`}>
              {CURRENT_USER.name.charAt(0)}
            </div>
            <div className="space-y-1 mb-2">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{CURRENT_USER.name}</h1>
                {CURRENT_USER.isPremium && (
                  <span className="bg-amber-100 text-amber-700 text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider border border-amber-200">PRO</span>
                )}
              </div>
              <p className="text-slate-500 text-sm font-medium leading-relaxed max-w-xl">{CURRENT_USER.headline}</p>
              <div className="flex items-center text-slate-400 text-xs font-semibold gap-1 pt-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" /> {CURRENT_USER.location}
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2 mb-2 w-full sm:w-auto shrink-0">
            <button className="flex-1 sm:flex-initial px-5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-700 font-bold text-sm hover:bg-slate-50 transition-all shadow-sm flex items-center justify-center gap-2">
              <Settings className="w-4 h-4 text-slate-400" /> Edit Profile
            </button>
            <button 
              onClick={() => setActiveTab('premium')}
              className="flex-1 sm:flex-initial px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold text-sm rounded-xl hover:opacity-95 transition-all shadow-md flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-amber-200 fill-amber-200" /> Upgrade to Premium
            </button>
          </div>
        </div>

        {/* CONTROLS ENGINE NAVIGATION */}
        <div className="flex border-t border-slate-100 px-8 bg-slate-50/50">
          {[
            { id: 'overview', label: 'Overview', icon: Grid },
            { id: 'network', label: 'Network & Following', icon: Users },
            { id: 'premium', label: 'Premium & Billing', icon: CreditCard }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-4 px-4 font-bold text-sm flex items-center gap-2 border-b-2 transition-all relative ${
                  isActive ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* --- TAB ROUTER PANEL DISPATCHER --- */}
      <div className="grid grid-cols-1 gap-8">
        
        {/* TAB 1: OVERVIEW INDEX */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in duration-300">
            {/* Core Stats left segment column */}
            <div className="lg:col-span-2 space-y-8">
              {/* Timeline Experience card block */}
              <div className="bg-white p-6 rounded-[2rem] border border-slate-200/80 shadow-sm space-y-6">
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-slate-400" /> Professional Experience
                </h3>
                <div className="space-y-6 border-l border-slate-100 pl-4 ml-2">
                  {EXPERIENCE.map((exp, i) => (
                    <div key={i} className="relative space-y-1">
                      <div className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 bg-blue-600 rounded-full ring-4 ring-blue-50"></div>
                      <h4 className="font-extrabold text-slate-900 text-base">{exp.role}</h4>
                      <p className="text-xs font-bold text-blue-600">{exp.company} • <span className="text-slate-400 font-medium">{exp.duration}</span></p>
                      <p className="text-sm font-medium text-slate-500 pt-1 leading-relaxed">{exp.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Skills Index */}
              <div className="bg-white p-6 rounded-[2rem] border border-slate-200/80 shadow-sm">
                <h3 className="text-lg font-extrabold text-slate-900 mb-4 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-slate-400" /> Technical Competencies
                </h3>
                <div className="flex flex-wrap gap-2">
                  {['React.js', 'NestJS', 'TypeScript', 'Java', 'Spring Boot', 'PostgreSQL', 'Tailwind CSS v4', 'Docker'].map(skill => (
                    <span key={skill} className="px-3.5 py-1.5 bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-sm font-bold shadow-sm">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick Metrics sidebar right */}
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-[2rem] border border-slate-200/80 shadow-sm space-y-4">
                <h3 className="text-sm font-extrabold text-slate-400 uppercase tracking-wider">Analytics Overview</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <p className="text-2xl font-black text-slate-900">{CURRENT_USER.metrics.views}</p>
                    <p className="text-xs font-bold text-slate-400 mt-0.5">Profile Views</p>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <p className="text-2xl font-black text-blue-600">{CURRENT_USER.metrics.matches}</p>
                    <p className="text-xs font-bold text-slate-400 mt-0.5">ATS Pipeline Match</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: NETWORK & FOLLOWING PIPELINE */}
        {activeTab === 'network' && (
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200/80 shadow-sm space-y-6 animate-in fade-in duration-300">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Your Professional Ecosystem</h2>
              <p className="text-slate-500 text-sm font-medium mt-0.5">Follow and build bridges with industry peers and verified recruiters.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {connections.map((person) => (
                <div key={person.id} className="p-4 rounded-2xl border border-slate-200/70 hover:border-slate-300 bg-white transition-all flex items-center justify-between gap-4 group">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${person.grad} flex items-center justify-center text-white font-bold text-lg shadow-sm shrink-0`}>
                      {person.avatarInit}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-extrabold text-slate-900 text-sm group-hover:text-blue-600 transition-colors truncate">{person.name}</h4>
                      <p className="text-xs font-medium text-slate-500 truncate">{person.role}</p>
                      <p className="text-[11px] font-bold text-slate-400 truncate mt-0.5">{person.company}</p>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => toggleFollow(person.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm shrink-0 flex items-center gap-1 ${
                      person.isFollowing 
                        ? 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200' 
                        : 'bg-slate-950 text-white hover:bg-slate-800'
                    }`}
                  >
                    {person.isFollowing ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Plus className="w-3.5 h-3.5" />}
                    {person.isFollowing ? 'Following' : 'Follow'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: PREMIUM ENGINE HUB */}
        {activeTab === 'premium' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in duration-300">
            {/* Value Props left */}
            <div className="lg:col-span-2 space-y-6 bg-white p-8 rounded-[2.5rem] border border-slate-200/80 shadow-sm">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Unlock Elite Market Velocity</h2>
                <p className="text-slate-500 text-sm font-medium mt-0.5">Gain priority pipelines to international hiring teams and automated profile optimization blocks.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {[
                  { title: 'Unlimited AI Cover Letters', desc: 'Instantly generate highly tailored letters for every single position with zero usage limits.' },
                  { title: 'Priority ATS Sourcing', desc: 'Your applications bypass standard processing stacks, placing your file directly in top-tier views.' },
                  { title: 'Global Visa Tracking', desc: 'Access granular regional legal immigration updates and median visa salary band maps.' },
                  { title: 'Direct Sourcing AMAs', desc: 'Gain exclusive entry tickets into live recruiter panel audio spaces every single week.' }
                ].map((item, idx) => (
                  <div key={idx} className="p-5 rounded-2xl border border-slate-100 bg-slate-50/50 flex gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{item.title}</h4>
                      <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Plan Card right */}
            <div className="bg-gradient-to-b from-slate-900 to-indigo-950 text-white p-8 rounded-[2.5rem] shadow-xl relative overflow-hidden flex flex-col justify-between border border-slate-800">
              <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/10 blur-3xl rounded-full -mr-10 -mt-10 pointer-events-none"></div>
              
              <div className="space-y-6">
                <div>
                  <span className="bg-white/10 text-blue-300 border border-white/10 text-[10px] font-extrabold px-2.5 py-1 rounded-md uppercase tracking-wider">PREMIUM PASSPORT</span>
                  <h3 className="text-2xl font-black tracking-tight mt-3">All-Access Hub</h3>
                </div>
                
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-black tracking-tight">$29</span>
                  <span className="text-xs text-slate-400 font-bold">/ month</span>
                </div>
                
                <div className="space-y-3 pt-2 text-sm font-semibold text-slate-300">
                  <p className="flex items-center gap-2"><Check className="w-4 h-4 text-blue-400" strokeWidth={3} /> Cancel securely at any time</p>
                  <p className="flex items-center gap-2"><Check className="w-4 h-4 text-blue-400" strokeWidth={3} /> Direct ATS integration</p>
                  <p className="flex items-center gap-2"><Check className="w-4 h-4 text-blue-400" strokeWidth={3} /> Verified candidate badge</p>
                </div>
              </div>

              <button className="mt-8 w-full py-3.5 bg-white text-slate-900 font-extrabold text-sm rounded-xl hover:bg-slate-50 transition-all flex items-center justify-center gap-1 shadow-md">
                Initialize Secure Checkout <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}