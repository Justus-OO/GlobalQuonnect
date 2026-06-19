import React, { useState, useMemo } from 'react';
import { 
  CreditCard, DollarSign, RefreshCcw, Download, Search, 
  Filter, CheckCircle2, XCircle, Clock, Users, Briefcase, 
  Settings, Save, AlertTriangle, ChevronDown, ChevronRight,
  TrendingUp, Building2, User, Eye, X, Activity, ArrowRight, 
  Ban, Zap, Terminal, Plus, MoreVertical, Calendar, PieChart,
  Tag, Layers, ArrowUpRight
} from 'lucide-react';

// ============================================================================
// 1. TYPES & EXTENDED MOCK DATA
// ============================================================================

interface Transaction {
  id: string;
  gatewayId: string;
  user: string;
  company: string;
  amount: number;
  currency: string;
  method: 'M-Pesa' | 'Stripe' | 'PayPal';
  status: 'Success' | 'Failed' | 'Refunded' | 'Pending';
  date: string;
  category: 'SaaS License' | 'Pay-Per-Post' | 'AI Credits' | 'Profile Boost';
}

interface Subscription {
  id: string;
  user: string;
  company: string;
  tier: string;
  status: 'Active' | 'Past Due' | 'Canceled';
  mrr: number;
  renewalDate: string;
  jobsPosted: number;
  jobLimit: number | 'Unlimited';
  healthScore: number; // 0-100
}

const MOCK_TRANSACTIONS: Transaction[] = [
  { id: 'TXN-9901', gatewayId: 'OIQ82NSK29', user: 'Justus Onyiego', company: 'GlobalKonnect', amount: 25000, currency: 'KES', method: 'M-Pesa', status: 'Success', date: 'Today, 10:20 AM', category: 'SaaS License' },
  { id: 'TXN-9902', gatewayId: 'ch_3MqwEr2eZ', user: 'Sarah Jenkins', company: 'FinTech Dynamics', amount: 499, currency: 'USD', method: 'Stripe', status: 'Success', date: 'Yesterday, 02:15 PM', category: 'SaaS License' },
  { id: 'TXN-9903', gatewayId: 'OIQ82NSK33', user: 'David Kim', company: 'BrightPath HR', amount: 1500, currency: 'KES', method: 'M-Pesa', status: 'Failed', date: 'Jun 15, 09:05 AM', category: 'Pay-Per-Post' },
  { id: 'TXN-9904', gatewayId: 're_1NxlAw2eZ', user: 'Elena Rodriguez', company: 'Neural Systems', amount: 150, currency: 'USD', method: 'Stripe', status: 'Refunded', date: 'Jun 14, 11:30 AM', category: 'AI Credits' },
  { id: 'TXN-9905', gatewayId: 'PAY-1A2B3C4D', user: 'Michael Chen', company: 'CloudOps Ltd', amount: 50, currency: 'USD', method: 'PayPal', status: 'Pending', date: 'Jun 14, 08:00 AM', category: 'Profile Boost' },
  { id: 'TXN-9906', gatewayId: 'OIQ82NSK99', user: 'Aisha Patel', company: 'DevCorp', amount: 15000, currency: 'KES', method: 'M-Pesa', status: 'Success', date: 'Jun 13, 04:20 PM', category: 'SaaS License' },
];

const MOCK_SUBSCRIPTIONS: Subscription[] = [
  { id: 'SUB-101', user: 'Sarah Jenkins', company: 'FinTech Dynamics', tier: 'Enterprise', status: 'Active', mrr: 499, renewalDate: '2026-07-15', jobsPosted: 42, jobLimit: 'Unlimited', healthScore: 98 },
  { id: 'SUB-102', user: 'Justus Onyiego', company: 'GlobalKonnect', tier: 'Growth', status: 'Active', mrr: 150, renewalDate: '2026-07-01', jobsPosted: 18, jobLimit: 20, healthScore: 92 },
  { id: 'SUB-103', user: 'David Kim', company: 'BrightPath HR', tier: 'Startup', status: 'Past Due', mrr: 50, renewalDate: '2026-06-10', jobsPosted: 5, jobLimit: 5, healthScore: 45 },
  { id: 'SUB-104', user: 'Elena Rodriguez', company: 'Neural Systems', tier: 'Growth', status: 'Canceled', mrr: 0, renewalDate: 'N/A', jobsPosted: 12, jobLimit: 20, healthScore: 12 },
];

