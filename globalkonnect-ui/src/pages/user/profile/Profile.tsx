import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Briefcase, Sparkles, Plus, CheckCircle2, FileText, Grid,
  Check, Users, CreditCard, ChevronRight, MapPin, Settings,
  ExternalLink, Code, Link, Globe, UserCircle2, RefreshCcw,
  Building2, Mail, Phone, X, Shield, Lock, Smartphone, AlertCircle, ShieldCheck, Loader2
} from 'lucide-react';

import {
  profileService,
  type ProfileData,
  type SeekerProfileData,
  type RecruiterProfileData,
  type NetworkUser,
} from '../../../api/profile.service';
import { recruiterBillingService, type BillingPlan } from '../../../api/recruiter.service';
import { notify } from '../../../utils/ui';
import StripePaymentModal from '../../../components/modals/StripeModal';
import PaystackPaymentModal from '../../../components/modals/PaystackModal';
import { v4 as uuidv4 } from 'uuid';

type ActiveTab = 'overview' | 'network' | 'premium';

const FALLBACK_NETWORK: NetworkUser[] = [
  { id: '1', name: 'Sarah Jenkins', role: 'Technical Recruiter', company: 'FinTech Global Ltd.', isFollowing: true, avatarInit: 'S', grad: 'from-pink-500 to-rose-500' },
  { id: '2', name: 'Marcus Thorne', role: 'VP Engineering', company: 'CloudScale Systems', isFollowing: false, avatarInit: 'M', grad: 'from-orange-400 to-amber-500' },
  { id: '3', name: 'Tyrone Kweli', role: 'Frontend Team Lead', company: 'Moonlight PMS', isFollowing: true, avatarInit: 'T', grad: 'from-emerald-400 to-teal-500' },
  { id: '4', name: 'Elena Rostova', role: 'Senior Architect', company: 'HealthSync Innovations', isFollowing: false, avatarInit: 'E', grad: 'from-purple-500 to-indigo-500' },
];

