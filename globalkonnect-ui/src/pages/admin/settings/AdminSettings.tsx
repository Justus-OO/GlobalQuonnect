import React, { useState } from 'react';
import { 
  Settings, Shield, CreditCard, Users, Bot, Activity, 
  Save, AlertCircle, Eye, EyeOff, Key, Globe, Mail, 
  Clock, Lock, CheckCircle2, ChevronRight, Download, 
  Trash2, Plus, Smartphone
} from 'lucide-react';

// ============================================================================
// 1. MOCK DATA & TYPES
// ============================================================================

const MOCK_TEAM = [
  { id: 1, name: 'Justus Onyiego', email: 'justus@globalkonnect.com', role: 'Super Admin', status: 'Active', lastActive: '2 mins ago' },
  { id: 2, name: 'Sarah Jenkins', email: 'sarah.j@globalkonnect.com', role: 'Admin', status: 'Active', lastActive: '1 hour ago' },
  { id: 3, name: 'Michael Chen', email: 'm.chen@globalkonnect.com', role: 'Billing Manager', status: 'Invited', lastActive: 'Never' },
];

const MOCK_AUDIT_LOGS = [
  { id: 'AL-901', action: 'API Key Rotated', user: 'Justus Onyiego', target: 'Gemini AI Engine', time: 'Today, 10:45 AM', status: 'Success' },
  { id: 'AL-902', action: 'Subscription Updated', user: 'Sarah Jenkins', target: 'Stripe Billing', time: 'Yesterday, 03:12 PM', status: 'Success' },
  { id: 'AL-903', action: 'Failed Login Attempt', user: 'Unknown IP', target: 'System', time: 'Yesterday, 11:05 AM', status: 'Failed' },
  { id: 'AL-904', action: 'User Profile Deleted', user: 'System (Auto)', target: 'User #40921', time: 'Jun 14, 02:00 AM', status: 'Success' },
];

const TABS = [
  { id: 'general', label: 'General', icon: Settings, desc: 'Platform basics and localization' },
  { id: 'ai', label: 'AI & Integrations', icon: Bot, desc: 'LLM engines, parsers, and webhooks' },
  { id: 'security', label: 'Security & Access', icon: Shield, desc: 'Authentication and session limits' },
  { id: 'billing', label: 'Billing & Plans', icon: CreditCard, desc: 'Invoices, limits, and Stripe' },
  { id: 'team', label: 'Team Management', icon: Users, desc: 'Admin roles and permissions' },
  { id: 'audit', label: 'Audit Logs', icon: Activity, desc: 'System-wide action history' },
];

// ============================================================================
// 2. MAIN COMPONENT
// ============================================================================

