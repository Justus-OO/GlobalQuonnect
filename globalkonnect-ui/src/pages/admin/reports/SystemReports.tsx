import React, { useState, useMemo } from 'react';
import { 
  BarChart3, PieChart, Activity, Download, Calendar, 
  Filter, FileText, FileSpreadsheet, Server, Zap, 
  TrendingUp, Users, DollarSign, Clock, CheckCircle2, 
  AlertCircle, ChevronDown, X, Play, Loader2
} from 'lucide-react';

// ============================================================================
// 1. TYPES & MOCK DATA
// ============================================================================

interface ReportRecord {
  id: string;
  name: string;
  type: 'Financial' | 'User Activity' | 'System Health' | 'AI Usage';
  format: 'PDF' | 'CSV' | 'XLSX';
  generatedBy: string;
  date: string;
  status: 'Ready' | 'Processing' | 'Failed';
  size: string;
}

const MOCK_REPORTS: ReportRecord[] = [
  { id: 'RPT-901', name: 'Q2 2026 Revenue Reconciliation', type: 'Financial', format: 'XLSX', generatedBy: 'System (Auto)', date: 'Today, 08:00 AM', status: 'Ready', size: '2.4 MB' },
  { id: 'RPT-902', name: 'Weekly Candidate Signups', type: 'User Activity', format: 'CSV', generatedBy: 'Justus Onyiego', date: 'Yesterday, 04:30 PM', status: 'Ready', size: '845 KB' },
  { id: 'RPT-903', name: 'Gemini Token Consumption (June)', type: 'AI Usage', format: 'PDF', generatedBy: 'David Kim', date: 'Jun 15, 2026', status: 'Ready', size: '1.1 MB' },
  { id: 'RPT-904', name: 'Database Latency & Deadlocks', type: 'System Health', format: 'CSV', generatedBy: 'Sarah Jenkins', date: 'Jun 14, 2026', status: 'Failed', size: '--' },
  { id: 'RPT-905', name: 'Active Job Requisitions Map', type: 'User Activity', format: 'PDF', generatedBy: 'System (Auto)', date: 'Jun 12, 2026', status: 'Ready', size: '4.2 MB' },
];

const MOCK_CHART_DATA = [
  { label: 'Mon', revenue: 45, usage: 30 },
  { label: 'Tue', revenue: 65, usage: 45 },
  { label: 'Wed', revenue: 85, usage: 55 },
  { label: 'Thu', revenue: 40, usage: 80 },
  { label: 'Fri', revenue: 95, usage: 60 },
  { label: 'Sat', revenue: 55, usage: 40 },
  { label: 'Sun', revenue: 75, usage: 50 },
];

// ============================================================================
// 2. MAIN COMPONENT
// ============================================================================

