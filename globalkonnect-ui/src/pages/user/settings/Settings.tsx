import React, { useState } from 'react';
import { 
  User, Lock, Bell, Link2, CreditCard, Shield, 
  Smartphone, Mail, Check, Save, UploadCloud, 
  Github, Linkedin, Monitor, AlertCircle, LogOut
} from 'lucide-react';

// ============================================================================
// 1. REUSABLE UI COMPONENTS (The "Cute" details)
// ============================================================================

const CustomToggle = ({ enabled, onChange }: { enabled: boolean, onChange: () => void }) => (
  <button 
    type="button"
    onClick={onChange}
    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${enabled ? 'bg-blue-600' : 'bg-slate-200'}`}
  >
    <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${enabled ? 'translate-x-5' : 'translate-x-0'}`} />
  </button>
);

// ============================================================================
// 2. MAIN SETTINGS DASHBOARD
// ============================================================================

export default function AccountSettings() {
  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'notifications' | 'integrations'>('profile');
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Mock State for Settings
  const [settings, setSettings] = useState({
    name: 'Justus Onyiego',
    email: 'justus.dev@gmail.com',
    username: 'justus-dev',
    title: 'Full-Stack Software Developer | React & NestJS',
    notifEmailMatches: true,
    notifEmailMessages: true,
    notifPushMatches: false,
    twoFactorAuth: true,
    profileVisibility: true,
  });

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    }, 1000);
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 pt-8 pb-16 font-sans bg-[var(--body-bg)] animate-in fade-in duration-500 min-h-screen">
      
      {/* --- PAGE HEADER --- */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-slate-800 to-slate-900 text-white rounded-2xl flex items-center justify-center shadow-md">
              <User className="w-6 h-6" />
            </div>
            Account Settings
          </h1>
          <p className="text-slate-500 font-medium mt-2">Manage your identity, security preferences, and connected applications.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* =====================================================================
            LEFT COLUMN: SIDEBAR NAVIGATION
            ===================================================================== */}
        <div className="lg:col-span-3 space-y-2">
          
          <button 
            onClick={() => setActiveTab('profile')}
            className={`w-full flex items-center gap-3 px-5 py-3.5 rounded-2xl font-bold text-sm transition-all ${activeTab === 'profile' ? 'bg-white text-blue-600 shadow-sm border border-slate-200/80' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 border border-transparent'}`}
          >
            <User className={`w-5 h-5 ${activeTab === 'profile' ? 'text-blue-500' : 'text-slate-400'}`} /> 
            Public Profile
          </button>
          
          <button 
            onClick={() => setActiveTab('security')}
            className={`w-full flex items-center gap-3 px-5 py-3.5 rounded-2xl font-bold text-sm transition-all ${activeTab === 'security' ? 'bg-white text-blue-600 shadow-sm border border-slate-200/80' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 border border-transparent'}`}
          >
            <Lock className={`w-5 h-5 ${activeTab === 'security' ? 'text-blue-500' : 'text-slate-400'}`} /> 
            Security & Access
          </button>
          
          <button 
            onClick={() => setActiveTab('notifications')}
            className={`w-full flex items-center justify-between px-5 py-3.5 rounded-2xl font-bold text-sm transition-all ${activeTab === 'notifications' ? 'bg-white text-blue-600 shadow-sm border border-slate-200/80' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 border border-transparent'}`}
          >
            <div className="flex items-center gap-3">
              <Bell className={`w-5 h-5 ${activeTab === 'notifications' ? 'text-blue-500' : 'text-slate-400'}`} /> 
              Notifications
            </div>
            {/* Cute Notification Dot */}
            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
          </button>
          
          <button 
            onClick={() => setActiveTab('integrations')}
            className={`w-full flex items-center gap-3 px-5 py-3.5 rounded-2xl font-bold text-sm transition-all ${activeTab === 'integrations' ? 'bg-white text-blue-600 shadow-sm border border-slate-200/80' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 border border-transparent'}`}
          >
            <Link2 className={`w-5 h-5 ${activeTab === 'integrations' ? 'text-blue-500' : 'text-slate-400'}`} /> 
            Connected Apps
          </button>

          <div className="pt-6 mt-6 border-t border-slate-200/60">
            <button className="w-full flex items-center gap-3 px-5 py-3.5 rounded-2xl font-bold text-sm text-rose-600 hover:bg-rose-50 transition-all border border-transparent">
              <LogOut className="w-5 h-5 text-rose-500" /> Sign Out
            </button>
          </div>

        </div>

        {/* =====================================================================
            RIGHT COLUMN: DYNAMIC CONTENT PANELS
            ===================================================================== */}
        <div className="lg:col-span-9 space-y-6">
          
          {/* --- PROFILE TAB --- */}
          {activeTab === 'profile' && (
            <div className="bg-white rounded-[2rem] border border-slate-200/80 shadow-[0_4px_20px_rgb(0,0,0,0.03)] overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="p-8 border-b border-slate-100">
                <h2 className="text-xl font-extrabold text-slate-900">Profile Details</h2>
                <p className="text-sm font-medium text-slate-500 mt-1">This information will be displayed publicly to recruiters and connections.</p>
              </div>

              <div className="p-8 space-y-8">
                {/* Cute Avatar Upload */}
                <div className="flex items-center gap-6">
                  <div className="relative group cursor-pointer">
                    <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-extrabold text-3xl shadow-md transition-transform group-hover:scale-105">
                      {settings.name.charAt(0)}
                    </div>
                    <div className="absolute inset-0 bg-slate-900/40 rounded-3xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <UploadCloud className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">Profile Picture</h3>
                    <p className="text-xs text-slate-500 mt-1 mb-3">PNG, JPG up to 5MB. 256x256px recommended.</p>
                    <div className="flex gap-2">
                      <button className="px-4 py-2 bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-100 transition-colors">Upload new</button>
                      <button className="px-4 py-2 text-rose-600 text-xs font-bold rounded-xl hover:bg-rose-50 transition-colors">Remove</button>
                    </div>
                  </div>
                </div>

                {/* Form Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wider">Full Name</label>
                    <input 
                      type="text" 
                      value={settings.name}
                      onChange={(e) => setSettings({...settings, name: e.target.value})}
                      className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium text-slate-900" 
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wider">Username</label>
                    <div className="relative">
                      <span className="absolute left-4 top-3.5 text-slate-400 text-sm font-bold">@</span>
                      <input 
                        type="text" 
                        value={settings.username}
                        onChange={(e) => setSettings({...settings, username: e.target.value})}
                        className="w-full p-3.5 pl-8 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium text-slate-900" 
                      />
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wider">Professional Headline</label>
                    <input 
                      type="text" 
                      value={settings.title}
                      onChange={(e) => setSettings({...settings, title: e.target.value})}
                      className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium text-slate-900" 
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* --- SECURITY TAB --- */}
          {activeTab === 'security' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              
              <div className="bg-white rounded-[2rem] border border-slate-200/80 shadow-[0_4px_20px_rgb(0,0,0,0.03)] overflow-hidden">
                <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900">Two-Factor Authentication (2FA)</h2>
                    <p className="text-sm font-medium text-slate-500 mt-1">Add an extra layer of security to your account.</p>
                  </div>
                  <div className="bg-blue-50 p-3 rounded-2xl text-blue-600">
                    <Shield className="w-6 h-6" />
                  </div>
                </div>
                <div className="p-8 flex items-center justify-between">
                  <div className="flex items-start gap-4">
                    <div className="mt-1">
                      <CustomToggle enabled={settings.twoFactorAuth} onChange={() => setSettings({...settings, twoFactorAuth: !settings.twoFactorAuth})} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">Require 2FA for all logins</h4>
                      <p className="text-xs text-slate-500 font-medium mt-1 max-w-sm">When enabled, you'll be required to enter a code from your authenticator app.</p>
                    </div>
                  </div>
                  <button className="px-5 py-2.5 bg-slate-50 border border-slate-200 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-100 transition-colors">Configure</button>
                </div>
              </div>

              <div className="bg-white rounded-[2rem] border border-slate-200/80 shadow-[0_4px_20px_rgb(0,0,0,0.03)] overflow-hidden">
                <div className="p-8 border-b border-slate-100">
                  <h2 className="text-xl font-extrabold text-slate-900">Active Sessions</h2>
                  <p className="text-sm font-medium text-slate-500 mt-1">Manage devices currently logged into your account.</p>
                </div>
                <div className="divide-y divide-slate-100">
                  <div className="p-6 px-8 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
                        <Monitor className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">MacBook Pro M3 <span className="bg-emerald-100 text-emerald-700 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider">Current</span></h4>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">Nairobi, Kenya • Safari • Active now</p>
                      </div>
                    </div>
                  </div>
                  <div className="p-6 px-8 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-500">
                        <Smartphone className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">iPhone 15 Pro</h4>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">Nairobi, Kenya • GlobalKonnect App • 2 days ago</p>
                      </div>
                    </div>
                    <button className="text-xs font-bold text-rose-500 hover:bg-rose-50 px-3 py-1.5 rounded-lg transition-colors">Revoke</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* --- NOTIFICATIONS TAB --- */}
          {activeTab === 'notifications' && (
            <div className="bg-white rounded-[2rem] border border-slate-200/80 shadow-[0_4px_20px_rgb(0,0,0,0.03)] overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="p-8 border-b border-slate-100">
                <h2 className="text-xl font-extrabold text-slate-900">Communication Preferences</h2>
                <p className="text-sm font-medium text-slate-500 mt-1">Control how and when we communicate with you.</p>
              </div>

              <div className="p-8 space-y-8">
                {/* Section: Email */}
                <div>
                  <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-5 flex items-center gap-2"><Mail className="w-4 h-4" /> Email Alerts</h3>
                  <div className="space-y-6 ml-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">High-Priority Job Matches</h4>
                        <p className="text-xs text-slate-500 font-medium mt-1">Receive emails when a job matches &gt;95% of your skills.</p>
                      </div>
                      <CustomToggle enabled={settings.notifEmailMatches} onChange={() => setSettings({...settings, notifEmailMatches: !settings.notifEmailMatches})} />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">Recruiter Messages</h4>
                        <p className="text-xs text-slate-500 font-medium mt-1">Receive emails when a hiring manager contacts you.</p>
                      </div>
                      <CustomToggle enabled={settings.notifEmailMessages} onChange={() => setSettings({...settings, notifEmailMessages: !settings.notifEmailMessages})} />
                    </div>
                  </div>
                </div>

                <div className="h-px bg-slate-100 w-full"></div>

                {/* Section: Push */}
                <div>
                  <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-5 flex items-center gap-2"><Bell className="w-4 h-4" /> Browser Push Notifications</h3>
                  <div className="space-y-6 ml-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">Daily Digest</h4>
                        <p className="text-xs text-slate-500 font-medium mt-1">Get a push notification summary of daily activity.</p>
                      </div>
                      <CustomToggle enabled={settings.notifPushMatches} onChange={() => setSettings({...settings, notifPushMatches: !settings.notifPushMatches})} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* --- CONNECTED APPS TAB --- */}
          {activeTab === 'integrations' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="bg-white rounded-[2rem] border border-slate-200/80 shadow-[0_4px_20px_rgb(0,0,0,0.03)] p-8">
                <h2 className="text-xl font-extrabold text-slate-900 mb-2">Connected Accounts</h2>
                <p className="text-sm font-medium text-slate-500 mb-8">Link your accounts to automatically sync resumes and professional data.</p>
                
                <div className="space-y-4">
                  {/* GitHub Card */}
                  <div className="p-5 border border-slate-200 rounded-2xl flex items-center justify-between bg-white hover:border-slate-300 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-900 text-white rounded-xl flex items-center justify-center shadow-md">
                        <Github className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">GitHub</h4>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">Sync repositories and contribution graphs.</p>
                      </div>
                    </div>
                    <button className="px-4 py-2 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 transition-colors flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-500" /> Connected
                    </button>
                  </div>

                  {/* LinkedIn Card */}
                  <div className="p-5 border border-slate-200 rounded-2xl flex items-center justify-between bg-white hover:border-slate-300 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-[var(--brand-linkedin)] text-white rounded-xl flex items-center justify-center shadow-md">
                        <Linkedin className="w-5 h-5 fill-current" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">LinkedIn</h4>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">Import work experience and connections.</p>
                      </div>
                    </div>
                    <button className="px-5 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-colors shadow-sm">
                      Connect
                    </button>
                  </div>
                </div>
              </div>

              {/* Danger Zone */}
              <div className="bg-rose-50/50 rounded-[2rem] border border-rose-100 p-8 mt-8">
                <h3 className="text-rose-900 font-extrabold text-lg flex items-center gap-2 mb-2">
                  <AlertCircle className="w-5 h-5 text-rose-500" /> Danger Zone
                </h3>
                <p className="text-rose-700/80 text-sm font-medium mb-5">Permanently delete your account and all associated data. This action cannot be undone.</p>
                <button className="px-6 py-2.5 bg-white border border-rose-200 text-rose-600 text-sm font-bold rounded-xl hover:bg-rose-50 transition-colors shadow-sm">
                  Delete Account
                </button>
              </div>

            </div>
          )}

          {/* =====================================================================
              STICKY BOTTOM ACTION BAR (Save changes)
              ===================================================================== */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-lg p-4 flex items-center justify-between sticky bottom-6 animate-in slide-in-from-bottom-8 duration-500 z-40">
            <div className="flex items-center gap-3">
              {showSuccess ? (
                <span className="flex items-center gap-2 text-emerald-600 text-sm font-bold animate-in fade-in zoom-in px-2">
                  <CheckCircle2 className="w-5 h-5" /> Settings updated securely!
                </span>
              ) : (
                <span className="text-slate-500 text-sm font-medium px-2">Unsaved changes will be lost.</span>
              )}
            </div>
            <div className="flex gap-3">
              <button className="px-5 py-2.5 text-slate-600 text-sm font-bold hover:bg-slate-50 rounded-xl transition-colors">
                Cancel
              </button>
              <button 
                onClick={handleSave}
                disabled={isSaving}
                className="px-6 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-md hover:bg-blue-700 transition-all flex items-center gap-2 active:scale-95 disabled:opacity-70"
              >
                {isSaving ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}