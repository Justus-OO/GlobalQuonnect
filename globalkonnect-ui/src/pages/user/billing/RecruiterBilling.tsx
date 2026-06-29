import React, { useState, useEffect } from 'react';
import { 
  CreditCard, Receipt, ShieldCheck, Zap, 
  DownloadCloud, CheckCircle2, Clock, Smartphone, 
  Plus, Building, AlertCircle, Sparkles, ArrowLeft,
  X, Lock, Check, LayoutDashboard, History, Building2,
  FileText, ArrowRight, Shield, Briefcase, Loader2
} from 'lucide-react';
import { recruiterBillingService } from '../../../api/recruiter.service';

// ============================================================================
// 1. TYPES & CONSTANTS
// ============================================================================

interface OverviewData {
  plan: string;
  nextInvoiceDate: string;
  jobUsage: { used: number; limit: number };
  aiUsage: { used: number; limit: number };
}

interface Invoice {
  id: string;
  date: string;
  amount: string;
  status: 'Paid' | 'Pending' | 'Failed' | 'Refunded';
  plan: string;
  method: string;
  pdfUrl: string;
}

interface ComplianceData {
  companyName: string;
  taxId: string;
  billingAddress: string;
  billingEmails: string[];
}

interface PaymenMethod {
  id: string;
  type: 'card' | 'stripe' | 'paystack' | 'mpesa';
  details: string;
  isDefault: boolean;
}

const AVAILABLE_PLANS = [
  { name: 'Pro Networker', price: '$49', limit: '10 Active Jobs', features: ['Standard Support', 'Basic ATS Pipeline', 'Local Sourcing Directory'] },
  { name: 'Premium Passport', price: '$99', limit: '50 Active Jobs', features: ['Priority 24/7 Support', 'AI Resume Parsing & Matching', 'Global Sourcing Filters', 'Custom Company Branding'] },
  { name: 'Enterprise Hub', price: '$299', limit: 'Unlimited Jobs', features: ['Dedicated Account Manager', 'Custom API & Webhooks', 'SSO & Advanced Security', 'Bespoke Analytics Dashboards'] }
];

// ============================================================================
// 2. MAIN COMPONENT
// ============================================================================

