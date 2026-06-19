import React, { useState } from 'react';
import { 
  Mail, Lock, User, Eye, EyeOff, ArrowRight, ArrowLeft, 
  Globe, Briefcase, GraduationCap, CreditCard, Smartphone, 
  CheckCircle2, ShieldCheck, AlertCircle, KeyRound
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../../../api/auth.service';

export default function Register() {
  const navigate = useNavigate();

  // Form State
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'seeker' | 'recruiter'>('seeker');
  const [verificationCode, setVerificationCode] = useState('');
  
  // UI State
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'mobile'>('card');

  // Proceed to the visual payment step
  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStep(2);
  };

  // Step 2: Fire the actual registration to the Go backend
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    
    const payload = {
      full_name: fullName,
      email,
      password,
      role
    };

    try {
      // Send data to Gin backend
      await authService.register(payload);
      
      // Instead of navigating away, seamlessly slide to Step 3 (Verify Email)
      setStep(3);
    } catch (err: any) {
      const message = err.response?.data?.error || err.response?.data?.message || err.message || 'Registration failed.';
      setErrorMsg(message);
      setStep(1); // Send them back to step 1 to fix their details if registration fails
    } finally {
      setIsLoading(false);
    }
  };

  // Step 3: Verify the 6-digit code
  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    try {
      await authService.verifyEmail({ email, code: verificationCode });
      
      // On success, route them to login with a nice success message
      navigate('/login', { state: { message: 'Email verified successfully! You can now log in.' } });
    } catch (err: any) {
      const message = err.response?.data?.error || 'Invalid or expired verification code.';
      setErrorMsg(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[var(--body-bg)] font-sans relative overflow-hidden selection:bg-blue-100 selection:text-blue-900 py-8">
      
      {/* --- Ambient Background Effects --- */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-gradient-to-br from-blue-400/20 to-cyan-300/20 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-gradient-to-br from-slate-300/30 to-blue-200/20 blur-[120px] rounded-full pointer-events-none"></div>

      {/* --- Main Register Card --- */}
      <div className="w-full flex rounded-[2.5rem] bg-white/70 backdrop-blur-xl border border-white/80 shadow-[0_8px_40px_rgb(0,0,0,0.04)] relative z-10 m-4 overflow-hidden min-h-[700px]">
        
        {/* Left Side: Branding & Marketing */}
        <div className="hidden lg:flex flex-col justify-between w-[45%] p-12 bg-gradient-to-br from-slate-900 to-slate-800 text-white relative overflow-hidden shrink-0">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay pointer-events-none"></div>
          <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-blue-500/30 blur-3xl rounded-full pointer-events-none"></div>
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-12">
              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-900">
                <Globe className="w-6 h-6 stroke-[2.5]" />
              </div>
              <span className="font-extrabold text-xl tracking-tight">GlobalKonnect</span>
            </div>
            
            <div className="animate-in fade-in slide-in-from-left-4 duration-700">
              <h1 className="text-4xl xl:text-5xl font-extrabold leading-[1.15] mb-6">
                Unlock your <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">global potential.</span>
              </h1>
              <ul className="space-y-5 mt-8">
                {[
                  'AI-powered resume & cover letter drafting',
                  'Exclusive access to visa-sponsored roles',
                  'Direct messaging with verified recruiters'
                ].map((feature, i) => (
                  <li key={i} className="flex items-start gap-3 text-slate-300 font-medium text-lg">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Right Side: Dynamic Form Area */}
        <div className="w-full lg:w-[55%] p-8 sm:p-12 flex flex-col bg-white relative overflow-y-auto custom-scrollbar">
          <div className="w-full relative flex-1 flex flex-col justify-center">
            
            {/* Step Indicators */}
            <div className="flex items-center gap-2 mb-8">
              <div className={`h-1.5 rounded-full flex-1 transition-all duration-500 ${step >= 1 ? 'bg-blue-600' : 'bg-slate-100'}`}></div>
              <div className={`h-1.5 rounded-full flex-1 transition-all duration-500 ${step >= 2 ? 'bg-blue-600' : 'bg-slate-100'}`}></div>
              <div className={`h-1.5 rounded-full flex-1 transition-all duration-500 ${step >= 3 ? 'bg-blue-600' : 'bg-slate-100'}`}></div>
            </div>

            {/* Error Message Display */}
            {errorMsg && (
              <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <p className="text-sm font-medium text-red-800">{errorMsg}</p>
              </div>
            )}

            {/* --- STEP 1: ACCOUNT DETAILS --- */}
            {step === 1 && (
              <div className="animate-in fade-in slide-in-from-right-8 duration-500">
                <div className="mb-8">
                  <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">Create an account</h2>
                  <p className="text-slate-500 font-medium">Join GlobalKonnect to start your journey.</p>
                </div>

                <form onSubmit={handleNextStep} className="space-y-5">
                  {/* Role Selection */}
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <button
                      type="button"
                      onClick={() => setRole('seeker')}
                      className={`p-4 rounded-2xl border-2 text-left transition-all ${role === 'seeker' ? 'border-blue-600 bg-blue-50/50 shadow-sm' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'}`}
                    >
                      <GraduationCap className={`w-6 h-6 mb-2 ${role === 'seeker' ? 'text-blue-600' : 'text-slate-400'}`} />
                      <div className={`font-bold text-sm ${role === 'seeker' ? 'text-blue-900' : 'text-slate-700'}`}>Job Seeker</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('recruiter')}
                      className={`p-4 rounded-2xl border-2 text-left transition-all ${role === 'recruiter' ? 'border-blue-600 bg-blue-50/50 shadow-sm' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'}`}
                    >
                      <Briefcase className={`w-6 h-6 mb-2 ${role === 'recruiter' ? 'text-blue-600' : 'text-slate-400'}`} />
                      <div className={`font-bold text-sm ${role === 'recruiter' ? 'text-blue-900' : 'text-slate-700'}`}>Recruiter</div>
                    </button>
                  </div>

                  {/* Full Name */}
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-slate-700 ml-1">Full Name</label>
                    <div className="flex items-center gap-3 px-4 py-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 focus-within:bg-white transition-all group">
                      <User className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 transition-colors shrink-0" />
                      <input 
                        type="text" required placeholder="John Doe" 
                        value={fullName} onChange={(e) => setFullName(e.target.value)}
                        className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-400 font-medium"
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-slate-700 ml-1">Email Address</label>
                    <div className="flex items-center gap-3 px-4 py-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 focus-within:bg-white transition-all group">
                      <Mail className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 transition-colors shrink-0" />
                      <input 
                        type="email" required placeholder="name@domain.com" 
                        value={email} onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-400 font-medium"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-slate-700 ml-1">Password</label>
                    <div className="flex items-center gap-3 px-4 py-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 focus-within:bg-white transition-all group">
                      <Lock className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 transition-colors shrink-0" />
                      <input 
                        type={showPassword ? "text" : "password"} required placeholder="••••••••" minLength={6}
                        value={password} onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-400 font-medium tracking-widest"
                      />
                      <button 
                        type="button" onClick={() => setShowPassword(!showPassword)}
                        className="p-1 rounded-lg hover:bg-slate-200/50 text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  <button type="submit" className="w-full mt-6 flex items-center justify-center gap-2 py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-lg shadow-blue-500/25 transition-all active:scale-[0.98]">
                    Continue to Activation <ArrowRight className="w-5 h-5" />
                  </button>
                </form>

                <p className="text-center mt-8 text-sm font-medium text-slate-600">
                  Already have an account?{' '}
                  <button onClick={() => navigate('/login')} className="text-blue-600 font-bold hover:underline">Log in</button>
                </p>
              </div>
            )}

            {/* --- STEP 2: ACTIVATION FEE (MOCK UI) --- */}
            {step === 2 && (
              <div className="animate-in fade-in slide-in-from-right-8 duration-500">
                <button onClick={() => setStep(1)} className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-800 mb-6 transition-colors">
                  <ArrowLeft className="w-4 h-4" /> Back to details
                </button>
                
                <div className="mb-6">
                  <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">Activate Profile</h2>
                  <p className="text-slate-500 font-medium text-sm leading-relaxed">
                    A one-time verification fee is required to activate your GlobalKonnect workspace and unlock AI features.
                  </p>
                </div>

                {/* Invoice Summary */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 mb-6 flex justify-between items-center">
                  <div>
                    <div className="text-slate-900 font-bold text-lg">One-time Activation</div>
                    <div className="text-slate-500 text-sm font-medium mt-0.5">Lifetime access</div>
                  </div>
                  <div className="text-2xl font-extrabold text-blue-600">$9.99</div>
                </div>

                {/* Payment Tabs */}
                <div className="flex p-1 bg-slate-100 rounded-xl mb-6">
                  <button
                    onClick={() => setPaymentMethod('card')}
                    className={`flex-1 py-2.5 flex items-center justify-center gap-2 text-sm font-bold rounded-lg transition-all ${paymentMethod === 'card' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    <CreditCard className="w-4 h-4" /> Credit Card
                  </button>
                  <button
                    onClick={() => setPaymentMethod('mobile')}
                    className={`flex-1 py-2.5 flex items-center justify-center gap-2 text-sm font-bold rounded-lg transition-all ${paymentMethod === 'mobile' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    <Smartphone className="w-4 h-4" /> Mobile Money
                  </button>
                </div>

                <form onSubmit={handleRegister} className="space-y-5">
                  
                  {/* Dummy Card Form */}
                  {paymentMethod === 'card' && (
                    <div className="space-y-4 animate-in fade-in duration-300">
                      <div className="space-y-1.5">
                        <label className="text-sm font-bold text-slate-700 ml-1">Card Information</label>
                        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl overflow-hidden transition-all opacity-80">
                          <input type="text" placeholder="Card number" disabled className="w-full bg-transparent px-4 py-3.5 outline-none text-slate-900 placeholder-slate-400 font-medium border-b border-slate-200/80 cursor-not-allowed" />
                          <div className="flex">
                            <input type="text" placeholder="MM / YY" disabled className="w-1/2 bg-transparent px-4 py-3.5 outline-none text-slate-900 placeholder-slate-400 font-medium border-r border-slate-200/80 cursor-not-allowed" />
                            <input type="text" placeholder="CVC" disabled className="w-1/2 bg-transparent px-4 py-3.5 outline-none text-slate-900 placeholder-slate-400 font-medium cursor-not-allowed" />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Dummy Mobile Money Form */}
                  {paymentMethod === 'mobile' && (
                    <div className="space-y-4 animate-in fade-in duration-300">
                      <div className="space-y-1.5">
                        <label className="text-sm font-bold text-slate-700 ml-1">Phone Number</label>
                        <div className="flex items-center gap-3 px-4 py-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl opacity-80 cursor-not-allowed">
                          <span className="text-slate-400 font-bold border-r border-slate-200 pr-3">+254</span>
                          <input type="tel" placeholder="7XX XXX XXX" disabled className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-400 font-medium cursor-not-allowed" />
                        </div>
                      </div>
                      <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100 flex items-start gap-3">
                        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                        <p className="text-sm text-emerald-800 font-medium leading-relaxed">
                          A prompt will be sent to your phone to complete the transaction securely.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="pt-4 space-y-3">
                    <button 
                      type="submit" 
                      disabled={isLoading}
                      className="w-full flex items-center justify-center gap-2 py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl shadow-lg transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                      {isLoading ? (
                        <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      ) : (
                        <>Pay $9.99 & Register <Lock className="w-4 h-4 ml-1" /></>
                      )}
                    </button>

                    {/* Non-blocking escape hatch that still registers the user */}
                    <button 
                      type="submit" 
                      disabled={isLoading}
                      className="w-full flex items-center justify-center py-3.5 bg-transparent hover:bg-slate-50 text-slate-500 hover:text-slate-800 font-bold rounded-2xl transition-all disabled:opacity-70"
                    >
                      Skip for now & create account
                    </button>
                  </div>
                  
                  <p className="text-center text-xs font-bold text-slate-400 flex items-center justify-center gap-1.5 mt-2">
                    <Lock className="w-3 h-3" /> Secure 256-bit SSL encryption
                  </p>
                </form>
              </div>
            )}

            {/* --- STEP 3: VERIFY EMAIL --- */}
            {step === 3 && (
              <div className="animate-in fade-in slide-in-from-right-8 duration-500 text-center">
                <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner shadow-blue-500/10">
                  <Mail className="w-10 h-10" />
                </div>
                
                <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-3">Verify your email</h2>
                <p className="text-slate-500 font-medium text-base leading-relaxed mb-8">
                  We've sent a 6-digit verification code to <br/>
                  <span className="text-slate-900 font-bold">{email}</span>
                </p>

                <form onSubmit={handleVerifyEmail} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700 text-left block ml-1">Verification Code</label>
                    <div className="flex items-center gap-3 px-4 py-4 bg-slate-50 border border-slate-200/80 rounded-2xl focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 focus-within:bg-white transition-all group">
                      <KeyRound className="w-6 h-6 text-slate-400 group-focus-within:text-blue-600 transition-colors shrink-0" />
                      <input 
                        type="text" 
                        maxLength={6}
                        required 
                        placeholder="000000" 
                        value={verificationCode} 
                        onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                        className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-300 font-extrabold text-2xl tracking-[0.5em] text-center"
                      />
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    disabled={isLoading || verificationCode.length !== 6}
                    className="w-full flex items-center justify-center gap-2 py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-lg shadow-blue-500/25 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {isLoading ? (
                      <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      'Verify Account'
                    )}
                  </button>
                </form>

                <p className="text-center mt-8 text-sm font-medium text-slate-600">
                  Didn't receive the email?{' '}
                  <button type="button" className="text-blue-600 font-bold hover:underline">Click to resend</button>
                </p>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}