// ============================================================================
// 2. MAIN COMPONENT
// ============================================================================

export default function BillingManagement() {
  const [activeTab, setActiveTab] = useState<'transactions' | 'subscriptions' | 'pricing' | 'webhooks'>('transactions');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Advanced Filter States
  const [selectedCategory, setSelectedCategory] = useState<string>('All Categories');
  const [selectedStatus, setSelectedStatus] = useState<string>('All Statuses');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Drawer States
  const [focusedTx, setFocusedTx] = useState<Transaction | null>(null);
  const [focusedSub, setFocusedSub] = useState<Subscription | null>(null);
  const [isEditingTier, setIsEditingTier] = useState(false);

  // --- Filtering Logic ---
  const filteredTx = useMemo(() => {
    return MOCK_TRANSACTIONS.filter(tx => {
      const matchesSearch = tx.user.toLowerCase().includes(searchQuery.toLowerCase()) || tx.company.toLowerCase().includes(searchQuery.toLowerCase()) || tx.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCat = selectedCategory === 'All Categories' || tx.category === selectedCategory;
      const matchesStat = selectedStatus === 'All Statuses' || tx.status === selectedStatus;
      return matchesSearch && matchesCat && matchesStat;
    });
  }, [searchQuery, selectedCategory, selectedStatus]);

  const filteredSubs = useMemo(() => {
    return MOCK_SUBSCRIPTIONS.filter(sub => {
      const matchesSearch = sub.user.toLowerCase().includes(searchQuery.toLowerCase()) || sub.company.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStat = selectedStatus === 'All Statuses' || sub.status === selectedStatus;
      return matchesSearch && matchesStat;
    });
  }, [searchQuery, selectedStatus]);

  // --- Bulk Actions ---
  const toggleSelectAll = () => {
    if (selectedIds.size === filteredTx.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(filteredTx.map(t => t.id)));
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  // --- Render Helpers ---
  const renderTxStatus = (status: string) => {
    const styles: Record<string, string> = {
      Success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Failed: 'bg-red-50 text-red-700 border-red-200',
      Refunded: 'bg-slate-100 text-slate-700 border-slate-300',
      Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    };
    return (
      <span className={`px-2.5 py-1 text-[10px] font-black rounded-md border flex items-center gap-1.5 w-max ${styles[status]}`}>
        <div className={`w-1.5 h-1.5 rounded-full ${status === 'Success' ? 'bg-emerald-500' : status === 'Failed' ? 'bg-red-500' : status === 'Pending' ? 'bg-amber-500' : 'bg-slate-500'}`}></div>
        {status}
      </span>
    );
  };

  const renderHealthBar = (score: number) => {
    let color = 'bg-emerald-500';
    if (score < 70) color = 'bg-amber-500';
    if (score < 40) color = 'bg-red-500';
    
    return (
      <div className="flex items-center gap-2 w-full max-w-[100px]">
        <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div className={`h-full ${color} rounded-full`} style={{ width: `${score}%` }}></div>
        </div>
        <span className="text-[10px] font-bold text-slate-500">{score}</span>
      </div>
    );
  };

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-[var(--body-bg)] font-sans">
      
      {/* --- HEADER & KPIs --- */}
      <div className="shrink-0 p-6 lg:px-8 border-b border-slate-200 bg-white z-10 relative">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <CreditCard className="w-6 h-6 text-blue-600" /> Revenue & Billing
            </h1>
            <p className="text-sm font-bold text-slate-500 mt-1">Enterprise financial ledger, subscription health, and pricing governance.</p>
          </div>
          <div className="flex gap-2">
            <button className="px-4 py-2 bg-slate-50 border border-slate-200 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-100 transition-all flex items-center gap-2">
              <Calendar className="w-4 h-4" /> This Month
            </button>
            <button className="px-5 py-2 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-[0_4px_14px_0_rgb(37,99,235,0.39)] hover:bg-blue-700 transition-all flex items-center gap-2">
              <Download className="w-4 h-4" /> Export Ledger
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Monthly Recurring (MRR)', val: 'KES 1.24M', trend: '+14%', icon: TrendingUp, color: 'text-emerald-600 bg-emerald-50' },
            { label: 'Avg Revenue Per User', val: 'KES 8,450', trend: '+2.4%', icon: PieChart, color: 'text-indigo-600 bg-indigo-50' },
            { label: 'Failed Payments (30d)', val: 'KES 45k', trend: '-1.2%', icon: AlertTriangle, color: 'text-amber-600 bg-amber-50' },
            { label: 'Active Subscriptions', val: '142', trend: '+5%', icon: Users, color: 'text-blue-600 bg-blue-50' },
          ].map((m, i) => (
            <div key={i} className="p-5 rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col justify-between hover:border-blue-300 transition-all group">
              <div className="flex justify-between items-start mb-3">
                <div className={`p-2.5 rounded-xl ${m.color} group-hover:scale-110 transition-transform`}><m.icon className="w-5 h-5" /></div>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-md flex items-center gap-0.5 ${m.trend.startsWith('+') ? 'bg-emerald-50 text-emerald-700' : 'bg-emerald-50 text-emerald-700'}`}>
                  {m.trend.startsWith('+') ? <ArrowUpRight className="w-3 h-3" /> : null} {m.trend}
                </span>
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900 tracking-tight">{m.val}</p>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mt-1">{m.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* --- TABS --- */}
      <div className="shrink-0 bg-white border-b border-slate-200 px-6 lg:px-8 flex gap-6 pt-2 z-10 overflow-x-auto custom-scrollbar">
        {[
          { id: 'transactions', label: 'Transaction Ledger' },
          { id: 'subscriptions', label: 'Subscription Health' },
          { id: 'pricing', label: 'Pricing Engine' },
          { id: 'webhooks', label: 'Gateway Logs' },
        ].map(tab => (
          <button 
            key={tab.id}
            onClick={() => { setActiveTab(tab.id as any); setSelectedCategory('All Categories'); setSelectedStatus('All Statuses'); }}
            className={`pb-4 text-sm font-black transition-all whitespace-nowrap relative ${
              activeTab === tab.id ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab.label}
            {activeTab === tab.id && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 rounded-t-full"></div>}
          </button>
        ))}
      </div>

      {/* --- SPLIT PANE WORKSPACE --- */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT SIDEBAR: FILTERS & CATEGORIES (Only for Tx/Subs) */}
        {['transactions', 'subscriptions'].includes(activeTab) && (
          <div className="w-64 bg-white border-r border-slate-200 p-5 overflow-y-auto hidden md:block shrink-0">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5"><Filter className="w-3.5 h-3.5" /> Advanced Filters</h3>
            
            <div className="space-y-6">
              {/* Search */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input 
                  type="text" placeholder="Search entity..."
                  value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-500 transition-all"
                />
              </div>

              {/* Product Categories (Transactions Only) */}
              {activeTab === 'transactions' && (
                <div>
                  <h4 className="text-xs font-bold text-slate-900 mb-3 flex items-center gap-1.5"><Layers className="w-4 h-4 text-blue-500" /> Product Category</h4>
                  <div className="space-y-1">
                    {['All Categories', 'SaaS License', 'Pay-Per-Post', 'AI Credits', 'Profile Boost'].map(cat => (
                      <button 
                        key={cat} onClick={() => setSelectedCategory(cat)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-between ${selectedCategory === cat ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50'}`}
                      >
                        {cat}
                        {cat !== 'All Categories' && <span className="text-[10px] bg-white px-1.5 rounded-md border border-slate-200">{MOCK_TRANSACTIONS.filter(t => t.category === cat).length}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Status Filter */}
              <div>
                <h4 className="text-xs font-bold text-slate-900 mb-3 flex items-center gap-1.5"><Tag className="w-4 h-4 text-emerald-500" /> Status</h4>
                <div className="space-y-1">
                  {['All Statuses', 'Success', 'Failed', 'Pending', 'Refunded', 'Active', 'Past Due', 'Canceled']
                    .filter(s => activeTab === 'transactions' ? !['Active', 'Past Due', 'Canceled'].includes(s) : !['Success', 'Failed', 'Pending', 'Refunded'].includes(s))
                    .map(stat => (
                    <button 
                      key={stat} onClick={() => setSelectedStatus(stat)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${selectedStatus === stat ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50'}`}
                    >
                      {stat}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* RIGHT PANE: DATA GRID */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-[var(--body-bg)]">
          
          {/* TAB 1: TRANSACTIONS PRO GRID */}
          {activeTab === 'transactions' && (
            <div className="space-y-4">
              {/* Bulk Action Ribbon */}
              {selectedIds.size > 0 && (
                <div className="bg-blue-600 text-white px-4 py-2.5 rounded-2xl flex items-center justify-between animate-in slide-in-from-top-2 shadow-lg">
                  <span className="text-sm font-bold flex items-center gap-2"><CheckCircle2 className="w-5 h-5" /> {selectedIds.size} records selected</span>
                  <div className="flex gap-2">
                    <button className="px-3 py-1.5 bg-blue-500 hover:bg-blue-400 rounded-lg text-xs font-bold transition-colors">Export Selected</button>
                    <button className="px-3 py-1.5 bg-white text-red-600 rounded-lg text-xs font-bold shadow-sm transition-colors">Bulk Refund</button>
                  </div>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-4 w-12 text-center">
                        <input type="checkbox" checked={selectedIds.size === filteredTx.length && filteredTx.length > 0} onChange={toggleSelectAll} className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer" />
                      </th>
                      <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Transaction Identity</th>
                      <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Category & Method</th>
                      <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Amount</th>
                      <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Status & Date</th>
                      <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTx.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50 transition-colors group">
                        <td className="px-4 py-4 text-center">
                          <input type="checkbox" checked={selectedIds.has(tx.id)} onChange={() => toggleSelect(tx.id)} className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer" />
                        </td>
                        <td className="px-4 py-4 cursor-pointer" onClick={() => setFocusedTx(tx)}>
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-200 flex items-center justify-center text-slate-600 font-black shrink-0">{tx.company.charAt(0)}</div>
                            <div>
                              <p className="text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors">{tx.company}</p>
                              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{tx.id} • {tx.user}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 cursor-pointer" onClick={() => setFocusedTx(tx)}>
                          <span className="px-2 py-1 bg-slate-100 text-slate-700 text-[10px] font-bold rounded-md border border-slate-200 mb-1 block w-max">{tx.category}</span>
                          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1"><CreditCard className="w-3 h-3" /> {tx.method}</span>
                        </td>
                        <td className="px-4 py-4 cursor-pointer" onClick={() => setFocusedTx(tx)}>
                          <p className="text-sm font-black text-slate-900">{tx.currency} {tx.amount.toLocaleString()}</p>
                        </td>
                        <td className="px-4 py-4 cursor-pointer" onClick={() => setFocusedTx(tx)}>
                          <div className="mb-1">{renderTxStatus(tx.status)}</div>
                          <span className="text-[10px] font-bold text-slate-400">{tx.date}</span>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <button onClick={() => setFocusedTx(tx)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><MoreVertical className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredTx.length === 0 && (
                  <div className="p-12 text-center text-slate-500 text-sm font-bold">No transactions found matching your filters.</div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: SUBSCRIPTION HEALTH */}
          {activeTab === 'subscriptions' && (
            <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Account Entity</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Plan & Status</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Financials</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Usage & Health</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSubs.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-6 py-4 cursor-pointer" onClick={() => setFocusedSub(sub)}>
                        <p className="text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors">{sub.company}</p>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">{sub.user}</p>
                      </td>
                      <td className="px-6 py-4 cursor-pointer" onClick={() => setFocusedSub(sub)}>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`w-2 h-2 rounded-full ${sub.status === 'Active' ? 'bg-emerald-500' : sub.status === 'Past Due' ? 'bg-amber-500' : 'bg-red-500'}`}></span>
                          <span className="text-sm font-bold text-slate-900">{sub.tier}</span>
                        </div>
                        <span className="text-[10px] font-bold text-slate-400">{sub.status}</span>
                      </td>
                      <td className="px-6 py-4 cursor-pointer" onClick={() => setFocusedSub(sub)}>
                        <p className="text-sm font-black text-slate-900">${sub.mrr.toLocaleString()} <span className="text-[10px] font-bold text-slate-400 uppercase">MRR</span></p>
                        <p className="text-[10px] font-semibold text-slate-500 mt-0.5">Renews {sub.renewalDate}</p>
                      </td>
                      <td className="px-6 py-4 cursor-pointer" onClick={() => setFocusedSub(sub)}>
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[10px] font-bold text-slate-600">{sub.jobsPosted} / {sub.jobLimit} Quota</span>
                          {renderHealthBar(sub.healthScore)}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => setFocusedSub(sub)} className="px-3 py-1.5 bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-200 rounded-lg text-xs font-bold transition-colors shadow-sm">Manage</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: PRICING MODELS (SaaS Configuration) */}
          {activeTab === 'pricing' && (
            <div className="max-w-6xl">
              <div className="flex justify-end mb-6">
                <div className="bg-slate-200 p-1 rounded-xl flex items-center w-max">
                  <button className="px-4 py-1.5 bg-white text-slate-900 text-xs font-black rounded-lg shadow-sm">Monthly Billed</button>
                  <button className="px-4 py-1.5 text-slate-500 hover:text-slate-700 text-xs font-black rounded-lg">Annually (-20%)</button>
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {[
                  { name: 'Startup', price: '$49', limit: '5 Active Jobs', isPopular: false, features: ['Basic Analytics', 'Email Support', 'Standard Visibility'] },
                  { name: 'Growth', price: '$149', limit: '20 Active Jobs', isPopular: true, features: ['AI Screening Engine', 'Priority Support', 'Featured Listings', 'Team Accounts'] },
                  { name: 'Enterprise', price: 'Custom', limit: 'Unlimited', isPopular: false, features: ['Dedicated Account Manager', 'Custom API Access', 'White-labeling', 'SLA Guarantee'] },
                ].map((tier, i) => (
                  <div key={i} className={`bg-white rounded-3xl p-8 flex flex-col relative transition-all ${tier.isPopular ? 'border-2 border-blue-600 shadow-xl scale-105 z-10' : 'border border-slate-200 shadow-sm hover:border-slate-300'}`}>
                    {tier.isPopular && <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-blue-600 text-white px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm">Most Popular</div>}
                    
                    <h4 className="text-xl font-black text-slate-900 mb-2">{tier.name}</h4>
                    <div className="mb-6">
                      <span className="text-4xl font-black text-slate-900">{tier.price}</span>
                      {tier.price !== 'Custom' && <span className="text-xs font-bold text-slate-400">/mo</span>}
                    </div>
                    
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 mb-6">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Quota</span>
                      <span className="text-sm font-bold text-slate-800">{tier.limit}</span>
                    </div>

                    <ul className="space-y-4 mb-8 flex-1">
                      {tier.features.map((f, idx) => (
                        <li key={idx} className="text-sm font-semibold text-slate-600 flex items-center gap-3">
                          <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0" /> {f}
                        </li>
                      ))}
                    </ul>
                    
                    <button onClick={() => setIsEditingTier(true)} className={`w-full py-3 font-bold rounded-xl text-sm transition-colors ${tier.isPopular ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                      Edit Configuration
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: WEBHOOK LOGS */}
          {activeTab === 'webhooks' && (
            <div className="bg-[var(--color-slate-800)] rounded-2xl shadow-xl overflow-hidden font-mono text-xs max-w-5xl border border-slate-800">
              <div className="bg-slate-900 p-4 border-b border-slate-800 flex justify-between items-center">
                <div className="flex gap-2 items-center">
                  <div className="w-3 h-3 rounded-full bg-red-500"></div>
                  <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                  <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                  <span className="ml-2 text-slate-400 font-bold tracking-wider flex items-center gap-2"><Terminal className="w-3.5 h-3.5" /> /var/log/payment-gateways</span>
                </div>
                <button className="text-slate-400 hover:text-white flex items-center gap-1"><RefreshCcw className="w-3 h-3" /> Tail Logs</button>
              </div>
              <div className="p-4 space-y-1">
                {[
                  { id: 'EVT-001', gateway: 'Stripe', type: 'charge.succeeded', status: 200, time: '10:24:11' },
                  { id: 'EVT-002', gateway: 'Stripe', type: 'invoice.payment_failed', status: 402, time: '09:12:44' },
                  { id: 'EVT-003', gateway: 'M-Pesa', type: 'stk_callback', status: 200, time: '08:45:00' },
                ].map((log, i) => (
                  <div key={i} className="flex gap-4 hover:bg-white/5 py-1 px-2 rounded transition-colors group">
                    <span className="text-slate-500">[{log.time}]</span>
                    <span className={`w-10 font-bold ${log.status === 200 ? 'text-emerald-400' : 'text-red-400'}`}>{log.status}</span>
                    <span className="text-purple-400 w-20">[{log.gateway}]</span>
                    <span className="text-slate-300">Received webhook event <span className="text-blue-300">{log.type}</span></span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ============================================================================
          SLIDE-OUT DRAWERS (TRANSACTIONS, SUBSCRIPTIONS, PRICING)
          ============================================================================ */}
      
      {/* Transaction Details Drawer */}
      {focusedTx && (
        <>
          <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-sm z-40 transition-opacity" onClick={() => setFocusedTx(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-start shrink-0">
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1"><DollarSign className="w-3 h-3" /> Transaction Invoice</span>
                <h2 className="text-xl font-black text-slate-900 font-mono">{focusedTx.id}</h2>
              </div>
              <button onClick={() => setFocusedTx(null)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full transition-all"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="text-center p-8 bg-slate-50 rounded-3xl border border-slate-100 shadow-inner">
                <p className="text-sm font-black text-slate-400 mb-1 uppercase tracking-wider">Total Billed</p>
                <p className="text-5xl font-black text-slate-900 mb-4">{focusedTx.currency} {focusedTx.amount.toLocaleString()}</p>
                <div className="flex justify-center">{renderTxStatus(focusedTx.status)}</div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
                <div className="flex justify-between items-center pb-4 border-b border-slate-100"><span className="text-xs font-bold text-slate-500">Gateway Ref</span><span className="text-sm font-black text-slate-900 font-mono">{focusedTx.gatewayId}</span></div>
                <div className="flex justify-between items-center pb-4 border-b border-slate-100"><span className="text-xs font-bold text-slate-500">Entity</span><span className="text-sm font-black text-slate-900">{focusedTx.company}</span></div>
                <div className="flex justify-between items-center pb-4 border-b border-slate-100"><span className="text-xs font-bold text-slate-500">Authorized By</span><span className="text-sm font-bold text-slate-700">{focusedTx.user}</span></div>
                <div className="flex justify-between items-center pb-4 border-b border-slate-100"><span className="text-xs font-bold text-slate-500">Product Line</span><span className="text-xs font-black bg-blue-50 text-blue-700 px-2 py-1 rounded">{focusedTx.category}</span></div>
                <div className="flex justify-between items-center"><span className="text-xs font-bold text-slate-500">Timestamp</span><span className="text-xs font-bold text-slate-900">{focusedTx.date}</span></div>
              </div>

              {focusedTx.status === 'Success' && (
                <div className="bg-red-50 border border-red-100 p-5 rounded-2xl">
                  <h4 className="text-sm font-black text-red-900 mb-1 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> Issue Refund</h4>
                  <p className="text-xs font-semibold text-red-700 mb-4 leading-relaxed">Reverses the transaction back to the original payment method. Associated licenses or credits will be revoked immediately.</p>
                  <button className="w-full py-2.5 bg-white text-red-600 border border-red-200 font-black text-xs uppercase tracking-wider rounded-xl hover:bg-red-600 hover:text-white transition-colors shadow-sm">
                    Confirm & Refund {focusedTx.currency} {focusedTx.amount}
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Subscription Details Drawer */}
      {focusedSub && (
        <>
          <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 transition-opacity" onClick={() => setFocusedSub(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-start shrink-0">
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1"><Building2 className="w-3 h-3" /> Account Subscription</span>
                <h2 className="text-xl font-black text-slate-900">{focusedSub.company}</h2>
              </div>
              <button onClick={() => setFocusedSub(null)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full transition-all"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              <div className="flex items-center justify-between p-5 bg-white border-2 border-blue-100 rounded-2xl shadow-sm">
                <div>
                  <p className="text-[10px] font-black text-blue-400 uppercase tracking-wider mb-1">Active Plan</p>
                  <p className="text-xl font-black text-blue-900">{focusedSub.tier} Tier</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black text-slate-900">${focusedSub.mrr}/mo</p>
                  <p className="text-[10px] font-bold text-slate-400">Renews {focusedSub.renewalDate}</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-900 mb-2">Override Subscription Plan</label>
                <select defaultValue={focusedSub.tier} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:bg-white focus:border-blue-500 shadow-sm cursor-pointer">
                  <option value="Startup">Startup ($49/mo)</option>
                  <option value="Growth">Growth ($149/mo)</option>
                  <option value="Enterprise">Enterprise (Custom)</option>
                </select>
                <p className="text-[10px] font-semibold text-slate-500 mt-2">Proration will be automatically calculated on the next invoice.</p>
              </div>

              <div className="bg-indigo-50 border border-indigo-100 p-5 rounded-2xl">
                <h4 className="text-sm font-black text-indigo-900 mb-1">Add Job Listing Quota</h4>
                <p className="text-xs font-medium text-indigo-700 mb-4">Manually grant temporary job credits to this account without altering their base MRR tier.</p>
                <div className="flex gap-2">
                  <input type="number" placeholder="5" className="w-24 p-2.5 text-center border border-indigo-200 bg-white rounded-xl outline-none font-bold text-sm text-indigo-900" />
                  <button className="flex-1 bg-indigo-600 text-white font-black uppercase tracking-wider text-xs rounded-xl hover:bg-indigo-700 shadow-sm transition-colors">Grant Credits</button>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <button className="w-full py-3.5 bg-white text-red-600 border border-red-200 font-black text-xs uppercase tracking-wider rounded-xl hover:bg-red-50 hover:border-red-300 transition-colors shadow-sm flex items-center justify-center gap-2">
                  <Ban className="w-4 h-4" /> Cancel Account Subscription
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Edit Pricing Config Drawer */}
      {isEditingTier && (
        <>
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 transition-opacity" onClick={() => setIsEditingTier(false)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-start shrink-0">
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1"><Settings className="w-3 h-3" /> SaaS Engine</span>
                <h2 className="text-xl font-black text-slate-900">Edit Pricing Model</h2>
              </div>
              <button onClick={() => setIsEditingTier(false)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full transition-all"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Plan Name</label>
                <input type="text" defaultValue="Growth" className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:border-blue-500 outline-none text-sm font-bold shadow-sm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Monthly Price</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                    <input type="text" defaultValue="149" className="w-full pl-7 p-3 bg-white border border-slate-200 rounded-xl focus:border-blue-500 outline-none text-sm font-bold shadow-sm" />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Job Quota</label>
                  <input type="number" defaultValue="20" className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:border-blue-500 outline-none text-sm font-bold shadow-sm" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 flex justify-between">
                  Marketing Features <span className="text-slate-400 font-medium normal-case">Comma separated</span>
                </label>
                <textarea rows={4} defaultValue="AI Screening Engine, Priority Support, Featured Listings, Team Accounts" className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:border-blue-500 outline-none text-sm font-medium shadow-sm resize-none custom-scrollbar"></textarea>
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 bg-white flex justify-end gap-3 shrink-0">
              <button onClick={() => setIsEditingTier(false)} className="px-6 py-3 text-sm font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors">Cancel</button>
              <button className="flex-1 py-3 bg-blue-600 text-white text-sm font-black rounded-xl shadow-md hover:bg-blue-700 transition-all flex items-center justify-center gap-2">Save Plan Config</button>
            </div>
          </div>
        </>
      )}

    </div>
  );
}