export default function RecruiterBilling() {
  const [activeTab, setActiveTab] = useState<'overview' | 'methods' | 'history' | 'compliance'>('overview');
  
  // Data States
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [compliance, setCompliance] = useState<ComplianceData | null>(null);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);

  // Interactive States
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [isAddingPayment, setIsAddingPayment] = useState(false);
  const [isEditingCompliance, setIsEditingCompliance] = useState(false);
  const [paymentType, setPaymentType] = useState<'stripe' | 'paystack' | 'mpesa'>('stripe');
  const [animateBars, setAnimateBars] = useState(false);

  // Upgrade Modal States
  const [upgradeModal, setUpgradeModal] = useState<{ isOpen: boolean; plan: any | null }>({ isOpen: false, plan: null });
  const [useNewPayment, setUseNewPayment] = useState(false);
  const [inlinePaymentType, setInlinePaymentType] = useState<'stripe' | 'paystack' | 'mpesa'>('stripe');
  const [inlinePaymentForm, setInlinePaymentForm] = useState({ cardNumber: '', expiry: '', cvc: '', phone: '' });

  // Form States
  const [paymentForm, setPaymentForm] = useState({ cardNumber: '', expiry: '', cvc: '', phone: '' });
  const [complianceForm, setComplianceForm] = useState<ComplianceData>({ companyName: '', taxId: '', billingAddress: '', billingEmails: [] });
  const [newEmailInput, setNewEmailInput] = useState('');

  // --- Data Fetching ---
  const fetchBillingData = async () => {
    setIsLoading(true);
    try {
      const [overviewData, invoicesData, compData, methodsData] = await Promise.all([
        recruiterBillingService.getOverview(),
        recruiterBillingService.getInvoices(),
        recruiterBillingService.getComplianceInfo(),
        recruiterBillingService.getPaymentMethods()
      ]);
      setOverview(overviewData);
      setInvoices(invoicesData);
      setCompliance(compData);
      setComplianceForm(compData);
      setMethods(methodsData);
    } catch (error) {
      console.error("Failed to load billing info:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBillingData();
  }, []);

  // Trigger progress bar animations on load
  useEffect(() => {
    if (activeTab === 'overview' && !isLoading) {
      setTimeout(() => setAnimateBars(true), 100);
    } else {
      setAnimateBars(false);
    }
  }, [activeTab, isUpgrading, isLoading]);

  // Auto-toggle new payment mode in modal if they have no default saved
  useEffect(() => {
    if (upgradeModal.isOpen) {
      const hasDefault = methods.some(m => m.isDefault);
      setUseNewPayment(!hasDefault);
    }
  }, [upgradeModal.isOpen, methods]);

  // --- Action Handlers ---

  const handleExportStatement = async () => {
    try {
      const blob = await recruiterBillingService.exportStatement();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `billing_statement_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Failed to export statement:", error);
      alert("Failed to download statement. Please try again.");
    }
  };

  const handleConfirmUpgradeCheckout = async () => {
    if (!upgradeModal.plan) return;
    setIsProcessing(true);

    try {
      // 1. If using a new payment method, save it and set it as default first
      if (useNewPayment) {
        let details = '';
        if (inlinePaymentType === 'stripe' || inlinePaymentType === 'paystack') {
          const last4 = inlinePaymentForm.cardNumber.slice(-4) || 'XXXX';
          details = `**** **** **** ${last4}`;
        } else {
          details = inlinePaymentForm.phone;
        }

        const newMethodResp = await recruiterBillingService.addPaymentMethod({ type: inlinePaymentType, details });
        await recruiterBillingService.setDefaultPaymentMethod(newMethodResp.id || newMethodResp.data?.id);
        await fetchBillingData(); // Ensure state is synchronized
      }
// Add this helper function inside RecruiterBilling.tsx
const initializePaystack = (amount: number, email: string) => {
  const handler = (window as any).PaystackPop.setup({
    key: 'pk_test_your_key', // Replace with your Public Key
    email: email,
    amount: amount * 100,
    container: 'paystack-embed-container',
    callback: (response: any) => {
      // Send the reference to your Go backend to call VerifyAndFulfill
      recruiterBillingService.verifyPaystack(response.reference);
      setUpgradeModal({ isOpen: false, plan: null });
    },
    onClose: () => alert('Transaction cancelled'),
  });
  handler.openIframe();
};
      // 2. Trigger the actual upgrade checkout
      const resp = await recruiterBillingService.upgradePlan(upgradeModal.plan.name);

      // 3. Handle Gateway Response
      if (resp.checkoutUrl) {
        // Stripe / Paystack URL redirect
        window.location.href = resp.checkoutUrl;
      } else if (resp.isImmediate) {
        // M-Pesa STK Push
        alert(`Verification Sent: ${resp.message}`);
        setUpgradeModal({ isOpen: false, plan: null });
        setIsUpgrading(false);
        await fetchBillingData();
      } else {
        // Fallback for immediate success
        setUpgradeModal({ isOpen: false, plan: null });
        setIsUpgrading(false);
        await fetchBillingData();
      }

    } catch (error: any) {
      console.error("Failed to execute checkout:", error);
      alert(error.response?.data?.error || "Failed to process payment. Please verify your details.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm("Are you sure you want to cancel your subscription? You will lose access to premium features immediately.")) return;
    
    setIsProcessing(true);
    try {
      await recruiterBillingService.cancelPlan();
      await fetchBillingData();
    } catch (error) {
      console.error("Failed to cancel plan:", error);
      alert("Failed to process cancellation.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    try {
      let details = '';
      if (paymentType === 'stripe' || paymentType === 'paystack') {
        const last4 = paymentForm.cardNumber.slice(-4) || 'XXXX';
        details = `**** **** **** ${last4}`;
      } else {
        details = paymentForm.phone;
      }

      await recruiterBillingService.addPaymentMethod({ type: paymentType, details });
      await fetchBillingData();
      setIsAddingPayment(false);
      setPaymentForm({ cardNumber: '', expiry: '', cvc: '', phone: '' });
    } catch (error) {
      console.error("Failed to add payment method:", error);
      alert("Failed to save payment method.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSetDefaultPayment = async (id: string) => {
    try {
      await recruiterBillingService.setDefaultPaymentMethod(id);
      await fetchBillingData();
    } catch (error) {
      console.error("Failed to set default payment method:", error);
      alert("Failed to update default method.");
    }
  };

  const handleUpdateCompliance = async () => {
    setIsProcessing(true);
    try {
      await recruiterBillingService.updateComplianceInfo({
        taxId: complianceForm.taxId,
        billingAddress: complianceForm.billingAddress,
        billingEmails: complianceForm.billingEmails
      });
      await fetchBillingData();
      setIsEditingCompliance(false);
    } catch (error) {
      console.error("Failed to update compliance:", error);
      alert("Failed to save compliance data.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAddEmail = () => {
    if (!newEmailInput || !newEmailInput.includes('@')) return;
    if (!complianceForm.billingEmails.includes(newEmailInput)) {
      setComplianceForm(prev => ({ ...prev, billingEmails: [...prev.billingEmails, newEmailInput] }));
    }
    setNewEmailInput('');
  };

  const handleRemoveEmail = (emailToRemove: string) => {
    setComplianceForm(prev => ({
      ...prev,
      billingEmails: prev.billingEmails.filter(e => e !== emailToRemove)
    }));
  };

  // --- Render Helpers ---
  const renderStatusBadge = (status: Invoice['status']) => {
    const styles = {
      Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Pending: 'bg-amber-50 text-amber-700 border-amber-200',
      Failed: 'bg-red-50 text-red-700 border-red-200',
      Refunded: 'theme-input text-slate-700 border-slate-300'
    };
    return (
      <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded-md border flex items-center gap-1 w-max ${styles[status]}`}>
        {status === 'Paid' && <CheckCircle2 className="w-3 h-3" />}
        {status === 'Refunded' && <Clock className="w-3 h-3" />}
        {status}
      </span>
    );
  };

  if (isLoading || !overview) {
    return (
      <div className="flex-1 h-[calc(100vh-4rem)] flex items-center justify-center bg-(--body-bg)">
        <div className="flex flex-col items-center gap-4 animate-pulse">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-black text-slate-500 tracking-widest uppercase">Loading Billing Portal...</p>
        </div>
      </div>
    );
  }

  const jobUsagePercent = Math.min((overview.jobUsage.used / Math.max(overview.jobUsage.limit, 1)) * 100, 100);
  const aiUsagePercent = Math.min((overview.aiUsage.used / Math.max(overview.aiUsage.limit, 1)) * 100, 100);
  const defaultMethod = methods.find(m => m.isDefault);

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-(--body-bg) font-sans animate-in fade-in duration-500">
      

