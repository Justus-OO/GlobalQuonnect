import React, { useState, useMemo } from 'react';
import { 
  ShieldAlert, Flag, Bot, Search, Eye, Trash2, 
  CheckCircle2, AlertTriangle, Ban, X, FileText, 
  Building2, User, Clock, Filter, AlertOctagon, 
  ChevronDown, ExternalLink, RefreshCcw, Shield,
  ShieldX, Plus, ToggleLeft, ToggleRight, ListMinus,
  MessageSquare, MoreVertical, Terminal, Lock, Unlock,Briefcase,Activity
} from 'lucide-react';

// ============================================================================
// 1. TYPES & MOCK DATA
// ============================================================================

interface Report {
  id: string;
  targetId: string;
  targetType: 'Job' | 'User' | 'Message';
  title: string;
  company: string;
  reporter: string;
  reporterReputation: 'High Trust' | 'Neutral' | 'Low Trust';
  reason: 'Scam/Fraud' | 'Spam' | 'Discriminatory' | 'Offensive Content' | 'Other';
  status: 'Pending' | 'Investigating' | 'Resolved';
  date: string;
  riskScore: number;
}

interface AIScannerAlert {
  id: string;
  entityName: string;
  entityType: 'Account' | 'Job Posting';
  triggerReason: string;
  matchedSnippet: string;
  confidence: number;
  date: string;
  actionTaken: 'Auto-Paused' | 'Flagged for Review' | 'None';
}

interface ContentRule {
  id: string;
  keyword: string;
  matchType: 'Exact Word' | 'Fuzzy/Partial' | 'Regex Pattern';
  target: 'All Content' | 'Job Titles' | 'Messages' | 'Profiles';
  action: 'Auto-Ban User' | 'Block Content' | 'Flag for Review' | 'Mask (Asterisks)';
  status: 'Active' | 'Inactive';
  triggerCount: number;
}

interface AuditRecord {
  id: string;
  title: string;
  company: string;
  postedAt: string;
  trustScore: number;
  status: 'Active' | 'Paused' | 'Removed';
  applicantCount: number;
}

const MOCK_REPORTS: Report[] = [
  { id: 'REP-1042', targetId: 'JOB-992', targetType: 'Job', title: 'Data Entry Clerk (Remote)', company: 'QuickCash Inc.', reporter: 'Justus Onyiego', reporterReputation: 'High Trust', reason: 'Scam/Fraud', status: 'Pending', date: '20 mins ago', riskScore: 94 },
  { id: 'REP-1043', targetId: 'JOB-884', targetType: 'Job', title: 'Senior Developer (No Exp Needed)', company: 'TechNova', reporter: 'Sarah Jenkins', reporterReputation: 'Neutral', reason: 'Spam', status: 'Investigating', date: '2 hours ago', riskScore: 65 },
  { id: 'REP-1044', targetId: 'USR-211', targetType: 'User', title: 'Recruiter Profile', company: 'Unknown', reporter: 'AnonTroll99', reporterReputation: 'Low Trust', reason: 'Offensive Content', status: 'Pending', date: 'Yesterday', riskScore: 12 },
  { id: 'REP-1045', targetId: 'MSG-402', targetType: 'Message', title: 'Direct Message', company: 'N/A', reporter: 'Elena Rodriguez', reporterReputation: 'High Trust', reason: 'Discriminatory', status: 'Resolved', date: 'Jun 12', riskScore: 99 },
];

const MOCK_AI_ALERTS: AIScannerAlert[] = [
  { id: 'AIF-001', entityName: 'Global Crypto HR', entityType: 'Account', triggerReason: 'Multiple job postings from blacklisted IP subnets.', matchedSnippet: 'IP Origin: 194.55.xxx.xxx (Known Proxy)', confidence: 98, date: '10 mins ago', actionTaken: 'Auto-Paused' },
  { id: 'AIF-002', entityName: 'Entry Level Marketing', entityType: 'Job Posting', triggerReason: 'Contains URL patterns matching known phishing sites.', matchedSnippet: 'Please apply here: http://secure-portal-login-verify.com/jobs', confidence: 91, date: '1 hour ago', actionTaken: 'Auto-Paused' },
  { id: 'AIF-003', entityName: 'Web3 Developer', entityType: 'Job Posting', triggerReason: 'Unusually high salary range combined with "Telegram" contact request.', matchedSnippet: 'Salary: $500,000/yr. Message me on Telegram @CryptoRecruiter for interview.', confidence: 85, date: '3 hours ago', actionTaken: 'Flagged for Review' },
];

