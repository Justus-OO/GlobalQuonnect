import React, { useState, useMemo } from 'react';
import { 
  Settings, Tags, MapPin, Mail, Search, Plus, 
  Edit3, Trash2, FolderTree, Globe, Save, X, 
  CheckCircle2, AlertTriangle, Filter, Type, 
  AlignLeft, Link as LinkIcon, Image as ImageIcon, 
  Code, Eye, Send, GitMerge, ChevronDown,Zap, Edit2, Trash, Check, Copy, Download, Layers,
} from 'lucide-react';

// ============================================================================
// 1. TYPES & MOCK DATA
// ============================================================================

interface TaxonomyItem {
  id: string;
  name: string;
  type: 'Category' | 'Industry' | 'Skill';
  usageCount: number;
  status: 'Active' | 'Deprecated';
}

interface LocationItem {
  id: string;
  city: string;
  state: string;
  country: string;
  code: string;
  status: 'Active' | 'Inactive';
  jobCount: number;
}

interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  trigger: string;
  lastUpdated: string;
  status: 'Active' | 'Draft';
}

const MOCK_TAXONOMY: TaxonomyItem[] = [
  { id: 'TAX-101', name: 'Software Engineering', type: 'Category', usageCount: 4205, status: 'Active' },
  { id: 'TAX-102', name: 'Product Marketing', type: 'Category', usageCount: 892, status: 'Active' },
  { id: 'TAX-103', name: 'FinTech', type: 'Industry', usageCount: 1204, status: 'Active' },
  { id: 'TAX-104', name: 'React.js', type: 'Skill', usageCount: 8432, status: 'Active' },
  { id: 'TAX-105', name: 'AngularJS', type: 'Skill', usageCount: 112, status: 'Deprecated' },
  { id: 'TAX-106', name: 'Go (Golang)', type: 'Skill', usageCount: 3105, status: 'Active' },
];

const MOCK_LOCATIONS: LocationItem[] = [
  { id: 'LOC-001', city: 'London', state: 'England', country: 'United Kingdom', code: 'UK', status: 'Active', jobCount: 1450 },
  { id: 'LOC-002', city: 'Nairobi', state: 'Nairobi County', country: 'Kenya', code: 'KE', status: 'Active', jobCount: 890 },
  { id: 'LOC-003', city: 'San Francisco', state: 'California', country: 'United States', code: 'US', status: 'Active', jobCount: 3200 },
  { id: 'LOC-004', city: 'Berlin', state: 'Berlin', country: 'Germany', code: 'DE', status: 'Active', jobCount: 1120 },
  { id: 'LOC-005', city: 'Moscow', state: 'Moscow', country: 'Russia', code: 'RU', status: 'Inactive', jobCount: 0 },
];

const MOCK_EMAILS: EmailTemplate[] = [
  { id: 'TPL-001', name: 'User Welcome & Verification', subject: 'Welcome to GlobalKonnect! Verify your email', trigger: 'Account Creation', lastUpdated: 'Jun 10, 2026', status: 'Active' },
  { id: 'TPL-002', name: 'Password Reset Request', subject: 'Reset your GlobalKonnect Password', trigger: 'Forgot Password Flow', lastUpdated: 'May 22, 2026', status: 'Active' },
  { id: 'TPL-003', name: 'Subscription Renewal Warning', subject: 'Action Required: Your Subscription is Renewing Soon', trigger: '3 Days Before Renewal', lastUpdated: 'Apr 15, 2026', status: 'Active' },
  { id: 'TPL-004', name: 'Application Rejected (AI Template)', subject: 'Update on your application to {{company_name}}', trigger: 'Manual Reject / AI Screen', lastUpdated: 'Yesterday', status: 'Draft' },
];

// ============================================================================
// 2. MAIN COMPONENT
// ============================================================================

