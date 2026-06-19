import React, { useState, useMemo, useEffect } from 'react';
import { 
  Activity, Terminal, Shield, Server, Zap, Search, 
  Filter, AlertTriangle, CheckCircle2, Clock, Download, 
  RefreshCcw, Database, Cloud, Lock, X, FileJson, 
  Wifi, WifiOff, AlertOctagon, ChevronDown
} from 'lucide-react';

// ============================================================================
// 1. TYPES & MOCK DATA
// ============================================================================

interface AuditEvent {
  id: string;
  actor: string;
  role: string;
  action: string;
  target: string;
  status: 'Success' | 'Failed' | 'Denied';
  ipAddress: string;
  timestamp: string;
  payload: string;
}

interface IntegrationStatus {
  id: string;
  name: string;
  type: 'Payment Gateway' | 'AI Engine' | 'Email Service' | 'Database' | 'Storage';
  status: 'Operational' | 'Degraded' | 'Down';
  latency: number;
  uptime: string;
  lastPing: string;
}

interface SystemLog {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'CRITICAL';
  service: string;
  message: string;
}

const MOCK_AUDIT_TRAIL: AuditEvent[] = [
  { id: 'ADT-8801', actor: 'Justus Onyiego', role: 'Super Admin', action: 'Deleted Company Record', target: 'Entity: TechNova (COMP-992)', status: 'Success', ipAddress: '192.168.1.45', timestamp: 'Today, 14:05:12', payload: '{\n  "companyId": "COMP-992",\n  "reason": "TOS Violation",\n  "forceCascade": true\n}' },
  { id: 'ADT-8802', actor: 'Sarah Jenkins', role: 'Admin', action: 'Modified Pricing Tier', target: 'Plan: Growth', status: 'Success', ipAddress: '10.0.0.12', timestamp: 'Today, 11:30:00', payload: '{\n  "tierId": "tier-2",\n  "oldPrice": 12000,\n  "newPrice": 15000\n}' },
  { id: 'ADT-8803', actor: 'David Kim', role: 'Admin', action: 'Triggered Impersonation', target: 'User: USR-8024', status: 'Success', ipAddress: '172.16.0.5', timestamp: 'Yesterday, 16:45:22', payload: '{\n  "targetUserId": "USR-8024",\n  "sessionDuration": "1h",\n  "ticketRef": "TKT-7701"\n}' },
  { id: 'ADT-8804', actor: 'Unknown IP', role: 'None', action: 'Failed Login Attempt', target: 'System', status: 'Failed', ipAddress: '45.22.19.100', timestamp: 'Yesterday, 03:12:05', payload: '{\n  "attemptedUser": "admin@globalkonnect.com",\n  "failureReason": "Invalid Password"\n}' },
  { id: 'ADT-8805', actor: 'System (Auto)', role: 'System', action: 'Rotated API Keys', target: 'SendGrid Gateway', status: 'Success', ipAddress: '127.0.0.1', timestamp: 'Jun 15, 00:00:01', payload: '{\n  "service": "SendGrid",\n  "action": "Auto-Rotation (90 Days)"\n}' },
];

const MOCK_INTEGRATIONS: IntegrationStatus[] = [
  { id: 'INT-01', name: 'PostgreSQL Primary DB', type: 'Database', status: 'Operational', latency: 12, uptime: '99.99%', lastPing: 'Just now' },
  { id: 'INT-02', name: 'Google Gemini API', type: 'AI Engine', status: 'Degraded', latency: 850, uptime: '98.50%', lastPing: '2 mins ago' },
  { id: 'INT-03', name: 'M-Pesa Daraja API', type: 'Payment Gateway', status: 'Operational', latency: 145, uptime: '99.90%', lastPing: 'Just now' },
  { id: 'INT-04', name: 'Stripe Payments', type: 'Payment Gateway', status: 'Operational', latency: 45, uptime: '99.99%', lastPing: 'Just now' },
  { id: 'INT-05', name: 'SendGrid SMTP', type: 'Email Service', status: 'Down', latency: 0, uptime: '95.20%', lastPing: '15 mins ago' },
  { id: 'INT-06', name: 'AWS S3 (CV Storage)', type: 'Storage', status: 'Operational', latency: 32, uptime: '99.99%', lastPing: 'Just now' },
];