const MOCK_RULES: ContentRule[] = [
  { id: 'RUL-01', keyword: 'whatsapp me', matchType: 'Fuzzy/Partial', target: 'Job Titles', action: 'Block Content', status: 'Active', triggerCount: 142 },
  { id: 'RUL-02', keyword: '(?i)\\b(crypto|nft|web3)\\b', matchType: 'Regex Pattern', target: 'All Content', action: 'Flag for Review', status: 'Active', triggerCount: 890 },
  { id: 'RUL-03', keyword: 'pay processing fee', matchType: 'Fuzzy/Partial', target: 'Messages', action: 'Auto-Ban User', status: 'Active', triggerCount: 12 },
  { id: 'RUL-04', keyword: 'fuck', matchType: 'Fuzzy/Partial', target: 'All Content', action: 'Mask (Asterisks)', status: 'Inactive', triggerCount: 0 },
];

const MOCK_AUDIT_JOBS: AuditRecord[] = [
  { id: 'JOB-1001', title: 'Senior Go Engineer', company: 'GlobalKonnect', postedAt: 'Jun 16, 2026', trustScore: 99, status: 'Active', applicantCount: 145 },
  { id: 'JOB-1002', title: 'React Developer', company: 'FinTech Dynamics', postedAt: 'Jun 15, 2026', trustScore: 95, status: 'Active', applicantCount: 89 },
  { id: 'JOB-1003', title: 'URGENT: Work from Home $$$', company: 'MoneyMakers LLC', postedAt: 'Jun 14, 2026', trustScore: 12, status: 'Removed', applicantCount: 2 },
];

// ============================================================================
// 2. MAIN COMPONENT
// ============================================================================