export default function PlatformConfiguration() {
  const [activeTab, setActiveTab] = useState<'taxonomy' | 'locations' | 'emails'>('taxonomy');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Drawer States
  const [editingEmail, setEditingEmail] = useState<EmailTemplate | null>(null);
  const [isMergingTaxonomy, setIsMergingTaxonomy] = useState(false);

  // --- Derived State ---
  const filteredTaxonomy = useMemo(() => MOCK_TAXONOMY.filter(t => t.name.toLowerCase().includes(searchQuery.toLowerCase())), [searchQuery]);
  const filteredLocations = useMemo(() => MOCK_LOCATIONS.filter(l => l.city.toLowerCase().includes(searchQuery.toLowerCase()) || l.country.toLowerCase().includes(searchQuery.toLowerCase())), [searchQuery]);
  const filteredEmails = useMemo(() => MOCK_EMAILS.filter(e => e.name.toLowerCase().includes(searchQuery.toLowerCase())), [searchQuery]);

  // ============================================================================
  // RENDER TABS
  // ============================================================================

  const renderTaxonomyTab = () => (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input 
            type="text" placeholder="Search categories, skills, or industries..."
            value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 theme-surface border theme-border rounded-xl text-sm font-semibold outline-none focus:border-blue-500 shadow-sm transition-all"
          />
        </div>
        <div className="flex gap-2 shrink-0">
          <button onClick={() => setIsMergingTaxonomy(true)} className="px-4 py-2 theme-surface text-slate-700 border theme-border hover:theme-panel text-sm font-bold rounded-xl shadow-sm transition-all flex items-center gap-2">
            <GitMerge className="w-4 h-4" /> Merge Tags
          </button>
          <button className="px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 text-sm font-bold rounded-xl shadow-md transition-all flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Item
          </button>
        </div>
      </div>

      <div className="theme-surface border theme-border rounded-3xl shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="theme-panel border-b theme-border">
            <tr>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Taxonomy Name</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Classification</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Platform Usage</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredTaxonomy.map((item) => (
              <tr key={item.id} className="hover:theme-panel transition-colors group">
                <td className="px-6 py-4">
                  <p className="text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors">{item.name}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">{item.id}</p>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded border ${
                    item.type === 'Skill' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                    item.type === 'Category' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                    'bg-amber-50 text-amber-700 border-amber-200'
                  }`}>
                    {item.type}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm font-bold text-slate-600">
                  {item.usageCount.toLocaleString()} <span className="text-[10px] font-medium text-slate-400 uppercase">Tags</span>
                </td>
                <td className="px-6 py-4">
                  <span className={`text-[10px] font-black uppercase flex items-center gap-1 ${item.status === 'Active' ? 'text-emerald-600' : 'text-red-500'}`}>
                    {item.status === 'Active' ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                    {item.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button className="p-2 text-slate-400 hover:text-blue-600 rounded-lg transition-colors"><Edit3 className="w-4 h-4" /></button>
                  <button className="p-2 text-slate-400 hover:text-red-600 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderLocationsTab = () => (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input 
            type="text" placeholder="Search cities or countries..."
            value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 theme-surface border theme-border rounded-xl text-sm font-semibold outline-none focus:border-blue-500 shadow-sm transition-all"
          />
        </div>
        <button className="px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 text-sm font-bold rounded-xl shadow-md transition-all flex items-center gap-2 shrink-0">
          <Plus className="w-4 h-4" /> Add Location
        </button>
      </div>

      <div className="theme-surface border theme-border rounded-3xl shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="theme-panel border-b theme-border">
            <tr>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">City / Region</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Country</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Active Jobs</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Availability</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider text-right">Toggle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredLocations.map((loc) => (
              <tr key={loc.id} className={`transition-colors group ${loc.status === 'Inactive' ? 'theme-panel/50 grayscale-[50%]' : 'hover:theme-panel'}`}>
                <td className="px-6 py-4">
                  <p className="text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors">{loc.city}</p>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">{loc.state}</p>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
                    <Globe className="w-4 h-4 text-slate-400" /> {loc.country} <span className="text-[10px] theme-input border theme-border px-1.5 py-0.5 rounded text-slate-500">{loc.code}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm font-bold text-slate-600">
                  {loc.jobCount.toLocaleString()}
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded border ${loc.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                    {loc.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={loc.status === 'Active'} readOnly className="sr-only peer" />
                    <div className="w-9 h-5 bg-[var(--color-surface-alt)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:theme-surface after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderEmailsTab = () => (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input 
            type="text" placeholder="Search templates..."
            value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 theme-surface border theme-border rounded-xl text-sm font-semibold outline-none focus:border-blue-500 shadow-sm transition-all"
          />
        </div>
        <button className="px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 text-sm font-bold rounded-xl shadow-md transition-all flex items-center gap-2 shrink-0">
          <Plus className="w-4 h-4" /> New Template
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredEmails.map(template => (
          <div key={template.id} className="theme-surface p-6 rounded-3xl border theme-border shadow-sm hover:shadow-md hover:border-blue-300 transition-all group flex flex-col h-full">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <Mail className="w-6 h-6" />
              </div>
              <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded border ${template.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                {template.status}
              </span>
            </div>
            <h3 className="text-lg font-black text-slate-900 mb-1">{template.name}</h3>
            <p className="text-xs font-semibold text-slate-500 mb-4 line-clamp-1 border-l-2 theme-border pl-2">Subj: {template.subject}</p>
            
            <div className="mt-auto pt-4 border-t theme-border flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Trigger Event</p>
                <p className="text-xs font-bold text-slate-700 mt-0.5"><Zap className="w-3 h-3 inline text-amber-500 mr-1" /> {template.trigger}</p>
              </div>
              <button onClick={() => setEditingEmail(template)} className="px-4 py-2 theme-input text-slate-700 hover:bg-[var(--color-surface-alt)] text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5">
                <Edit3 className="w-3.5 h-3.5" /> Edit Template
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-(--body-bg) font-sans">
      
      {/* --- HEADER & KPIs --- */}
      <div className="shrink-0 p-6 lg:px-8 border-b theme-border theme-surface z-10">
        <div className="mb-6">
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Settings className="w-6 h-6 text-blue-600" /> Platform Architecture & Master Data
          </h1>
          <p className="text-sm font-bold text-slate-400 mt-1">Configure global taxonomies, geographic locations, and system-automated emails.</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Tags & Categories', val: '1,402', icon: FolderTree, color: 'text-indigo-600 bg-indigo-50' },
            { label: 'Supported Countries', val: '194', icon: Globe, color: 'text-emerald-600 bg-emerald-50' },
            { label: 'Active Active Cities', val: '4,210', icon: MapPin, color: 'text-blue-600 bg-blue-50' },
            { label: 'Automated Emails', val: '12', icon: Mail, color: 'text-amber-600 bg-amber-50' },
          ].map((m, i) => (
            <div key={i} className="p-4 rounded-2xl border theme-border theme-panel/50 flex items-center gap-4 hover:shadow-sm transition-all cursor-default">
              <div className={`p-3 rounded-xl shrink-0 ${m.color}`}><m.icon className="w-6 h-6" /></div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{m.label}</p>
                <p className="text-2xl font-black text-slate-900 mt-0.5">{m.val}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* --- TABS --- */}
      <div className="shrink-0 theme-surface border-b theme-border px-6 lg:px-8 flex gap-2 pt-4 z-10 overflow-x-auto custom-scrollbar">
        {[
          { id: 'taxonomy', label: 'Taxonomy & Skills', icon: Tags },
          { id: 'locations', label: 'Geographic Data', icon: MapPin },
          { id: 'emails', label: 'Email Templates', icon: Mail },
        ].map(tab => (
          <button 
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-5 py-3 text-sm font-black flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-700 hover:theme-panel'
            }`}
          >
            <tab.icon className="w-4 h-4" /> {tab.label}
          </button>
        ))}
      </div>

      {/* --- CONTENT AREA --- */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-6 lg:p-8">
        {activeTab === 'taxonomy' && renderTaxonomyTab()}
        {activeTab === 'locations' && renderLocationsTab()}
        {activeTab === 'emails' && renderEmailsTab()}
      </div>

      {/* ============================================================================
          SLIDE-OUT DRAWER: EMAIL TEMPLATE EDITOR
          ============================================================================ */}
      
      {editingEmail && (
        <>
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 transition-opacity" onClick={() => setEditingEmail(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-3xl theme-surface shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            
            <div className="p-6 border-b theme-border theme-panel flex justify-between items-start shrink-0">
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1"><Mail className="w-3 h-3" /> Template Builder</span>
                <h2 className="text-xl font-black text-slate-900">{editingEmail.name}</h2>
              </div>
              <button onClick={() => setEditingEmail(null)} className="p-2 text-slate-400 hover:bg-[var(--color-surface-alt)] rounded-full transition-all"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 flex flex-col gap-6 bg-(--body-bg)">
              
              {/* Config Block */}
              <div className="theme-surface p-5 rounded-2xl border theme-border shadow-sm grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-wider mb-1.5">Email Subject Line</label>
                  <input type="text" defaultValue={editingEmail.subject} className="w-full p-3 theme-panel border theme-border rounded-xl focus:border-blue-500 outline-none text-sm font-bold text-slate-900" />
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-wider mb-1.5">System Trigger</label>
                  <input type="text" defaultValue={editingEmail.trigger} readOnly className="w-full p-3 theme-input border theme-border rounded-xl outline-none text-sm font-bold text-slate-500 cursor-not-allowed" />
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-wider mb-1.5">Status</label>
                  <select defaultValue={editingEmail.status} className="w-full p-3 theme-panel border theme-border rounded-xl focus:border-blue-500 outline-none text-sm font-bold text-slate-900 cursor-pointer">
                    <option value="Active">Active (Live)</option>
                    <option value="Draft">Draft (Disabled)</option>
                  </select>
                </div>
              </div>

              {/* Rich Text Editor Mock */}
              <div className="theme-surface border theme-border rounded-2xl shadow-sm flex flex-col flex-1 overflow-hidden min-h-[400px]">
                {/* Editor Toolbar */}
                <div className="p-2 border-b theme-border theme-panel flex flex-wrap gap-1 items-center shrink-0">
                  <select className="p-1.5 text-xs font-bold text-slate-700 theme-surface border theme-border rounded outline-none cursor-pointer">
                    <option>Paragraph</option><option>Heading 1</option><option>Heading 2</option>
                  </select>
                  <div className="w-px h-5 bg-slate-300 mx-1"></div>
                  <button className="p-1.5 text-slate-600 hover:bg-[var(--color-surface-alt)] rounded transition-colors"><Type className="w-4 h-4 font-bold" /></button>
                  <button className="p-1.5 text-slate-600 hover:bg-[var(--color-surface-alt)] rounded transition-colors italic font-serif">I</button>
                  <button className="p-1.5 text-slate-600 hover:bg-[var(--color-surface-alt)] rounded transition-colors underline">U</button>
                  <div className="w-px h-5 bg-slate-300 mx-1"></div>
                  <button className="p-1.5 text-slate-600 hover:bg-[var(--color-surface-alt)] rounded transition-colors"><AlignLeft className="w-4 h-4" /></button>
                  <button className="p-1.5 text-slate-600 hover:bg-[var(--color-surface-alt)] rounded transition-colors"><LinkIcon className="w-4 h-4" /></button>
                  <button className="p-1.5 text-slate-600 hover:bg-[var(--color-surface-alt)] rounded transition-colors"><ImageIcon className="w-4 h-4" /></button>
                  <button className="p-1.5 text-slate-600 hover:bg-[var(--color-surface-alt)] rounded transition-colors ml-auto flex items-center gap-1 text-xs font-bold"><Code className="w-3.5 h-3.5" /> HTML</button>
                </div>
                
                {/* Editor Body */}
                <div className="p-4 flex-1">
                  <textarea 
                    className="w-full h-full outline-none resize-none text-sm text-slate-700 leading-relaxed custom-scrollbar"
                    defaultValue={`Hi {{user_first_name}},\n\nWelcome to GlobalKonnect! We're thrilled to have you on board.\n\nPlease verify your email address by clicking the link below:\n{{verification_button}}\n\nIf you did not request this, please ignore this email.\n\nBest,\nThe GlobalKonnect Team`}
                  ></textarea>
                </div>

                {/* Variables Footer */}
                <div className="p-3 bg-blue-50 border-t border-blue-100 flex gap-2 overflow-x-auto custom-scrollbar shrink-0">
                  <span className="text-[10px] font-black text-blue-800 uppercase tracking-wider self-center mr-2">Available Variables:</span>
                  {['{{user_first_name}}', '{{company_name}}', '{{verification_button}}', '{{reset_link}}'].map(v => (
                    <button key={v} className="px-2 py-1 theme-surface border border-blue-200 text-blue-700 text-xs font-mono rounded hover:bg-blue-600 hover:text-white transition-colors shrink-0">
                      {v}
                    </button>
                  ))}
                </div>
              </div>

            </div>

            <div className="p-6 border-t theme-border theme-surface shrink-0 flex gap-3">
              <button className="px-6 py-3 theme-surface border theme-border hover:theme-panel text-slate-700 text-sm font-bold rounded-xl transition-all shadow-sm flex items-center gap-2">
                <Send className="w-4 h-4" /> Send Test Email
              </button>
              <button className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 active:scale-95">
                <Save className="w-4 h-4" /> Save Template
              </button>
            </div>
          </div>
        </>
      )}

    </div>
  );
}