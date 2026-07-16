import React, { useState, useEffect } from 'react';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Globe, AlertCircle, CheckCircle2, ArrowLeft, Send, KeyRound } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authService } from '../../../api/auth.service';
import { useAuth } from '../../../context/AuthContext';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  
  const queryParams = new URLSearchParams(location.search);
  const resetToken = queryParams.get('token');

  const successMsg = location.state?.message || '';

  // 1. ROUTING LOGIC: Capture both pathname AND search parameters
  const fromPath = location.state?.from?.pathname || '/app/dashboard';
  const fromSearch = location.state?.from?.search || '';
  const navigateTarget = `${fromPath}${fromSearch}`;

  const [view, setView] = useState<'login' | 'forgot' | 'check_email' | 'reset'>('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    if (resetToken) {
      setView('reset');
    }
  }, [resetToken]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    
    try {
      const response = await authService.login({ email, password });
      
      if (response.token) {
        await login(response.token);
        // 2. Navigate to the exact target (including ?selected=ID if present)
        navigate(navigateTarget, { replace: true });
      }
    } catch (err: any) {
      const message = err.response?.data?.error || err.response?.data?.message || err.message || 'Invalid email or password.';
      setErrorMsg(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    setInfoMsg('');

    try {
      await authService.requestReset({ email });
      setView('check_email');
    } catch (err: any) {
      const message = err.response?.data?.error || 'Failed to send reset email. Please try again.';
      setErrorMsg(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExecuteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    try {
      await authService.resetPassword({ token: resetToken!, new_password: newPassword });
      navigate('/login', { replace: true }); 
      setInfoMsg('Password reset successful! You can now log in with your new password.');
      setView('login');
      setNewPassword('');
    } catch (err: any) {
      const message = err.response?.data?.error || 'Failed to reset password. The link may have expired.';
      setErrorMsg(message);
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
        <div className="absolute inset-0 transition-opacity duration-1000 opacity-100">
           <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-600/30 blur-[120px] rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
           <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-cyan-600/20 blur-[120px] rounded-full -translate-x-1/3 translate-y-1/3 pointer-events-none"></div>
        </div>
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay pointer-events-none"></div>

        <div className="relative z-10 flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-12 h-12 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl flex items-center justify-center text-white shadow-xl">
              <Globe className="w-7 h-7 stroke-[2]" />
            </div>
            <span className="font-extrabold text-2xl tracking-tight">GlobalQuonnect</span>
          </div>
          
          <div className="flex-1 flex flex-col justify-center mt-12">
            <div className="animate-in fade-in slide-in-from-left-4 duration-700">
              <h1 className="text-5xl xl:text-6xl font-extrabold leading-[1.1] mb-6 tracking-tight">
                Your next big <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">career move</span> is waiting.
              </h1>
              <p className="text-slate-300 text-lg md:text-xl font-medium max-w-md leading-relaxed mb-12">
                Log in to access your AI-matched jobs, track your applications, and connect with global employers.
              </p>
              
              <div className="relative z-10 bg-white/5 backdrop-blur-md border border-white/10 p-6 rounded-3xl max-w-md">
                <div className="flex items-center gap-4">
                  <div className="flex -space-x-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className={`w-10 h-10 rounded-full border-2 border-slate-800 bg-gradient-to-br ${i === 1 ? 'from-emerald-400 to-teal-500' : i === 2 ? 'from-amber-400 to-orange-500' : 'from-indigo-400 to-purple-500'} flex items-center justify-center text-white font-bold text-xs`}>
                        User
                      </div>
                    ))}
                  </div>
                  <div className="text-sm font-medium">
                    <div className="text-white">Join 10k+ professionals</div>
                    <div className="text-blue-300">Hired this month</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-8 pt-8 border-t border-white/10 flex justify-between items-center text-xs font-black uppercase tracking-widest text-slate-500">
            <span>© 2026 GlobalQuonnect Inc.</span>
            <div className="flex gap-4">
              <span className="hover:text-slate-300 transition-colors cursor-pointer">Privacy</span>
              <span className="hover:text-slate-300 transition-colors cursor-pointer">Terms</span>
            </div>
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

        <div className="w-full max-w-md mx-auto flex flex-col justify-center">
          
          <div className="mb-8 text-center sm:text-left">
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mb-3">
              {view === 'login' ? 'Welcome back' : 
               view === 'forgot' ? 'Reset Password' : 
               view === 'reset' ? 'Create New Password' :
               'Check your email'}
            </h2>
            {view === 'login' && <p className="text-slate-500 font-medium text-lg">Log in to your account.</p>}
          </div>

          {/* Success Message Display */}
          {(successMsg || infoMsg) && !errorMsg && (
            <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-sm font-bold text-emerald-800 leading-relaxed">{successMsg || infoMsg}</p>
            </div>
          )}

          {/* Error Message Display */}
          {errorMsg && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <p className="text-sm font-bold text-red-800 leading-relaxed">{errorMsg}</p>
            </div>
          )}

          {/* ========================================= */}
          {/* VIEW: LOGIN FORM                          */}
          {/* ========================================= */}
          {view === 'login' && (
            <>
              <form onSubmit={handleLogin} className="space-y-5 animate-in fade-in duration-300">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-slate-700 ml-1">Email Address</label>
                  <div className="flex items-center gap-3 px-4 py-3.5 bg-white border border-slate-200 rounded-2xl focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all group">
                    <Mail className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 shrink-0 transition-colors" />
                    <input 
                      type="email" 
                      required
                      placeholder="name@company.com" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-300 font-bold"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center ml-1">
                    <label className="text-sm font-bold text-slate-700">Password</label>
                    <button type="button" onClick={() => setView('forgot')} className="text-sm font-bold text-blue-600 hover:text-blue-700 hover:underline underline-offset-4">
                      Forgot?
                    </button>
                  </div>
                  <div className="flex items-center gap-3 px-4 py-3.5 bg-white border border-slate-200 rounded-2xl focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all group">
                    <Lock className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 shrink-0 transition-colors" />
                    <input 
                      type={showPassword ? "text" : "password"} 
                      required
                      placeholder="••••••••" 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-300 font-bold tracking-widest"
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowPassword(!showPassword)}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={isLoading}
                  className="w-full mt-8 flex items-center justify-center gap-2 py-4 bg-blue-600 hover:bg-blue-700 text-white font-black text-lg rounded-2xl shadow-xl shadow-blue-600/20 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed group"
                >
                  {isLoading ? (
                    <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>Log In <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></>
                  )}
                </button>
              </form>

              <div className="flex items-center gap-4 my-8">
                <div className="h-px bg-slate-200 flex-1"></div>
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest">OR</span>
                <div className="h-px bg-slate-200 flex-1"></div>
              </div>

              <button type="button" className="w-full flex items-center justify-center gap-3 py-4 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 font-bold rounded-2xl shadow-sm transition-all active:scale-[0.98]">
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continue with Google
              </button>

              <div className="mt-10 text-center border-t border-slate-100 pt-6">
                <p className="text-sm font-bold text-slate-500">
                  Don't have an account?{' '}
                  {/* 3. Pass location.state so /register remembers where they came from */}
                  <button 
                    onClick={() => navigate('/register', { state: location.state })} 
                    type="button" 
                    className="text-slate-900 font-black hover:text-blue-600 transition-colors underline decoration-2 underline-offset-4"
                  >
                    Sign up for free
                  </button>
                </p>
              </div>
            </>
          )}

          {/* ========================================= */}
          {/* VIEW: FORGOT PASSWORD REQUEST FORM        */}
          {/* ========================================= */}
          {view === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-5 animate-in slide-in-from-right-4 duration-300">
              <button type="button" onClick={() => setView('login')} className="flex items-center gap-2 text-sm font-black text-slate-400 hover:text-slate-900 mb-8 transition-colors">
                <ArrowLeft className="w-4 h-4" /> Back to Login
              </button>
              
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-700 ml-1">Account Email</label>
                <div className="flex items-center gap-3 px-4 py-3.5 bg-white border border-slate-200 rounded-2xl focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all group">
                  <Mail className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 shrink-0 transition-colors" />
                  <input 
                    type="email" 
                    required
                    placeholder="name@company.com" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-300 font-bold"
                  />
                </div>
              </div>

              <button 
                type="submit" 
                disabled={isLoading}
                className="w-full mt-8 flex items-center justify-center gap-2 py-4 bg-slate-900 hover:bg-slate-800 text-white font-black text-lg rounded-2xl shadow-xl shadow-slate-900/20 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  'Send Reset Link'
                )}
              </button>
            </form>
          )}

          {/* ========================================= */}
          {/* VIEW: CHECK EMAIL SUCCESS STATE           */}
          {/* ========================================= */}
          {view === 'check_email' && (
            <div className="text-center animate-in zoom-in-95 duration-300 py-10">
              <div className="w-24 h-24 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner border-4 border-white">
                <Send className="w-10 h-10 ml-1" />
              </div>
              <p className="text-lg text-slate-600 font-medium leading-relaxed mb-10 max-w-sm mx-auto">
                We've sent a password reset link to <br/>
                <span className="text-slate-900 font-black block mt-1">{email}</span>
              </p>
              <button 
                onClick={() => {
                  setView('login');
                  setEmail('');
                }} 
                className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white font-black text-lg rounded-2xl shadow-xl transition-all active:scale-[0.98]"
              >
                Return to Login
              </button>
            </div>
          )}

          {/* ========================================= */}
          {/* VIEW: EXECUTE NEW PASSWORD FORM           */}
          {/* ========================================= */}
          {view === 'reset' && (
            <form onSubmit={handleExecuteReset} className="space-y-5 animate-in slide-in-from-right-4 duration-300">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-700 ml-1">New Password</label>
                <div className="flex items-center gap-3 px-4 py-3.5 bg-white border border-slate-200 rounded-2xl focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all group">
                  <KeyRound className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 shrink-0 transition-colors" />
                  <input 
                    type={showPassword ? "text" : "password"} 
                    required
                    minLength={6}
                    placeholder="Enter new password" 
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-300 font-bold tracking-wide"
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPassword(!showPassword)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <p className="text-xs font-bold text-slate-400 ml-1 mt-2">Must be at least 6 characters long.</p>
              </div>

              <button 
                type="submit" 
                disabled={isLoading || newPassword.length < 6}
                className="w-full mt-8 flex items-center justify-center gap-2 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-lg rounded-2xl shadow-xl shadow-emerald-600/20 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  'Update Password'
                )}
              </button>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}