{/* =====================================================================
    SIDE-SLIDE CHECKOUT MODAL
====================================================================== */}
{upgradeModal.isOpen && upgradeModal.plan && (
  <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
    <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl border-l theme-border flex flex-col animate-in slide-in-from-right duration-300">
      
      {/* Modal Header */}
      <div className="p-6 border-b theme-border flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
        <div>
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600" /> Secure Checkout
          </h3>
          <p className="text-xs font-bold text-slate-500 mt-1">Upgrade workspace to {upgradeModal.plan.name}</p>
        </div>
        <button 
          onClick={() => !isProcessing && setUpgradeModal({ isOpen: false, plan: null })}
          disabled={isProcessing}
          className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
        >
          <X className="w-5 h-5 text-slate-500" />
        </button>
      </div>

      {/* Modal Body */}
      <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
        
        {/* Order Summary */}
        <div className="bg-linear-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-100 dark:border-blue-800 p-5 rounded-2xl mb-6">
          <div className="text-[10px] font-black text-blue-600 uppercase tracking-wider mb-2">Order Summary</div>
          <div className="flex justify-between items-center">
            <div className="text-lg font-black text-slate-900">{upgradeModal.plan.name}</div>
            <div className="text-2xl font-black text-slate-900">{upgradeModal.plan.price}<span className="text-sm font-bold text-slate-500">/mo</span></div>
          </div>
        </div>

        {/* Payment Selection */}
        <div className="mb-4 text-sm font-black text-slate-900">Payment Method</div>
        
        {!useNewPayment && defaultMethod ? (
          <div className="border-2 border-emerald-500 bg-emerald-50/30 p-4 rounded-2xl flex justify-between items-center mb-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                {['card', 'stripe', 'paystack'].includes(defaultMethod.type.toLowerCase()) ? <CreditCard className="w-5 h-5" /> : <Smartphone className="w-5 h-5" />}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{defaultMethod.type.toUpperCase()}</p>
                <p className="text-sm font-black text-slate-900">{defaultMethod.details}</p>
              </div>
            </div>
            <button onClick={() => setUseNewPayment(true)} className="text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors">Change</button>
          </div>
        ) : (
          <div className="space-y-4 mb-6">
            <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              {(['stripe', 'paystack', 'mpesa'] as const).map((type) => (
                <button 
                  key={type}
                  onClick={() => setInlinePaymentType(type.toUpperCase() as any)} 
                  className={`flex-1 py-2 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all ${inlinePaymentType === type.toUpperCase() ? 'bg-white dark:bg-slate-700 text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  {type}
                </button>
              ))}
            </div>

            {inlinePaymentType !== 'MPESA' ? (
              <div className="space-y-3 animate-in fade-in">
                <input type="text" placeholder="Card Number" value={inlinePaymentForm.cardNumber} onChange={(e) => setInlinePaymentForm({...inlinePaymentForm, cardNumber: e.target.value})} className="w-full p-3 theme-surface border theme-border rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none" />
                <div className="flex gap-3">
                  <input placeholder="MM/YY" value={inlinePaymentForm.expiry} onChange={(e) => setInlinePaymentForm({...inlinePaymentForm, expiry: e.target.value})} className="w-1/2 p-3 theme-surface border theme-border rounded-xl text-sm font-bold text-center" />
                  <input placeholder="CVC" value={inlinePaymentForm.cvc} onChange={(e) => setInlinePaymentForm({...inlinePaymentForm, cvc: e.target.value})} className="w-1/2 p-3 theme-surface border theme-border rounded-xl text-sm font-bold text-center" />
                </div>
              </div>
            ) : (
              <div className="space-y-3 animate-in fade-in">
                <input type="text" placeholder="712 345 678" value={inlinePaymentForm.phone} onChange={(e) => setInlinePaymentForm({...inlinePaymentForm, phone: e.target.value})} className="w-full p-3 theme-surface border border-emerald-200 focus:border-emerald-500 rounded-xl text-sm font-bold outline-none" />
                <p className="text-[10px] font-bold text-slate-500 leading-relaxed px-1">An STK push will be sent to your phone.</p>
              </div>
            )}

            {defaultMethod && (
              <button onClick={() => setUseNewPayment(false)} className="text-xs font-bold text-slate-500 hover:text-slate-900 flex items-center justify-center w-full mt-2">
                Cancel and use saved method
              </button>
            )}
          </div>
        )}
      </div>

      {/* Footer Action */}
      <div className="p-6 border-t theme-border theme-panel">
        <button 
          onClick={handleConfirmUpgradeCheckout}
          disabled={isProcessing}
          className={`w-full py-4 text-white rounded-xl font-black uppercase tracking-wider text-xs shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2 ${
            inlinePaymentType === 'STRIPE' ? 'bg-slate-900' : 
            inlinePaymentType === 'PAYSTACK' ? 'bg-indigo-600' : 'bg-emerald-600'
          }`}
        >
          {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Lock className="w-4 h-4" /> Pay {upgradeModal.plan.price} & Upgrade</>}
        </button>
        <div className="mt-4 flex items-center justify-center gap-2 text-[10px] font-bold text-slate-400">
          <Shield className="w-3.5 h-3.5" /> Payments are secured by AES-256 encryption.
        </div>
      </div>
    </div>
  </div>
)}


      {/* --- HEADER & KPIs --- */}
      <div className="shrink-0 theme-surface border-b theme-border z-10 relative">
        <div className="absolute inset-0 bg-linear-to-r from-blue-50/50 to-indigo-50/50 pointer-events-none"></div>
        <div className="relative p-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <Receipt className="w-6 h-6 text-blue-600" /> Billing & Subscriptions
              </h1>
              <p className="text-sm font-bold text-slate-500 mt-1">Manage your company's hiring plan, payment methods, and tax compliance.</p>
            </div>
            <div className="flex gap-2">
              <button onClick={handleExportStatement} className="px-5 py-2.5 theme-surface border theme-border text-slate-700 text-sm font-bold rounded-xl shadow-sm hover:theme-panel transition-all flex items-center gap-2">
                <DownloadCloud className="w-4 h-4" /> Export Statement
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Current Plan', val: overview.plan, icon: ShieldCheck, color: 'text-indigo-600 bg-indigo-50' },
              { label: `Next Invoice (${overview.nextInvoiceDate})`, val: 'Auto', icon: Clock, color: 'text-blue-600 bg-blue-50' },
              { label: 'Job Credits Used', val: `${overview.jobUsage.used} / ${overview.jobUsage.limit === -1 ? '∞' : overview.jobUsage.limit}`, icon: Building, color: 'text-emerald-600 bg-emerald-50' },
              { label: 'AI Parse Tokens', val: `${overview.aiUsage.used} / ${overview.aiUsage.limit === -1 ? '∞' : overview.aiUsage.limit}`, icon: Zap, color: 'text-amber-600 bg-amber-50' },
            ].map((m, i) => (
              <div key={i} className="theme-surface p-4 rounded-2xl border theme-border shadow-sm hover:shadow-md transition-all flex items-center gap-4 group cursor-default">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-inner shrink-0 ${m.color} group-hover:scale-110 transition-transform`}>
                  <m.icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xl font-black text-slate-900 tracking-tight leading-none truncate max-w-[120px]">{m.val}</p>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mt-1">{m.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* --- SPLIT PANE WORKSPACE --- */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT SIDEBAR: NAVIGATION */}
        <div className="w-64 theme-surface border-r theme-border p-5 overflow-y-auto hidden md:flex flex-col shrink-0 relative z-10 shadow-[2px_0_10px_rgba(0,0,0,0.02)]">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-4">Financial Operations</h3>
          
          <div className="space-y-1 mb-8">
            {[
              { id: 'overview', label: 'Plan Overview', icon: LayoutDashboard },
              { id: 'methods', label: 'Payment Methods', icon: CreditCard },
              { id: 'history', label: 'Billing History', icon: History },
              { id: 'compliance', label: 'Tax & Compliance', icon: Building2 },
            ].map(tab => (
              <button 
                key={tab.id} onClick={() => { setActiveTab(tab.id as any); setIsUpgrading(false); }}
                className={`w-full text-left px-4 py-3 rounded-xl text-xs font-bold transition-all flex items-center gap-3 ${activeTab === tab.id && !isUpgrading ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:theme-panel'}`}
              >
                <tab.icon className="w-4 h-4" /> {tab.label}
              </button>
            ))}
          </div>

          <div className="mt-auto theme-panel p-4 rounded-2xl border theme-border">
            <h4 className="text-xs font-black text-slate-900 mb-1">Need help?</h4>
            <p className="text-[10px] font-semibold text-slate-500 mb-3 leading-relaxed">Reach out to our billing support team for invoice disputes or custom enterprise pricing.</p>
            <button className="w-full py-2 theme-surface border theme-border text-slate-700 text-xs font-bold rounded-lg hover:theme-input transition-colors shadow-sm">
              Contact Support
            </button>
          </div>
        </div>

        {/* RIGHT PANE: WORKSPACE */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 lg:p-8 bg-(--body-bg)">
          
          {/* TAB 1: PLAN OVERVIEW */}
          {activeTab === 'overview' && !isUpgrading && (
            <div className="space-y-6 w-full animate-in slide-in-from-bottom-4 fade-in duration-300">
              
              {/* Active Subscription Card */}
              <div className="bg-linear-to-br from-slate-900 via-[var(--color-slate-800)] to-indigo-950 rounded-3xl p-8 lg:p-10 shadow-xl shadow-indigo-900/10 text-white relative overflow-hidden group">
                <ShieldCheck className="absolute -right-10 -top-10 w-64 h-64 text-white/5 pointer-events-none group-hover:scale-110 transition-transform duration-700" />
                <div className="absolute top-0 left-0 w-full h-1.5 bg-linear-to-r from-blue-400 via-indigo-500 to-purple-500"></div>
                
                <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-3 py-1 rounded-md text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-sm">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Active Subscription
                      </span>
                      <span className="text-slate-300 text-xs font-bold flex items-center gap-1.5 theme-surface/5 px-3 py-1 rounded-md border border-white/10"><Clock className="w-3.5 h-3.5 text-slate-400" /> Auto-Renews {overview.nextInvoiceDate}</span>
                    </div>
                    <h2 className="text-4xl font-black tracking-tight flex items-center gap-3 mb-2">
                      {overview.plan} <Sparkles className="w-7 h-7 text-amber-400" />
                    </h2>
                    <p className="text-sm font-medium text-slate-300 max-w-lg leading-relaxed">You have full access to advanced ATS pipelines, automated AI candidate screening, global sourcing features, and priority 24/7 technical support.</p>
                  </div>
                  
                  <div className="text-left md:text-right w-full md:w-auto p-6 theme-surface/5 backdrop-blur-md rounded-2xl border border-white/10 shadow-inner">
                    <button 
                      onClick={() => setIsUpgrading(true)}
                      className="mt-2 w-full px-6 py-3 theme-surface text-slate-900 text-xs font-black uppercase tracking-wider rounded-xl hover:theme-input transition-all shadow-[0_0_20px_rgba(255,255,255,0.15)] transform active:scale-95 flex items-center justify-center gap-2"
                    >
                      Change Plan <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Usage Metrics Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="theme-surface rounded-3xl shadow-sm border theme-border p-8 hover:border-blue-300 transition-colors">
                  <h3 className="text-sm font-black text-slate-900 mb-6 flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-blue-600" /> Active Job Postings Quota
                  </h3>
                  <div>
                    <div className="flex justify-between text-sm font-black mb-3">
                      <span className="text-slate-600">Currently Live</span>
                      <span className="text-slate-900">{overview.jobUsage.used} <span className="text-slate-400 font-bold">/ {overview.jobUsage.limit === -1 ? 'Unlimited' : overview.jobUsage.limit} limit</span></span>
                    </div>
                    <div className="h-3 theme-input rounded-full overflow-hidden relative shadow-inner">
                      <div className={`absolute top-0 left-0 h-full bg-linear-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-1000 ease-out ${animateBars ? `w-[${jobUsagePercent}%]` : 'w-0'}`} style={{ width: animateBars ? `${jobUsagePercent}%` : '0%' }}></div>
                    </div>
                    <p className="text-[10px] font-bold text-slate-400 mt-4 leading-relaxed">You can post {Math.max(overview.jobUsage.limit - overview.jobUsage.used, 0)} more jobs before needing to upgrade to the next tier.</p>
                  </div>
                </div>

                <div className="theme-surface rounded-3xl shadow-sm border theme-border p-8 hover:border-amber-300 transition-colors">
                  <h3 className="text-sm font-black text-slate-900 mb-6 flex items-center gap-2">
                    <Zap className="w-5 h-5 text-amber-500" /> AI Resume Evaluation Tokens
                  </h3>
                  <div>
                    <div className="flex justify-between text-sm font-black mb-3">
                      <span className="text-slate-600">Tokens Consumed</span>
                      <span className="text-slate-900">{overview.aiUsage.used} <span className="text-slate-400 font-bold">/ {overview.aiUsage.limit === -1 ? 'Unlimited' : overview.aiUsage.limit} limit</span></span>
                    </div>
                    <div className="h-3 theme-input rounded-full overflow-hidden relative shadow-inner">
                      <div className={`absolute top-0 left-0 h-full bg-linear-to-r from-amber-400 to-orange-500 rounded-full transition-all duration-1000 ease-out delay-150`} style={{ width: animateBars ? `${aiUsagePercent}%` : '0%' }}></div>
                    </div>
                    <p className="text-[10px] font-bold text-slate-400 mt-4 leading-relaxed">Your AI tokens reset on the 1st of every month. Each resume parse consumes 1 token.</p>
                  </div>
                </div>
              </div>

              {/* Danger Zone */}
              {overview.plan !== 'Free Tier' && (
                <div className="flex items-start gap-4 p-6 bg-rose-50 border border-rose-100 rounded-3xl text-sm font-semibold text-rose-800 shadow-sm">
                  <AlertCircle className="w-6 h-6 text-rose-500 shrink-0 mt-0.5" />
                  <div className="leading-relaxed w-full">
                    <span className="font-black text-rose-900 block mb-1">Looking to pause or cancel?</span> 
                    If you cancel your subscription, you will immediately lose access to premium AI screening and global sourcing. Any active job postings exceeding the free tier limit will be automatically paused. 
                    <button 
                      onClick={handleCancel}
                      disabled={isProcessing}
                      className="font-black text-rose-600 underline block mt-2 hover:text-rose-900 transition-colors disabled:opacity-50"
                    >
                      {isProcessing ? 'Processing...' : 'Proceed to Cancellation Options'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* UPGRADE PLAN VIEW */}
          {activeTab === 'overview' && isUpgrading && (
            <div className="space-y-6 max-w-6xl animate-in slide-in-from-right-8 fade-in duration-300">
              <button 
                onClick={() => setIsUpgrading(false)}
                className="text-xs font-black text-slate-500 hover:text-slate-900 flex items-center gap-1.5 transition-colors mb-4 theme-surface px-4 py-2 rounded-lg border theme-border shadow-sm w-max"
              >
                <ArrowLeft className="w-4 h-4" /> Back to Current Plan
              </button>
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {AVAILABLE_PLANS.map((plan) => {
                  const isCurrent = overview.plan === plan.name;
                  return (
                    <div key={plan.name} className={`relative theme-surface rounded-[2rem] p-8 border-2 transition-all duration-300 flex flex-col ${isCurrent ? 'theme-border shadow-sm opacity-60' : 'border-transparent shadow-xl hover:shadow-2xl hover:-translate-y-1 z-10'}`}>
                      {plan.name === 'Enterprise Hub' && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-linear-to-r from-blue-600 to-indigo-600 text-white text-[10px] font-black uppercase tracking-wider px-4 py-1.5 rounded-full shadow-md">
                          Best For Scaling Teams
                        </div>
                      )}
                      
                      <h3 className="text-xl font-black text-slate-900">{plan.name}</h3>
                      <div className="my-6 pb-6 border-b theme-border">
                        <div className="text-4xl font-black text-slate-900">{plan.price}<span className="text-base font-bold text-slate-400">/mo</span></div>
                        <p className="text-xs font-black text-slate-400 uppercase tracking-wider mt-2 theme-panel inline-block px-2 py-1 rounded">Quota: {plan.limit}</p>
                      </div>
                      
                      <ul className="space-y-4 flex-1 mb-8">
                        {plan.features.map((feat, i) => (
                          <li key={i} className="flex items-start gap-3 text-sm font-bold text-slate-600">
                            <Check className="w-5 h-5 text-emerald-500 shrink-0" /> {feat}
                          </li>
                        ))}
                      </ul>

                      <button 
                        onClick={() => setUpgradeModal({ isOpen: true, plan })}
                        disabled={isCurrent || isProcessing} 
                        className={`w-full py-3.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${isCurrent ? 'theme-input text-slate-400 cursor-not-allowed' : 'bg-slate-900 text-white hover:bg-slate-800 active:scale-95 shadow-md disabled:opacity-50'}`}
                      >
                        {isCurrent ? 'Current Selection' : isProcessing ? 'Processing...' : 'Upgrade to ' + plan.name.split(' ')[0]}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: PAYMENT METHODS */}
          {activeTab === 'methods' && (
            <div className="space-y-6 w-full animate-in slide-in-from-bottom-4 fade-in duration-300">
              
              <div className="theme-surface rounded-3xl shadow-sm border theme-border overflow-hidden transition-all">
                <div className="p-6 md:p-8 border-b theme-border flex justify-between items-center theme-panel/50">
                  <div>
                    <h3 className="text-base font-black text-slate-900 flex items-center gap-2"><CreditCard className="w-5 h-5 text-blue-600" /> Digital Wallet</h3>
                    <p className="text-xs font-bold text-slate-500 mt-1">Manage cards and mobile money accounts.</p>
                  </div>
                  {!isAddingPayment && (
                    <button 
                      onClick={() => setIsAddingPayment(true)}
                      className="px-5 py-2.5 bg-slate-900 text-white text-xs font-black rounded-xl hover:bg-slate-800 transition-colors flex items-center gap-2 shadow-md active:scale-95"
                    >
                      <Plus className="w-4 h-4" /> Add Payment Source
                    </button>
                  )}
                </div>

                {/* ADD NEW PAYMENT FORM */}
                {isAddingPayment && (
                  <form onSubmit={handleAddPayment} className="p-6 md:p-8 bg-blue-50/30 border-b theme-border animate-in slide-in-from-top-2 fade-in">
                    <div className="flex justify-between items-center mb-6">
                      <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">New Payment Configuration</h4>
                      <button type="button" onClick={() => setIsAddingPayment(false)} className="text-slate-400 hover:text-slate-900 theme-surface p-2 rounded-full border theme-border shadow-sm"><X className="w-4 h-4" /></button>
                    </div>
                    
                    <div className="flex flex-wrap gap-3 mb-6 theme-surface p-1.5 rounded-xl border theme-border shadow-sm w-max">
                      <button type="button" onClick={() => setPaymentType('stripe')} className={`px-5 py-2 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all ${paymentType === 'stripe' ? 'bg-slate-900 text-white shadow-sm' : 'bg-transparent text-slate-500 hover:text-slate-900'}`}>Stripe</button>
                      <button type="button" onClick={() => setPaymentType('paystack')} className={`px-5 py-2 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all ${paymentType === 'paystack' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-transparent text-slate-500 hover:text-indigo-700'}`}>Paystack</button>
                      <button type="button" onClick={() => setPaymentType('mpesa')} className={`px-5 py-2 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all ${paymentType === 'mpesa' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-transparent text-slate-500 hover:text-emerald-700'}`}>M-Pesa Express</button>
                    </div>

                    {paymentType === 'stripe' || paymentType === 'paystack' ? (
                      <div className="space-y-4 max-w-md">
                        <div className="relative">
                          <CreditCard className="absolute left-4 top-3.5 w-5 h-5 text-slate-400" />
                          <input 
                            type="text" 
                            required 
                            placeholder="Card Number" 
                            value={paymentForm.cardNumber}
                            onChange={(e) => setPaymentForm({...paymentForm, cardNumber: e.target.value})}
                            className="w-full pl-12 pr-4 p-3 theme-surface border theme-border rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" 
                          />
                        </div>
                        <div className="flex gap-4">
                          <input 
                            type="text" 
                            required 
                            placeholder="MM / YY" 
                            value={paymentForm.expiry}
                            onChange={(e) => setPaymentForm({...paymentForm, expiry: e.target.value})}
                            className="w-1/2 p-3 theme-surface border theme-border rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm text-center" 
                          />
                          <input 
                            type="text" 
                            required 
                            placeholder="CVC" 
                            value={paymentForm.cvc}
                            onChange={(e) => setPaymentForm({...paymentForm, cvc: e.target.value})}
                            className="w-1/2 p-3 theme-surface border theme-border rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm text-center" 
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4 max-w-md">
                        <div className="relative">
                          <span className="absolute left-4 top-3.5 text-sm font-black text-slate-400">+254</span>
                          <input 
                            type="text" 
                            required 
                            placeholder="712 345 678" 
                            value={paymentForm.phone}
                            onChange={(e) => setPaymentForm({...paymentForm, phone: e.target.value})}
                            className="w-full pl-16 pr-4 py-3 theme-surface border border-emerald-200 focus:border-emerald-500 rounded-xl text-sm font-bold focus:ring-2 focus:ring-emerald-500/20 outline-none shadow-sm tracking-wide" 
                          />
                        </div>
                        <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-xl flex items-start gap-2">
                          <Lock className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <p className="text-[10px] font-bold text-emerald-800 leading-relaxed">A secure STK Push will be sent to this number to verify the billing agreement. Standard Safaricom rates apply.</p>
                        </div>
                      </div>
                    )}

                    <button 
                      type="submit" 
                      disabled={isProcessing}
                      className={`w-full max-w-md mt-6 py-3.5 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-md transition-transform active:scale-95 disabled:opacity-50 ${
                        paymentType === 'stripe' ? 'bg-slate-900 hover:bg-slate-800 shadow-slate-900/20' : 
                        paymentType === 'paystack' ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20' : 
                        'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                      }`}
                    >
                      {isProcessing ? 'Processing...' : `Save ${paymentType === 'mpesa' ? 'M-Pesa' : 'Card'} Method`}
                    </button>
                  </form>
                )}

                {/* SAVED METHODS LIST */}
                <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                  {methods.length === 0 && !isAddingPayment && (
                    <div className="col-span-2 text-center py-10 text-slate-400 font-bold">No payment methods found. Add one to keep your subscription active.</div>
                  )}
                  {methods.map((method) => {
                    if (['card', 'stripe', 'paystack'].includes(method.type.toLowerCase())) {
                      const isPaystack = method.type.toLowerCase() === 'paystack';
                      return (
                        <div key={method.id} className={`flex flex-col justify-between p-6 rounded-2xl relative group overflow-hidden shadow-lg h-48 ${isPaystack ? 'bg-linear-to-br from-indigo-800 to-indigo-950' : 'bg-linear-to-br from-slate-800 to-slate-900'}`}>
                          {method.isDefault && <div className={`${isPaystack ? 'bg-indigo-500' : 'bg-blue-500'} text-white text-[9px] font-black uppercase tracking-wider px-3 py-1 rounded-bl-xl shadow-sm absolute top-0 right-0 z-10`}>Default Billed</div>}
                          <Shield className="absolute -right-6 -bottom-6 w-32 h-32 text-white/5 pointer-events-none" />
                          
                          <div className="flex justify-between items-center relative z-10">
                            <div className="text-white text-sm font-black tracking-widest opacity-80 uppercase">{method.type === 'card' ? 'STRIPE' : method.type}</div>
                            <CreditCard className="w-6 h-6 text-slate-400" />
                          </div>
                          
                          <div className="relative z-10">
                            <p className="text-xl font-mono text-slate-200 tracking-[0.2em] mb-2">{method.details}</p>
                            <div className="flex justify-between items-end">
                              <div>
                                <p className="text-[8px] font-black text-slate-500 uppercase tracking-wider">Valid Thru</p>
                                <p className="text-xs font-bold text-slate-300">12/28</p>
                              </div>
                              {!method.isDefault && (
                                <button onClick={() => handleSetDefaultPayment(method.id)} className="text-[10px] font-black uppercase theme-surface/10 hover:theme-surface/20 text-white px-3 py-1.5 rounded transition-colors backdrop-blur-sm">Make Default</button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    } else {
                      return (
                        <div key={method.id} className="flex flex-col justify-between p-6 border-2 theme-border rounded-2xl hover:border-emerald-300 hover:bg-emerald-50/30 transition-colors cursor-pointer group h-48">
                          <div className="flex justify-between items-start">
                            <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 shadow-inner">
                              <Smartphone className="w-6 h-6" />
                            </div>
                            {!method.isDefault && (
                              <button onClick={() => handleSetDefaultPayment(method.id)} className="text-[10px] font-black uppercase text-slate-400 hover:text-emerald-600 theme-panel hover:bg-emerald-50 border theme-border hover:border-emerald-200 px-3 py-1.5 rounded transition-colors">Set Default</button>
                            )}
                            {method.isDefault && <span className="bg-emerald-500 text-white text-[9px] font-black uppercase tracking-wider px-3 py-1 rounded-xl shadow-sm z-10">Default Billed</span>}
                          </div>
                          
                          <div>
                            <p className="text-sm font-black text-slate-900 mb-1">M-Pesa Express</p>
                            <p className="text-lg font-mono font-bold text-slate-600 tracking-wide">{method.details}</p>
                          </div>
                        </div>
                      );
                    }
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: BILLING HISTORY */}
          {activeTab === 'history' && (
            <div className="w-full animate-in slide-in-from-bottom-4 fade-in duration-300">
              <div className="theme-surface rounded-3xl shadow-sm border theme-border overflow-hidden">
                <div className="p-6 border-b theme-border theme-panel/50 flex justify-between items-center">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2"><History className="w-4 h-4 text-emerald-600" /> Complete Invoice Ledger</h3>
                  <button onClick={handleExportStatement} className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1">Download All (CSV) <DownloadCloud className="w-3 h-3" /></button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[800px]">
                    <thead>
                      <tr className="theme-surface border-b theme-border text-[10px] uppercase tracking-wider text-slate-400 font-black">
                        <th className="p-5 pl-8">Invoice Identity</th>
                        <th className="p-5">Amount Billed</th>
                        <th className="p-5">Payment Status</th>
                        <th className="p-5">Source Method</th>
                        <th className="p-5 text-right pr-8">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="text-sm font-medium text-slate-700 divide-y divide-slate-50">
                      {invoices.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-slate-400 font-bold">No past invoices available.</td>
                        </tr>
                      ) : (
                        invoices.map((inv) => (
                          <tr key={inv.id} className="hover:theme-panel/80 transition-colors group cursor-pointer">
                            <td className="p-5 pl-8">
                              <p className="font-black text-slate-900 group-hover:text-blue-600 transition-colors">{inv.plan}</p>
                              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">{inv.id} • {inv.date}</p>
                            </td>
                            <td className="p-5 font-black text-slate-900">{inv.amount}</td>
                            <td className="p-5">{renderStatusBadge(inv.status)}</td>
                            <td className="p-5 text-xs font-bold text-slate-600 flex items-center gap-2 mt-2.5">
                              {inv.method.includes('+') || inv.method.includes('Pesa') ? <Smartphone className="w-4 h-4 text-emerald-500" /> : <CreditCard className="w-4 h-4 text-slate-400" />} 
                              {inv.method}
                            </td>
                            <td className="p-5 pr-8 text-right">
                              <button className="px-4 py-2 theme-surface border theme-border text-slate-600 hover:text-blue-600 hover:border-blue-200 text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-1.5 ml-auto">
                                <FileText className="w-3.5 h-3.5" /> PDF
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: TAX & COMPLIANCE */}
          {activeTab === 'compliance' && compliance && (
            <div className="w-full space-y-6 animate-in slide-in-from-bottom-4 fade-in duration-300">
              <div className="theme-surface rounded-3xl shadow-sm border theme-border/80 overflow-hidden">
                <div className="p-6 md:p-8 border-b theme-border theme-panel/50 flex justify-between items-start">
                  <div>
                    <h3 className="text-base font-black text-slate-900 flex items-center gap-2"><Building2 className="w-5 h-5 text-indigo-600" /> Corporate Entity Profile</h3>
                    <p className="text-xs font-bold text-slate-500 mt-1">This information is legally required and appears on all generated tax invoices.</p>
                  </div>
                  {!isEditingCompliance ? (
                    <button onClick={() => setIsEditingCompliance(true)} className="px-5 py-2 bg-slate-900 text-white text-xs font-black rounded-lg shadow-md hover:bg-slate-800 transition-all">Edit Info</button>
                  ) : (
                    <div className="flex gap-2">
                      <button onClick={() => { setIsEditingCompliance(false); setComplianceForm(compliance); }} className="px-5 py-2 theme-surface border theme-border text-slate-600 text-xs font-black rounded-lg shadow-sm hover:theme-panel transition-all">Cancel</button>
                      <button onClick={handleUpdateCompliance} disabled={isProcessing} className="px-5 py-2 bg-blue-600 text-white text-xs font-black rounded-lg shadow-md hover:bg-blue-700 disabled:opacity-50 transition-all">{isProcessing ? 'Saving...' : 'Save Changes'}</button>
                    </div>
                  )}
                </div>
                
                <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Registered Company Name</label>
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900 theme-panel p-4 rounded-xl border theme-border">
                      <Building className="w-4 h-4 text-slate-400" /> {complianceForm.companyName}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Tax ID / KRA PIN</label>
                    {isEditingCompliance ? (
                      <input 
                        type="text" 
                        value={complianceForm.taxId} 
                        onChange={(e) => setComplianceForm({...complianceForm, taxId: e.target.value})} 
                        className="w-full text-sm font-bold text-slate-900 theme-surface p-4 rounded-xl border theme-border font-mono tracking-wider focus:ring-2 focus:ring-blue-500 outline-none" 
                      />
                    ) : (
                      <div className="text-sm font-bold text-slate-900 theme-panel p-4 rounded-xl border theme-border font-mono tracking-wider">
                        {complianceForm.taxId || 'Not set'}
                      </div>
                    )}
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Official Billing Address</label>
                    {isEditingCompliance ? (
                      <textarea 
                        rows={3} 
                        value={complianceForm.billingAddress} 
                        onChange={(e) => setComplianceForm({...complianceForm, billingAddress: e.target.value})} 
                        className="w-full text-sm font-bold text-slate-700 theme-surface p-5 rounded-xl border theme-border leading-relaxed focus:ring-2 focus:ring-blue-500 outline-none custom-scrollbar" 
                      />
                    ) : (
                      <div className="text-sm font-bold text-slate-700 theme-panel p-5 rounded-xl border theme-border leading-relaxed whitespace-pre-wrap">
                        {complianceForm.billingAddress || 'No billing address provided.'}
                      </div>
                    )}
                  </div>
                  <div className="md:col-span-2 border-t theme-border pt-6">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Billing Contacts (CC Invoices)</label>
                    <div className="flex flex-wrap gap-2 items-center">
                      {complianceForm.billingEmails.map((email, i) => (
                        <span key={i} className="bg-blue-50 text-blue-700 border border-blue-100 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5">
                          {email} 
                          {isEditingCompliance && <X onClick={() => handleRemoveEmail(email)} className="w-3 h-3 cursor-pointer hover:text-blue-900" />}
                        </span>
                      ))}
                      {isEditingCompliance && (
                        <div className="flex items-center gap-2">
                          <input 
                            type="email" 
                            placeholder="accounting@company.com" 
                            value={newEmailInput}
                            onChange={(e) => setNewEmailInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddEmail()}
                            className="text-xs font-bold text-slate-700 theme-surface p-1.5 px-3 rounded-lg border theme-border outline-none w-48"
                          />
                          <button onClick={handleAddEmail} className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 transition-colors flex items-center gap-1">
                            <Plus className="w-3 h-3" /> Add
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}