export default function SystemReports() {
  const [reports] = useState<ReportRecord[]>(MOCK_REPORTS);
  const [filterType, setFilterType] = useState<string>('All');
  const [timeRange, setTimeRange] = useState<string>('Last 7 Days');
  
  // Modal States
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);

  // --- Derived State ---
  const filteredReports = useMemo(() => {
    if (filterType === 'All') return reports;
    return reports.filter(r => r.type === filterType);
  }, [reports, filterType]);

  const handleGenerate = () => {
    setIsSimulating(true);
    setTimeout(() => {
      setIsSimulating(false);
      setIsGenerating(false);
      // In a real app, this would append a "Processing" report to the list
    }, 2000);
  };

  // ============================================================================
  // RENDER HELPERS
  // ============================================================================

  const renderTypeBadge = (type: ReportRecord['type']) => {
    const styles = {
      'Financial': 'bg-emerald-50 text-emerald-700 border-emerald-200',
      'User Activity': 'bg-blue-50 text-blue-700 border-blue-200',
      'System Health': 'bg-slate-100 text-slate-700 border-slate-300',
      'AI Usage': 'bg-purple-50 text-purple-700 border-purple-200'
    };
    return (
      <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md border ${styles[type]}`}>
        {type}
      </span>
    );
  };

  const renderFormatIcon = (format: ReportRecord['format']) => {
    if (format === 'PDF') return <FileText className="w-5 h-5 text-red-500" />;
    if (format === 'CSV') return <FileText className="w-5 h-5 text-slate-500" />;
    return <FileSpreadsheet className="w-5 h-5 text-emerald-600" />;
  };

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-slate-50 font-sans">
      
      {/* --- HEADER & TOP METRICS --- */}
      <div className="shrink-0 p-6 lg:px-8 border-b border-slate-200 bg-white z-10 shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-blue-600" /> Analytics & Reports
            </h1>
            <p className="text-sm font-bold text-slate-400 mt-1">Platform telemetry, financial ledgers, and export generation.</p>
          </div>
          <div className="flex gap-3">
            <div className="relative flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 shrink-0">
              <Calendar className="w-4 h-4 text-slate-400 mr-2" />
              <select 
                value={timeRange} onChange={(e) => setTimeRange(e.target.value)}
                className="bg-transparent text-sm font-bold text-slate-700 outline-none cursor-pointer appearance-none pr-4"
              >
                <option>Today</option>
                <option>Last 7 Days</option>
                <option>This Month</option>
                <option>Q2 2026</option>
                <option>Year to Date</option>
              </select>
              <ChevronDown className="w-3 h-3 text-slate-400 absolute right-3 pointer-events-none" />
            </div>
            <button 
              onClick={() => setIsGenerating(true)}
              className="px-5 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-md hover:bg-blue-700 transition-all flex items-center gap-2 active:scale-95"
            >
              <Play className="w-4 h-4 fill-current" /> Run Custom Report
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Gross Revenue', val: '$14,250.00', trend: '+12%', up: true, icon: DollarSign, color: 'text-emerald-600 bg-emerald-50' },
            { label: 'Active Users', val: '8,402', trend: '+5.2%', up: true, icon: Users, color: 'text-blue-600 bg-blue-50' },
            { label: 'AI Tokens Used', val: '1.2M', trend: '-2.1%', up: false, icon: Zap, color: 'text-purple-600 bg-purple-50' },
            { label: 'System Uptime', val: '99.99%', trend: 'Stable', up: true, icon: Server, color: 'text-slate-600 bg-slate-100' },
          ].map((m, i) => (
            <div key={i} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between hover:shadow-sm transition-all group cursor-default">
              <div className="flex justify-between items-start mb-2">
                <div className={`p-2 rounded-lg ${m.color}`}><m.icon className="w-4 h-4" /></div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${m.up ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                  {m.trend}
                </span>
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900 tracking-tight">{m.val}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">{m.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-6 lg:p-8 space-y-6">
        
        {/* --- VISUAL CHARTS AREA (CSS ONLY) --- */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Revenue Chart */}
          <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">Revenue Velocity</h3>
                <p className="text-xs font-medium text-slate-500 mt-0.5">Platform fees & subscriptions</p>
              </div>
              <button className="text-slate-400 hover:text-blue-600"><TrendingUp className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 flex items-end gap-2 sm:gap-4 h-48 mt-auto pt-4 border-b border-slate-100 pb-2">
              {MOCK_CHART_DATA.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col justify-end items-center gap-2 group">
                  <div className="w-full bg-emerald-100 rounded-t-lg relative group-hover:bg-emerald-200 transition-colors" style={{ height: `${d.revenue}%` }}>
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] font-bold py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                      ${d.revenue * 100}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400">{d.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* AI Usage Chart */}
          <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">AI Token Consumption</h3>
                <p className="text-xs font-medium text-slate-500 mt-0.5">Gemini API requests volume</p>
              </div>
              <button className="text-slate-400 hover:text-purple-600"><Activity className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 flex items-end gap-2 sm:gap-4 h-48 mt-auto pt-4 border-b border-slate-100 pb-2">
              {MOCK_CHART_DATA.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col justify-end items-center gap-2 group">
                  <div className="w-full bg-purple-100 rounded-t-lg relative group-hover:bg-purple-200 transition-colors" style={{ height: `${d.usage}%` }}>
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] font-bold py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                      {d.usage}k
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400">{d.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* --- REPORTS LEDGER TABLE --- */}
        <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden flex flex-col">
          
          <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-slate-500" /> Generated Reports Archive
            </h3>
            <div className="relative flex items-center bg-white border border-slate-200 rounded-lg px-3 py-1.5 shrink-0 shadow-sm">
              <Filter className="w-3.5 h-3.5 text-slate-400 mr-2" />
              <select 
                value={filterType} onChange={(e) => setFilterType(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-700 outline-none cursor-pointer appearance-none pr-4"
              >
                <option value="All">All Categories</option>
                <option value="Financial">Financial</option>
                <option value="User Activity">User Activity</option>
                <option value="System Health">System Health</option>
                <option value="AI Usage">AI Usage</option>
              </select>
              <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 pointer-events-none" />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Report Name</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Category</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Generated By / Date</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredReports.map((report) => (
                  <tr key={report.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="shrink-0 p-2 bg-slate-50 rounded-lg border border-slate-100">
                          {renderFormatIcon(report.format)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{report.name}</p>
                          <p className="text-xs font-medium text-slate-500 mt-0.5">{report.id} • {report.size}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {renderTypeBadge(report.type)}
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-xs font-bold text-slate-700">{report.generatedBy}</p>
                      <p className="text-[10px] font-semibold text-slate-400 mt-0.5 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {report.date}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5">
                        {report.status === 'Ready' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                        {report.status === 'Processing' && <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />}
                        {report.status === 'Failed' && <AlertCircle className="w-4 h-4 text-red-500" />}
                        <span className={`text-xs font-bold ${
                          report.status === 'Ready' ? 'text-emerald-700' :
                          report.status === 'Processing' ? 'text-blue-700' : 'text-red-700'
                        }`}>
                          {report.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {report.status === 'Ready' ? (
                        <button className="px-4 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-lg shadow-sm hover:bg-slate-50 hover:text-blue-600 transition-all flex items-center gap-1.5 ml-auto">
                          <Download className="w-3.5 h-3.5" /> Download
                        </button>
                      ) : (
                        <button className="px-4 py-2 bg-slate-50 border border-transparent text-slate-400 text-xs font-bold rounded-lg cursor-not-allowed flex items-center gap-1.5 ml-auto">
                          Unavailable
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredReports.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400 text-sm font-bold">
                      No reports found for this category.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ============================================================================
          3. GENERATE REPORT SLIDE-OUT MODAL
          ============================================================================ */}
      
      {isGenerating && (
        <>
          <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 transition-opacity" onClick={() => !isSimulating && setIsGenerating(false)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            
            <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-start shrink-0 relative overflow-hidden">
              <div className="relative z-10 flex gap-4 items-center">
                <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md">
                  <PieChart className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900 leading-tight">Run Custom Report</h2>
                  <p className="text-xs font-bold text-slate-500 mt-1">Compile and export system data.</p>
                </div>
              </div>
              <button 
                onClick={() => !isSimulating && setIsGenerating(false)}
                className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-200 rounded-full transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
              
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-wider mb-2">Report Category</label>
                <select className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-blue-500 focus:bg-white cursor-pointer transition-colors">
                  <option>Financial & Revenue</option>
                  <option>User Acquisition & Activity</option>
                  <option>System Performance & Health</option>
                  <option>AI Engine Consumption</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-wider mb-2">Date Range</label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 mb-1 block">Start Date</label>
                    <input type="date" className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 outline-none focus:border-blue-500" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 mb-1 block">End Date</label>
                    <input type="date" className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 outline-none focus:border-blue-500" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-wider mb-2">Export Format</label>
                <div className="grid grid-cols-3 gap-3">
                  <button className="p-3 border-2 border-blue-600 bg-blue-50 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all text-blue-700">
                    <FileSpreadsheet className="w-5 h-5" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">CSV</span>
                  </button>
                  <button className="p-3 border-2 border-slate-200 hover:border-slate-300 bg-white rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all text-slate-600">
                    <FileText className="w-5 h-5" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">PDF</span>
                  </button>
                  <button className="p-3 border-2 border-slate-200 hover:border-slate-300 bg-white rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all text-slate-600">
                    <FileSpreadsheet className="w-5 h-5" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Excel</span>
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" className="mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-500" defaultChecked />
                  <div>
                    <span className="text-sm font-bold text-slate-900 block">Email me when ready</span>
                    <span className="text-xs font-medium text-slate-500 block mt-0.5">Large reports process in the background.</span>
                  </div>
                </label>
              </div>

            </div>

            <div className="p-6 border-t border-slate-100 bg-white shrink-0 flex gap-3">
              <button 
                onClick={() => setIsGenerating(false)} 
                disabled={isSimulating}
                className="px-6 py-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-bold rounded-xl transition-all shadow-sm disabled:opacity-50"
              >
                Cancel
              </button>
              <button 
                onClick={handleGenerate}
                disabled={isSimulating}
                className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-80 active:scale-95"
              >
                {isSimulating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
                {isSimulating ? 'Compiling Data...' : 'Run Query'}
              </button>
            </div>
          </div>
        </>
      )}

    </div>
  );
}