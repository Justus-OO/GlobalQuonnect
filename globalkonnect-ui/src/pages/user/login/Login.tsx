import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Globe, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authService } from '../../../api/auth.service';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  
  // Catch success messages passed from the Register page
  const successMsg = location.state?.message || '';

  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // UI State
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(''); // Clear previous errors
    
    try {
      // 1. Call your Go backend via the auth service
      const response = await authService.login({ email, password });
      
      // 2. Save the JWT token to localStorage
      if (response.token) {
        localStorage.setItem('token', response.token);
        
        // Optional: Save the role if you want role-based routing later
        if (response.role) {
          localStorage.setItem('role', response.role);
        }

        // 3. Redirect the user to edit profile to continue the onboarding flow
        navigate('/app/edit');
      }
    } catch (err: any) {
      // Handle the error from your Gin backend 
      const message = err.response?.data?.error || err.response?.data?.message || err.message || 'Invalid email or password.';
      setErrorMsg(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#f8fafc] font-sans relative overflow-hidden selection:bg-blue-100 selection:text-blue-900">
      
      {/* --- Ambient Background Effects --- */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-gradient-to-br from-blue-400/20 to-cyan-300/20 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-gradient-to-br from-slate-300/30 to-blue-200/20 blur-[120px] rounded-full pointer-events-none"></div>

      {/* --- Main Login Card --- */}
      <div className="w-full max-w-[1000px] flex rounded-[2.5rem] bg-white/70 backdrop-blur-xl border border-white/80 shadow-[0_8px_40px_rgb(0,0,0,0.04)] relative z-10 m-4 animate-in fade-in slide-in-from-bottom-8 duration-700 overflow-hidden">
        
        {/* Left Side: Branding & Marketing */}
        <div className="hidden md:flex flex-col justify-between w-1/2 p-12 bg-gradient-to-br from-slate-900 to-slate-800 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay pointer-events-none"></div>
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-blue-500/30 blur-3xl rounded-full pointer-events-none"></div>
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-12">
              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-900">
                <Globe className="w-6 h-6 stroke-[2.5]" />
              </div>
              <span className="font-extrabold text-xl tracking-tight">GlobalKonnect</span>
            </div>
            
            <h1 className="text-4xl lg:text-5xl font-extrabold leading-[1.15] mb-6">
              Your next big <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">career move</span> is waiting.
            </h1>
            <p className="text-slate-300 text-lg leading-relaxed font-medium">
              Join thousands of professionals finding visa-sponsored roles and remote opportunities worldwide.
            </p>
          </div>

          <div className="relative z-10 bg-white/10 backdrop-blur-md border border-white/10 p-6 rounded-3xl mt-12">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex -space-x-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className={`w-10 h-10 rounded-full border-2 border-slate-800 bg-gradient-to-br ${i === 1 ? 'from-emerald-400 to-teal-500' : i === 2 ? 'from-amber-400 to-orange-500' : 'from-indigo-400 to-purple-500'} flex items-center justify-center text-white font-bold text-xs`}>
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

        {/* Right Side: Form */}
        <div className="w-full md:w-1/2 p-8 sm:p-12 lg:p-16 flex flex-col justify-center bg-white relative">
          <div className="max-w-[400px] w-full mx-auto">
            
            <div className="mb-8 text-center md:text-left">
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">Welcome back</h2>
              <p className="text-slate-500 font-medium">Log in to access your matched jobs and AI tools.</p>
            </div>

            {/* Success Message Display (From Register Redirect) */}
            {successMsg && !errorMsg && (
              <div className="mb-6 p-4 bg-emerald-50 border border-emerald-100 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                <p className="text-sm font-medium text-emerald-800">{successMsg}</p>
              </div>
            )}

            {/* Error Message Display */}
            {errorMsg && (
              <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <p className="text-sm font-medium text-red-800">{errorMsg}</p>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5">
              {/* Email Input */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-700 ml-1">Email Address</label>
                <div className="flex items-center gap-3 px-4 py-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 focus-within:bg-white transition-all group">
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

              {/* Password Input */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center ml-1">
                  <label className="text-sm font-bold text-slate-700">Password</label>
                  <button type="button" className="text-sm font-bold text-blue-600 hover:text-blue-700 hover:underline">
                    Forgot?
                  </button>
                </div>
                <div className="flex items-center gap-3 px-4 py-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 focus-within:bg-white transition-all group">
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
                    className="p-1 rounded-lg hover:bg-slate-200/50 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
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
              <div className="h-px bg-slate-200 flex-1"></div>
              <span className="text-sm font-bold text-slate-400">OR</span>
              <div className="h-px bg-slate-200 flex-1"></div>
            </div>

            {/* Google OAuth Button */}
            <button type="button" className="w-full flex items-center justify-center gap-3 py-3.5 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 font-bold rounded-2xl shadow-sm transition-all transform active:scale-[0.98]">
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Continue with Google
            </button>

            <p className="text-center mt-8 text-sm font-medium text-slate-600">
              Don't have an account?{' '}
              <button onClick={() => navigate('/register')} type="button" className="text-blue-600 font-bold hover:underline hover:text-blue-700">
                Sign up for free
              </button>
            </p>

          </div>
        </div>
      </div>
    </div>
  );
}