import React, { useState, useEffect } from 'react';
import { 
  BarChart3, PieChart, Activity, Download, Calendar, 
  Filter, FileText, FileSpreadsheet, Server, Zap, 
  TrendingUp, Users, DollarSign, Clock, CheckCircle2, 
  AlertCircle, ChevronDown, X, Play, Loader2, ArrowUpRight
} from 'lucide-react';

// Replace with your actual import paths
import { AdminService, type GenerateReportInput, type ReportType, type ReportFormat } from '../../../api/admin.service';
import { notify } from '../../../utils/ui';

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function SystemReports() {
  // --- Data States ---
  const [reports, setReports] = useState<any[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // --- Filter States ---
  const [filterType, setFilterType] = useState<string>('All');
  
  // --- Modal & Form States ---
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  
  const [newReportType, setNewReportType] = useState<ReportType>('Financial');
  const [newReportFormat, setNewReportFormat] = useState<ReportFormat>('CSV');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // ============================================================================
  // DATA FETCHING
  // ============================================================================

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const typeQuery = filterType === 'All' ? undefined : filterType;
      const data = await AdminService.Reports.getDashboard(typeQuery);
      
      setReports(data.reports || []);
      setMetrics(data.metrics || null);
      setChartData(data.chartData || []);
    } catch (err) {
      notify({ type: 'error', title: 'Error', message: 'Failed to load report dashboard.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [filterType]);

  // ============================================================================
  // ACTION HANDLERS
  // ============================================================================

  const handleGenerate = async () => {
    setIsSimulating(true);
    try {
      const payload: GenerateReportInput = {
        type: newReportType,
        format: newReportFormat,
      };
      if (startDate) payload.startDate = startDate;
      if (endDate) payload.endDate = endDate;

      await AdminService.Reports.generate(payload);
      notify({ type: 'success', title: 'Report Queued', message: 'Report is generating and will appear in the ledger.' });
      
      setIsGenerating(false);
      fetchDashboard(); // Refresh the list to show the new report
    } catch (err: any) {
      notify({ type: 'error', title: 'Generation Failed', message: err.response?.data?.error || 'Could not trigger report.' });
    } finally {
      setIsSimulating(false);
    }
  };

  const handleDownload = async (id: string, name: string, format: string) => {
    try {
      const filename = `${name.replace(/\s+/g, '_').toLowerCase()}.${format.toLowerCase()}`;
      await AdminService.Reports.download(id, filename);
      notify({ type: 'success', title: 'Download Started', message: 'Your file is downloading.' });
    } catch (err) {
      notify({ type: 'error', title: 'Download Failed', message: 'Could not fetch report file.' });
    }
  };

  // ============================================================================
  // RENDER HELPERS
  // ============================================================================

  const renderTypeBadge = (type: string) => {
    const styles: Record<string, string> = {
      'Financial': 'bg-emerald-50 text-emerald-700 border-emerald-200',
      'UserActivity': 'bg-blue-50 text-blue-700 border-blue-200',
      'SystemHealth': 'theme-input text-slate-700 border-slate-300',
      'AIUsage': 'bg-purple-50 text-purple-700 border-purple-200'
    };
    return (
      <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md border ${styles[type] || styles['SystemHealth']}`}>
        {type}
      </span>
    );
  };

  const renderFormatIcon = (format: string) => {
    if (format === 'PDF') return <FileText className="w-5 h-5 text-red-500" />;
    if (format === 'CSV') return <FileText className="w-5 h-5 text-slate-500" />;
    return <FileSpreadsheet className="w-5 h-5 text-emerald-600" />;
  };

  const metricCards = [
    { key: 'grossRevenue', icon: DollarSign, color: 'text-emerald-600 bg-emerald-50' },
    { key: 'activeUsers', icon: Users, color: 'text-blue-600 bg-blue-50' },
    { key: 'aiTokensUsed', icon: Zap, color: 'text-purple-600 bg-purple-50' },
    { key: 'systemUptime', icon: Server, color: 'text-slate-600 theme-input' },
  ];

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col theme-panel font-sans">
      
      {/* --- HEADER & TOP METRICS --- */}
      <div className="shrink-0 p-6 lg:px-8 border-b theme-border theme-surface z-10 shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-blue-600" /> Analytics & Reports
            </h1>
            <p className="text-sm font-bold text-slate-400 mt-1">Platform telemetry, financial ledgers, and export generation.</p>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={() => setIsGenerating(true)}
              className="px-5 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-md hover:bg-blue-700 transition-all flex items-center gap-2 active:scale-95"
            >
              <Play className="w-4 h-4 fill-current" /> Run Custom Report
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {metricCards.map((card, i) => {
            const m = metrics ? metrics[card.key] : null;
            return (
              <div key={i} className="p-4 rounded-2xl border theme-border theme-panel/50 flex flex-col justify-between hover:shadow-sm transition-all group cursor-default">
                <div className="flex justify-between items-start mb-2">
                  <div className={`p-2 rounded-lg ${card.color}`}><card.icon className="w-4 h-4" /></div>
                  {!loading && m && (
                    <span className={`text-[10px] font-bold px-2 py-0.5 flex items-center gap-1 rounded-md ${m.up ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                      {m.up && <ArrowUpRight className="w-3 h-3" />} {m.trend}
                    </span>
                  )}
                </div>
                <div>
                  {loading ? (
                    <div className="h-8 w-24 bg-slate-200 animate-pulse rounded mb-1"></div>
                  ) : (
                    <p className="text-2xl font-black text-slate-900 tracking-tight">{m?.value || '--'}</p>
                  )}
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">{m?.label || 'Metric'}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-6 lg:p-8 space-y-6">
        
        {/* --- VISUAL CHARTS AREA (CSS ONLY) --- */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Revenue Chart */}
          <div className="theme-surface border theme-border p-6 rounded-3xl shadow-sm flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">Revenue Velocity</h3>
                <p className="text-xs font-medium text-slate-500 mt-0.5">Platform fees & subscriptions</p>
              </div>
              <button className="text-slate-400 hover:text-blue-600"><TrendingUp className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 flex items-end gap-2 sm:gap-4 h-48 mt-auto pt-4 border-b theme-border pb-2">
              {chartData.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col justify-end items-center gap-2 group">
                  <div className="w-full bg-emerald-100 rounded-t-lg relative group-hover:bg-emerald-200 transition-colors" style={{ height: `${d.revenue}%` }}>
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] font-bold py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                      Index: {d.revenue}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400">{d.label}</span>
                </div>
              ))}
              {loading && chartData.length === 0 && <div className="w-full text-center text-slate-400 font-bold text-sm">Loading Chart...</div>}
            </div>
          </div>

          {/* AI Usage Chart */}
          <div className="theme-surface border theme-border p-6 rounded-3xl shadow-sm flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">AI Token Consumption</h3>
                <p className="text-xs font-medium text-slate-500 mt-0.5">Gemini API requests volume</p>
              </div>
              <button className="text-slate-400 hover:text-purple-600"><Activity className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 flex items-end gap-2 sm:gap-4 h-48 mt-auto pt-4 border-b theme-border pb-2">
              {chartData.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col justify-end items-center gap-2 group">
                  <div className="w-full bg-purple-100 rounded-t-lg relative group-hover:bg-purple-200 transition-colors" style={{ height: `${d.usage}%` }}>
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] font-bold py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                      Index: {d.usage}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400">{d.label}</span>
                </div>
              ))}
               {loading && chartData.length === 0 && <div className="w-full text-center text-slate-400 font-bold text-sm">Loading Chart...</div>}
            </div>
          </div>
        </div>

        {/* --- REPORTS LEDGER TABLE --- */}
        <div className="theme-surface border theme-border rounded-3xl shadow-sm overflow-hidden flex flex-col relative">
          {loading && (
            <div className="absolute inset-0 bg-white/50 backdrop-blur-[1px] z-20 flex items-center justify-center rounded-3xl">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
          )}

          <div className="p-5 border-b theme-border flex justify-between items-center theme-panel/50">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-slate-500" /> Generated Reports Archive
            </h3>
            <div className="relative flex items-center theme-surface border theme-border rounded-lg px-3 py-1.5 shrink-0 shadow-sm">
              <Filter className="w-3.5 h-3.5 text-slate-400 mr-2" />
              <select 
                value={filterType} onChange={(e) => setFilterType(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-700 outline-none cursor-pointer appearance-none pr-4"
              >
                <option value="All">All Categories</option>
                <option value="Financial">Financial</option>
                <option value="UserActivity">User Activity</option>
                <option value="SystemHealth">System Health</option>
                <option value="AIUsage">AI Usage</option>
              </select>
              <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 pointer-events-none" />
            </div>
          </div>

          <div className="overflow-x-auto min-w-[800px]">
            <table className="w-full text-left">
              <thead className="theme-panel border-b theme-border">
                <tr>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Report Name</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Category</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Generated By / Date</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.map((report) => (
                  <tr key={report.id} className="hover:theme-panel/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="shrink-0 p-2 theme-panel rounded-lg border theme-border">
                          {renderFormatIcon(report.format)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{report.name}</p>
                          <p className="text-xs font-medium text-slate-500 mt-0.5 font-mono">{report.id.substring(0, 8)}... • {report.size}</p>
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
                        <button onClick={() => handleDownload(report.id, report.name, report.format)} className="px-4 py-2 theme-surface border theme-border text-slate-700 text-xs font-bold rounded-lg shadow-sm hover:theme-panel hover:text-blue-600 transition-all flex items-center gap-1.5 ml-auto">
                          <Download className="w-3.5 h-3.5" /> Download
                        </button>
                      ) : (
                        <button className="px-4 py-2 theme-panel border border-transparent text-slate-400 text-xs font-bold rounded-lg cursor-not-allowed flex items-center gap-1.5 ml-auto">
                          Unavailable
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {!loading && reports.length === 0 && (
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
          <div className="fixed top-0 right-0 h-full w-full max-w-md theme-surface shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            
            <div className="p-6 border-b theme-border theme-panel flex justify-between items-start shrink-0 relative overflow-hidden">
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
                className="p-2 text-slate-400 hover:text-slate-900 hover:bg-[var(--color-surface-alt)] rounded-full transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
              
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-wider mb-2">Report Category</label>
                <select 
                  value={newReportType} 
                  onChange={(e) => setNewReportType(e.target.value as ReportType)}
                  className="w-full p-3 theme-panel border theme-border rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-blue-500 focus:theme-surface cursor-pointer transition-colors"
                >
                  <option value="Financial">Financial & Revenue</option>
                  <option value="UserActivity">User Acquisition & Activity</option>
                  <option value="SystemHealth">System Performance & Health</option>
                  <option value="AIUsage">AI Engine Consumption</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-wider mb-2">Date Range</label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 mb-1 block">Start Date</label>
                    <input 
                      type="date" 
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full p-2.5 theme-panel border theme-border rounded-lg text-xs font-bold text-slate-700 outline-none focus:border-blue-500" 
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 mb-1 block">End Date</label>
                    <input 
                      type="date" 
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full p-2.5 theme-panel border theme-border rounded-lg text-xs font-bold text-slate-700 outline-none focus:border-blue-500" 
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-wider mb-2">Export Format</label>
                <div className="grid grid-cols-3 gap-3">
                  <button 
                    onClick={() => setNewReportFormat('CSV')}
                    className={`p-3 border-2 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all ${newReportFormat === 'CSV' ? 'border-blue-600 bg-blue-50 text-blue-700' : 'theme-border hover:border-slate-300 theme-surface text-slate-600'}`}
                  >
                    <FileSpreadsheet className="w-5 h-5" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">CSV</span>
                  </button>
                  <button 
                    onClick={() => setNewReportFormat('PDF')}
                    className={`p-3 border-2 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all ${newReportFormat === 'PDF' ? 'border-blue-600 bg-blue-50 text-blue-700' : 'theme-border hover:border-slate-300 theme-surface text-slate-600'}`}
                  >
                    <FileText className="w-5 h-5" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">PDF</span>
                  </button>
                  <button 
                    onClick={() => setNewReportFormat('XLSX')}
                    className={`p-3 border-2 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all ${newReportFormat === 'XLSX' ? 'border-blue-600 bg-blue-50 text-blue-700' : 'theme-border hover:border-slate-300 theme-surface text-slate-600'}`}
                  >
                    <FileSpreadsheet className="w-5 h-5" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Excel</span>
                  </button>
                </div>
              </div>

              <div className="theme-panel border theme-border p-4 rounded-xl">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" className="mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-500" defaultChecked />
                  <div>
                    <span className="text-sm font-bold text-slate-900 block">Email me when ready</span>
                    <span className="text-xs font-medium text-slate-500 block mt-0.5">Large reports process in the background.</span>
                  </div>
                </label>
              </div>

            </div>

            <div className="p-6 border-t theme-border theme-surface shrink-0 flex gap-3">
              <button 
                onClick={() => setIsGenerating(false)} 
                disabled={isSimulating}
                className="px-6 py-3 theme-surface border theme-border hover:theme-panel text-slate-700 text-sm font-bold rounded-xl transition-all shadow-sm disabled:opacity-50"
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