export default function MasterProfileRoute() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [connections, setConnections] = useState<NetworkUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Billing display state
  const [creditsRemaining, setCreditsRemaining] = useState<number>(0);
  const [creditsTotal, setCreditsTotal] = useState<number>(0);

  // 🚀 DYNAMIC CHECKOUT STATE
  const [availablePlans, setAvailablePlans] = useState<BillingPlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<BillingPlan | null>(null);
  const [showCheckoutDrawer, setShowCheckoutDrawer] = useState(false);
  
  // Payment Form States
  const [inlinePaymentType, setInlinePaymentType] = useState<'STRIPE' | 'PAYSTACK' | 'MPESA'>('PAYSTACK');
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Modals State
  const [paymentGateway, setPaymentGateway] = useState<'paystack' | 'stripe' | 'mpesa'>('paystack');
  const [showStripeModal, setShowStripeModal] = useState(false);
  const [showPaystackModal, setShowPaystackModal] = useState(false);
  const [stripeClientSecret, setStripeClientSecret] = useState<string | null>(null);
  const [processingModal, setProcessingModal] = useState<{ 
    isOpen: boolean; 
    type: 'MPESA' | null; 
    message: string;
    status: 'pending' | 'success' | 'error';
  }>({ isOpen: false, type: null, message: '', status: 'pending' });

  // ======================================================
  // LOAD PROFILE, NETWORK & PRICING PLANS
  // ======================================================

  const loadData = useCallback(async () => {
    try {
      setRefreshing(true);
      const [profileData, networkData, plansData] = await Promise.all([
        profileService.getProfile(),
        profileService.getNetwork(),
        recruiterBillingService.getPricingPlans().catch(() => ({ plans: [] }))
      ]);

      setProfile(profileData);
      setCreditsRemaining(profileData.is_subscriber ? -1 : (profileData.creditsRemaining ?? profileData.credits ?? 0));
      setCreditsTotal(profileData.creditsTotal ?? profileData.credits ?? 0);
      setConnections(Array.isArray(networkData) && networkData.length > 0 ? networkData : FALLBACK_NETWORK);

      // 🚀 FIX: Safely parse the dynamic plans and strip out '$' signs to prevent NaN filtering
      const plansList = Array.isArray((plansData as any)?.plans) ? (plansData as any).plans : (Array.isArray(plansData) ? plansData : []);
      
      const subs = plansList.filter((p: any) => {
        const rawPrice = p.priceUSD || p.amount || p.price || 0;
        const parsedAmount = typeof rawPrice === 'string' ? parseFloat(rawPrice.replace(/[^0-9.-]+/g,"")) : rawPrice;
        
        return !p.name.toLowerCase().includes('credit') && parsedAmount > 0;
      });
      
      setAvailablePlans(subs);
      
      // Auto-select the first valid plan for the checkout drawer
      if (subs.length > 0) {
        setSelectedPlan((currentSelectedPlan) => currentSelectedPlan ?? subs[0]);
      }

    } catch (err) {
      console.error(err);
      setConnections(FALLBACK_NETWORK);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // ======================================================
  // FOLLOW / UNFOLLOW
  // ======================================================

  const toggleFollow = async (id: string) => {
    try {
      const result = await profileService.toggleFollow(id);
      setConnections((prev) => prev.map((conn) => conn.id === id ? { ...conn, isFollowing: result.isFollowing } : conn));
    } catch (err) {
      console.error(err);
    }
  };

  // ======================================================
  // 🚀 SECURE CHECKOUT HANDLERS
  // ======================================================

  const openCheckoutDrawer = (plan?: BillingPlan | null) => {
    if (plan) setSelectedPlan(plan);
    else if (availablePlans.length > 0 && !selectedPlan) setSelectedPlan(availablePlans[0]);
    setShowCheckoutDrawer(true);
  };

  const handleConfirmUpgradeCheckout = async (paymentType: string, phoneNumber: string) => {
    if (!selectedPlan) {
      notify({ type: 'error', title: 'Missing Plan', message: 'No plan selected.' });
      return;
    }
    
    setIsProcessing(true);

    try {
      const idempotencyKey = uuidv4();
      const payload = {
        planName: selectedPlan.name,
        gateway: paymentType as 'STRIPE' | 'PAYSTACK' | 'MPESA',
        idempotencyKey: idempotencyKey,
        phone: phoneNumber || '' 
      };

      // Route dynamically depending on user type
      const isSeeker = profile?.userType === 'seeker';
      const resp = isSeeker 
        ? await recruiterBillingService.initializeSeekerUpgrade(payload) 
        : await recruiterBillingService.initializeUpgrade(payload);

      if (paymentType === 'MPESA') {
        setShowCheckoutDrawer(false);
        setProcessingModal({ 
          isOpen: true, 
          type: 'MPESA', 
          message: resp.message || "Please check your phone for the M-Pesa PIN prompt.",
          status: 'pending'
        });
        
        // 🚀 INITIATE POLLING ENGINE
        const gatewayRef = resp.reference || resp.actionUrl || idempotencyKey;
        const finalStatus = await recruiterBillingService.pollPaymentStatus(gatewayRef);

        if (finalStatus === 'SUCCESS') {
          setProcessingModal(prev => ({ ...prev, message: 'Payment received! Finalizing...', status: 'success' }));
          await handlePaymentSuccess(gatewayRef);
          setTimeout(() => setProcessingModal({ isOpen: false, type: null, message: '', status: 'pending' }), 2000);
        } else {
          setProcessingModal(prev => ({ ...prev, message: 'Payment timed out or failed. Please try again.', status: 'error' }));
          setTimeout(() => {
            setProcessingModal({ isOpen: false, type: null, message: '', status: 'pending' });
            setShowCheckoutDrawer(true);
          }, 4000);
        }

      } else if (paymentType === 'STRIPE') {
        setStripeClientSecret(resp.actionUrl || resp.checkoutUrl || ''); 
        setPaymentGateway('stripe');
        setShowCheckoutDrawer(false);
        setShowStripeModal(true);
        setIsProcessing(false);

      } else {
        setPaymentGateway('paystack');
        setShowCheckoutDrawer(false);
        setShowPaystackModal(true);
        setIsProcessing(false);
      }
    } catch (error: any) {
      console.error("❌ Initialization Error:", error);
      const errorMessage = error.response?.data?.error || "Payment initialization failed.";
      notify({ type: 'error', title: 'Checkout Failed', message: errorMessage });
      setIsProcessing(false);
    }
  };

  const handlePaymentSuccess = async (paymentReference: string) => {
    setIsProcessing(true);
    try {
      if (!selectedPlan) throw new Error("Missing active plan state during verification.");

      const payload = {
        planName: selectedPlan.name,
        gateway: paymentGateway.toUpperCase(),
        gatewayReference: paymentReference
      };

      const isSeeker = profile?.userType === 'seeker';
      const response = isSeeker 
        ? await recruiterBillingService.verifySeekerUpgrade(payload)
        : await recruiterBillingService.verifyAndUpgradePlan(payload);
      
      if (response.success || response.status === 'success') {
        notify({ type: 'success', title: 'Payment Successful', message: 'Your account has been upgraded.' });
        setShowStripeModal(false);
        setShowPaystackModal(false);
        setShowCheckoutDrawer(false);
        await loadData(); // Refresh UI profile state
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || error.message || "Unknown error";
      notify({ type: 'error', title: 'Verification Failed', message: errorMsg });
      console.error("Verification Error:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const getModalPlanObj = () => {
    if (!selectedPlan) return null;
    const rawPrice = selectedPlan.priceUSD || selectedPlan.amount || selectedPlan.price || 0;
    const amount = typeof rawPrice === 'string' ? parseFloat(rawPrice.replace(/[^0-9.-]+/g,"")) : rawPrice;
    return { ...selectedPlan, amount, priceUSD: amount } as BillingPlan & { amount: number };
  };

  const getPlanPrice = (plan: BillingPlan) => {
    const rawPrice = plan.priceUSD || plan.price || plan.amount || 0;
    const parsedAmount = typeof rawPrice === 'string' ? parseFloat(rawPrice.replace(/[^0-9.-]+/g,"")) : rawPrice;
    return typeof rawPrice === 'string' && rawPrice.includes('$') ? rawPrice : `$${parsedAmount.toFixed(2)}`;
  };

  // ======================================================
  // METRICS
  // ======================================================
  const followingCount = useMemo(() => connections.filter((c) => c.isFollowing).length, [connections]);

  if (loading || !profile) {
    return null;
  }

  const emailValue = profile.email || (profile.userType === 'recruiter' ? (profile as RecruiterProfileData).supportEmail : undefined);
  const displayCredits = profile.is_subscriber ? 'Unlimited' : creditsRemaining;
  const displayCreditsTotal = profile.is_subscriber ? '∞' : creditsTotal;
  const isPremium = profile.is_subscriber;
  const planLabel = profile.plan || 'Free Tier';

  return (
    <div className="w-full pb-16 space-y-8 animate-in fade-in duration-500 relative">
      
      {/* =====================================================================
          INLINE MODAL COMPONENTS (STRIPE & PAYSTACK)
      ====================================================================== */}
      {showPaystackModal && getModalPlanObj() && (
        <PaystackPaymentModal
          isOpen={showPaystackModal}
          onClose={() => setShowPaystackModal(false)}
          plan={getModalPlanObj()!}
          email={emailValue || 'billing@company.com'}
          onSuccess={handlePaymentSuccess}
        />
      )}

      {showStripeModal && stripeClientSecret && getModalPlanObj() && (
        <StripePaymentModal
          isOpen={showStripeModal}
          onClose={() => setShowStripeModal(false)}
          plan={getModalPlanObj()!}
          clientSecret={stripeClientSecret}
          email={emailValue || 'billing@company.com'}
          onSuccess={handlePaymentSuccess}
        />
      )}

      {/* =====================================================================
          SLIDING DRAWER 1: MAIN CHECKOUT CONFIGURATION
      ====================================================================== */}
      {showCheckoutDrawer && selectedPlan && (
        <div className="fixed inset-0 z-60 flex justify-end bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-full lg:max-w-md bg-white dark:bg-slate-900 min-h-full shadow-2xl border-l theme-border flex flex-col animate-in slide-in-from-right duration-300">
            
            {/* Modal Header */}
            <div className="p-6 border-b theme-border flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-600" /> Secure Checkout
                </h3>
                <p className="text-xs font-bold text-slate-500 mt-1">Upgrading to {selectedPlan.name}</p>
              </div>
              <button 
                onClick={() => !isProcessing && setShowCheckoutDrawer(false)}
                disabled={isProcessing}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
              
              {/* Order Summary */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-100 dark:border-blue-800 p-5 rounded-2xl mb-6">
                <div className="text-[10px] font-black text-blue-600 uppercase tracking-wider mb-2">Order Summary</div>
                <div className="flex justify-between items-center">
                  <div className="text-lg font-black text-slate-900 pr-4 truncate">{selectedPlan.name}</div>
                  <div className="text-2xl font-black text-slate-900">{getPlanPrice(selectedPlan)}</div>
                </div>
              </div>

              {/* Payment Selection */}
              <div className="mb-4 text-sm font-black text-slate-900">Payment Gateway</div>
              
              <div className="space-y-4 mb-6">
                <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                  {(['STRIPE', 'PAYSTACK', 'MPESA'] as const).map((type) => (
                    <button 
                      key={type}
                      onClick={() => setInlinePaymentType(type)} 
                      className={`flex-1 py-2 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all ${inlinePaymentType === type ? 'bg-white dark:bg-slate-700 text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
                    >
                      {type}
                    </button>
                  ))}
                </div>

                {inlinePaymentType === 'MPESA' && (
                  <div className="space-y-3 animate-in fade-in">
                    <input 
                      type="tel" 
                      placeholder="e.g. 254712345678" 
                      value={mpesaPhone} 
                      onChange={(e) => setMpesaPhone(e.target.value)} 
                      className="w-full p-3 theme-surface border border-emerald-200 focus:border-emerald-500 rounded-xl text-sm font-bold outline-none" 
                    />
                    <p className="text-[10px] font-bold text-slate-500 px-1">A secure STK push will be sent to your phone.</p>
                  </div>
                )}
                
                {inlinePaymentType !== 'MPESA' && (
                  <p className="text-xs font-bold text-slate-500 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border theme-border">
                    A secure {inlinePaymentType === 'STRIPE' ? 'Stripe' : 'Paystack'} modal will open to complete this transaction.
                  </p>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t theme-border theme-panel">
              <button 
                onClick={() => handleConfirmUpgradeCheckout(inlinePaymentType, mpesaPhone)}
                disabled={isProcessing || (inlinePaymentType === 'MPESA' && !mpesaPhone)}
                className={`w-full py-4 text-white rounded-xl font-black uppercase tracking-wider text-xs shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2 ${
                  inlinePaymentType === 'STRIPE' ? 'bg-slate-900' : 
                  inlinePaymentType === 'PAYSTACK' ? 'bg-indigo-600' : 'bg-emerald-600'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Lock className="w-4 h-4" /> Pay {getPlanPrice(selectedPlan)} & Upgrade</>}
              </button>
              <div className="mt-4 flex items-center justify-center gap-2 text-[10px] font-bold text-slate-400">
                <Shield className="w-3.5 h-3.5" /> Secured by AES-256 encryption & PCI compliance
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SLIDING DRAWER 2: M-PESA PROCESSING STATE
      ====================================================================== */}
      {processingModal.isOpen && processingModal.type === 'MPESA' && (
        <div className="fixed inset-0 z-70 flex justify-end bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-full sm:max-w-sm bg-indigo-50 dark:bg-indigo-950 min-h-full shadow-2xl border-l border-indigo-200 flex flex-col animate-in slide-in-from-right duration-300">
            
            <div className="p-6 border-b border-indigo-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-black text-indigo-900">Transaction Status</h2>
                <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">
                  {processingModal.status === 'pending' ? 'Awaiting Verification' : processingModal.status === 'success' ? 'Payment Verified' : 'Transaction Failed'}
                </p>
              </div>
              <button disabled={processingModal.status === 'pending'} onClick={() => setProcessingModal({ isOpen: false, type: null, message: '', status: 'pending' })} className="hover:bg-indigo-100 p-2 rounded-full disabled:opacity-50"><X className="w-5 h-5 text-indigo-600" /></button>
            </div>

            <div className="flex-1 p-6 flex flex-col items-center justify-center text-center">
              <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-8 shadow-inner transition-colors ${
                processingModal.status === 'success' ? 'bg-emerald-100' : processingModal.status === 'error' ? 'bg-rose-100' : 'bg-indigo-100'
              }`}>
                {processingModal.status === 'pending' && <Smartphone className="w-10 h-10 text-indigo-600 animate-pulse" />}
                {processingModal.status === 'success' && <CheckCircle2 className="w-10 h-10 text-emerald-600" />}
                {processingModal.status === 'error' && <AlertCircle className="w-10 h-10 text-rose-600" />}
              </div>
              
              <h3 className={`text-lg font-black mb-3 ${
                processingModal.status === 'success' ? 'text-emerald-900' : processingModal.status === 'error' ? 'text-rose-900' : 'text-indigo-900'
              }`}>
                {processingModal.status === 'pending' ? 'Check Your Phone' : processingModal.status === 'success' ? 'Success!' : 'Payment Failed'}
              </h3>
              
              <p className="text-sm font-bold text-indigo-700/80 leading-relaxed mb-10 max-w-[250px]">
                {processingModal.message}
              </p>
              
              {processingModal.status === 'pending' && (
                <div className="w-3/4 h-1.5 bg-indigo-200 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-600 animate-[loading_2s_ease-in-out_infinite]"></div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}


      {/* ================================================= */}
      {/* HEADER */}
      {/* ================================================= */}

      <div className="theme-surface rounded-[2.5rem] border theme-border overflow-hidden shadow-sm">
        {/* COVER */}
        <div className="h-40 bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 relative">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(var(--color-surface)_1px,transparent_1px)] [background-size:16px_16px]"></div>
        </div>

        {/* PROFILE */}
        <div className="px-8 pb-8 -mt-12 relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-end">
            <div className="w-28 h-28 rounded-3xl bg-linear-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-4xl font-black ring-4 ring-white shadow-xl">
              {profile.userType === 'seeker'
                ? (profile as SeekerProfileData).name?.charAt(0)
                : (profile as RecruiterProfileData).companyName?.charAt(0)
              }
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                  {profile.userType === 'seeker'
                    ? (profile as SeekerProfileData).name
                    : (profile as RecruiterProfileData).companyName
                  }
                </h1>

                <span className="px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-700 border border-blue-200">
                  {profile.userType === 'seeker' ? 'Candidate' : 'Recruiter'}
                </span>
                
                {/* Visual indicator of premium status based on backend flag */}
                {profile.is_subscriber && (
                  <span className="px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-700 border border-amber-200 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Premium
                  </span>
                )}
              </div>

              <p className="text-slate-600 font-medium max-w-2xl">
                {profile.userType === 'seeker'
                  ? (profile as SeekerProfileData).headline
                  : (profile as RecruiterProfileData).companyTagline
                }
              </p>

              <div className="grid gap-3 sm:grid-cols-2 mt-4 text-sm">
                <div className="flex items-center gap-2 text-slate-400 font-semibold">
                  <MapPin className="w-4 h-4" />
                  {profile.userType === 'seeker'
                    ? (profile as SeekerProfileData).location
                    : (profile as RecruiterProfileData).companyLocation
                  }
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-2">
                  <span className="px-3 py-2 rounded-2xl bg-slate-100 text-slate-700 text-xs font-black uppercase tracking-wider">
                    Plan: {planLabel}
                  </span>
                  <span className="px-3 py-2 rounded-2xl bg-slate-100 text-slate-700 text-xs font-black uppercase tracking-wider">
                    Credits: {isPremium ? 'Unlimited' : `${displayCredits} / ${displayCreditsTotal}`}
                  </span>
                </div>
              </div>

              {/* LINKS */}
              <div className="flex flex-wrap gap-3 pt-2">
                {profile.userType === 'seeker' && (
                  <>
                    {(profile as SeekerProfileData).links?.linkedin && (
                      <a href={(profile as SeekerProfileData).links.linkedin} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-2 rounded-xl theme-panel border theme-border text-slate-700 text-sm font-bold hover:theme-input transition-all">
                        <Link className="w-4 h-4 text-blue-600" /> LinkedIn
                      </a>
                    )}
                    {(profile as SeekerProfileData).links?.github && (
                      <a href={(profile as SeekerProfileData).links.github} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-2 rounded-xl theme-panel border theme-border text-slate-700 text-sm font-bold hover:theme-input transition-all">
                        <Code className="w-4 h-4" /> GitHub
                      </a>
                    )}
                    {(profile as SeekerProfileData).links?.portfolio && (
                      <a href={(profile as SeekerProfileData).links.portfolio} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-2 rounded-xl theme-panel border theme-border text-slate-700 text-sm font-bold hover:theme-input transition-all">
                        <Globe className="w-4 h-4 text-emerald-600" /> Portfolio <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </>
                )}

                {profile.userType === 'recruiter' && (
                  <>
                    {(profile as RecruiterProfileData).companyWebsite && (
                      <a href={(profile as RecruiterProfileData).companyWebsite} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-2 rounded-xl theme-panel border theme-border text-slate-700 text-sm font-bold hover:theme-input transition-all">
                        <Globe className="w-4 h-4 text-emerald-600" /> Visit Website <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {(profile as RecruiterProfileData).socialLinks?.linkedin && (
                      <a href={(profile as RecruiterProfileData).socialLinks!.linkedin} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-2 rounded-xl theme-panel border theme-border text-slate-700 text-sm font-bold hover:theme-input transition-all">
                        <Link className="w-4 h-4 text-blue-600" /> LinkedIn
                      </a>
                    )}
                    {(profile as RecruiterProfileData).socialLinks?.twitter && (
                      <a href={(profile as RecruiterProfileData).socialLinks!.twitter} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-2 rounded-xl theme-panel border theme-border text-slate-700 text-sm font-bold hover:theme-input transition-all">
                        <Globe className="w-4 h-4" /> Twitter
                      </a>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* ACTIONS */}
          <div className="flex flex-wrap gap-3">
            <button className="px-5 py-3 rounded-xl border theme-border theme-surface hover:theme-panel text-slate-700 text-sm font-bold flex items-center gap-2 transition-all shadow-sm">
              <Settings className="w-4 h-4 text-slate-400" /> Edit Profile
            </button>
            <button
              onClick={() => { setActiveTab('premium'); openCheckoutDrawer(); }}
              className="px-5 py-3 rounded-xl bg-linear-to-r from-amber-500 to-orange-600 text-white text-sm font-black shadow-lg hover:opacity-95 flex items-center gap-2 transition-all"
            >
              <Sparkles className="w-4 h-4 fill-amber-200 text-amber-200" /> Upgrade Premium
            </button>
          </div>
        </div>

        {/* TABS */}
        <div className="flex border-t theme-border px-6 theme-panel/50 overflow-x-auto">
          {[
            { id: 'overview', label: 'Overview', icon: Grid },
            { id: 'network', label: 'Network & Following', icon: Users },
            { id: 'premium', label: 'Premium & Billing', icon: CreditCard },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as ActiveTab)}
                className={`px-5 py-4 border-b-2 font-bold text-sm flex items-center gap-2 transition-all whitespace-nowrap ${
                  isActive ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================= */}
      {/* OVERVIEW */}
      {/* ================================================= */}

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            
            {/* SEEKER PROFILE CONTENT */}
            {profile.userType === 'seeker' && (
              <>
                <div className="theme-surface p-6 rounded-[2rem] border theme-border shadow-sm">
                  <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-4">
                    <UserCircle2 className="w-5 h-5 text-slate-400" /> About
                  </h3>
                  <p className="text-slate-600 leading-relaxed font-medium">{(profile as SeekerProfileData).about}</p>
                </div>

                <div className="theme-surface p-6 rounded-[2rem] border theme-border shadow-sm">
                  <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-6">
                    <Briefcase className="w-5 h-5 text-slate-400" /> Professional Experience
                  </h3>
                  <div className="space-y-7 border-l theme-border pl-5 ml-2">
                    {(profile as SeekerProfileData).experience?.map((exp, i) => (
                      <div key={i} className="relative">
                        <div className="absolute -left-[27px] top-1.5 w-3 h-3 rounded-full bg-blue-600 ring-4 ring-blue-50"></div>
                        <h4 className="font-black text-slate-900">{exp.role}</h4>
                        <p className="text-blue-600 text-sm font-bold">
                          {exp.company}<span className="text-slate-400 font-semibold"> • {exp.dates}</span>
                        </p>
                        <p className="text-slate-500 text-sm leading-relaxed mt-2 font-medium">{exp.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="theme-surface p-6 rounded-[2rem] border theme-border shadow-sm">
                  <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-5">
                    <FileText className="w-5 h-5 text-slate-400" /> Technical Competencies
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    {(profile as SeekerProfileData).skills?.map((skill) => (
                      <span key={skill} className="px-4 py-2 rounded-xl theme-panel border theme-border text-slate-700 font-bold text-sm shadow-sm">{skill}</span>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* RECRUITER PROFILE CONTENT */}
            {profile.userType === 'recruiter' && (
              <>
                <div className="theme-surface p-6 rounded-[2rem] border theme-border shadow-sm">
                  <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-4">
                    <Building2 className="w-5 h-5 text-slate-400" /> Company Overview
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-bold text-slate-500 mb-1">Tagline</p>
                      <p className="text-slate-900 font-semibold text-lg">{(profile as RecruiterProfileData).companyTagline}</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-500 mb-1">About</p>
                      <p className="text-slate-600 leading-relaxed font-medium">{(profile as RecruiterProfileData).companyAbout}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      {(profile as RecruiterProfileData).companySize && (
                        <div>
                          <p className="text-sm font-bold text-slate-500 mb-1">Company Size</p>
                          <p className="text-slate-900 font-semibold">{(profile as RecruiterProfileData).companySize}</p>
                        </div>
                      )}
                      {(profile as RecruiterProfileData).companyIndustry && (
                        <div>
                          <p className="text-sm font-bold text-slate-500 mb-1">Industry</p>
                          <p className="text-slate-900 font-semibold">{(profile as RecruiterProfileData).companyIndustry}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {(profile as RecruiterProfileData).companyOffices && (profile as RecruiterProfileData).companyOffices!.length > 0 && (
                  <div className="theme-surface p-6 rounded-[2rem] border theme-border shadow-sm">
                    <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-5">
                      <MapPin className="w-5 h-5 text-slate-400" /> Office Locations
                    </h3>
                    <div className="flex flex-wrap gap-3">
                      {(profile as RecruiterProfileData).companyOffices?.map((office, idx) => (
                        <span key={idx} className="px-4 py-2 rounded-xl theme-panel border theme-border text-slate-700 font-bold text-sm shadow-sm">{office}</span>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* RIGHT PANELS */}
          <div className="space-y-6">
            {profile.userType === 'seeker' && (
              <div className="theme-surface p-6 rounded-[2rem] border theme-border shadow-sm">
                <h3 className="text-xs uppercase tracking-wider font-black text-slate-400 mb-4">Analytics Overview</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-5 rounded-2xl theme-panel border theme-border">
                    <p className="text-3xl font-black text-slate-900">{(profile as SeekerProfileData).views || 0}</p>
                    <p className="text-xs text-slate-400 font-bold mt-1">Profile Views</p>
                  </div>
                  <div className="p-5 rounded-2xl theme-panel border theme-border">
                    <p className="text-3xl font-black text-blue-600">{(profile as SeekerProfileData).ats_matches || 0}%</p>
                    <p className="text-xs text-slate-400 font-bold mt-1">ATS Match</p>
                  </div>
                  <div className="p-5 rounded-2xl theme-panel border theme-border">
                    <p className="text-3xl font-black text-emerald-600">{connections.length}</p>
                    <p className="text-xs text-slate-400 font-bold mt-1">Connections</p>
                  </div>
                  <div className="p-5 rounded-2xl theme-panel border theme-border">
                    <p className="text-3xl font-black text-orange-600">{followingCount}</p>
                    <p className="text-xs text-slate-400 font-bold mt-1">Following</p>
                  </div>
                </div>
              </div>
            )}

            {profile.userType === 'recruiter' && (
              <div className="theme-surface p-6 rounded-[2rem] border theme-border shadow-sm">
                <h3 className="text-xs uppercase tracking-wider font-black text-slate-400 mb-4">Contact Information</h3>
                <div className="space-y-4">
                  {(profile as RecruiterProfileData).supportEmail && (
                    <div className="flex items-start gap-3">
                      <Mail className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs text-slate-400 font-bold">Email</p>
                        <a href={`mailto:${(profile as RecruiterProfileData).supportEmail}`} className="text-slate-900 font-semibold hover:text-blue-600 transition-colors">
                          {(profile as RecruiterProfileData).supportEmail}
                        </a>
                      </div>
                    </div>
                  )}
                  {(profile as RecruiterProfileData).supportPhone && (
                    <div className="flex items-start gap-3">
                      <Phone className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs text-slate-400 font-bold">Phone</p>
                        <p className="text-slate-900 font-semibold">{(profile as RecruiterProfileData).supportPhone}</p>
                      </div>
                    </div>
                  )}
                  {(profile as RecruiterProfileData).companyWebsite && (
                    <div className="flex items-start gap-3">
                      <Globe className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs text-slate-400 font-bold">Website</p>
                        <a href={(profile as RecruiterProfileData).companyWebsite} target="_blank" rel="noreferrer" className="text-blue-600 font-semibold hover:underline transition-colors">
                          Visit Website
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================= */}
      {/* NETWORK */}
      {/* ================================================= */}

      {activeTab === 'network' && (
        <div className="theme-surface p-8 rounded-[2.5rem] border theme-border shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">Your Professional Ecosystem</h2>
              <p className="text-slate-500 text-sm font-medium mt-1">Connect with recruiters, engineers, founders and global hiring teams.</p>
            </div>
            <button onClick={loadData} className="px-4 py-2 rounded-xl border theme-border theme-surface hover:theme-panel text-slate-700 font-bold text-sm flex items-center gap-2 transition-all">
              <RefreshCcw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>

          {connections.length === 0 && (
            <div className="py-20 text-center">
              <Users className="w-14 h-14 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-black text-slate-700">No connections found</h3>
              <p className="text-slate-400 text-sm mt-1">Your professional network will appear here.</p>
            </div>
          )}

          {connections.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {connections.map((person) => (
                <div key={person.id} className="p-5 rounded-3xl border theme-border hover:border-slate-300 theme-surface transition-all flex items-center justify-between gap-5 group shadow-sm">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={`w-14 h-14 rounded-2xl bg-linear-to-br ${person.grad} flex items-center justify-center text-white text-lg font-black shadow-md shrink-0`}>
                      {person.avatarInit}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-black text-slate-900 truncate group-hover:text-blue-600 transition-colors">{person.name}</h4>
                      <p className="text-sm text-slate-500 font-semibold truncate">{person.role}</p>
                      <p className="text-xs text-slate-400 font-bold truncate mt-1">{person.company}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleFollow(person.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-black transition-all shadow-sm shrink-0 flex items-center gap-2 ${
                      person.isFollowing ? 'theme-input text-slate-700 border theme-border hover:bg-[var(--color-surface-alt)]' : 'bg-slate-950 text-white hover:bg-slate-800'
                    }`}
                  >
                    {person.isFollowing ? <><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Following</> : <><Plus className="w-4 h-4" /> Follow</>}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================================================= */}
      {/* PREMIUM & BILLING */}
      {/* ================================================= */}

      {activeTab === 'premium' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          
          {/* FEATURES OVERVIEW */}
          <div className="xl:col-span-2 theme-surface p-8 rounded-[2.5rem] border theme-border shadow-sm flex flex-col justify-center">
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">Unlock Elite Market Velocity</h2>
              <p className="text-slate-500 text-sm font-medium mt-1">Premium tools for global opportunities and accelerated hiring pipelines.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-8">
              {['Unlimited AI Cover Letters', 'Priority ATS Sourcing', 'Global Visa Tracking', 'Direct Recruiter Access'].map((item) => (
                <div key={item} className="p-5 rounded-2xl border theme-border theme-panel flex gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <h4 className="font-bold text-slate-900 text-sm">{item}</h4>
                </div>
              ))}
            </div>
          </div>

          {/* DYNAMIC PLAN CARDS */}
          <div className="xl:col-span-1 space-y-6">
            {availablePlans.length === 0 && !loading && (
               <div className="bg-slate-100 p-8 rounded-[2.5rem] border border-slate-200 text-center">
                 <p className="text-slate-500 font-bold">No active plans found. Please check back later.</p>
               </div>
            )}
            
            {availablePlans.map((plan, index) => {
              const isPopular = plan.popular || index === 0;
              let parsedFeatures: string[] = [];
              try {
                parsedFeatures = typeof plan.features === 'string' ? JSON.parse(plan.features) : (plan.features || []);
              } catch (e) {
                // Ignore parse errors on fallback UI
              }

              return (
                <div key={plan.id || plan.name} className={`bg-linear-to-b ${isPopular ? 'from-slate-900 to-indigo-950 text-white' : 'from-slate-50 to-slate-100 text-slate-900 border border-slate-200'} p-8 rounded-[2.5rem] shadow-xl flex flex-col justify-between relative`}>
                  {isPopular && (
                    <div className="absolute top-0 right-8 transform -translate-y-1/2 bg-gradient-to-r from-amber-400 to-orange-500 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full shadow-md">
                      Recommended
                    </div>
                  )}
                  <div>
                    <span className={`${isPopular ? 'theme-surface/10 border-white/10 text-blue-300' : 'bg-slate-200 border-slate-300 text-slate-700'} border px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-wider`}>
                      {plan.name}
                    </span>
                    <h3 className="text-3xl font-black mt-4">{plan.name} Access</h3>
                    <div className="flex items-end gap-1 mt-6">
                      <span className="text-5xl font-black">{getPlanPrice(plan).replace('/mo','')}</span>
                      <span className={`${isPopular ? 'text-slate-400' : 'text-slate-500'} font-bold text-sm mb-1`}>/ month</span>
                    </div>

                    <div className={`space-y-3 mt-8 text-sm font-semibold ${isPopular ? 'text-slate-300' : 'text-slate-600'}`}>
                      {parsedFeatures.slice(0, 3).map((feat, i) => (
                        <p key={i} className="flex items-start gap-2">
                          <Check className={`w-4 h-4 shrink-0 mt-0.5 ${isPopular ? 'text-blue-400' : 'text-blue-600'}`} strokeWidth={3} /> {feat}
                        </p>
                      ))}
                      {parsedFeatures.length === 0 && (
                        <>
                          <p className="flex items-center gap-2"><Check className={`w-4 h-4 ${isPopular ? 'text-blue-400' : 'text-blue-600'}`} strokeWidth={3} /> Cancel anytime</p>
                          <p className="flex items-center gap-2"><Check className={`w-4 h-4 ${isPopular ? 'text-blue-400' : 'text-blue-600'}`} strokeWidth={3} /> ATS integrations</p>
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => openCheckoutDrawer(plan)}
                    className={`mt-10 w-full py-4 rounded-2xl font-black text-sm transition-all flex items-center justify-center gap-2 ${
                      isPopular ? 'theme-surface text-slate-900 hover:bg-slate-200' : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    Select Plan <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

        </div>
      )}
    </div>
  );
}