import React, { useState, useEffect } from 'react';
import { 
  Mail, Lock, User, Eye, EyeOff, ArrowRight, ArrowLeft, 
  Globe, Briefcase, GraduationCap, CreditCard, Smartphone, Target,
  CheckCircle2, ShieldCheck, AlertCircle, Building2, 
  Users, MapPin, Search, LineChart, Sparkles, Building, ChevronRight,
  Send, X, Shield, Loader2
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authService } from '../../../api/auth.service';
import StripePaymentModal from '../../../components/modals/StripeModal';
import PaystackPaymentModal from '../../../components/modals/PaystackModal';
import { recruiterBillingService } from '../../../api/recruiter.service'; 
import { v4 as uuidv4 } from 'uuid';

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const targetState = location.state; 

  // Navigation & Role State
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [role, setRole] = useState<'seeker' | 'recruiter'>('seeker');

  // Step 1: Core Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Step 2: Recruiter-Specific Form State
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [companySize, setCompanySize] = useState('1-10');
  const [companyLocation, setCompanyLocation] = useState('');
  
  // 🚀 DYNAMIC PLANS STATE
  const [availablePlans, setAvailablePlans] = useState<any[]>([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<any>(null); 
  
  // LIVE RECRUITER BILLING INTEGRATION STATES
  const [showCheckoutDrawer, setShowCheckoutDrawer] = useState(false);
  const [selectedGateway, setSelectedGateway] = useState<'STRIPE' | 'PAYSTACK' | 'MPESA'>('PAYSTACK');
  const [mpesaPhone, setMpesaPhone] = useState('');
  
  // Modals & Polling State
  const [processingModal, setProcessingModal] = useState<{ 
    isOpen: boolean; 
    type: 'MPESA' | null; 
    message: string;
    status: 'pending' | 'success' | 'error';
  }>({ isOpen: false, type: null, message: '', status: 'pending' });
  
  const [stripeClientSecret, setStripeClientSecret] = useState<string | null>(null);
  const [showStripeModal, setShowStripeModal] = useState(false);
  const [showPaystackModal, setShowPaystackModal] = useState(false);

  // Step 3: Verification State
  const [verificationCode, setVerificationCode] = useState('');
  
  // UI States
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, text: 'Weak', color: 'bg-slate-200' });

  // 🚀 FETCH DYNAMIC PLANS ON MOUNT
  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const plansData = await recruiterBillingService.getPricingPlans();
        const plansList = Array.isArray((plansData as any)?.plans) ? (plansData as any).plans : (Array.isArray(plansData) ? plansData : []);
        
        // Filter out Free/Enterprise tiers if you only want paid self-serve checkout plans here
        const selfServePlans = plansList.filter(p => parseFloat(String(p.price || p.priceUSD || 0)) > 0);
        
        setAvailablePlans(selfServePlans);

        if (selfServePlans.length > 0) {
          const defaultPlan = selfServePlans.find((p: any) => p.popular) || selfServePlans[0];
          const rawPrice = defaultPlan.priceUSD || defaultPlan.price || defaultPlan.amount || 0;
          const parsedAmount = typeof rawPrice === 'string' ? parseFloat(rawPrice.replace(/[^0-9.-]+/g,"")) : rawPrice;

          setSelectedPlan({ 
            ...defaultPlan,
            name: defaultPlan.name, 
            price: typeof rawPrice === 'string' && rawPrice.includes('$') ? rawPrice : `$${parsedAmount.toFixed(2)}`, 
            amount: parsedAmount,
            priceUSD: parsedAmount 
          });
        }
      } catch (error) {
        console.error("Failed to fetch dynamic pricing plans", error);
        // Fallback safety if API fails so they aren't blocked from registering
        setSelectedPlan({ name: 'Growth Tier', price: '$99.00', amount: 99, priceUSD: 99 });
      } finally {
        setIsLoadingPlans(false);
      }
    };
    fetchPlans();
  }, []);

  // Evaluate password strength dynamically
  useEffect(() => {
    let score = 0;
    if (password.length >= 8) score += 1;
    if (password.match(/[A-Z]/)) score += 1;
    if (password.match(/[0-9]/)) score += 1;
    if (password.match(/[^A-Za-z0-9]/)) score += 1;

    let text = 'Weak';
    let color = 'bg-red-500';
    if (score === 2) { text = 'Fair'; color = 'bg-amber-500'; }
    if (score === 3) { text = 'Good'; color = 'bg-blue-500'; }
    if (score >= 4) { text = 'Strong'; color = 'bg-emerald-500'; }
    if (password.length === 0) { text = ''; color = 'bg-slate-200'; score = 0; }

    setPasswordStrength({ score, text, color });
  }, [password]);

  // --- LOGIC FLOW: Step 1 -> Step 2 (or API) ---
  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (role === 'recruiter') {
      setStep(2);
    } else {
      await executeRegistration();
    }
  };

  const handleStep2Submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!selectedPlan) {
      setErrorMsg("Please wait for pricing plans to load.");
      return;
    }
    setShowCheckoutDrawer(true);
  };

  // --- LOGIC FLOW: API Execution & Polling ---
  const executeRegistration = async () => {
    if (role === 'recruiter' && selectedGateway === 'MPESA' && !mpesaPhone) {
      setErrorMsg('Please enter your M-Pesa number for the setup token payment.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');
    
    try {
      if (role === 'seeker') {
        await authService.registerSeeker({ full_name: fullName, email, password });
        setStep(3);
      } else {
        const idempotencyKey = uuidv4();

        const resp = await authService.registerRecruiter({
          full_name: fullName,
          email,
          password,
          company_name: companyName,
          industry: industry,
          company_size: companySize,
          location: companyLocation,
          gateway: selectedGateway,
          phone: selectedGateway === 'MPESA' ? mpesaPhone : '',
          planName: selectedPlan.name,
          idempotencyKey
        });

        const actionUrl = resp.data?.actionUrl || resp.actionUrl;
        const checkoutUrl = resp.data?.checkoutUrl || resp.checkoutUrl;
        const reference = resp.data?.reference || resp.reference || idempotencyKey;
        const message = resp.data?.message || resp.message;

        setShowCheckoutDrawer(false);

        if (selectedGateway === 'STRIPE') {
          const secret = actionUrl || checkoutUrl;
          if (!secret) {
             setErrorMsg("Payment initialization failed. Missing Stripe token.");
             setShowCheckoutDrawer(true);
             return;
          }
          setStripeClientSecret(secret);
          setShowStripeModal(true);

        } else if (selectedGateway === 'PAYSTACK') {
          setShowPaystackModal(true); 

        } else if (selectedGateway === 'MPESA') {
          // 1. Set to Pending State
          setProcessingModal({ 
            isOpen: true, 
            type: 'MPESA', 
            message: message || "Please check your phone for the M-Pesa PIN prompt.",
            status: 'pending'
          });
          
          // 2. 🚀 LIVE POLLING FOR REGISTRATION PAYMENT
          const finalStatus = await recruiterBillingService.pollPaymentStatus(reference);

          if (finalStatus === 'SUCCESS') {
            setProcessingModal(prev => ({ ...prev, message: 'Payment received! Finalizing account...', status: 'success' }));
            setTimeout(() => {
              setProcessingModal({ isOpen: false, type: null, message: '', status: 'pending' });
              setStep(3); 
            }, 2000);
          } else {
            setProcessingModal(prev => ({ ...prev, message: 'Payment timed out or failed. Please try again.', status: 'error' }));
            setTimeout(() => {
              setProcessingModal({ isOpen: false, type: null, message: '', status: 'pending' });
              setShowCheckoutDrawer(true); 
            }, 4000);
          }
        }
      }
    } catch (err: any) {
      const message = err.response?.data?.error || err.response?.data?.message || err.message || 'Registration failed.';
      setErrorMsg(message);
      setShowCheckoutDrawer(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    try {
      await authService.verifyEmail({ email, code: verificationCode });
      
      if (role === 'recruiter') {
        navigate('/profile/edit?onboarding=true&type=recruiter', { 
          replace: true,
          state: { from: targetState?.from } 
        });
      } else {
        navigate('/profile/edit?onboarding=true', { 
          replace: true,
          state: { from: targetState?.from } 
        });
      }
      
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || 'Invalid or expired verification code.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-slate-50 font-sans selection:bg-blue-100 selection:text-blue-900">
      
      {/* 🚀 NATIVE STRIPE MODAL */}
      {showStripeModal && stripeClientSecret && selectedPlan && (
        <StripePaymentModal 
          isOpen={showStripeModal}
          plan={selectedPlan}
          clientSecret={stripeClientSecret} 
          email={email}
          onClose={() => {
            setShowStripeModal(false);
            setStripeClientSecret(null);
          }} 
          onSuccess={() => {
            setShowStripeModal(false);
            setStep(3); 
          }}
        />
      )}

      {/* 🚀 NATIVE PAYSTACK MODAL */}
      {showPaystackModal && selectedPlan && (
        <PaystackPaymentModal
          isOpen={showPaystackModal}
          plan={selectedPlan}
          email={email}
          onClose={() => setShowPaystackModal(false)}
          onSuccess={() => {
            setShowPaystackModal(false);
            setStep(3);
          }}
        />
      )}

      {/* 🚀 SLIDING DRAWER MODAL FOR CHECKOUT */}
      {showCheckoutDrawer && selectedPlan && (
        <div className="fixed inset-0 z-[50] flex justify-end bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-200 flex flex-col animate-in slide-in-from-right duration-300">
            
            <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-600" /> Secure Checkout
                </h3>
                <p className="text-xs font-bold text-slate-500 mt-1">Workspace & Plan Activation</p>
              </div>
              <button 
                onClick={() => !isLoading && setShowCheckoutDrawer(false)}
                disabled={isLoading}
                className="p-2 hover:bg-slate-200 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
              
              {/* Order Summary */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 p-5 rounded-2xl mb-6">
                <div className="text-[10px] font-black text-blue-600 uppercase tracking-wider mb-2">Order Summary</div>
                <div className="flex justify-between items-center">
                  <div className="text-lg font-black text-slate-900">{selectedPlan.name}</div>
                  <div className="text-2xl font-black text-slate-900">${(selectedPlan.amount || 0).toFixed(2)}</div>
                </div>
              </div>

              {/* Payment Selection */}
              <div className="mb-4 text-sm font-black text-slate-900">Payment Gateway</div>
              
              <div className="space-y-4 mb-6">
                <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
                  {(['PAYSTACK', 'STRIPE', 'MPESA'] as const).map((type) => (
                    <button 
                      key={type}
                      type="button"
                      onClick={() => setSelectedGateway(type)} 
                      className={`flex-1 py-2 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all ${selectedGateway === type ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
                    >
                      {type}
                    </button>
                  ))}
                </div>

                {selectedGateway === 'MPESA' && (
                  <div className="space-y-3 animate-in fade-in">
                    <input 
                      type="tel" 
                      placeholder="e.g. 254712345678" 
                      value={mpesaPhone} 
                      onChange={(e) => setMpesaPhone(e.target.value)} 
                      className="w-full p-3 bg-white border border-emerald-200 focus:border-emerald-500 rounded-xl text-sm font-bold outline-none shadow-sm" 
                    />
                    <p className="text-[10px] font-bold text-slate-500 px-1">A secure STK push will be sent to your phone to activate the account.</p>
                  </div>
                )}
                
                {selectedGateway !== 'MPESA' && (
                  <p className="text-xs font-bold text-slate-500 p-3 bg-slate-50 rounded-xl border border-slate-200">
                    A secure {selectedGateway === 'STRIPE' ? 'Stripe' : 'Paystack'} modal will open to complete this transaction.
                  </p>
                )}
              </div>
            </div>

            <div className="p-6 border-t border-slate-200 bg-slate-50">
              <button 
                onClick={executeRegistration}
                disabled={isLoading || (selectedGateway === 'MPESA' && !mpesaPhone)}
                className={`w-full py-4 text-white rounded-xl font-black uppercase tracking-wider text-xs shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2 ${
                  selectedGateway === 'STRIPE' ? 'bg-slate-900 hover:bg-slate-800' : 
                  selectedGateway === 'PAYSTACK' ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-emerald-600 hover:bg-emerald-700'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Lock className="w-4 h-4" /> Pay ${(selectedPlan.amount || 0).toFixed(2)} & Register</>}
              </button>
              <div className="mt-4 flex items-center justify-center gap-2 text-[10px] font-bold text-slate-400">
                <Shield className="w-3.5 h-3.5" /> Secured by AES-256 encryption & PCI compliance
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🚀 M-PESA PROCESSING STATE DRAWER (POLLING) */}
      {processingModal.isOpen && processingModal.type === 'MPESA' && (
        <div className="fixed inset-0 z-[70] flex justify-end bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-sm bg-indigo-50 h-full shadow-2xl border-l border-indigo-200 flex flex-col animate-in slide-in-from-right duration-300">
            
            <div className="p-6 border-b border-indigo-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-black text-indigo-900">Transaction Status</h2>
                <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">
                  {processingModal.status === 'pending' ? 'Awaiting Verification' : processingModal.status === 'success' ? 'Account Verified' : 'Transaction Failed'}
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

      {/* LEFT SIDE: PREMIUM BRANDING */}
      <div className="hidden lg:flex flex-col flex-1 max-w-[45%] xl:max-w-[40%] bg-slate-900 text-white relative overflow-hidden p-12">
        <div className={`absolute inset-0 transition-opacity duration-1000 ${role === 'seeker' ? 'opacity-100' : 'opacity-0'}`}>
           <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-600/30 blur-[120px] rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
           <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-cyan-600/20 blur-[120px] rounded-full -translate-x-1/3 translate-y-1/3 pointer-events-none"></div>
        </div>
        <div className={`absolute inset-0 transition-opacity duration-1000 ${role === 'recruiter' ? 'opacity-100' : 'opacity-0'}`}>
           <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-600/30 blur-[120px] rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
           <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-teal-600/20 blur-[120px] rounded-full -translate-x-1/3 translate-y-1/3 pointer-events-none"></div>
        </div>
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay pointer-events-none"></div>

        <div className="relative z-10 flex flex-col h-full">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-12 h-12 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl flex items-center justify-center text-white shadow-xl">
              <Globe className="w-7 h-7 stroke-[2]" />
            </div>
            <span className="font-extrabold text-2xl tracking-tight">GlobalKonnect</span>
          </div>
          
          <div className="flex-1 flex flex-col justify-center mt-12">
            <div className="animate-in fade-in slide-in-from-left-4 duration-700">
              {role === 'seeker' ? (
                <>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-black uppercase tracking-widest mb-6 shadow-sm">
                    <Sparkles className="w-3.5 h-3.5" /> Global Talent Network
                  </div>
                  <h1 className="text-5xl xl:text-6xl font-extrabold leading-[1.1] mb-6 tracking-tight">
                    Your next great career move starts <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">here.</span>
                  </h1>
                  <p className="text-slate-300 text-lg md:text-xl font-medium max-w-md leading-relaxed">
                    Join thousands of professionals securing roles with visa sponsorship and global mobility.
                  </p>
                </>
              ) : (
                <>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-black uppercase tracking-widest mb-6 shadow-sm">
                    <Building className="w-3.5 h-3.5" /> Enterprise Hiring
                  </div>
                  <h1 className="text-5xl xl:text-6xl font-extrabold leading-[1.1] mb-6 tracking-tight">
                    Hire the <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">top 1%</span> of global talent.
                  </h1>
                  <p className="text-slate-300 text-lg md:text-xl font-medium max-w-md leading-relaxed">
                    Leverage AI to source, screen, and hire candidates perfectly matched to your organization layout.
                  </p>
                </>
              )}

              <div className="grid grid-cols-1 gap-6 mt-12">
                {role === 'seeker' ? [
                  { icon: ShieldCheck, title: 'Verified Global Opportunities', desc: 'Direct access to employers offering relocation and remote work.' },
                  { icon: Target, title: 'Precision AI Matching', desc: 'Our engine pairs your specific tech stack to the perfect role.' }
                ].map((f, i) => (
                  <div key={i} className="flex gap-4 items-start">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/20 flex items-center justify-center shrink-0 shadow-inner">
                      <f.icon className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg">{f.title}</h4>
                      <p className="text-slate-400 text-sm font-medium leading-relaxed">{f.desc}</p>
                    </div>
                  </div>
                )) : [
                  { icon: Search, title: 'AI Candidate Sourcing', desc: 'Instantly find matches based on complex criteria.' },
                  { icon: LineChart, title: 'Integrated ATS Kanban', desc: 'Visualize and manage your entire hiring pipeline.' }
                ].map((f, i) => (
                  <div key={i} className="flex gap-4 items-start">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/20 flex items-center justify-center shrink-0 shadow-inner">
                      <f.icon className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg">{f.title}</h4>
                      <p className="text-slate-400 text-sm font-medium leading-relaxed">{f.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          <div className="mt-8 pt-8 border-t border-white/10 flex justify-between items-center text-xs font-black uppercase tracking-widest text-slate-500">
            <span>© 2026 GlobalKonnect Inc.</span>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: FORM AREA */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 overflow-y-auto bg-white relative">
        
        {/* Mobile Logo */}
        <div className="lg:hidden flex items-center justify-center gap-2 mb-8 w-full cursor-pointer" onClick={() => navigate('/')}>
          <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white shadow-md">
            <Globe className="w-6 h-6 stroke-[2.5]" />
          </div>
          <span className="font-extrabold text-2xl text-slate-900 tracking-tight">GlobalKonnect</span>
        </div>

        <div className="w-full max-w-xl mx-auto flex flex-col justify-center">
          
          {/* Progress Bar */}
          <div className="flex items-center gap-2 mb-10 w-full max-w-md mx-auto">
            <div className={`h-1.5 rounded-full flex-1 transition-all duration-500 ${step >= 1 ? 'bg-slate-900' : 'bg-slate-100'}`}></div>
            <div className={`h-1.5 rounded-full flex-1 transition-all duration-500 ${step >= 2 ? 'bg-slate-900' : 'bg-slate-100'}`}></div>
            <div className={`h-1.5 rounded-full flex-1 transition-all duration-500 ${step >= 3 ? 'bg-slate-900' : 'bg-slate-100'}`}></div>
          </div>

          {errorMsg && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2 shadow-sm">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm font-bold text-red-800 leading-relaxed">{errorMsg}</p>
            </div>
          )}

          {/* --- STEP 1: CORE ACCOUNT DETAILS --- */}
          {step === 1 && (
            <div className="animate-in fade-in slide-in-from-right-8 duration-500">
              <div className="mb-8 text-center sm:text-left">
                <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mb-3">Create your account</h2>
                <p className="text-slate-500 font-medium text-lg">Select your role to personalize your experience.</p>
              </div>

              {/* Role Toggle */}
              <div className="flex p-1.5 bg-slate-50 border border-slate-200 rounded-2xl mb-8 shadow-inner">
                <button
                  type="button"
                  onClick={() => setRole('seeker')}
                  className={`flex-1 py-3.5 flex items-center justify-center gap-2 text-sm font-bold rounded-xl transition-all duration-300 ${role === 'seeker' ? 'bg-white text-blue-600 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  <GraduationCap className="w-5 h-5" /> Job Seeker
                </button>
                <button
                  type="button"
                  onClick={() => setRole('recruiter')}
                  className={`flex-1 py-3.5 flex items-center justify-center gap-2 text-sm font-bold rounded-xl transition-all duration-300 ${role === 'recruiter' ? 'bg-white text-emerald-600 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  <Briefcase className="w-5 h-5" /> Hiring / Recruiter
                </button>
              </div>

              <form onSubmit={handleStep1Submit} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-slate-700 ml-1">Full Name</label>
                  <div className="flex items-center gap-3 px-4 py-3.5 bg-white border border-slate-200 rounded-2xl focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all group">
                    <User className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 shrink-0 transition-colors" />
                    <input 
                      type="text" required placeholder="John Doe" 
                      value={fullName} onChange={(e) => setFullName(e.target.value)}
                      className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-300 font-bold"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-slate-700 ml-1">Email Address</label>
                  <div className="flex items-center gap-3 px-4 py-3.5 bg-white border border-slate-200 rounded-2xl focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all group">
                    <Mail className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 shrink-0 transition-colors" />
                    <input 
                      type="email" required placeholder={role === 'recruiter' ? 'work@company.com' : 'you@example.com'}
                      value={email} onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-300 font-bold"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-slate-700 ml-1">Secure Password</label>
                  <div className="flex items-center gap-3 px-4 py-3.5 bg-white border border-slate-200 rounded-2xl focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all group">
                    <Lock className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 shrink-0 transition-colors" />
                    <input 
                      type={showPassword ? "text" : "password"} required placeholder="Min. 8 characters" minLength={6}
                      value={password} onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-300 font-bold tracking-wide"
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-slate-400 hover:text-slate-600 transition-colors">
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  
                  {password.length > 0 && (
                    <div className="flex items-center gap-2 mt-2 px-1 animate-in fade-in">
                      <div className="flex gap-1 flex-1 h-1.5">
                        {[1, 2, 3, 4].map(idx => (
                          <div key={idx} className={`h-full flex-1 rounded-full ${idx <= passwordStrength.score ? passwordStrength.color : 'bg-slate-100'}`}></div>
                        ))}
                      </div>
                      <span className={`text-[10px] font-black uppercase tracking-wider ${passwordStrength.color.replace('bg-', 'text-')}`}>
                        {passwordStrength.text}
                      </span>
                    </div>
                  )}
                </div>

                <button 
                  type="submit" 
                  disabled={isLoading}
                  className={`w-full mt-8 flex items-center justify-center gap-2 py-4 text-white font-black text-lg rounded-2xl shadow-xl transition-all active:scale-[0.98] disabled:opacity-70 group ${role === 'seeker' ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'}`}
                >
                  {isLoading ? <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin mx-auto"></div> : (
                    <>
                      <span>{role === 'recruiter' ? 'Continue to Onboarding' : 'Create Account'}</span>
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-10 text-center border-t border-slate-100 pt-6">
                <p className="text-sm font-bold text-slate-500">
                  Already have an account?{' '}
                  <button onClick={() => navigate('/login', { state: targetState })} className="text-slate-900 font-black hover:text-blue-600 transition-colors underline decoration-2 underline-offset-4">Log in here</button>
                </p>
              </div>
            </div>
          )}

          {/* --- STEP 2: RECRUITER ONBOARDING --- */}
          {step === 2 && role === 'recruiter' && (
            <div className="animate-in fade-in slide-in-from-right-8 duration-500">
              <button onClick={() => setStep(1)} className="flex items-center gap-2 text-sm font-black text-slate-400 hover:text-slate-900 mb-8 transition-colors">
                <ArrowLeft className="w-4 h-4" /> Back to Account Details
              </button>
              
              <div className="mb-8">
                <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mb-3">Company Profile</h2>
                <p className="text-slate-500 font-medium text-lg leading-relaxed">
                  Tell us about your organization to unlock the AI sourcing engine.
                </p>
              </div>

              <form onSubmit={handleStep2Submit} className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-3 px-4 py-3.5 bg-white border border-slate-200 rounded-2xl focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10 transition-all group">
                    <Building className="w-5 h-5 text-slate-400 group-focus-within:text-emerald-500 shrink-0 transition-colors" />
                    <input 
                      type="text" required placeholder="Legal Company Name" 
                      value={companyName} onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-300 font-bold"
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex items-center gap-3 px-4 py-3.5 bg-white border border-slate-200 rounded-2xl focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10 transition-all group">
                      <Briefcase className="w-5 h-5 text-slate-400 group-focus-within:text-emerald-500 shrink-0 transition-colors" />
                      <select 
                        required value={industry} onChange={(e) => setIndustry(e.target.value)}
                        className="w-full bg-transparent outline-none text-slate-900 font-bold appearance-none cursor-pointer invalid:text-slate-300"
                      >
                        <option value="" disabled>Industry...</option>
                        <option value="Technology">Technology & Software</option>
                        <option value="Finance">Finance & Banking</option>
                        <option value="Healthcare">Healthcare</option>
                        <option value="Manufacturing">Manufacturing</option>
                        <option value="Retail">Retail & E-commerce</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-3 px-4 py-3.5 bg-white border border-slate-200 rounded-2xl focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10 transition-all group">
                      <Users className="w-5 h-5 text-slate-400 group-focus-within:text-emerald-500 shrink-0 transition-colors" />
                      <select 
                        required value={companySize} onChange={(e) => setCompanySize(e.target.value)}
                        className="w-full bg-transparent outline-none text-slate-900 font-bold appearance-none cursor-pointer"
                      >
                        <option value="1-10">1-10 Employees</option>
                        <option value="11-50">11-50 Employees</option>
                        <option value="51-200">51-200 Employees</option>
                        <option value="201-500">201-500 Employees</option>
                        <option value="500+">500+ Employees</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 px-4 py-3.5 bg-white border border-slate-200 rounded-2xl focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10 transition-all group">
                    <MapPin className="w-5 h-5 text-slate-400 group-focus-within:text-emerald-500 shrink-0 transition-colors" />
                    <input 
                      type="text" required placeholder="Headquarters Location (e.g. San Francisco, CA)" 
                      value={companyLocation} onChange={(e) => setCompanyLocation(e.target.value)}
                      className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-300 font-bold"
                    />
                  </div>
                </div>

                {/* 🚀 DYNAMIC PLANS RENDER */}
                <div className="border-t border-slate-100 pt-6 space-y-4">
                  <div className="flex justify-between items-center mb-2">
                    <div className="text-sm font-black text-slate-900">Select Your Operating Plan</div>
                    {isLoadingPlans && <Loader2 className="w-4 h-4 text-emerald-500 animate-spin" />}
                  </div>
                  
                  {availablePlans.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3 p-1 bg-slate-50 border border-slate-200 rounded-2xl shadow-inner">
                      {availablePlans.map((plan) => {
                         const rawPrice = plan.priceUSD || plan.price || plan.amount || 0;
                         const parsedAmount = typeof rawPrice === 'string' ? parseFloat(rawPrice.replace(/[^0-9.-]+/g,"")) : rawPrice;
                         const isSelected = selectedPlan?.name === plan.name;

                         return (
                           <button 
                             key={plan.id || plan.name}
                             type="button"
                             onClick={() => setSelectedPlan({ ...plan, name: plan.name, price: typeof rawPrice === 'string' && rawPrice.includes('$') ? rawPrice : `$${parsedAmount.toFixed(2)}`, amount: parsedAmount, priceUSD: parsedAmount })}
                             className={`py-3 px-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all flex flex-col items-center justify-center gap-1 ${isSelected ? 'bg-white text-slate-900 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-700'}`}
                           >
                             <span className="truncate w-full text-center">{plan.name}</span>
                             <span className="text-[10px] font-bold opacity-70">${parsedAmount.toFixed(2)}/mo</span>
                           </button>
                         );
                      })}
                    </div>
                  ) : !isLoadingPlans ? (
                     <div className="text-xs text-red-500 font-bold p-3 bg-red-50 rounded-xl">Could not load pricing plans. Please try again later.</div>
                  ) : null}
                </div>

                <div className="pt-6 space-y-4">
                  <button 
                    type="submit" disabled={isLoading || isLoadingPlans || !selectedPlan}
                    className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-lg rounded-2xl shadow-xl shadow-emerald-600/20 transition-all active:scale-[0.98] disabled:opacity-70 group"
                  >
                    <span>Proceed to Secure Checkout</span><ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* --- STEP 3: VERIFY EMAIL --- */}
          {step === 3 && (
            <div className="animate-in fade-in slide-in-from-right-8 duration-500 text-center py-10">
              <div className="w-24 h-24 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner border-4 border-white">
                <Send className="w-10 h-10 ml-1" />
              </div>
              
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mb-4">Check your inbox</h2>
              <p className="text-slate-500 font-medium text-lg leading-relaxed mb-10 max-w-sm mx-auto">
                We've sent a 6-digit verification code to <span className="text-slate-900 font-black block mt-1">{email}</span>
              </p>

              <form onSubmit={handleVerifyEmail} className="space-y-8 max-w-sm mx-auto">
                <div className="bg-white border border-slate-200 shadow-sm rounded-3xl p-4 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all">
                  <input 
                    type="text" maxLength={6} required placeholder="000000" 
                    value={verificationCode} onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                    className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-200 font-black text-4xl tracking-[0.4em] text-center h-16"
                  />
                </div>
                <button 
                  type="submit" disabled={isLoading || verificationCode.length !== 6}
                  className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white font-black text-lg rounded-2xl shadow-xl shadow-slate-900/20 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin mx-auto"></div> : 'Verify & Continue'}
                </button>
              </form>

              <p className="mt-12 text-sm font-bold text-slate-500">
                Didn't receive the email? <button type="button" className="text-blue-600 hover:text-blue-800 underline decoration-2 underline-offset-4">Click to resend</button>
              </p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}