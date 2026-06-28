import React, { useState, useEffect } from 'react';
import { 
  Mail, Lock, User, Eye, EyeOff, ArrowRight, ArrowLeft, 
  Globe, Briefcase, GraduationCap, CreditCard, Smartphone, Target,
  CheckCircle2, ShieldCheck, AlertCircle, Building2, 
  Users, MapPin, Search, LineChart, Sparkles, Building, ChevronRight,
  Send
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authService } from '../../../api/auth.service';

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  
  // CAPTURE ROUTING STATE: Preserve the user's intended destination (e.g., a specific job card)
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
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'mobile'>('card');

  // Step 3: Verification State
  const [verificationCode, setVerificationCode] = useState('');
  
  // UI States
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, text: 'Weak', color: 'bg-slate-200' });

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
      // Move to company onboarding
      setStep(2);
    } else {
      // Seekers go straight to API execution
      await executeRegistration();
    }
  };

  // --- LOGIC FLOW: API Execution ---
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
      // Fallback to the appropriate step if API fails
      if (role === 'recruiter') setStep(2);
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
      
      // LOGIC UPGRADE: Instead of going to login, go to the Edit Profile page with onboarding flag
      // We pass the targetState so that after they finish onboarding, they still go to their original job destination.
      navigate('/profile/edit?onboarding=true', { 
        replace: true,
        state: { from: targetState?.from } 
      });
      
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || 'Invalid or expired verification code.');
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <div className="min-h-screen w-full flex bg-slate-50 font-sans selection:bg-blue-100 selection:text-blue-900">
      
      {/* =========================================
          LEFT SIDE: PREMIUM BRANDING (Desktop Only)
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
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay pointer-events-none"></div>

        <div className="relative z-10 flex flex-col h-full">
          {/* Logo */}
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
                    Leverage AI to source, screen, and hire candidates perfectly matched to your company culture and tech stack.
                  </p>
                </>
              )}

              {/* Feature Grid */}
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

      {/* =========================================
          RIGHT SIDE: FORM AREA
          ========================================= */}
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
                  
                  {/* Password Strength Indicator */}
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

              <form onSubmit={executeRegistration} className="space-y-6">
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

                <div className="pt-6 space-y-4">
                  <button 
                    type="submit" disabled={isLoading}
                    className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-lg rounded-2xl shadow-xl shadow-emerald-600/20 transition-all active:scale-[0.98] disabled:opacity-70 group"
                  >
                    {isLoading ? <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin mx-auto"></div> : (
                      <><span>Register Workspace</span><ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></>
                    )}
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