export default function AdminSettings() {
  const [activeTab, setActiveTab] = useState('general');
  const [isSaving, setIsSaving] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);

  // Form States (Mocks)
  const [generalConfig, setGeneralConfig] = useState({
    platformName: 'GlobalKonnect Platform',
    supportEmail: 'support@globalkonnect.com',
    timezone: 'EAT (East Africa Time)',
    maintenanceMode: false,
  });

  const [aiConfig, setAiConfig] = useState({
    geminiKey: 'AIzaSyA8_mock_secret_key_9xXbZ2q',
    aiModel: 'gemini-2.5-flash',
    strictParsing: true,
    matchThreshold: 85,
  });

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      // alert('Settings saved successfully!');
    }, 1000);
  };

  // --- SUB-VIEWS ---

  const renderGeneralTab = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div>
        <h3 className="text-lg font-black text-slate-900 mb-1">General Configuration</h3>
        <p className="text-sm font-medium text-slate-500">Manage the core identity and global states of the platform.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 theme-surface p-6 rounded-2xl border theme-border shadow-sm">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5"><Globe className="w-3.5 h-3.5 text-slate-400" /> Platform Name</label>
          <input type="text" value={generalConfig.platformName} onChange={e => setGeneralConfig({...generalConfig, platformName: e.target.value})} className="w-full p-3 theme-panel border theme-border rounded-xl focus:theme-surface focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none text-sm font-bold text-slate-900 transition-all" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-slate-400" /> Support Contact Email</label>
          <input type="email" value={generalConfig.supportEmail} onChange={e => setGeneralConfig({...generalConfig, supportEmail: e.target.value})} className="w-full p-3 theme-panel border theme-border rounded-xl focus:theme-surface focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none text-sm font-bold text-slate-900 transition-all" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-slate-400" /> System Timezone</label>
          <select value={generalConfig.timezone} onChange={e => setGeneralConfig({...generalConfig, timezone: e.target.value})} className="w-full p-3 theme-panel border theme-border rounded-xl focus:theme-surface focus:border-blue-500 outline-none text-sm font-bold text-slate-900 cursor-pointer">
            <option>EAT (East Africa Time)</option>
            <option>GMT (Greenwich Mean Time)</option>
            <option>PST (Pacific Standard Time)</option>
            <option>EST (Eastern Standard Time)</option>
          </select>
        </div>
      </div>

      {/* Danger Zone: Maintenance */}
      <div className="bg-amber-50 border border-amber-200 p-6 rounded-2xl flex items-start justify-between">
        <div>
          <h4 className="text-sm font-black text-amber-900 flex items-center gap-2"><AlertCircle className="w-4 h-4" /> Maintenance Mode</h4>
          <p className="text-xs font-medium text-amber-700 mt-1 max-w-lg">When active, all non-admin users will see a "Down for maintenance" screen. API requests will be paused.</p>
        </div>
        <label className="relative inline-flex items-center cursor-pointer shrink-0">
          <input type="checkbox" checked={generalConfig.maintenanceMode} onChange={e => setGeneralConfig({...generalConfig, maintenanceMode: e.target.checked})} className="sr-only peer" />
          <div className="w-11 h-6 bg-amber-200/50 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:theme-surface after:border-amber-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
        </label>
      </div>
    </div>
  );

  const renderAITab = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div>
        <h3 className="text-lg font-black text-slate-900 mb-1">AI Engine & Integrations</h3>
        <p className="text-sm font-medium text-slate-500">Configure LLM parameters, parsing strictness, and API credentials.</p>
      </div>

      <div className="theme-surface p-6 rounded-2xl border theme-border shadow-sm space-y-6">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5"><Key className="w-3.5 h-3.5 text-slate-400" /> Google Gemini API Key</label>
          <div className="flex gap-3">
            <div className="relative flex-1">
              <input 
                type={showApiKey ? 'text' : 'password'} 
                value={aiConfig.geminiKey} 
                onChange={e => setAiConfig({...aiConfig, geminiKey: e.target.value})} 
                className="w-full p-3 pr-12 theme-panel border theme-border rounded-xl focus:theme-surface focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none text-sm font-mono text-slate-900 transition-all" 
              />
              <button 
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
              >
                {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button className="px-4 theme-input text-slate-700 text-xs font-bold rounded-xl border theme-border hover:bg-[var(--color-surface-alt)] transition-colors shrink-0">Test Connection</button>
          </div>
          <p className="text-[10px] font-semibold text-slate-400 mt-1.5">Required for CV Parsing, Cover Letter Generation, and Interview Prep.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t theme-border">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5"><Bot className="w-3.5 h-3.5 text-slate-400" /> Default AI Model</label>
            <select value={aiConfig.aiModel} onChange={e => setAiConfig({...aiConfig, aiModel: e.target.value})} className="w-full p-3 theme-panel border theme-border rounded-xl focus:theme-surface focus:border-indigo-500 outline-none text-sm font-bold text-slate-900 cursor-pointer">
              <option value="gemini-2.5-flash">Gemini 2.5 Flash (Fast & Cheap)</option>
              <option value="gemini-1.5-pro">Gemini 1.5 Pro (Deep Context)</option>
            </select>
          </div>
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-bold text-slate-700">Strict JSON Parsing</label>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input type="checkbox" checked={aiConfig.strictParsing} onChange={e => setAiConfig({...aiConfig, strictParsing: e.target.checked})} className="sr-only peer" />
                <div className="w-9 h-5 bg-[var(--color-surface-alt)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:theme-surface after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>
            <p className="text-[10px] font-semibold text-slate-500 leading-relaxed">If enabled, the API strictly enforces ResponseSchema formatting to prevent frontend breaking.</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderSecurityTab = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div>
        <h3 className="text-lg font-black text-slate-900 mb-1">Security & Access Control</h3>
        <p className="text-sm font-medium text-slate-500">Protect the platform against unauthorized access and govern sessions.</p>
      </div>

      <div className="theme-surface rounded-2xl border theme-border shadow-sm overflow-hidden divide-y divide-slate-100">
        <div className="p-6 flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Smartphone className="w-4 h-4 text-blue-600" /> Require Two-Factor Authentication (2FA)</h4>
            <p className="text-xs font-medium text-slate-500 mt-1 max-w-md">Force all administrative accounts to use an authenticator app upon login.</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input type="checkbox" defaultChecked className="sr-only peer" />
            <div className="w-11 h-6 bg-[var(--color-surface-alt)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:theme-surface after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>
        
        <div className="p-6 flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Clock className="w-4 h-4 text-blue-600" /> Idle Session Timeout</h4>
            <p className="text-xs font-medium text-slate-500 mt-1 max-w-md">Automatically log users out after a period of inactivity.</p>
          </div>
          <select className="p-2 theme-panel border theme-border rounded-lg text-xs font-bold text-slate-700 outline-none cursor-pointer">
            <option>15 Minutes</option>
            <option>30 Minutes</option>
            <option>1 Hour</option>
            <option>4 Hours</option>
            <option>Never (Not Recommended)</option>
          </select>
        </div>

        <div className="p-6 flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Lock className="w-4 h-4 text-blue-600" /> Max Login Attempts</h4>
            <p className="text-xs font-medium text-slate-500 mt-1 max-w-md">Lock accounts for 30 minutes after consecutive failed attempts.</p>
          </div>
          <select className="p-2 theme-panel border theme-border rounded-lg text-xs font-bold text-slate-700 outline-none cursor-pointer">
            <option>3 Attempts</option>
            <option>5 Attempts</option>
            <option>10 Attempts</option>
          </select>
        </div>
      </div>
    </div>
  );

  const renderTeamTab = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="flex justify-between items-end">
        <div>
          <h3 className="text-lg font-black text-slate-900 mb-1">Team Management</h3>
          <p className="text-sm font-medium text-slate-500">Manage internal staff, permissions, and roles.</p>
        </div>
        <button className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl shadow-md hover:bg-slate-800 transition-all flex items-center gap-2">
          <Plus className="w-4 h-4" /> Invite Member
        </button>
      </div>

      <div className="theme-surface border theme-border rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead className="theme-panel border-b theme-border">
            <tr>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">User</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Role</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {MOCK_TEAM.map(user => (
              <tr key={user.id} className="hover:theme-panel/50 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-linear-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold shadow-sm shrink-0">
                      {user.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{user.name}</p>
                      <p className="text-xs font-medium text-slate-500">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2.5 py-1 text-[10px] font-bold rounded-md border ${
                    user.role === 'Super Admin' ? 'bg-purple-50 text-purple-700 border-purple-200' : 
                    'theme-input text-slate-700 theme-border'
                  }`}>
                    {user.role}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${user.status === 'Active' ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                      {user.status}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400 mt-1">Last seen: {user.lastActive}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <button className="text-xs font-bold text-slate-400 hover:text-blue-600 transition-colors p-2">Edit</button>
                  <button className="text-xs font-bold text-slate-400 hover:text-red-600 transition-colors p-2 ml-2"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderAuditTab = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="flex justify-between items-end">
        <div>
          <h3 className="text-lg font-black text-slate-900 mb-1">Audit Logs</h3>
          <p className="text-sm font-medium text-slate-500">Immutable ledger of platform-level administrative actions.</p>
        </div>
        <button className="px-4 py-2 theme-surface border theme-border text-slate-700 text-xs font-bold rounded-xl hover:theme-panel transition-all flex items-center gap-2 shadow-sm">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      <div className="theme-surface border theme-border rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead className="theme-panel border-b theme-border">
            <tr>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Action</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Actor / User</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Target</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {MOCK_AUDIT_LOGS.map(log => (
              <tr key={log.id} className="hover:theme-panel/50 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    {log.status === 'Success' ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <AlertCircle className="w-4 h-4 text-red-500" />}
                    <span className="text-sm font-bold text-slate-900">{log.action}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm font-medium text-slate-600">{log.user}</td>
                <td className="px-6 py-4 text-xs font-bold text-slate-500 theme-panel rounded px-2 w-max">{log.target}</td>
                <td className="px-6 py-4 text-xs font-semibold text-slate-400">{log.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col md:flex-row bg-(--body-bg) font-sans">
      
      {/* --- SIDEBAR TABS --- */}
      <div className="w-full md:w-72 theme-surface border-b md:border-b-0 md:border-r theme-border p-4 shrink-0 overflow-x-auto md:overflow-y-auto custom-scrollbar flex md:flex-col gap-2 relative z-10 shadow-[2px_0_10px_rgba(0,0,0,0.02)]">
        <div className="hidden md:block px-3 py-4 mb-2">
          <h2 className="text-xl font-black text-slate-900 tracking-tight">Settings</h2>
          <p className="text-xs font-bold text-slate-400 mt-1">Platform administration</p>
        </div>

        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`w-full text-left px-4 py-3 rounded-xl transition-all flex items-center gap-3 shrink-0 md:shrink border ${
              activeTab === tab.id 
                ? 'bg-slate-900 border-slate-900 shadow-md text-white' 
                : 'bg-transparent border-transparent text-slate-600 hover:theme-panel hover:theme-border'
            }`}
          >
            <tab.icon className={`w-5 h-5 ${activeTab === tab.id ? 'text-white' : 'text-slate-400'}`} />
            <div className="hidden md:block">
              <p className={`text-sm font-bold ${activeTab === tab.id ? 'text-white' : 'text-slate-700'}`}>{tab.label}</p>
              {activeTab === tab.id && <p className="text-[10px] font-semibold text-slate-300 mt-0.5 leading-tight">{tab.desc}</p>}
            </div>
            {/* Mobile label only */}
            <span className="block md:hidden text-sm font-bold whitespace-nowrap">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* --- CONTENT AREA --- */}
      <div className="flex-1 flex flex-col relative overflow-hidden bg-(--body-bg)">
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 lg:p-10">
          <div className="w-full">
            {activeTab === 'general' && renderGeneralTab()}
            {activeTab === 'ai' && renderAITab()}
            {activeTab === 'security' && renderSecurityTab()}
            {activeTab === 'billing' && <div className="text-slate-500 font-bold p-12 text-center border-2 border-dashed theme-border rounded-3xl">Billing integrations pending setup...</div>}
            {activeTab === 'team' && renderTeamTab()}
            {activeTab === 'audit' && renderAuditTab()}
          </div>
        </div>

        {/* --- GLOBAL ACTION FOOTER --- */}
        {['general', 'ai', 'security'].includes(activeTab) && (
          <div className="shrink-0 theme-surface border-t theme-border p-5 px-6 lg:px-10 flex justify-between items-center z-10 shadow-[0_-4px_15px_rgba(0,0,0,0.02)]">
            <p className="text-xs font-semibold text-slate-400 hidden sm:block">
              Changes apply instantly to all active sessions.
            </p>
            <div className="flex gap-3 w-full sm:w-auto justify-end">
              <button className="px-6 py-2.5 theme-surface border theme-border text-slate-600 text-sm font-bold rounded-xl hover:theme-panel transition-colors">
                Discard
              </button>
              <button 
                onClick={handleSave}
                disabled={isSaving}
                className="px-8 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-[0_4px_14px_0_rgb(37,99,235,0.39)] hover:shadow-[0_6px_20px_rgba(37,99,235,0.23)] transition-all flex items-center gap-2 disabled:opacity-70 active:scale-95"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {isSaving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}