const MOCK_SYSTEM_LOGS: SystemLog[] = [
  { id: 'L-101', timestamp: '2026-06-17T14:05:12.342Z', level: 'INFO', service: 'auth-service', message: 'User session successfully terminated for USR-992.' },
  { id: 'L-102', timestamp: '2026-06-17T14:05:15.112Z', level: 'WARN', service: 'ai-parser', message: 'High latency detected from Gemini API (850ms). Fallback parser engaged.' },
  { id: 'L-103', timestamp: '2026-06-17T14:06:01.005Z', level: 'INFO', service: 'job-board', message: 'Cache successfully invalidated for region: Nairobi.' },
  { id: 'L-104', timestamp: '2026-06-17T14:08:22.991Z', level: 'ERROR', service: 'payment-webhook', message: 'Failed to parse M-Pesa STK callback. Invalid JSON payload received.' },
  { id: 'L-105', timestamp: '2026-06-17T14:10:05.442Z', level: 'CRITICAL', service: 'smtp-relay', message: 'Connection to SendGrid refused. Connection timed out. Queue building up (45 emails).' },
  { id: 'L-106', timestamp: '2026-06-17T14:10:10.123Z', level: 'INFO', service: 'system-monitor', message: 'Alert dispatched to on-call engineer regarding smtp-relay failure.' },
];

// ============================================================================
// 2. MAIN COMPONENT
// ============================================================================

