import React, { useState } from 'react';
import { 
  LineChart as LineIcon, 
  TrendingUp, 
  Clock, 
  Sparkles, 
  Globe, 
  ArrowUpRight, 
  ArrowDownRight, 
  Briefcase, 
  Calendar,
  CheckCircle2,
  Info,
  Layers,
  ChevronRight,
  Zap
} from 'lucide-react';

// ============================================================================
// 1. EXTENSIVE MOCK ANALYTICS DATA Engine
// ============================================================================

const FUNNEL_METRICS = [
  { stage: 'Outbound Applications', count: 142, percentage: 100, color: 'bg-blue-600' },
  { stage: 'Recruiter Screen', count: 48, percentage: 33.8, color: 'bg-indigo-600' },
  { stage: 'Technical Assessment', count: 18, percentage: 12.6, color: 'bg-purple-600' },
  { stage: 'Final Loop', count: 5, percentage: 3.5, color: 'bg-pink-600' },
  { stage: 'Offers Extended', count: 2, percentage: 1.4, color: 'bg-emerald-600' },
];

const GEOGRAPHIC_DEMAND = [
  { country: 'United Kingdom', rolesActive: 1240, avgSalary: '£92,000', visaRate: '94%', trend: '+12%' },
  { country: 'Germany', rolesActive: 890, avgSalary: '€78,000', visaRate: '88%', trend: '+8%' },
  { country: 'Canada', rolesActive: 750, avgSalary: '$135,000 CAD', visaRate: '85%', trend: '+15%' },
  { country: 'Netherlands', rolesActive: 420, avgSalary: '€82,000', visaRate: '91%', trend: '-2%' },
  { country: 'Ireland', rolesActive: 310, avgSalary: '€88,000', visaRate: '82%', trend: '+4%' },
];

const WEEKLY_VELOCITY = [
  { day: 'Mon', appsSent: 4, profileViews: 18, responseReceived: 1 },
  { day: 'Tue', appsSent: 7, profileViews: 24, responseReceived: 2 },
  { day: 'Wed', appsSent: 5, profileViews: 32, responseReceived: 0 },
  { day: 'Thu', appsSent: 8, profileViews: 29, responseReceived: 3 },
  { day: 'Fri', appsSent: 3, profileViews: 15, responseReceived: 1 },
  { day: 'Sat', appsSent: 0, profileViews: 8, responseReceived: 0 },
  { day: 'Sun', appsSent: 1, profileViews: 12, responseReceived: 0 },
];

