import React, { useState, useEffect } from 'react';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Globe, AlertCircle, CheckCircle2, ArrowLeft, Send, KeyRound } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authService } from '../../../api/auth.service';
import { useAuth } from '../../../context/AuthContext'; // Added this import

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth(); // Pull the context login function
  
  // Extract token from URL if the user clicked the reset link in their email
  const queryParams = new URLSearchParams(location.search);
  const resetToken = queryParams.get('token');

  // Catch success messages passed from the Register or Verify Email pages
  const successMsg = location.state?.message || '';

  // Determine where to redirect the user after a successful login
  const from = location.state?.from?.pathname || '/app/dashboard';

  // View State
  // 'login' = Standard login form
  // 'forgot' = Enter email to request reset
  // 'check_email' = Success state after requesting reset
  // 'reset' = Input new password (triggered via URL token)
  const [view, setView] = useState<'login' | 'forgot' | 'check_email' | 'reset'>('login');

  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  
  // UI State
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  // Automatically switch to the reset view if a token is in the URL
  useEffect(() => {
    if (resetToken) {
      setView('reset');
    }
  }, [resetToken]);

  // --- 1. LOGIN HANDLER ---
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    
    try {
      const response = await authService.login({ email, password });
      
      if (response.token) {
        // 1. Let the AuthProvider handle the token and fetch the user profile.
        // We AWAIT this so the router pauses until the user data is locked in.
        await login(response.token);
        
        // 2. NOW navigate! (Using 'replace: true' prevents them from hitting 
        // the back button and accidentally returning to the login page).
        navigate(from, { replace: true });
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
      console.log("1. Button clicked, attempting to send email:", email);
      
      const res = await authService.requestReset({ email });
      
      console.log("2. Backend responded:", res);
      setView('check_email');
    } catch (err: any) {
      console.error("🚨 FULL ERROR OBJECT:", err); 
      
      const message = err.response?.data?.error || 'Failed to send reset email. Please try again.';
      setErrorMsg(message);
    } finally {
      setIsLoading(false);
    }
  };

  // --- 3. EXECUTE NEW PASSWORD HANDLER ---
  const handleExecuteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    try {
      await authService.resetPassword({ token: resetToken!, new_password: newPassword });
      
      // Clear token from URL and switch back to login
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
    <div className="min-h-screen w-full flex items-center justify-center bg-(--body-bg) font-sans relative overflow-hidden selection:bg-blue-100 selection:text-blue-900">
      
      {/* --- Ambient Background Effects --- */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-linear-to-br from-blue-400/20 to-cyan-300/20 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-linear-to-br from-slate-300/30 to-blue-200/20 blur-[120px] rounded-full pointer-events-none"></div>

      {/* --- Main Login Card --- */}
      <div className="w-full flex rounded-[2.5rem] theme-surface/70 backdrop-blur-xl border border-white/80 shadow-[0_8px_40px_rgb(0,0,0,0.04)] relative z-10 m-4 animate-in fade-in slide-in-from-bottom-8 duration-700 overflow-hidden">
        
        {/* Left Side: Branding & Marketing */}
        <div className="hidden md:flex flex-col justify-between w-1/2 p-12 bg-linear-to-br from-slate-900 to-slate-800 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay pointer-events-none"></div>
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-blue-500/30 blur-3xl rounded-full pointer-events-none"></div>
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-12">
              <div className="w-10 h-10 theme-surface rounded-xl flex items-center justify-center text-slate-900">
                <Globe className="w-6 h-6 stroke-[2.5]" />
              </div>
              <span className="font-extrabold text-xl tracking-tight">GlobalKonnect</span>
            </div>
            
            <h1 className="text-4xl lg:text-5xl font-extrabold leading-[1.15] mb-6">
              Your next big <span className="text-transparent bg-clip-text bg-linear-to-r from-blue-400 to-cyan-300">career move</span> is waiting.
            </h1>
            <p className="text-slate-300 text-lg leading-relaxed font-medium">
              Join thousands of professionals finding visa-sponsored roles and remote opportunities worldwide.
            </p>
          </div>

          <div className="relative z-10 theme-surface/10 backdrop-blur-md border border-white/10 p-6 rounded-3xl mt-12">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex -space-x-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className={`w-10 h-10 rounded-full border-2 border-slate-800 bg-linear-to-br ${i === 1 ? 'from-emerald-400 to-teal-500' : i === 2 ? 'from-amber-400 to-orange-500' : 'from-indigo-400 to-purple-500'} flex items-center justify-center text-white font-bold text-xs`}>
                    User
                  </div>
                ))}
              </div>
              <div className="text-sm font-medium">
                <div className="text-white">Join 10k+ users</div>
                <div className="text-blue-300">Hired this month</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Form & Routing Logic */}
        <div className="w-full md:w-1/2 p-8 sm:p-12 lg:p-16 flex flex-col justify-center theme-surface relative">
          <div className="w-full">
            
            <div className="mb-8 text-center md:text-left">
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
                {view === 'login' ? 'Welcome back' : 
                 view === 'forgot' ? 'Reset Password' : 
                 view === 'reset' ? 'Create New Password' :
                 'Check your email'}
              </h2>
              {view === 'login' && <p className="text-slate-500 font-medium">Log in to access your matched jobs and AI tools.</p>}
            </div>

            {/* Success Message Display */}
            {(successMsg || infoMsg) && !errorMsg && (
              <div className="mb-6 p-4 bg-emerald-50 border border-emerald-100 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                <p className="text-sm font-medium text-emerald-800">{successMsg || infoMsg}</p>
              </div>
            )}

            {/* Error Message Display */}
            {errorMsg && (
              <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <p className="text-sm font-medium text-red-800">{errorMsg}</p>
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
                    <div className="flex items-center gap-3 px-4 py-3.5 theme-panel border theme-border/80 rounded-2xl focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 focus-within:theme-surface transition-all group">
                      <Mail className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 transition-colors shrink-0" />
                      <input 
                        type="email" 
                        required
                        placeholder="name@company.com" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-400 font-medium"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center ml-1">
                      <label className="text-sm font-bold text-slate-700">Password</label>
                      <button type="button" onClick={() => setView('forgot')} className="text-sm font-bold text-blue-600 hover:text-blue-700 hover:underline">
                        Forgot?
                      </button>
                    </div>
                    <div className="flex items-center gap-3 px-4 py-3.5 theme-panel border theme-border/80 rounded-2xl focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 focus-within:theme-surface transition-all group">
                      <Lock className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 transition-colors shrink-0" />
                      <input 
                        type={showPassword ? "text" : "password"} 
                        required
                        placeholder="••••••••" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-400 font-medium tracking-widest"
                      />
                      <button 
                        type="button" 
                        onClick={() => setShowPassword(!showPassword)}
                        className="p-1 rounded-lg hover:bg-[var(--color-surface-alt)]/50 text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    disabled={isLoading}
                    className="w-full mt-4 flex items-center justify-center gap-2 py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-lg shadow-blue-500/25 transition-all transform active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {isLoading ? (
                      <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <>Log In <ArrowRight className="w-5 h-5" /></>
                    )}
                  </button>
                </form>

                <div className="flex items-center gap-4 my-8">
                  <div className="h-px bg-[var(--color-surface-alt)] flex-1"></div>
                  <span className="text-sm font-bold text-slate-400">OR</span>
                  <div className="h-px bg-[var(--color-surface-alt)] flex-1"></div>
                </div>

                <button type="button" className="w-full flex items-center justify-center gap-3 py-3.5 theme-surface border theme-border hover:border-slate-300 hover:theme-panel text-slate-700 font-bold rounded-2xl shadow-sm transition-all transform active:scale-[0.98]">
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="var(--brand-google-blue)"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="var(--brand-google-green)"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="var(--brand-google-yellow)"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="var(--brand-google-red)"/>
                  </svg>
                  Continue with Google
                </button>

                <p className="text-center mt-8 text-sm font-medium text-slate-600">
                  Don't have an account?{' '}
                  <button onClick={() => navigate('/register')} type="button" className="text-blue-600 font-bold hover:underline hover:text-blue-700">
                    Sign up for free
                  </button>
                </p>
              </>
            )}

            {/* ========================================= */}
            {/* VIEW: FORGOT PASSWORD REQUEST FORM        */}
            {/* ========================================= */}
            {view === 'forgot' && (
              <form onSubmit={handleForgotPassword} className="space-y-5 animate-in slide-in-from-right-4 duration-300">
                <button type="button" onClick={() => setView('login')} className="flex items-center gap-2 text-sm font-bold text-slate-500 mb-4 hover:text-slate-900 transition-colors">
                  <ArrowLeft className="w-4 h-4" /> Back to Login
                </button>
                
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-slate-700 ml-1">Account Email</label>
                  <div className="flex items-center gap-3 px-4 py-3.5 theme-panel border theme-border rounded-2xl focus-within:border-slate-400 transition-all group">
                    <Mail className="w-5 h-5 text-slate-400 group-focus-within:text-slate-600 transition-colors shrink-0" />
                    <input 
                      type="email" 
                      required
                      placeholder="name@company.com" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-400 font-medium"
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={isLoading}
                  className="w-full mt-4 flex items-center justify-center gap-2 py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl shadow-lg shadow-slate-900/20 transition-all transform active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <div className="w-6 h-6 border-2 border-slate-500 border-t-white rounded-full animate-spin"></div>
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
              <div className="text-center animate-in zoom-in-95 duration-300 py-8">
                <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner shadow-emerald-500/10">
                  <Send className="w-10 h-10 ml-1" />
                </div>
                <p className="text-base text-slate-600 font-medium leading-relaxed mb-8">
                  We've sent a password reset link to <br/>
                  <span className="text-slate-900 font-bold">{email}</span>
                </p>
                <button 
                  onClick={() => {
                    setView('login');
                    setEmail('');
                  }} 
                  className="text-blue-600 font-bold hover:underline hover:text-blue-700 transition-colors"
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
                  <div className="flex items-center gap-3 px-4 py-3.5 theme-panel border theme-border focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 rounded-2xl transition-all group">
                    <KeyRound className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 transition-colors shrink-0" />
                    <input 
                      type={showPassword ? "text" : "password"} 
                      required
                      minLength={6}
                      placeholder="Enter new password" 
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full bg-transparent outline-none text-slate-900 placeholder-slate-400 font-medium tracking-widest"
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowPassword(!showPassword)}
                      className="p-1 rounded-lg hover:bg-[var(--color-surface-alt)]/50 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 ml-2 mt-2">Must be at least 6 characters long.</p>
                </div>

                <button 
                  type="submit" 
                  disabled={isLoading || newPassword.length < 6}
                  className="w-full mt-4 flex items-center justify-center gap-2 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl shadow-lg shadow-emerald-600/20 transition-all transform active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <div className="w-6 h-6 border-2 border-emerald-500 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    'Update Password'
                  )}
                </button>
              </form>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}