export default function SystemHealthLogs() {
  const [activeTab, setActiveTab] = useState<'audit' | 'integrations' | 'logs'>('audit');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Terminal State
  const [isLiveTail, setIsLiveTail] = useState(true);
  const [logLevelFilter, setLogLevelFilter] = useState('ALL');

  // Drawer State
  const [focusedAudit, setFocusedAudit] = useState<AuditEvent | null>(null);

  // --- Filtering ---
  const filteredAudit = useMemo(() => MOCK_AUDIT_TRAIL.filter(a => a.actor.toLowerCase().includes(searchQuery.toLowerCase()) || a.action.toLowerCase().includes(searchQuery.toLowerCase())), [searchQuery]);
  const filteredIntegrations = useMemo(() => MOCK_INTEGRATIONS.filter(i => i.name.toLowerCase().includes(searchQuery.toLowerCase())), [searchQuery]);
  const filteredLogs = useMemo(() => MOCK_SYSTEM_LOGS.filter(l => (logLevelFilter === 'ALL' || l.level === logLevelFilter) && l.message.toLowerCase().includes(searchQuery.toLowerCase())), [searchQuery, logLevelFilter]);

  // --- Render Helpers ---
  const renderStatusDot = (status: string) => {
    if (status === 'Operational') return <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)] animate-pulse"></div>;
    if (status === 'Degraded') return <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]"></div>;
    return <div className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]"></div>;
  };

  const getLogColor = (level: string) => {
    switch(level) {
      case 'INFO': return 'text-blue-400';
      case 'WARN': return 'text-amber-400';
      case 'ERROR': return 'text-red-400';
      case 'CRITICAL': return 'text-white bg-red-600 px-1 rounded';
      default: return 'text-slate-400';
    }
  };

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-[var(--body-bg)] font-sans">
      
      {/* --- HEADER & KPIs --- */}
      <div className="shrink-0 p-6 lg:px-8 border-b border-slate-200 bg-white z-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Activity className="w-6 h-6 text-blue-600" /> System Health & Logs
            </h1>
            <p className="text-sm font-bold text-slate-400 mt-1">Immutable security ledgers, infrastructure telemetry, and backend diagnostics.</p>
          </div>
          <button className="px-5 py-2.5 bg-slate-900 text-white hover:bg-slate-800 text-sm font-bold rounded-xl transition-all flex items-center gap-2 shadow-md">
            <Download className="w-4 h-4" /> Export Security Ledger
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'System Uptime', val: '99.98%', icon: Server, color: 'text-emerald-600 bg-emerald-50' },
            { label: 'Active Integrations', val: '5/6', icon: Zap, color: 'text-blue-600 bg-blue-50' },
            { label: 'Critical Errors (24h)', val: '1', icon: AlertOctagon, color: 'text-red-600 bg-red-50' },
            { label: 'Admin Actions Logged', val: '1,402', icon: Shield, color: 'text-indigo-600 bg-indigo-50' },
          ].map((m, i) => (
            <div key={i} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between hover:shadow-sm transition-all cursor-default">
              <div className={`p-2.5 rounded-lg w-max mb-3 ${m.color}`}><m.icon className="w-5 h-5" /></div>
              <div>
                <p className="text-2xl font-black text-slate-900 tracking-tight">{m.val}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">{m.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* --- TABS & TOOLBAR --- */}
      <div className="shrink-0 bg-white border-b border-slate-200 px-6 lg:px-8 py-4 flex flex-col md:flex-row justify-between gap-4 z-10">
        <div className="flex gap-1 overflow-x-auto custom-scrollbar">
          {[
            { id: 'audit', label: 'Admin Audit Trail', icon: Shield },
            { id: 'integrations', label: 'API Integrations Monitor', icon: Cloud },
            { id: 'logs', label: 'Raw System Logs', icon: Terminal },
          ].map(tab => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 text-sm font-black flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
                activeTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-700 hover:bg-slate-50'
              }`}
            >
              <tab.icon className="w-4 h-4" /> {tab.label}
            </button>
          ))}
        </div>
        
        {activeTab !== 'logs' && (
          <div className="relative w-full md:w-80 self-end md:self-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text" placeholder="Search records..."
              value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:bg-white focus:border-blue-500 transition-all"
            />
          </div>
        )}
      </div>

      {/* --- SCROLLABLE CONTENT AREA --- */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-6 lg:p-8 bg-[var(--body-bg)]">
        
        {/* TAB 1: ADMIN AUDIT TRAIL */}
        {activeTab === 'audit' && (
          <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden min-w-[900px]">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Action Undertaken</th>
                  <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Actor / Admin</th>
                  <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Target Entity</th>
                  <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Security Context</th>
                  <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider text-right">Payload</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAudit.map((audit) => (
                  <tr key={audit.id} onClick={() => setFocusedAudit(audit)} className="hover:bg-slate-50 transition-colors cursor-pointer group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 mb-0.5">
                        {audit.status === 'Success' ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <AlertTriangle className="w-3.5 h-3.5 text-red-500" />}
                        <p className="text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors">{audit.action}</p>
                      </div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{audit.id} • {audit.timestamp}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-slate-700">{audit.actor}</p>
                      <p className="text-xs font-medium text-slate-500 mt-0.5">{audit.role}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200 rounded-md">
                        {audit.target}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-slate-500">
                        <Lock className="w-3.5 h-3.5 text-slate-400" /> {audit.ipAddress}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="px-4 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-lg shadow-sm group-hover:border-blue-300 transition-colors flex items-center gap-1.5 ml-auto">
                        <FileJson className="w-3.5 h-3.5" /> Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 2: API INTEGRATIONS MONITOR */}
        {activeTab === 'integrations' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredIntegrations.map(integration => (
              <div key={integration.id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                      {integration.type === 'Database' && <Database className="w-5 h-5 text-indigo-600" />}
                      {integration.type === 'AI Engine' && <Zap className="w-5 h-5 text-purple-600" />}
                      {integration.type === 'Payment Gateway' && <Server className="w-5 h-5 text-emerald-600" />}
                      {integration.type === 'Email Service' && <Cloud className="w-5 h-5 text-blue-600" />}
                      {integration.type === 'Storage' && <Database className="w-5 h-5 text-slate-600" />}
                    </div>
                    <div>
                      <h3 className="font-black text-slate-900 leading-tight">{integration.name}</h3>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">{integration.type}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 px-2.5 py-1 rounded-full border bg-slate-50 border-slate-200">
                    {renderStatusDot(integration.status)}
                    <span className="text-[10px] font-black uppercase text-slate-700">{integration.status}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Latency</p>
                    <p className={`text-lg font-black ${integration.status === 'Down' ? 'text-red-500' : integration.latency > 500 ? 'text-amber-500' : 'text-emerald-600'}`}>
                      {integration.status === 'Down' ? 'N/A' : `${integration.latency}ms`}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">30d Uptime</p>
                    <p className="text-lg font-black text-slate-900">{integration.uptime}</p>
                  </div>
                </div>
                
                <div className="mt-4 flex items-center justify-between text-xs font-semibold text-slate-400">
                  <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Last Ping: {integration.lastPing}</span>
                  <button className="text-blue-600 font-bold hover:underline">View Docs</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: RAW SYSTEM LOGS (TERMINAL UI) */}
        {activeTab === 'logs' && (
          <div className="bg-[var(--color-slate-800)] rounded-3xl shadow-2xl overflow-hidden border border-slate-800 flex flex-col h-full min-h-[600px]">
            
            {/* Terminal Header */}
            <div className="bg-slate-900 p-4 border-b border-slate-800 flex flex-wrap justify-between items-center gap-4 shrink-0">
              <div className="flex gap-2 items-center">
                <div className="w-3 h-3 rounded-full bg-red-500"></div>
                <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                <span className="ml-3 text-slate-400 font-mono text-xs font-bold tracking-wider flex items-center gap-2">
                  <Terminal className="w-4 h-4" /> root@globalkonnect-prod-sys
                </span>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input 
                    type="text" placeholder="Grep logs..."
                    value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-48 pl-8 pr-3 py-1.5 bg-[var(--color-slate-200)] border border-slate-700 rounded-md text-xs font-mono text-slate-300 outline-none focus:border-blue-500 transition-colors placeholder-slate-600"
                  />
                </div>
                <select 
                  value={logLevelFilter} onChange={(e) => setLogLevelFilter(e.target.value)}
                  className="bg-[var(--color-slate-200)] border border-slate-700 text-xs font-mono font-bold text-slate-300 px-2 py-1.5 rounded-md outline-none cursor-pointer"
                >
                  <option value="ALL">LEVEL: ALL</option>
                  <option value="INFO">INFO</option>
                  <option value="WARN">WARN</option>
                  <option value="ERROR">ERROR</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
                <button 
                  onClick={() => setIsLiveTail(!isLiveTail)}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono font-bold flex items-center gap-1.5 transition-colors ${isLiveTail ? 'bg-emerald-900/50 text-emerald-400 border border-emerald-800/50' : 'bg-slate-800 text-slate-400 border border-slate-700'}`}
                >
                  {isLiveTail ? <Wifi className="w-3.5 h-3.5 animate-pulse" /> : <WifiOff className="w-3.5 h-3.5" />}
                  {isLiveTail ? 'LIVE TAIL' : 'PAUSED'}
                </button>
              </div>
            </div>

            {/* Terminal Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-1 font-mono text-xs custom-scrollbar">
              {filteredLogs.map((log) => (
                <div key={log.id} className="flex items-start gap-3 hover:bg-white/5 py-1 px-2 rounded transition-colors group break-all">
                  <span className="text-slate-500 shrink-0 select-none">[{log.timestamp}]</span>
                  <span className={`shrink-0 w-16 font-bold select-none ${getLogColor(log.level)}`}>{log.level}</span>
                  <span className="text-purple-400 shrink-0 w-32 select-none">[{log.service}]</span>
                  <span className="text-slate-300 group-hover:text-white transition-colors">{log.message}</span>
                </div>
              ))}
              {filteredLogs.length === 0 && (
                <div className="text-slate-500 italic mt-4 px-2">&gt; No logs matched your grep query.</div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ============================================================================
          AUDIT PAYLOAD INSPECTOR DRAWER
          ============================================================================ */}
      
      {focusedAudit && (
        <>
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 transition-opacity" onClick={() => setFocusedAudit(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-2xl bg-white shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            
            <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-start shrink-0">
              <div className="flex gap-4 items-start">
                <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm text-slate-700">
                  <FileJson className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{focusedAudit.id}</span>
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-slate-200 text-slate-700">{focusedAudit.timestamp}</span>
                  </div>
                  <h2 className="text-xl font-black text-slate-900 leading-tight">Action Payload Inspector</h2>
                </div>
              </div>
              <button onClick={() => setFocusedAudit(null)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full transition-all"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-[var(--body-bg)] space-y-6">
              
              {/* Context Summary */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm grid grid-cols-2 gap-4">
                <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Actor Identity</p><p className="text-sm font-bold text-slate-900">{focusedAudit.actor} ({focusedAudit.role})</p></div>
                <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Target Entity</p><p className="text-sm font-bold text-slate-900">{focusedAudit.target}</p></div>
                <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Action Attempted</p><p className="text-sm font-bold text-slate-900">{focusedAudit.action}</p></div>
                <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Origin IP Address</p><p className="text-sm font-mono font-bold text-slate-700">{focusedAudit.ipAddress}</p></div>
              </div>

              {/* Security Status */}
              <div className={`p-4 rounded-2xl border flex items-center gap-3 ${focusedAudit.status === 'Success' ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
                {focusedAudit.status === 'Success' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <AlertTriangle className="w-5 h-5 text-red-600" />}
                <div>
                  <h4 className={`text-sm font-black ${focusedAudit.status === 'Success' ? 'text-emerald-900' : 'text-red-900'}`}>Execution {focusedAudit.status}</h4>
                  <p className={`text-xs font-semibold mt-0.5 ${focusedAudit.status === 'Success' ? 'text-emerald-700' : 'text-red-700'}`}>
                    {focusedAudit.status === 'Success' ? 'The backend successfully verified authorization and committed the transaction.' : 'The transaction was blocked by security policies or validation rules.'}
                  </p>
                </div>
              </div>

              {/* Raw JSON Viewer */}
              <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5"><Terminal className="w-3.5 h-3.5" /> Immutable JSON Payload</h3>
                <div className="bg-[var(--color-slate-800)] rounded-xl border border-slate-800 p-4 overflow-x-auto custom-scrollbar">
                  <pre className="text-xs font-mono text-emerald-400">
                    <code>{focusedAudit.payload}</code>
                  </pre>
                </div>
              </div>

            </div>
          </div>
        </>
      )}

    </div>
  );
}