const SKILL_DEMAND_INDEX = [
  { name: 'NestJS / Node.js', index: 98, status: 'Critical Demand', color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  { name: 'React.js / Next.js', index: 94, status: 'High Demand', color: 'text-blue-600 bg-blue-50 border-blue-200' },
  { name: 'PostgreSQL / TypeORM', index: 87, status: 'High Demand', color: 'text-blue-600 bg-blue-50 border-blue-200' },
  { name: 'Docker / Kubernetes', index: 82, status: 'Moderate Demand', color: 'text-amber-600 bg-amber-50 border-amber-200' },
  { name: 'Tailwind CSS v4', index: 76, status: 'Rising', color: 'text-purple-600 bg-purple-50 border-purple-200' },
];

// ============================================================================
// 2. MAIN COMPONENT
// ============================================================================

export default function EnterpriseAnalytics() {
  const [timeframe, setTimeframe] = useState('30_days');
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12 font-sans bg-[#f8fafc]">
      
      {/* --- 1. PREMIUM HEADER --- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <LineIcon className="w-8 h-8 text-blue-600 stroke-[2.5]" /> Talent Intelligence Insights
          </h1>
          <p className="text-slate-500 font-medium mt-1">
            Data-driven overview of your global application funnel and market velocity.
          </p>
        </div>
        
        {/* Timeframe Dropdown selector */}
        <div className="bg-white p-1.5 border border-slate-200 rounded-xl shadow-sm inline-flex shrink-0">
          {[
            { label: '7 Days', value: '7_days' },
            { label: '30 Days', value: '30_days' },
            { label: '6 Months', value: '6_months' }
          ].map((item) => (
            <button
              key={item.value}
              onClick={() => setTimeframe(item.value)}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                timeframe === item.value 
                  ? 'bg-slate-900 text-white shadow-sm' 
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* --- 2. EXECUTIVE CORE METRICS --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl group-hover:scale-105 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
            <span className="flex items-center text-xs font-bold text-green-600 bg-green-50 border border-green-100 px-2 py-0.5 rounded-md">
              <ArrowUpRight className="w-3 h-3 mr-0.5" /> +4.2%
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight">33.8%</h3>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">Screen Conversion Rate</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl group-hover:scale-105 transition-transform">
              <Clock className="w-5 h-5" />
            </div>
            <span className="flex items-center text-xs font-bold text-green-600 bg-green-50 border border-green-100 px-2 py-0.5 rounded-md">
              <ArrowUpRight className="w-3 h-3 mr-0.5" /> -1.2d
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight">4.5 Days</h3>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">Avg Recruiter Response</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="flex items-center text-xs font-bold text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md">
              Top 2%
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight">NestJS</h3>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">Highest Yield Stack Item</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl group-hover:scale-105 transition-transform">
              <Globe className="w-5 h-5" />
            </div>
            <span className="flex items-center text-xs font-bold text-red-600 bg-red-50 border border-red-100 px-2 py-0.5 rounded-md">
              <ArrowDownRight className="w-3 h-3 mr-0.5" /> -0.4%
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight">1.4%</h3>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">Gross Offer Conversion</p>
          </div>
        </div>

      </div>

      {/* --- 3. DUAL GRID: CONVERSION FUNNEL + VELOCITY CHART --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT: Premium Drop-off Conversion Funnel (Spans 2/3) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="mb-6">
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-500" /> Pipeline Drop-off Funnel Analysis
            </h2>
            <p className="text-sm font-medium text-slate-500 mt-0.5">Identifies systemic bottlenecks inside your lifecycle paths.</p>
          </div>

          <div className="space-y-4 py-2">
            {FUNNEL_METRICS.map((metric, idx) => (
              <div key={metric.stage} className="relative flex items-center group">
                
                {/* Horizontal Funnel Bar Track */}
                <div className="w-full bg-slate-50 border border-slate-100 h-14 rounded-2xl flex items-center px-5 relative overflow-hidden">
                  
                  {/* Filled Fractional Bar */}
                  <div 
                    className={`absolute left-0 top-0 bottom-0 ${metric.color} opacity-10 transition-all duration-1000 ease-out`} 
                    style={{ width: `${metric.percentage}%` }}
                  ></div>
                  
                  {/* Border Accenting Left edge */}
                  <div 
                    className={`absolute left-0 top-3 bottom-3 w-1 ${metric.color.replace('bg-', 'bg-')} rounded-r-md`}
                  ></div>

                  {/* Text Details Inside Row */}
                  <div className="relative z-10 flex justify-between w-full items-center">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold bg-white shadow-sm border border-slate-200 rounded-md w-6 h-6 flex items-center justify-center text-slate-600">{idx + 1}</span>
                      <p className="text-sm font-bold text-slate-800">{metric.stage}</p>
                    </div>
                    <div className="flex items-center gap-6">
                      <span className="text-sm font-extrabold text-slate-900">{metric.count} files</span>
                      <span className="text-xs font-extrabold bg-white border border-slate-200 px-2.5 py-1 rounded-lg shadow-sm text-slate-700 min-w-[65px] text-center">
                        {metric.percentage}%
                      </span>
                    </div>
                  </div>

                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-4 pt-4 border-t border-slate-100 text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-blue-500" /> Critical drop-off observed moving into the **Technical Assessment** node (-21.2% variation).
          </div>
        </div>

        {/* RIGHT: Velocity Breakdown Stack Grid */}
        <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-500" /> Outbound Velocity
            </h2>
            <p className="text-sm font-medium text-slate-500 mt-0.5">Real-time daily frequency metrics.</p>
          </div>

          {/* Core Custom CSS Bar Visualizations */}
          <div className="h-56 flex items-end justify-between gap-2 px-2 mt-6">
            {WEEKLY_VELOCITY.map((data, i) => {
              const maxUnits = 40; 
              const barHeight = ((data.appsSent + data.profileViews + data.responseReceived) / maxUnits) * 100;
              
              return (
                <div 
                  key={i} 
                  className="flex flex-col items-center w-full group relative cursor-pointer"
                  onMouseEnter={() => setHoveredBar(i)}
                  onMouseLeave={() => setHoveredBar(null)}
                >
                  {/* Cumulative stacked bar engine */}
                  <div className="w-full bg-slate-50 rounded-xl flex flex-col justify-end h-44 overflow-hidden border border-slate-100 relative shadow-inner">
                    <div className="w-full bg-blue-600 transition-all duration-300 group-hover:bg-blue-500" style={{ height: `${(data.appsSent / maxUnits) * 100}%` }}></div>
                    <div className="w-full bg-indigo-400 opacity-40" style={{ height: `${(data.profileViews / maxUnits) * 100}%` }}></div>
                    <div className="w-full bg-emerald-500" style={{ height: `${(data.responseReceived / maxUnits) * 100}%` }}></div>
                  </div>
                  <span className="mt-3 text-xs font-bold text-slate-500">{data.day}</span>

                  {/* Absolute Floating Tooltip Node */}
                  {hoveredBar === i && (
                    <div className="absolute -top-16 bg-slate-900 text-white text-[11px] py-2.5 px-3 rounded-xl shadow-xl pointer-events-none z-30 whitespace-nowrap animate-in zoom-in-95 duration-150">
                      <p className="font-extrabold text-blue-400">{data.appsSent} Outbound Apps</p>
                      <p className="font-semibold text-slate-300">{data.profileViews} Profile Intercepts</p>
                      <p className="font-semibold text-emerald-400">{data.responseReceived} Gate Responses</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Graphical Key Legend */}
          <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 border-t border-slate-100 pt-4 mt-2">
            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-600"></div> Applications</span>
            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-indigo-300"></div> Views</span>
            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500"></div> Responses</span>
          </div>
        </div>

      </div>

      {/* --- 4. DUAL BOTTOM GRID: GEOGRAPHIC SPONSORSHIPS + TECH INDEX --- */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        
        {/* LEFT: Geographic Matrix (Spans 3/5) */}
        <div className="md:col-span-3 bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="p-6 border-b border-slate-100 bg-slate-50/40">
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Globe className="w-5 h-5 text-blue-500" /> Regional Immigration Demand Matrix
            </h2>
            <p className="text-sm font-medium text-slate-500 mt-0.5">Visa patterns verified across active job aggregates.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50/50">
                <tr>
                  <th className="px-6 py-3.5 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Territory</th>
                  <th className="px-6 py-3.5 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Active Roles</th>
                  <th className="px-6 py-3.5 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Median Band</th>
                  <th className="px-6 py-3.5 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Sponsorship Velocity</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {GEOGRAPHIC_DEMAND.map((item) => (
                  <tr key={item.country} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-900">{item.country}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-slate-600">{item.rolesActive} open</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-extrabold text-slate-900">{item.avgSalary}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="flex items-center gap-3">
                        <span className="font-extrabold text-slate-800">{item.visaRate}</span>
                        <span className={`text-xs font-bold flex items-center ${item.trend.startsWith('+') ? 'text-green-600' : 'text-red-600'}`}>
                          {item.trend}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* RIGHT: Tech Stack Deficit Index (Spans 2/5) */}
        <div className="md:col-span-2 bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Zap className="w-5 h-5 text-blue-500" /> Platform Deficit Index
            </h2>
            <p className="text-sm font-medium text-slate-500 mt-0.5">Scarcity values mapping your primary stack elements.</p>
          </div>

          <div className="space-y-4 my-4 flex-1 flex flex-col justify-center">
            {SKILL_DEMAND_INDEX.map((skill) => (
              <div key={skill.name} className="space-y-1.5">
                <div className="flex justify-between items-center text-sm">
                  <span className="font-bold text-slate-800">{skill.name}</span>
                  <span className={`text-[10px] font-extrabold px-2 py-0.5 border rounded-full uppercase tracking-wider ${skill.color}`}>
                    {skill.status}
                  </span>
                </div>
                {/* Visual Bar Indicator */}
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden relative">
                  <div className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full rounded-full" style={{ width: `${skill.index}%` }}></div>
                </div>
              </div>
            ))}
          </div>

          <button className="w-full py-3 bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold rounded-xl text-sm transition-all flex items-center justify-center gap-1">
            Optimize Profile Alignment <ChevronRight className="w-4 h-4" />
          </button>
        </div>

      </div>

    </div>
  );
}