export default function ContentModeration() {
  const [activeTab, setActiveTab] = useState<'reports' | 'ai-alerts' | 'rules' | 'audit'>('reports');
  const [searchQuery, setSearchQuery] = useState('');
  const [threatLevel, setThreatLevel] = useState<'Normal' | 'Elevated' | 'Lockdown'>('Normal');
  
  // Advanced Filter States
  const [statusFilter, setStatusFilter] = useState('All');
  
  // Drawer States
  const [focusedReport, setFocusedReport] = useState<Report | null>(null);
  const [focusedAlert, setFocusedAlert] = useState<AIScannerAlert | null>(null);

  // New Rule Form & Simulator State
  const [isAddingRule, setIsAddingRule] = useState(false);
  const [testString, setTestString] = useState('');
  const [testResult, setTestResult] = useState<'Pending' | 'Match' | 'Clean'>('Pending');

  // --- Filtering Logic ---
  const filteredReports = useMemo(() => MOCK_REPORTS.filter(r => 
    (r.company.toLowerCase().includes(searchQuery.toLowerCase()) || r.title.toLowerCase().includes(searchQuery.toLowerCase())) &&
    (statusFilter === 'All' || r.status === statusFilter)
  ), [searchQuery, statusFilter]);

  const filteredAlerts = useMemo(() => MOCK_AI_ALERTS.filter(a => 
    a.entityName.toLowerCase().includes(searchQuery.toLowerCase()) || a.triggerReason.toLowerCase().includes(searchQuery.toLowerCase())
  ), [searchQuery]);

  const filteredRules = useMemo(() => MOCK_RULES.filter(r => 
    r.keyword.toLowerCase().includes(searchQuery.toLowerCase())
  ), [searchQuery]);

  const filteredAudit = useMemo(() => MOCK_AUDIT_JOBS.filter(j => 
    j.title.toLowerCase().includes(searchQuery.toLowerCase()) || j.company.toLowerCase().includes(searchQuery.toLowerCase())
  ), [searchQuery]);

  // --- Simulators & Handlers ---
  const runRuleSimulator = () => {
    if (!testString) return setTestResult('Pending');
    // Mock simulation logic
    if (testString.toLowerCase().includes('crypto') || testString.toLowerCase().includes('whatsapp')) {
      setTestResult('Match');
    } else {
      setTestResult('Clean');
    }
  };

  // --- Render Helpers ---
  const renderRiskBadge = (score: number) => {
    let color = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (score > 60) color = 'bg-amber-50 text-amber-700 border-amber-200';
    if (score > 85) color = 'bg-red-50 text-red-700 border-red-200';
    
    return (
      <span className={`px-2 py-0.5 text-[10px] font-black rounded border flex items-center gap-1 w-max ${color}`}>
        {score > 85 && <AlertOctagon className="w-3 h-3" />} {score}% Risk
      </span>
    );
  };

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-(--body-bg) font-sans">
      
      {/* --- HEADER & THREAT ENGINE --- */}
      <div className="shrink-0 p-6 lg:px-8 border-b theme-border theme-surface z-10 relative">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <ShieldAlert className="w-6 h-6 text-blue-600" /> Trust & Safety Firewall
            </h1>
            <p className="text-sm font-bold text-slate-400 mt-1">Audit queues, AI scam detection, and global content filtering rules.</p>
          </div>
          
          {/* DEFCON Threat Level Controller */}
          <div className="flex items-center theme-panel border theme-border p-1.5 rounded-xl shadow-inner">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider px-3 flex items-center gap-1.5">
              <Activity className="w-3 h-3" /> System Threat Level
            </span>
            <div className="w-px h-6 bg-[var(--color-surface-alt)] mx-1"></div>
            <button onClick={() => setThreatLevel('Normal')} className={`px-4 py-1.5 text-xs font-black rounded-lg transition-all ${threatLevel === 'Normal' ? 'bg-emerald-500 text-white shadow-md' : 'text-slate-500 hover:theme-input'}`}>Normal</button>
            <button onClick={() => setThreatLevel('Elevated')} className={`px-4 py-1.5 text-xs font-black rounded-lg transition-all ${threatLevel === 'Elevated' ? 'bg-amber-500 text-white shadow-md' : 'text-slate-500 hover:theme-input'}`}>Elevated</button>
            <button onClick={() => setThreatLevel('Lockdown')} className={`px-4 py-1.5 text-xs font-black rounded-lg transition-all flex items-center gap-1 ${threatLevel === 'Lockdown' ? 'bg-red-600 text-white shadow-[0_0_15px_rgba(220,38,38,0.5)]' : 'text-slate-500 hover:theme-input'}`}>
              <Lock className="w-3 h-3" /> Lockdown
            </button>
          </div>
        </div>

        {/* Global Warning Banner for Lockdown */}
        {threatLevel === 'Lockdown' && (
          <div className="bg-red-600 text-white p-3 rounded-xl mb-6 flex items-center gap-3 animate-in slide-in-from-top-2 shadow-lg">
            <ShieldX className="w-5 h-5 animate-pulse" />
            <p className="text-xs font-bold leading-tight">
              <strong>LOCKDOWN MODE ACTIVE:</strong> All newly submitted jobs and accounts are being sent to manual review regardless of AI score. API rate limits are restricted by 50%.
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Pending Reports', val: '24', icon: Flag, color: 'text-amber-600 bg-amber-50' },
            { label: 'Critical Auto-Blocks', val: '142', icon: Bot, color: 'text-indigo-600 bg-indigo-50' },
            { label: 'Active Filter Rules', val: '89', icon: ShieldX, color: 'text-blue-600 bg-blue-50' },
            { label: 'False Positive Rate', val: '1.2%', icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
          ].map((m, i) => (
            <div key={i} className="p-5 rounded-2xl border theme-border theme-surface shadow-sm flex flex-col justify-between hover:border-blue-300 transition-all group">
              <div className="flex justify-between items-start mb-3">
                <div className={`p-2.5 rounded-xl ${m.color} group-hover:scale-110 transition-transform`}><m.icon className="w-5 h-5" /></div>
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900 tracking-tight">{m.val}</p>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mt-1">{m.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* --- SPLIT PANE WORKSPACE --- */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT SIDEBAR: NAVIGATION & FILTERS */}
        <div className="w-64 theme-surface border-r theme-border p-5 overflow-y-auto hidden md:flex flex-col shrink-0 relative z-10 shadow-[2px_0_10px_rgba(0,0,0,0.02)]">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-4">Operations</h3>
          
          <div className="space-y-1 mb-8">
            {[
              { id: 'reports', label: 'User Reports', icon: Flag, count: 24 },
              { id: 'ai-alerts', label: 'AI Risk Alerts', icon: Bot, count: 7 },
              { id: 'rules', label: 'Content Firewall', icon: ListMinus },
              { id: 'audit', label: 'Global Audit', icon: Search },
            ].map(tab => (
              <button 
                key={tab.id} onClick={() => setActiveTab(tab.id as any)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between ${activeTab === tab.id ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:theme-panel'}`}
              >
                <span className="flex items-center gap-2"><tab.icon className="w-4 h-4" /> {tab.label}</span>
                {tab.count && <span className={`px-1.5 py-0.5 rounded text-[10px] ${activeTab === tab.id ? 'bg-blue-800 text-white' : 'theme-input text-slate-500 border theme-border'}`}>{tab.count}</span>}
              </button>
            ))}
          </div>

          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5"><Filter className="w-3.5 h-3.5" /> Workspace Filters</h3>
          <div className="space-y-5 flex-1">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text" placeholder="Search entity..."
                value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 theme-panel border theme-border rounded-xl text-xs font-semibold outline-none focus:theme-surface focus:border-blue-500 transition-all"
              />
            </div>

            {activeTab === 'reports' && (
              <div>
                <label className="text-xs font-bold text-slate-900 mb-2 block">Resolution Status</label>
                <div className="space-y-1">
                  {['All', 'Pending', 'Investigating', 'Resolved'].map(stat => (
                    <button key={stat} onClick={() => setStatusFilter(stat)} className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${statusFilter === stat ? 'theme-input text-slate-900' : 'text-slate-600 hover:theme-panel'}`}>
                      {stat}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANE: DATA GRIDS */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 lg:p-8 bg-(--body-bg)">
          
          {/* TAB 1: USER REPORTS */}
          {activeTab === 'reports' && (
            <div className="space-y-4">
              <div className="theme-surface border theme-border rounded-3xl shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead className="theme-panel border-b theme-border">
                    <tr>
                      <th className="px-6 py-4 w-12 text-center"><input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer" /></th>
                      <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Reported Content</th>
                      <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Reason & Status</th>
                      <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Reporter Trust</th>
                      <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">AI Risk</th>
                      <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredReports.map((report) => (
                      <tr key={report.id} onClick={() => setFocusedReport(report)} className="hover:theme-panel transition-colors cursor-pointer group">
                        <td className="px-6 py-4 text-center" onClick={(e) => e.stopPropagation()}><input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer" /></td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-xl border shrink-0 ${report.targetType === 'Job' ? 'bg-indigo-50 border-indigo-100 text-indigo-600' : report.targetType === 'User' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'theme-input theme-border text-slate-600'}`}>
                              {report.targetType === 'Job' ? <Briefcase className="w-4 h-4" /> : report.targetType === 'User' ? <User className="w-4 h-4" /> : <MessageSquare className="w-4 h-4" />}
                            </div>
                            <div>
                              <p className="text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors">{report.title}</p>
                              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">{report.company} • {report.targetId}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 text-[10px] font-bold rounded-md bg-amber-50 text-amber-700 border border-amber-200 mb-1 inline-block w-max">{report.reason}</span>
                          <p className="text-[10px] font-bold text-slate-400 uppercase">{report.status}</p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-xs font-bold text-slate-800">{report.reporter}</p>
                          <span className={`text-[10px] font-bold mt-1 flex items-center gap-1 ${report.reporterReputation === 'High Trust' ? 'text-emerald-600' : report.reporterReputation === 'Low Trust' ? 'text-red-500' : 'text-slate-400'}`}>
                            {report.reporterReputation === 'High Trust' ? <CheckCircle2 className="w-3 h-3" /> : report.reporterReputation === 'Low Trust' ? <ShieldX className="w-3 h-3" /> : <Shield className="w-3 h-3" />}
                            {report.reporterReputation}
                          </span>
                        </td>
                        <td className="px-6 py-4">{renderRiskBadge(report.riskScore)}</td>
                        <td className="px-6 py-4 text-right">
                          <button className="px-4 py-2 theme-surface border theme-border text-slate-700 text-xs font-bold rounded-lg shadow-sm group-hover:border-blue-300 transition-colors">Investigate</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: AI ALERTS */}
          {activeTab === 'ai-alerts' && (
            <div className="theme-surface border theme-border rounded-3xl shadow-sm overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead className="theme-panel border-b theme-border">
                  <tr>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Flagged Entity</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">AI Trigger Context</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Confidence</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Automated Action</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAlerts.map((alert) => (
                    <tr key={alert.id} onClick={() => setFocusedAlert(alert)} className="hover:theme-panel transition-colors cursor-pointer group">
                      <td className="px-6 py-4">
                        <p className="text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors">{alert.entityName}</p>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">{alert.entityType}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-xs font-bold text-slate-800 max-w-xs truncate mb-1">{alert.triggerReason}</p>
                        <div className="text-[10px] font-mono text-red-600 bg-red-50 px-2 py-1 rounded border border-red-100 max-w-xs truncate">
                          "{alert.matchedSnippet}"
                        </div>
                      </td>
                      <td className="px-6 py-4">{renderRiskBadge(alert.confidence)}</td>
                      <td className="px-6 py-4">
                        <span className={`text-[10px] font-black uppercase px-2 py-1 rounded border ${alert.actionTaken === 'Auto-Paused' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                          {alert.actionTaken}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button className="px-4 py-1.5 theme-surface border theme-border text-xs font-bold rounded-lg shadow-sm group-hover:border-blue-300 transition-colors">Details</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: CONTENT FIREWALL & RULES ENGINE */}
          {activeTab === 'rules' && (
            <div className="space-y-6 max-w-6xl">
              <div className="flex justify-between items-center bg-linear-to-br from-indigo-900 to-slate-900 p-6 rounded-3xl shadow-lg border border-slate-800">
                <div>
                  <h3 className="text-lg font-black text-white flex items-center gap-2"><Shield className="w-5 h-5 text-indigo-400" /> Banned Words & Regex Firewall</h3>
                  <p className="text-sm font-medium text-indigo-200 mt-1">Configure automated content blocking across the entire platform. Rules execute securely during database ingestion.</p>
                </div>
                <button onClick={() => setIsAddingRule(!isAddingRule)} className="px-5 py-2.5 bg-indigo-500 text-white font-bold text-sm rounded-xl shadow-[0_0_15px_rgba(99,102,241,0.4)] hover:bg-indigo-400 transition-colors flex items-center gap-2">
                  <Plus className="w-4 h-4" /> Create Rule
                </button>
              </div>

              {/* Add New Rule Form & Regex Simulator */}
              {isAddingRule && (
                <div className="theme-surface border-2 border-indigo-200 rounded-3xl shadow-xl flex flex-col md:flex-row overflow-hidden animate-in slide-in-from-top-4 duration-300">
                  
                  {/* Left: Configuration Form */}
                  <div className="flex-1 p-6 md:p-8 theme-surface">
                    <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider mb-6 border-b theme-border pb-2">Rule Configuration</h4>
                    <div className="space-y-5">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Keyword / Pattern</label>
                        <input type="text" placeholder="e.g. \b(scam)\b or 'western union'" className="w-full p-3 theme-panel border theme-border rounded-xl text-sm font-mono outline-none focus:border-indigo-500 focus:theme-surface" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Match Logic</label>
                          <select className="w-full p-3 theme-panel border theme-border rounded-xl text-sm font-bold outline-none focus:border-indigo-500 focus:theme-surface cursor-pointer">
                            <option>Exact Word</option>
                            <option>Fuzzy/Partial</option>
                            <option>Regex Pattern</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Target Scope</label>
                          <select className="w-full p-3 theme-panel border theme-border rounded-xl text-sm font-bold outline-none focus:border-indigo-500 focus:theme-surface cursor-pointer">
                            <option>All Content</option>
                            <option>Job Descriptions Only</option>
                            <option>Direct Messages</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Triggered Action</label>
                        <div className="grid grid-cols-2 gap-3">
                          {['Auto-Ban User', 'Block Content Upload', 'Flag for Review', 'Mask (Asterisks)'].map(act => (
                            <label key={act} className="flex items-center gap-2 p-3 border theme-border rounded-xl cursor-pointer hover:theme-panel transition-colors">
                              <input type="radio" name="ruleAction" className="w-4 h-4 text-indigo-600 focus:ring-indigo-500" />
                              <span className="text-xs font-bold text-slate-700">{act}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-end gap-3 mt-8 pt-4 border-t theme-border">
                      <button onClick={() => setIsAddingRule(false)} className="px-5 py-2.5 text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors">Cancel</button>
                      <button className="px-6 py-2.5 bg-slate-900 text-white text-sm font-bold rounded-xl shadow-md hover:bg-slate-800 transition-colors">Save & Activate Rule</button>
                    </div>
                  </div>

                  {/* Right: Real-time Simulator Terminal */}
                  <div className="w-full md:w-96 bg-(--color-slate-800) p-6 md:p-8 flex flex-col border-l border-slate-800">
                    <h4 className="text-xs font-black text-indigo-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <Terminal className="w-4 h-4" /> Pattern Simulator
                    </h4>
                    <p className="text-xs font-semibold text-slate-400 mb-4 leading-relaxed">
                      Test your exact word or regex pattern against sample text before deploying it to production to prevent false positives.
                    </p>
                    <textarea 
                      value={testString}
                      onChange={(e) => setTestString(e.target.value)}
                      placeholder="Paste sample job description or message here..."
                      rows={5}
                      className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono text-slate-300 outline-none focus:border-indigo-500 resize-none custom-scrollbar mb-4"
                    ></textarea>
                    
                    <button onClick={runRuleSimulator} className="w-full py-2.5 bg-indigo-900/50 hover:bg-indigo-900 border border-indigo-700 text-indigo-300 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2 mb-4">
                      <Play className="w-3.5 h-3.5" /> Execute Test
                    </button>

                    <div className="mt-auto p-4 rounded-xl border border-slate-800 bg-slate-900">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Simulator Result</span>
                      {testResult === 'Pending' && <span className="text-sm font-mono text-slate-400">Awaiting execution...</span>}
                      {testResult === 'Match' && <span className="text-sm font-mono font-bold text-red-400 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> MATCH FOUND</span>}
                      {testResult === 'Clean' && <span className="text-sm font-mono font-bold text-emerald-400 flex items-center gap-2"><CheckCircle2 className="w-4 h-4" /> NO MATCH (CLEAN)</span>}
                    </div>
                  </div>
                </div>
              )}

              {/* Active Rules Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredRules.map(rule => (
                  <div key={rule.id} className={`theme-surface border p-5 rounded-3xl flex flex-col justify-between transition-colors ${rule.status === 'Active' ? 'theme-border shadow-sm' : 'theme-border/50 theme-panel/50 opacity-70'}`}>
                    <div className="flex justify-between items-start mb-5">
                      <div className="bg-slate-900 text-emerald-400 font-mono text-sm px-3 py-1.5 rounded-lg border border-slate-700 shadow-inner flex items-center gap-2 max-w-[200px] truncate">
                        {rule.matchType === 'Regex Pattern' ? <span className="text-slate-500 font-sans text-[10px] shrink-0">REGEX</span> : <span className="text-slate-500 font-sans text-[10px] shrink-0">WORD</span>}
                        <span className="truncate">{rule.keyword}</span>
                      </div>
                      <button className={rule.status === 'Active' ? 'text-emerald-500' : 'text-slate-400'}>
                        {rule.status === 'Active' ? <ToggleRight className="w-6 h-6" /> : <ToggleLeft className="w-6 h-6" />}
                      </button>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-slate-400">Target</span>
                        <span className="text-slate-700">{rule.target}</span>
                      </div>
                      <div className="flex justify-between text-xs font-bold items-center">
                        <span className="text-slate-400">Action</span>
                        <span className={`px-2 py-0.5 rounded border ${rule.action === 'Auto-Ban User' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>{rule.action}</span>
                      </div>
                      <div className="flex justify-between text-xs font-bold pt-3 border-t theme-border">
                        <span className="text-slate-400">Total Intercepts</span>
                        <span className="text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">{rule.triggerCount.toLocaleString()} blocks</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: GLOBAL AUDIT SEARCH */}
          {activeTab === 'audit' && (
            <div className="theme-surface border theme-border rounded-3xl shadow-sm overflow-hidden">
              <div className="p-5 border-b theme-border theme-panel flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-slate-900">Global Entity Index</h3>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">Read-only view of all active/removed content across the platform for manual auditing.</p>
                </div>
                <button className="px-4 py-2 theme-surface text-slate-700 border theme-border text-xs font-bold rounded-lg shadow-sm hover:theme-input">
                  Export Audit Log
                </button>
              </div>
              <table className="w-full text-left border-collapse">
                <thead className="theme-surface border-b theme-border">
                  <tr>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Job Requisition</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">AI Trust Score</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Activity Metrics</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Entity Status</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Audit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAudit.map((job) => (
                    <tr key={job.id} className="hover:theme-panel transition-colors group">
                      <td className="px-6 py-4">
                        <p className="text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors">{job.title}</p>
                        <p className="text-xs font-bold text-slate-500 mt-0.5 flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" /> {job.company} • {job.id}</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-2 theme-input rounded-full overflow-hidden max-w-[100px]">
                            <div className={`h-full rounded-full ${job.trustScore > 80 ? 'bg-emerald-500' : job.trustScore > 40 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${job.trustScore}%` }}></div>
                          </div>
                          <span className={`text-xs font-bold ${job.trustScore > 80 ? 'text-emerald-700' : job.trustScore > 40 ? 'text-amber-700' : 'text-red-700'}`}>{job.trustScore}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-bold text-slate-600">{job.applicantCount} Total Applicants</td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded border ${job.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : job.status === 'Paused' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                          {job.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button className="px-4 py-2 theme-surface text-slate-700 border theme-border text-xs font-bold rounded-lg shadow-sm hover:text-blue-600 hover:border-blue-300 transition-colors flex items-center gap-1.5 ml-auto">
                          Force Remove <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredAudit.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400 font-bold text-sm">No items found in global audit registry.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

        </div>
      </div>

      {/* ============================================================================
          INVESTIGATION DRAWERS 
          ============================================================================ */}
      
      {/* User Report Drawer */}
      {focusedReport && (
        <>
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 transition-opacity" onClick={() => setFocusedReport(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-2xl theme-surface shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            <div className="p-6 border-b theme-border theme-panel flex justify-between items-start shrink-0">
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1"><Flag className="w-3 h-3" /> User Report: {focusedReport.id}</span>
                <h2 className="text-xl font-black text-slate-900">Investigating {focusedReport.targetType}</h2>
              </div>
              <button onClick={() => setFocusedReport(null)} className="p-2 text-slate-400 hover:bg-[var(--color-surface-alt)] rounded-full transition-all"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-(--body-bg)">
              <div className="bg-amber-50 border border-amber-200 p-5 rounded-3xl shadow-sm">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-sm font-black text-amber-900 uppercase tracking-wider">The Complaint</h3>
                  <span className="px-2.5 py-1 text-[10px] font-black rounded-md theme-surface border border-amber-200 text-amber-700 shadow-sm">{focusedReport.reason}</span>
                </div>
                <p className="text-sm font-semibold text-amber-800 leading-relaxed theme-surface/60 p-4 rounded-2xl">
                  "This job listing asks candidates to pay a processing fee before the interview via WhatsApp. I am almost certain this is a phishing scam targeting juniors."
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-amber-200/50 pt-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                    <User className="w-4 h-4" /> {focusedReport.reporter} <span className="text-amber-700/60 font-medium ml-1">• {focusedReport.date}</span>
                  </div>
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded flex items-center gap-1 theme-surface border ${focusedReport.reporterReputation === 'High Trust' ? 'text-emerald-700 border-emerald-200' : 'text-slate-700 theme-border'}`}>
                    {focusedReport.reporterReputation === 'High Trust' && <CheckCircle2 className="w-3 h-3" />} Reporter Rep: {focusedReport.reporterReputation}
                  </span>
                </div>
              </div>

              <div className="theme-surface border theme-border p-6 rounded-3xl shadow-sm">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider border-b theme-border pb-3 mb-5">Target Snapshot: {focusedReport.title}</h3>
                <div className="grid grid-cols-2 gap-4 mb-5">
                  <div><span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Entity</span><span className="text-sm font-bold text-slate-900">{focusedReport.company}</span></div>
                  <div><span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Target ID</span><span className="text-sm font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">{focusedReport.targetId}</span></div>
                </div>
                <div>
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Description Snippet</span>
                  <div className="text-xs font-medium text-slate-600 theme-panel p-4 rounded-2xl border theme-border leading-relaxed max-h-32 overflow-y-auto custom-scrollbar">
                    We are hiring Data Entry Clerks. Earn up to $5,000/week from home! No experience required. <mark className="bg-red-100 text-red-800 font-bold px-1 rounded">To secure your interview slot, please send a refundable $50 background check fee to our HR WhatsApp line</mark> at +1-555-0199.
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 border-t theme-border theme-surface shrink-0 flex gap-3">
              <button className="px-6 py-3 theme-surface border theme-border hover:theme-panel text-slate-700 text-sm font-bold rounded-xl transition-all">Dismiss False Alarm</button>
              <button className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white text-sm font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2">
                <Trash2 className="w-4 h-4" /> Delete Content & Apply Strike
              </button>
            </div>
          </div>
        </>
      )}

      {/* AI Scanner Drawer */}
      {focusedAlert && (
        <>
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 transition-opacity" onClick={() => setFocusedAlert(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-2xl theme-surface shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            <div className="p-6 border-b theme-border theme-panel flex justify-between items-start shrink-0">
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1"><Bot className="w-3 h-3" /> AI Integrity Engine Alert: {focusedAlert.id}</span>
                <h2 className="text-xl font-black text-slate-900">{focusedAlert.entityName}</h2>
              </div>
              <button onClick={() => setFocusedAlert(null)} className="p-2 text-slate-400 hover:bg-[var(--color-surface-alt)] rounded-full transition-all"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-(--body-bg)">
              
              <div className="flex items-center justify-between p-6 bg-slate-900 rounded-3xl border border-slate-800 shadow-xl relative overflow-hidden">
                <div className="absolute right-0 top-0 w-32 h-32 bg-red-500/10 blur-3xl rounded-full"></div>
                <div className="relative z-10">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">AI Confidence Score</p>
                  <p className="text-4xl font-black text-red-400">{focusedAlert.confidence}%</p>
                </div>
                <div className="relative z-10 text-right">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Action Automatically Applied</p>
                  <span className="px-3 py-1 bg-red-500/20 border border-red-500/50 text-red-400 text-xs font-black rounded-lg inline-block">{focusedAlert.actionTaken}</span>
                </div>
              </div>

              <div className="theme-surface border theme-border p-6 rounded-3xl shadow-sm">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider border-b theme-border pb-3 mb-5">Diagnostic Evidence</h3>
                <div className="mb-5">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Trigger Condition</span>
                  <p className="text-sm font-bold text-slate-800">{focusedAlert.triggerReason}</p>
                </div>
                <div>
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Exact Matched String</span>
                  <div className="text-xs font-mono text-red-700 bg-red-50 p-4 rounded-2xl border border-red-100">
                    &gt; {focusedAlert.matchedSnippet}
                  </div>
                </div>
              </div>

            </div>

            <div className="p-6 border-t theme-border theme-surface shrink-0 flex gap-3">
              <button className="px-6 py-3 theme-surface border theme-border hover:theme-panel text-slate-700 text-sm font-bold rounded-xl transition-all shadow-sm">Mark False Positive</button>
              <button className="flex-1 py-3 bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2">
                <Ban className="w-4 h-4" /> Confirm Rule Violation & Ban
              </button>
            </div>
          </div>
        </>
      )}

    </div>
  );
}