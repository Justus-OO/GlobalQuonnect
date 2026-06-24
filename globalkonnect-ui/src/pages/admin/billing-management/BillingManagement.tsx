import React, { useState, useMemo, useEffect } from 'react';
import { 
  CreditCard, DollarSign, RefreshCcw, Download, Search, 
  Filter, CheckCircle2, XCircle, Clock, Users, Briefcase, 
  Settings, Save, AlertTriangle, ChevronDown, ChevronRight,
  TrendingUp, Building2, User, Eye, X, Activity, ArrowRight, 
  Ban, Zap, Terminal, Plus, MoreVertical, Calendar, PieChart,
  Tag, Layers, ArrowUpRight, Loader2
} from 'lucide-react';

// Replace with your actual import path
import { AdminService } from '../../../api/admin.service'; 
// Replace with your actual UI notify path
import { notify } from '../../../utils/ui'; 

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function BillingManagement() {
  const [activeTab, setActiveTab] = useState<'transactions' | 'subscriptions' | 'pricing' | 'webhooks'>('transactions');
  
  // --- Global States ---
  const [kpis, setKpis] = useState<any>(null);
  const [loadingKpis, setLoadingKpis] = useState(true);

  // --- Filter States ---
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All Categories');
  const [selectedStatus, setSelectedStatus] = useState<string>('All Statuses');
  
  // --- Data States ---
  const [transactions, setTransactions] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [pricingPlans, setPricingPlans] = useState<any[]>([]);
  const [gatewayLogs, setGatewayLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // --- Selection & Modals ---
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [focusedTx, setFocusedTx] = useState<any | null>(null);
  const [focusedSub, setFocusedSub] = useState<any | null>(null);
  const [editingPlan, setEditingPlan] = useState<any | null>(null);
  
  // Sub-drawer form states
  const [planOverride, setPlanOverride] = useState('');
  const [grantCreditsValue, setGrantCreditsValue] = useState('');
  const [refundReason, setRefundReason] = useState('');

  // ============================================================================
  // DATA FETCHING
  // ============================================================================

  // Fetch top-level KPIs on mount
  useEffect(() => {
    const fetchKPIs = async () => {
      try {
        const data = await AdminService.Billing.getDashboard();
        setKpis(data.KPIs);
      } catch (err) {
        console.error("Failed to load KPIs", err);
      } finally {
        setLoadingKpis(false);
      }
    };
    fetchKPIs();
  }, []);

  // Fetch tab-specific data when tab or filters change
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        if (activeTab === 'transactions') {
          const data = await AdminService.Billing.listTransactions({
            search: searchQuery,
            category: selectedCategory === 'All Categories' ? undefined : selectedCategory,
            status: selectedStatus === 'All Statuses' ? undefined : selectedStatus
          });
          setTransactions(data || []);
        } 
        else if (activeTab === 'subscriptions') {
          const data = await AdminService.Billing.listSubscriptions({
            search: searchQuery,
            status: selectedStatus === 'All Statuses' ? undefined : selectedStatus
          });
          setSubscriptions(data || []);
        }
        else if (activeTab === 'pricing') {
          const data = await AdminService.Billing.listPricingPlans(false);
          setPricingPlans(data || []);
        }
        else if (activeTab === 'webhooks') {
          const data = await AdminService.Billing.listGatewayLogs();
          setGatewayLogs(data || []);
        }
      } catch (err) {
        notify({ type: 'error', title: 'Error', message: 'Failed to fetch data' });
      } finally {
        setLoading(false);
      }
    };

    // Debounce search slightly
    const timer = setTimeout(() => {
      fetchData();
    }, 300);
    return () => clearTimeout(timer);
  }, [activeTab, searchQuery, selectedCategory, selectedStatus]);

  // ============================================================================
  // ACTION HANDLERS
  // ============================================================================

  const handleExportLedger = async () => {
    try {
      await AdminService.Billing.exportLedger();
      notify({ type: 'success', title: 'Export Started', message: 'Your ledger is downloading.' });
    } catch (err) {
      notify({ type: 'error', title: 'Export Failed', message: 'Could not generate export.' });
    }
  };

  const handleBulkRefund = async () => {
    if (!window.confirm(`Are you sure you want to refund ${selectedIds.size} transactions?`)) return;
    try {
      await AdminService.Billing.bulkTransactions({ ids: Array.from(selectedIds), action: 'refund' });
      notify({ type: 'success', title: 'Refund Processed', message: `Successfully refunded ${selectedIds.size} transactions.` });
      setSelectedIds(new Set());
      setSearchQuery(''); // trigger refetch
    } catch (err) {
      notify({ type: 'error', title: 'Bulk Refund Failed', message: 'An error occurred during bulk refund.' });
    }
  };

  const handleSingleRefund = async () => {
    if (!focusedTx) return;
    try {
      await AdminService.Billing.refundTransaction(focusedTx.id, { reason: refundReason || 'Administrative Refund' });
      notify({ type: 'success', title: 'Refunded', message: `Transaction ${focusedTx.id} refunded.` });
      setFocusedTx(null);
      setRefundReason('');
      setSearchQuery(''); // refetch trigger
    } catch (err) {
      notify({ type: 'error', title: 'Refund Failed', message: 'Could not process refund.' });
    }
  };

  const handleUpdatePlan = async () => {
    if (!focusedSub || !planOverride) return;
    try {
      await AdminService.Billing.updatePlan(focusedSub.companyId, { tier: planOverride });
      notify({ type: 'success', title: 'Plan Updated', message: `Account moved to ${planOverride} tier.` });
      setFocusedSub(null);
      setSearchQuery(''); 
    } catch (err) {
      notify({ type: 'error', title: 'Update Failed', message: 'Could not change subscription plan.' });
    }
  };

  const handleGrantCredits = async () => {
    if (!focusedSub || !grantCreditsValue) return;
    try {
      await AdminService.Billing.grantCredits(focusedSub.companyId, { jobCredits: parseInt(grantCreditsValue), aiTokens: 0 });
      notify({ type: 'success', title: 'Credits Granted', message: `Added ${grantCreditsValue} credits to account.` });
      setGrantCreditsValue('');
      setFocusedSub(null);
      setSearchQuery('');
    } catch (err) {
      notify({ type: 'error', title: 'Grant Failed', message: 'Could not add credits.' });
    }
  };

  const handleCancelSubscription = async () => {
    if (!focusedSub || !window.confirm('Are you absolutely sure you want to cancel this subscription?')) return;
    try {
      await AdminService.Billing.cancelSubscription(focusedSub.companyId);
      notify({ type: 'success', title: 'Subscription Canceled', message: 'Account has been terminated.' });
      setFocusedSub(null);
      setSearchQuery('');
    } catch (err) {
      notify({ type: 'error', title: 'Cancellation Failed', message: 'Could not cancel account.' });
    }
  };

  // --- Selection ---
  const toggleSelectAll = () => {
    if (selectedIds.size === transactions.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(transactions.map(t => t.id)));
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
      Refunded: 'theme-input text-slate-700 border-slate-300',
      Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    };
    return (
      <span className={`px-2.5 py-1 text-[10px] font-black rounded-md border flex items-center gap-1.5 w-max ${styles[status] || styles.Pending}`}>
        <div className={`w-1.5 h-1.5 rounded-full ${status === 'Success' ? 'bg-emerald-500' : status === 'Failed' ? 'bg-red-500' : status === 'Pending' ? 'bg-amber-500' : 'theme-panel'}`}></div>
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
        <div className="flex-1 h-1.5 theme-input rounded-full overflow-hidden">
          <div className={`h-full ${color} rounded-full`} style={{ width: `${score}%` }}></div>
        </div>
        <span className="text-[10px] font-bold text-slate-500">{score}</span>
      </div>
    );
  };

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-(--body-bg) font-sans">
      
      {/* --- HEADER & KPIs --- */}
      <div className="shrink-0 p-6 lg:px-8 border-b theme-border theme-surface z-10 relative">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <CreditCard className="w-6 h-6 text-blue-600" /> Revenue & Billing
            </h1>
            <p className="text-sm font-bold text-slate-500 mt-1">Enterprise financial ledger, subscription health, and pricing governance.</p>
          </div>
          <div className="flex gap-2">
            <button className="px-4 py-2 theme-panel border theme-border text-slate-700 text-sm font-bold rounded-xl hover:theme-input transition-all flex items-center gap-2">
              <Calendar className="w-4 h-4" /> This Month
            </button>
            <button onClick={handleExportLedger} className="px-5 py-2 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-[0_4px_14px_0_rgb(37,99,235,0.39)] hover:bg-blue-700 transition-all flex items-center gap-2">
              <Download className="w-4 h-4" /> Export Ledger
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Monthly Recurring (MRR)', val: kpis?.MRR || '--', trend: '+14%', icon: TrendingUp, color: 'text-emerald-600 bg-emerald-50' },
            { label: 'Avg Revenue Per User', val: kpis?.ARPU || '--', trend: '+2.4%', icon: PieChart, color: 'text-indigo-600 bg-indigo-50' },
            { label: 'Failed Payments (30d)', val: kpis?.FailedPayments30d || '--', trend: '-1.2%', icon: AlertTriangle, color: 'text-amber-600 bg-amber-50' },
            { label: 'Active Subscriptions', val: kpis?.ActiveSubscriptions || '--', trend: '+5%', icon: Users, color: 'text-blue-600 bg-blue-50' },
          ].map((m, i) => (
            <div key={i} className="p-5 rounded-2xl border theme-border theme-surface shadow-sm flex flex-col justify-between hover:border-blue-300 transition-all group">
              <div className="flex justify-between items-start mb-3">
                <div className={`p-2.5 rounded-xl ${m.color} group-hover:scale-110 transition-transform`}><m.icon className="w-5 h-5" /></div>
                {!loadingKpis && (
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-md flex items-center gap-0.5 ${m.trend.startsWith('+') ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                    {m.trend.startsWith('+') ? <ArrowUpRight className="w-3 h-3" /> : null} {m.trend}
                  </span>
                )}
              </div>
              <div>
                {loadingKpis ? <div className="h-8 w-24 bg-slate-200 animate-pulse rounded mb-1"></div> : <p className="text-2xl font-black text-slate-900 tracking-tight">{m.val}</p>}
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mt-1">{m.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* --- TABS --- */}
      <div className="shrink-0 theme-surface border-b theme-border px-6 lg:px-8 flex gap-6 pt-2 z-10 overflow-x-auto custom-scrollbar">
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
        
        {/* LEFT SIDEBAR: FILTERS */}
        {['transactions', 'subscriptions'].includes(activeTab) && (
          <div className="w-64 theme-surface border-r theme-border p-5 overflow-y-auto hidden md:block shrink-0">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5"><Filter className="w-3.5 h-3.5" /> Advanced Filters</h3>
            
            <div className="space-y-6">
              {/* Search */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input 
                  type="text" placeholder="Search entity..."
                  value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 theme-panel border theme-border rounded-xl text-xs font-semibold outline-none focus:theme-surface focus:border-blue-500 transition-all"
                />
              </div>

              {/* Product Categories (Transactions Only) */}
              {activeTab === 'transactions' && (
                <div>
                  <h4 className="text-xs font-bold text-slate-900 mb-3 flex items-center gap-1.5"><Layers className="w-4 h-4 text-blue-500" /> Product Category</h4>
                  <div className="space-y-1">
                    {['All Categories', 'SaaS License', 'Pay Per Post', 'AI Credits', 'Boost'].map(cat => (
                      <button 
                        key={cat} onClick={() => setSelectedCategory(cat)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-between ${selectedCategory === cat ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:theme-panel'}`}
                      >
                        {cat}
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
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${selectedStatus === stat ? 'theme-input text-slate-900' : 'text-slate-600 hover:theme-panel'}`}
                    >
                      {stat}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* RIGHT PANE: DATA GRIDS */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-(--body-bg) relative">
          
          {loading && (
            <div className="absolute inset-0 bg-white/50 backdrop-blur-[1px] z-20 flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
          )}

          {/* TAB 1: TRANSACTIONS */}
          {activeTab === 'transactions' && (
            <div className="space-y-4">
              {/* Bulk Action Ribbon */}
              {selectedIds.size > 0 && (
                <div className="bg-blue-600 text-white px-4 py-2.5 rounded-2xl flex items-center justify-between animate-in slide-in-from-top-2 shadow-lg">
                  <span className="text-sm font-bold flex items-center gap-2"><CheckCircle2 className="w-5 h-5" /> {selectedIds.size} records selected</span>
                  <div className="flex gap-2">
                    <button onClick={handleBulkRefund} className="px-3 py-1.5 theme-surface text-red-600 rounded-lg text-xs font-bold shadow-sm transition-colors">Bulk Refund</button>
                  </div>
                </div>
              )}

              <div className="theme-surface border theme-border rounded-3xl shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead className="theme-panel border-b theme-border">
                    <tr>
                      <th className="px-4 py-4 w-12 text-center">
                        <input type="checkbox" checked={selectedIds.size === transactions.length && transactions.length > 0} onChange={toggleSelectAll} className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer" />
                      </th>
                      <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Transaction Identity</th>
                      <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Category & Method</th>
                      <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Amount</th>
                      <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Status & Date</th>
                      <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {transactions.map((tx) => (
                      <tr key={tx.id} className="hover:theme-panel transition-colors group">
                        <td className="px-4 py-4 text-center">
                          <input type="checkbox" checked={selectedIds.has(tx.id)} onChange={() => toggleSelect(tx.id)} className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer" />
                        </td>
                        <td className="px-4 py-4 cursor-pointer" onClick={() => setFocusedTx(tx)}>
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-linear-to-br from-slate-100 to-slate-200 border theme-border flex items-center justify-center text-slate-600 font-black shrink-0">{tx.company?.charAt(0) || 'C'}</div>
                            <div>
                              <p className="text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors">{tx.company}</p>
                              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{tx.id} • {tx.user}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 cursor-pointer" onClick={() => setFocusedTx(tx)}>
                          <span className="px-2 py-1 theme-input text-slate-700 text-[10px] font-bold rounded-md border theme-border mb-1 block w-max">{tx.category}</span>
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
                {!loading && transactions.length === 0 && (
                  <div className="p-12 text-center text-slate-500 text-sm font-bold">No transactions found matching your filters.</div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: SUBSCRIPTION HEALTH */}
          {activeTab === 'subscriptions' && (
            <div className="theme-surface border theme-border rounded-3xl shadow-sm overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead className="theme-panel border-b theme-border">
                  <tr>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Account Entity</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Plan & Status</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Financials</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Usage & Health</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subscriptions.map((sub) => (
                    <tr key={sub.id} className="hover:theme-panel transition-colors group">
                      <td className="px-6 py-4 cursor-pointer" onClick={() => {setFocusedSub(sub); setPlanOverride(sub.tier);}}>
                        <p className="text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors">{sub.company}</p>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">{sub.user}</p>
                      </td>
                      <td className="px-6 py-4 cursor-pointer" onClick={() => {setFocusedSub(sub); setPlanOverride(sub.tier);}}>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`w-2 h-2 rounded-full ${sub.status === 'Active' ? 'bg-emerald-500' : sub.status === 'Past Due' ? 'bg-amber-500' : 'bg-red-500'}`}></span>
                          <span className="text-sm font-bold text-slate-900">{sub.tier}</span>
                        </div>
                        <span className="text-[10px] font-bold text-slate-400">{sub.status}</span>
                      </td>
                      <td className="px-6 py-4 cursor-pointer" onClick={() => {setFocusedSub(sub); setPlanOverride(sub.tier);}}>
                        <p className="text-sm font-black text-slate-900">${sub.mrr.toLocaleString()} <span className="text-[10px] font-bold text-slate-400 uppercase">MRR</span></p>
                        <p className="text-[10px] font-semibold text-slate-500 mt-0.5">Renews {sub.renewalDate}</p>
                      </td>
                      <td className="px-6 py-4 cursor-pointer" onClick={() => {setFocusedSub(sub); setPlanOverride(sub.tier);}}>
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[10px] font-bold text-slate-600">{sub.jobsPosted} / {sub.jobLimit} Quota</span>
                          {renderHealthBar(sub.healthScore)}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => {setFocusedSub(sub); setPlanOverride(sub.tier);}} className="px-3 py-1.5 theme-surface border theme-border text-slate-600 hover:text-blue-600 hover:border-blue-200 rounded-lg text-xs font-bold transition-colors shadow-sm">Manage</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!loading && subscriptions.length === 0 && (
                <div className="p-12 text-center text-slate-500 text-sm font-bold">No subscriptions found.</div>
              )}
            </div>
          )}

          {/* TAB 3: PRICING MODELS */}
          {activeTab === 'pricing' && (
            <div className="max-w-6xl">
              <div className="flex justify-end mb-6">
                <button className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl shadow hover:bg-blue-700 transition-colors flex items-center gap-2">
                  <Plus className="w-4 h-4" /> Add New Tier
                </button>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {pricingPlans.map((tier, i) => (
                  <div key={i} className={`theme-surface rounded-3xl p-8 flex flex-col relative transition-all ${tier.isPopular ? 'border-2 border-blue-600 shadow-xl scale-105 z-10' : 'border theme-border shadow-sm hover:border-slate-300'}`}>
                    {tier.isPopular && <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-blue-600 text-white px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm">Most Popular</div>}
                    
                    <h4 className="text-xl font-black text-slate-900 mb-2">{tier.name}</h4>
                    <div className="mb-6">
                      <span className="text-4xl font-black text-slate-900">{tier.price === 0 ? 'Custom' : `$${tier.price}`}</span>
                      {tier.price !== 0 && <span className="text-xs font-bold text-slate-400">/{tier.billingInterval === 'monthly' ? 'mo' : 'yr'}</span>}
                    </div>
                    
                    <div className="theme-panel p-3 rounded-xl border theme-border mb-6">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Quota</span>
                      <span className="text-sm font-bold text-slate-800">{tier.jobLimit ? `${tier.jobLimit} Active Jobs` : 'Unlimited'}</span>
                    </div>

                    <ul className="space-y-4 mb-8 flex-1">
                      {tier.features.map((f: string, idx: number) => (
                        <li key={idx} className="text-sm font-semibold text-slate-600 flex items-center gap-3">
                          <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0" /> {f}
                        </li>
                      ))}
                    </ul>
                    
                    <button onClick={() => setEditingPlan(tier)} className={`w-full py-3 font-bold rounded-xl text-sm transition-colors ${tier.isPopular ? 'bg-blue-600 text-white hover:bg-blue-700' : 'theme-input text-slate-700 hover:bg-[var(--color-surface-alt)]'}`}>
                      Edit Configuration
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: WEBHOOK LOGS */}
          {activeTab === 'webhooks' && (
            <div className="bg-slate-900 rounded-2xl shadow-xl overflow-hidden font-mono text-xs max-w-5xl border border-slate-800">
              <div className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-center">
                <div className="flex gap-2 items-center">
                  <div className="w-3 h-3 rounded-full bg-red-500"></div>
                  <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                  <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                  <span className="ml-2 text-slate-400 font-bold tracking-wider flex items-center gap-2"><Terminal className="w-3.5 h-3.5" /> /var/log/payment-gateways</span>
                </div>
                <button onClick={() => {/* refetch logs */}} className="text-slate-400 hover:text-white flex items-center gap-1"><RefreshCcw className="w-3 h-3" /> Tail Logs</button>
              </div>
              <div className="p-4 space-y-1 h-[60vh] overflow-y-auto custom-scrollbar">
                {gatewayLogs.map((log, i) => (
                  <div key={i} className="flex gap-4 hover:bg-white/5 py-1 px-2 rounded transition-colors group text-slate-300">
                    <span className="text-slate-500 w-20 shrink-0">[{log.time}]</span>
                    <span className={`w-10 font-bold shrink-0 ${log.status === 200 ? 'text-emerald-400' : 'text-red-400'}`}>{log.status}</span>
                    <span className="text-purple-400 w-24 shrink-0">[{log.gateway}]</span>
                    <span className="truncate">Received webhook event <span className="text-blue-300">{log.type}</span></span>
                  </div>
                ))}
                {!loading && gatewayLogs.length === 0 && <div className="text-slate-500 text-center py-10">No gateway logs detected.</div>}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ============================================================================
          MODALS / DRAWERS
          ============================================================================ */}
      
      {/* Transaction Details Drawer */}
      {focusedTx && (
        <>
          <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-sm z-40 transition-opacity" onClick={() => setFocusedTx(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-md theme-surface shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            <div className="p-6 border-b theme-border theme-panel flex justify-between items-start shrink-0">
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1"><DollarSign className="w-3 h-3" /> Transaction Invoice</span>
                <h2 className="text-xl font-black text-slate-900 font-mono truncate max-w-[300px]" title={focusedTx.id}>{focusedTx.id}</h2>
              </div>
              <button onClick={() => setFocusedTx(null)} className="p-2 text-slate-400 hover:bg-[var(--color-surface-alt)] rounded-full transition-all"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="text-center p-8 theme-panel rounded-3xl border theme-border shadow-inner">
                <p className="text-sm font-black text-slate-400 mb-1 uppercase tracking-wider">Total Billed</p>
                <p className="text-5xl font-black text-slate-900 mb-4">{focusedTx.currency} {focusedTx.amount.toLocaleString()}</p>
                <div className="flex justify-center">{renderTxStatus(focusedTx.status)}</div>
              </div>

              <div className="theme-surface border theme-border rounded-2xl p-5 space-y-4 shadow-sm">
                <div className="flex justify-between items-center pb-4 border-b theme-border"><span className="text-xs font-bold text-slate-500">Gateway Ref</span><span className="text-sm font-black text-slate-900 font-mono max-w-[200px] truncate" title={focusedTx.gatewayId}>{focusedTx.gatewayId}</span></div>
                <div className="flex justify-between items-center pb-4 border-b theme-border"><span className="text-xs font-bold text-slate-500">Entity</span><span className="text-sm font-black text-slate-900">{focusedTx.company || 'N/A'}</span></div>
                <div className="flex justify-between items-center pb-4 border-b theme-border"><span className="text-xs font-bold text-slate-500">Authorized By</span><span className="text-sm font-bold text-slate-700">{focusedTx.user || 'Unknown'}</span></div>
                <div className="flex justify-between items-center pb-4 border-b theme-border"><span className="text-xs font-bold text-slate-500">Product Line</span><span className="text-xs font-black bg-blue-50 text-blue-700 px-2 py-1 rounded">{focusedTx.category}</span></div>
                <div className="flex justify-between items-center"><span className="text-xs font-bold text-slate-500">Timestamp</span><span className="text-xs font-bold text-slate-900">{focusedTx.date}</span></div>
              </div>

              {focusedTx.status === 'Success' && (
                <div className="bg-red-50 border border-red-100 p-5 rounded-2xl">
                  <h4 className="text-sm font-black text-red-900 mb-1 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> Issue Refund</h4>
                  <p className="text-xs font-semibold text-red-700 mb-3 leading-relaxed">Reverses the transaction back to the original payment method. Associated licenses or credits will be revoked immediately.</p>
                  <input 
                    type="text" 
                    placeholder="Reason for refund..." 
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    className="w-full p-2.5 mb-4 border border-red-200 rounded-lg text-sm outline-none focus:border-red-400" 
                  />
                  <button onClick={handleSingleRefund} className="w-full py-2.5 theme-surface text-red-600 border border-red-200 font-black text-xs uppercase tracking-wider rounded-xl hover:bg-red-600 hover:text-white transition-colors shadow-sm">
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
          <div className="fixed top-0 right-0 h-full w-full max-w-md theme-surface shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            <div className="p-6 border-b theme-border theme-panel flex justify-between items-start shrink-0">
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1"><Building2 className="w-3 h-3" /> Account Subscription</span>
                <h2 className="text-xl font-black text-slate-900">{focusedSub.company}</h2>
              </div>
              <button onClick={() => setFocusedSub(null)} className="p-2 text-slate-400 hover:bg-[var(--color-surface-alt)] rounded-full transition-all"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="flex items-center justify-between p-5 theme-surface border-2 border-blue-100 rounded-2xl shadow-sm">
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
                <div className="flex gap-2">
                  <select 
                    value={planOverride} 
                    onChange={(e) => setPlanOverride(e.target.value)} 
                    className="flex-1 p-3 theme-panel border theme-border rounded-xl text-sm font-bold text-slate-900 outline-none focus:theme-surface focus:border-blue-500 shadow-sm cursor-pointer"
                  >
                    {pricingPlans.map(p => (
                      <option key={p.id} value={p.name}>{p.name} (${p.price}/mo)</option>
                    ))}
                    {pricingPlans.length === 0 && <option value="Startup">Startup ($49/mo)</option>}
                    {pricingPlans.length === 0 && <option value="Growth">Growth ($149/mo)</option>}
                    {pricingPlans.length === 0 && <option value="Enterprise">Enterprise (Custom)</option>}
                  </select>
                  <button onClick={handleUpdatePlan} className="px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl">Save</button>
                </div>
                <p className="text-[10px] font-semibold text-slate-500 mt-2">Proration will be automatically calculated on the next invoice.</p>
              </div>

              <div className="bg-indigo-50 border border-indigo-100 p-5 rounded-2xl">
                <h4 className="text-sm font-black text-indigo-900 mb-1">Add Job Listing Quota</h4>
                <p className="text-xs font-medium text-indigo-700 mb-4">Manually grant temporary job credits to this account without altering their base MRR tier.</p>
                <div className="flex gap-2">
                  <input 
                    type="number" 
                    placeholder="5" 
                    value={grantCreditsValue}
                    onChange={(e) => setGrantCreditsValue(e.target.value)}
                    className="w-24 p-2.5 text-center border border-indigo-200 theme-surface rounded-xl outline-none font-bold text-sm text-indigo-900" 
                  />
                  <button onClick={handleGrantCredits} className="flex-1 bg-indigo-600 text-white font-black uppercase tracking-wider text-xs rounded-xl hover:bg-indigo-700 shadow-sm transition-colors">Grant Credits</button>
                </div>
              </div>

              <div className="pt-4 border-t theme-border">
                <button onClick={handleCancelSubscription} className="w-full py-3.5 theme-surface text-red-600 border border-red-200 font-black text-xs uppercase tracking-wider rounded-xl hover:bg-red-50 hover:border-red-300 transition-colors shadow-sm flex items-center justify-center gap-2">
                  <Ban className="w-4 h-4" /> Cancel Account Subscription
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Edit Pricing Config Drawer */}
      {editingPlan && (
        <>
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 transition-opacity" onClick={() => setEditingPlan(null)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-md theme-surface shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            <div className="p-6 border-b theme-border theme-panel flex justify-between items-start shrink-0">
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1"><Settings className="w-3 h-3" /> SaaS Engine</span>
                <h2 className="text-xl font-black text-slate-900">Edit Pricing Model</h2>
              </div>
              <button onClick={() => setEditingPlan(null)} className="p-2 text-slate-400 hover:bg-[var(--color-surface-alt)] rounded-full transition-all"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6 theme-panel/50">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Plan Name</label>
                <input type="text" defaultValue={editingPlan.name} className="w-full p-3 theme-surface border theme-border rounded-xl focus:border-blue-500 outline-none text-sm font-bold shadow-sm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Monthly Price</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                    <input type="number" defaultValue={editingPlan.price} className="w-full pl-7 p-3 theme-surface border theme-border rounded-xl focus:border-blue-500 outline-none text-sm font-bold shadow-sm" />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Job Quota (Empty=Unlim)</label>
                  <input type="number" defaultValue={editingPlan.jobLimit} className="w-full p-3 theme-surface border theme-border rounded-xl focus:border-blue-500 outline-none text-sm font-bold shadow-sm" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 flex justify-between">
                  Marketing Features <span className="text-slate-400 font-medium normal-case">Comma separated</span>
                </label>
                <textarea rows={4} defaultValue={editingPlan.features?.join(', ')} className="w-full p-3 theme-surface border theme-border rounded-xl focus:border-blue-500 outline-none text-sm font-medium shadow-sm resize-none custom-scrollbar"></textarea>
              </div>
            </div>

            <div className="p-6 border-t theme-border theme-surface flex justify-end gap-3 shrink-0">
              <button onClick={() => setEditingPlan(null)} className="px-6 py-3 text-sm font-bold text-slate-600 theme-surface border theme-border hover:theme-panel rounded-xl transition-colors">Cancel</button>
              <button onClick={() => { notify({type: 'success', title: 'Saved', message: 'Pricing plan updated.'}); setEditingPlan(null); }} className="flex-1 py-3 bg-blue-600 text-white text-sm font-black rounded-xl shadow-md hover:bg-blue-700 transition-all flex items-center justify-center gap-2">Save Plan Config</button>
            </div>
          </div>
        </>
      )}

    </div>
  );
}