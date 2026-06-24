import React, { useState, useEffect } from 'react';
import { 
  Mail, Lock, User, Eye, EyeOff, ArrowRight, ArrowLeft, 
  Globe, Briefcase, GraduationCap, CreditCard, Smartphone, 
  CheckCircle2, ShieldCheck, AlertCircle, KeyRound, Building2, FileText ,MessageSquare ,
  Users, MapPin, Search, LineChart, Sparkles, Building, ChevronRight
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../../../api/auth.service';

export default function Register() {
  const navigate = useNavigate();

  // Navigation & Role State
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [role, setRole] = useState<'seeker' | 'recruiter'>('seeker');

  // Common Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Recruiter-Specific Form State
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [companySize, setCompanySize] = useState('1-10');
  const [companyLocation, setCompanyLocation] = useState('');

  // Verification & Payment State
  const [verificationCode, setVerificationCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'mobile'>('card');
  
  // UI States
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, text: 'Weak', color: 'bg-slate-200' });

  // Evaluate password strength on change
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

  // Step 1 -> 2
  const handleNextStep = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (role === 'recruiter') {
      setStep(2);
    } else {
      await executeRegistration();
    }
  };

  // Step 2 -> Execute API
  const executeRegistration = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    
    try {
      if (role === 'seeker') {
        await authService.registerSeeker({
          full_name: fullName,
          email,
          password
        });
      } else {
        await authService.registerRecruiter({
          full_name: fullName,
          email,
          password,
          company_name: companyName,
          industry: industry,
          company_size: companySize,
          location: companyLocation
        });
      }
      setStep(3);
    } catch (err: any) {
      const message = err.response?.data?.error || err.response?.data?.message || err.message || 'Registration failed.';
      setErrorMsg(message);
      setStep(1); 
    } finally {
      setIsLoading(false);
    }
  };

  // Step 3 -> Verification
  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    try {
      await authService.verifyEmail({ email, code: verificationCode });
      navigate('/login', { state: { message: 'Email verified successfully! You can now log in.' } });
    } catch (err: any) {
      const message = err.response?.data?.error || 'Invalid or expired verification code.';
      setErrorMsg(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-slate-50 font-sans selection:bg-blue-100 selection:text-blue-900">
      
      {/* =========================================
          LEFT SIDE: MARKETING & BRANDING (Desktop Only)
          ========================================= */}
      <div className="hidden lg:flex flex-col flex-1 max-w-[45%] xl:max-w-[40%] bg-slate-900 text-white relative overflow-hidden p-12">
        {/* Dynamic Abstract Backgrounds based on Role */}
        <div className={`absolute inset-0 transition-opacity duration-1000 ${role === 'seeker' ? 'opacity-100' : 'opacity-0'}`}>
           <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-600/30 blur-[120px] rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
           <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-cyan-600/20 blur-[120px] rounded-full -translate-x-1/3 translate-y-1/3 pointer-events-none"></div>
        </div>
        <div className={`absolute inset-0 transition-opacity duration-1000 ${role === 'recruiter' ? 'opacity-100' : 'opacity-0'}`}>
           <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-600/30 blur-[120px] rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
           <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-teal-600/20 blur-[120px] rounded-full -translate-x-1/3 translate-y-1/3 pointer-events-none"></div>
        </div>
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-10 mix-blend-overlay pointer-events-none"></div>

        <div className="relative z-10 flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl flex items-center justify-center text-white shadow-xl">
              <Globe className="w-7 h-7 stroke-[2]" />
            </div>
            <span className="font-extrabold text-2xl tracking-tight">GlobalKonnect</span>
          </div>
          
          <div className="flex-1 flex flex-col justify-center mt-12">
            <div className="animate-in fade-in slide-in-from-left-4 duration-700">
              {role === 'seeker' ? (
                <>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-sm font-bold mb-6">
                    <Sparkles className="w-4 h-4" /> Global Talent Network
                  </div>
                  <h1 className="text-5xl xl:text-6xl font-extrabold leading-[1.1] mb-6">
                    Your next great career move starts <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">here.</span>
                  </h1>
                  <p className="text-slate-300 text-lg md:text-xl font-medium max-w-md leading-relaxed">
                    Join thousands of professionals securing roles with visa sponsorship and global mobility.
                  </p>
                </>
              ) : (
                <>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-sm font-bold mb-6">
                    <Building className="w-4 h-4" /> Enterprise Hiring
                  </div>
                  <h1 className="text-5xl xl:text-6xl font-extrabold leading-[1.1] mb-6">
                    Hire the <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">top 1%</span> of global talent.
                  </h1>
                  <p className="text-slate-300 text-lg md:text-xl font-medium max-w-md leading-relaxed">
                    Leverage AI to source, screen, and hire candidates perfectly matched to your company culture and tech stack.
                  </p>
                </>
              )}

              {/* Feature Grid based on role */}
              <div className="grid grid-cols-1 gap-6 mt-12">
                {role === 'seeker' ? [
                  { icon: FileText, title: 'AI Resume Optimization', desc: 'Auto-format your CV for maximum ATS visibility.' },
                  { icon: Globe, title: 'Visa-Sponsored Roles', desc: 'Direct access to employers offering relocation.' },
                  { icon: MessageSquare, title: 'Direct Messaging', desc: 'Skip the line. Message hiring managers directly.' }
                ].map((f, i) => (
                  <div key={i} className="flex gap-4 items-start">
                    <div className="w-10 h-10 rounded-lg bg-blue-500/20 border border-blue-400/20 flex items-center justify-center shrink-0">
                      <f.icon className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg">{f.title}</h4>
                      <p className="text-slate-400 text-sm">{f.desc}</p>
                    </div>
                  </div>
                )) : [
                  { icon: Search, title: 'AI Candidate Sourcing', desc: 'Instantly find matches based on complex criteria.' },
                  { icon: LineChart, title: 'Integrated ATS Kanban', desc: 'Visualize and manage your entire hiring pipeline.' },
                  { icon: ShieldCheck, title: 'Verified Profiles', desc: 'Trust engine ensures candidate data accuracy.' }
                ].map((f, i) => (
                  <div key={i} className="flex gap-4 items-start">
                    <div className="w-10 h-10 rounded-lg bg-emerald-500/20 border border-emerald-400/20 flex items-center justify-center shrink-0">
                      <f.icon className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg">{f.title}</h4>
                      <p className="text-slate-400 text-sm">{f.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          <div className="mt-8 pt-8 border-t border-white/10 flex justify-between items-center text-sm font-medium text-slate-400">
            <span>© 2026 GlobalKonnect Inc.</span>
            <div className="flex gap-4">
              <a href="#" className="hover:text-white transition-colors">Privacy</a>
              <a href="#" className="hover:text-white transition-colors">Terms</a>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================
          RIGHT SIDE: FORM AREA (Responsive full width on mobile)
          ========================================= */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 overflow-y-auto bg-white relative">
        
        {/* Mobile Logo (Visible only on small screens) */}
        <div className="lg:hidden flex items-center justify-center gap-2 mb-8 w-full">
          <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white">
            <Globe className="w-6 h-6 stroke-[2.5]" />
          </div>
          <span className="font-extrabold text-2xl text-slate-900 tracking-tight">GlobalKonnect</span>
        </div>

        <div className="w-full max-w-xl mx-auto flex flex-col justify-center">
          
          {/* Progress Bar */}
          <div className="flex items-center gap-2 mb-10 w-full max-w-md mx-auto">
            <div className={`h-1.5 rounded-full flex-1 transition-all duration-500 ${step >= 1 ? 'bg-slate-900' : 'bg-slate-200'}`}></div>
            <div className={`h-1.5 rounded-full flex-1 transition-all duration-500 ${step >= 2 ? 'bg-slate-900' : 'bg-slate-200'}`}></div>
            <div className={`h-1.5 rounded-full flex-1 transition-all duration-500 ${step >= 3 ? 'bg-slate-900' : 'bg-slate-200'}`}></div>
          </div>

          {errorMsg && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm font-bold text-red-800 leading-relaxed">{errorMsg}</p>
            </div>
          )}

          {/* --- STEP 1: ACCOUNT DETAILS --- */}
          {step === 1 && (
            <div className="animate-in fade-in slide-in-from-right-8 duration-500">
              <div className="mb-8 text-center sm:text-left">
                <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mb-3">Create your account</h2>
                <p className="text-slate-500 font-medium text-lg">Select your role to personalize your experience.</p>
              </div>

              {/* Role Toggle */}
              <div className="flex p-1 bg-slate-100 rounded-2xl mb-8">
                <button
                  type="button"
                  onClick={() => setRole('seeker')}
                  className={`flex-1 py-3 flex items-center justify-center gap-2 text-sm font-bold rounded-xl transition-all duration-300 ${role === 'seeker' ? 'bg-white text-blue-600 shadow-md ring-1 ring-black/5' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'}`}
                >
                  <GraduationCap className="w-5 h-5" /> Job Seeker
                </button>
                <button
                  type="button"
                  onClick={() => setRole('recruiter')}
                  className={`flex-1 py-3 flex items-center justify-center gap-2 text-sm font-bold rounded-xl transition-all duration-300 ${role === 'recruiter' ? 'bg-white text-emerald-600 shadow-md ring-1 ring-black/5' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'}`}
                >
                  <Briefcase className="w-5 h-5" /> Hiring / Recruiter
                </button>
              </div>

              <form onSubmit={handleNextStep} className="space-y-6">
                
                {/* User Credentials Block */}
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-slate-700 ml-1">Full Name</label>
                    <div className="flex items-center gap-3 px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus-within:border-slate-400 focus-within:bg-white focus-within:shadow-sm transition-all group">
                      <User className="w-5 h-5 text-slate-400 group-focus-within:text-slate-600 shrink-0" />
                      <input 
                        type="text" required placeholder="John Doe" 
                        value={fullName} onChange={(e) => setFullName(e.target.value)}
                        className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-400 font-bold"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-slate-700 ml-1">Email Address</label>
                    <div className="flex items-center gap-3 px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus-within:border-slate-400 focus-within:bg-white focus-within:shadow-sm transition-all group">
                      <Mail className="w-5 h-5 text-slate-400 group-focus-within:text-slate-600 shrink-0" />
                      <input 
                        type="email" required placeholder={role === 'recruiter' ? 'work@company.com' : 'you@example.com'}
                        value={email} onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-400 font-bold"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-slate-700 ml-1">Secure Password</label>
                    <div className="flex items-center gap-3 px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus-within:border-slate-400 focus-within:bg-white focus-within:shadow-sm transition-all group">
                      <Lock className="w-5 h-5 text-slate-400 group-focus-within:text-slate-600 shrink-0" />
                      <input 
                        type={showPassword ? "text" : "password"} required placeholder="Min. 8 characters" minLength={6}
                        value={password} onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-400 font-bold tracking-wide"
                      />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-slate-400 hover:text-slate-600">
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {/* Password Strength Indicator */}
                    {password.length > 0 && (
                      <div className="flex items-center gap-2 mt-2 px-1 animate-in fade-in">
                        <div className="flex gap-1 flex-1 h-1.5">
                          {[1, 2, 3, 4].map(idx => (
                            <div key={idx} className={`h-full flex-1 rounded-full ${idx <= passwordStrength.score ? passwordStrength.color : 'bg-slate-200'}`}></div>
                          ))}
                        </div>
                        <span className={`text-[10px] font-black uppercase tracking-wider ${passwordStrength.color.replace('bg-', 'text-')}`}>
                          {passwordStrength.text}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Extended Recruiter Block (Animated Expansion) */}
                {role === 'recruiter' && (
                  <div className="space-y-4 pt-6 border-t border-slate-200 mt-8 animate-in slide-in-from-top-4 fade-in duration-300">
                    <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-emerald-500" /> Company Profile
                    </h3>
                    
                    <div className="space-y-4">
                      <div className="flex items-center gap-3 px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus-within:border-emerald-400 focus-within:bg-white focus-within:shadow-sm transition-all group">
                        <Building className="w-5 h-5 text-slate-400 group-focus-within:text-emerald-500 shrink-0" />
                        <input 
                          type="text" required placeholder="Legal Company Name" 
                          value={companyName} onChange={(e) => setCompanyName(e.target.value)}
                          className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-400 font-bold"
                        />
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex items-center gap-3 px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus-within:border-emerald-400 focus-within:bg-white focus-within:shadow-sm transition-all group">
                          <Briefcase className="w-5 h-5 text-slate-400 group-focus-within:text-emerald-500 shrink-0" />
                          <select 
                            required value={industry} onChange={(e) => setIndustry(e.target.value)}
                            className="w-full bg-transparent outline-none text-slate-900 font-bold appearance-none cursor-pointer"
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
                        <div className="flex items-center gap-3 px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus-within:border-emerald-400 focus-within:bg-white focus-within:shadow-sm transition-all group">
                          <Users className="w-5 h-5 text-slate-400 group-focus-within:text-emerald-500 shrink-0" />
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

                      <div className="flex items-center gap-3 px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus-within:border-emerald-400 focus-within:bg-white focus-within:shadow-sm transition-all group">
                        <MapPin className="w-5 h-5 text-slate-400 group-focus-within:text-emerald-500 shrink-0" />
                        <input 
                          type="text" required placeholder="Headquarters Location (e.g. Nairobi, Kenya)" 
                          value={companyLocation} onChange={(e) => setCompanyLocation(e.target.value)}
                          className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-400 font-bold"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <button 
                  type="submit" 
                  disabled={isLoading}
                  className={`w-full mt-8 flex items-center justify-between px-6 py-4.5 text-white font-black text-lg rounded-2xl shadow-xl transition-all active:scale-[0.98] group ${role === 'seeker' ? 'bg-slate-900 hover:bg-slate-800 shadow-slate-900/20' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/25'}`}
                >
                  {isLoading ? <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin mx-auto"></div> : (
                    <>
                      <span>{role === 'recruiter' ? 'Continue to Billing' : 'Create Seeker Account'}</span>
                      <ChevronRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-10 text-center border-t border-slate-200 pt-6">
                <p className="text-base font-bold text-slate-600">
                  Already have an account?{' '}
                  <button onClick={() => navigate('/login')} className="text-slate-900 hover:text-blue-600 transition-colors underline decoration-2 underline-offset-4">Log in here</button>
                </p>
              </div>
            </div>
          )}

          {/* --- STEP 2: RECRUITER ACTIVATION --- */}
          {step === 2 && (
            <div className="animate-in fade-in slide-in-from-right-8 duration-500">
              <button onClick={() => setStep(1)} className="flex items-center gap-2 text-sm font-black text-slate-500 hover:text-slate-900 mb-8 transition-colors">
                <ArrowLeft className="w-4 h-4" /> Edit Details
              </button>
              
              <div className="mb-8">
                <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mb-3">Activate Workspace</h2>
                <p className="text-slate-600 font-medium text-lg leading-relaxed">
                  A one-time verification fee is required to unlock AI sourcing features for <span className="font-bold text-slate-900">{companyName}</span>.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 mb-8 flex justify-between items-center shadow-inner">
                <div>
                  <div className="text-slate-900 font-black text-xl mb-1">Company Activation</div>
                  <div className="text-slate-500 text-sm font-bold flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-500" /> Lifetime Recruiter Access</div>
                </div>
                <div className="text-4xl font-black text-emerald-600 tracking-tighter">$49<span className="text-2xl text-emerald-400">.99</span></div>
              </div>

              <form onSubmit={executeRegistration} className="space-y-6">
                {/* Payment Selection Tabs */}
                <div className="flex p-1 bg-slate-100 rounded-2xl mb-4">
                  <button type="button" onClick={() => setPaymentMethod('card')} className={`flex-1 py-3.5 flex items-center justify-center gap-2 text-sm font-bold rounded-xl transition-all ${paymentMethod === 'card' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                    <CreditCard className="w-4 h-4" /> Credit Card
                  </button>
                  <button type="button" onClick={() => setPaymentMethod('mobile')} className={`flex-1 py-3.5 flex items-center justify-center gap-2 text-sm font-bold rounded-xl transition-all ${paymentMethod === 'mobile' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                    <Smartphone className="w-4 h-4" /> Mobile Money
                  </button>
                </div>

                {paymentMethod === 'card' ? (
                   <div className="space-y-4 animate-in fade-in">
                     <div className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden opacity-70 cursor-not-allowed">
                       <input type="text" placeholder="Card number" disabled className="w-full bg-transparent px-4 py-4 outline-none text-slate-900 font-bold border-b border-slate-200" />
                       <div className="flex">
                         <input type="text" placeholder="MM / YY" disabled className="w-1/2 bg-transparent px-4 py-4 outline-none text-slate-900 font-bold border-r border-slate-200" />
                         <input type="text" placeholder="CVC" disabled className="w-1/2 bg-transparent px-4 py-4 outline-none text-slate-900 font-bold" />
                       </div>
                     </div>
                   </div>
                ) : (
                   <div className="space-y-4 animate-in fade-in">
                     <div className="flex items-center gap-3 px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl opacity-70 cursor-not-allowed">
                       <span className="text-slate-400 font-bold border-r border-slate-200 pr-3">+254</span>
                       <input type="tel" placeholder="7XX XXX XXX" disabled className="w-full bg-transparent outline-none text-slate-900 font-bold" />
                     </div>
                   </div>
                )}

                <div className="pt-6 space-y-4">
                  <button 
                    type="submit" disabled={isLoading}
                    className="w-full flex items-center justify-between px-6 py-4.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-lg rounded-2xl shadow-xl shadow-emerald-600/20 transition-all active:scale-[0.98] disabled:opacity-70 group"
                  >
                    {isLoading ? <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin mx-auto"></div> : (
                      <><span>Pay & Register Workspace</span><Lock className="w-5 h-5 text-emerald-200 group-hover:text-white" /></>
                    )}
                  </button>
                  <button 
                    type="submit" disabled={isLoading}
                    className="w-full py-4 bg-transparent text-slate-500 hover:text-slate-900 font-black rounded-2xl transition-all disabled:opacity-70 hover:bg-slate-100"
                  >
                    Skip payment & create draft account
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* --- STEP 3: VERIFY EMAIL --- */}
          {step === 3 && (
            <div className="animate-in fade-in slide-in-from-right-8 duration-500 text-center py-10">
              <div className="w-24 h-24 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner border-4 border-white">
                <Mail className="w-10 h-10" />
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
                  className="w-full py-4.5 bg-slate-900 hover:bg-slate-800 text-white font-black text-lg rounded-2xl shadow-xl shadow-slate-900/20 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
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