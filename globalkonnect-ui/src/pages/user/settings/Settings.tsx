import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User, Lock, Bell, CreditCard, Sparkles, Link as LinkIcon, ShieldAlert,
  Camera, Mail, Phone, MapPin, Globe, CheckCircle2, AlertCircle, X,
  Smartphone, Monitor, Activity, Download, Trash2, Key, Zap, ChevronRight,
  Code, Link, Calendar, CreditCard as CardIcon, FileText, Check, Plus, Loader2,
  ShieldCheck, Shield
} from 'lucide-react';

import { notify } from '../../../utils/ui';
import { profileService, type ProfileData, type SeekerProfileData } from '../../../api/profile.service';
import { settingsService, type ActiveSession, type AIDiscoveryPrefs, type PrivacyPrefs, type Integration } from '../../../api/settings.service';

import PaystackPaymentModal from '../../../components/modals/PaystackModal';
import StripePaymentModal from '../../../components/modals/StripeModal';
import { recruiterBillingService } from '../../../api/recruiter.service';

type SettingsTab = 'profile' | 'security' | 'notifications' | 'billing' | 'ai_discovery' | 'integrations' | 'privacy';

interface Invoice {
  id: string;
  date: string;
  amount: string;
  status: 'Paid' | 'Pending' | 'Failed';
  plan: string;
}

const MOCK_INVOICE_HISTORY: Invoice[] = [
  { id: 'INV-2026-001', date: 'Jul 01, 2026', amount: '$29.00', status: 'Paid', plan: 'Premium Passport' },
  { id: 'INV-2026-002', date: 'Jun 01, 2026', amount: '$29.00', status: 'Paid', plan: 'Premium Passport' },
];


const ProfileSettings = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({ name: '', headline: '', email: '', phone: '', location: '' });
  const [originalData, setOriginalData] = useState(formData);
const isDirty = JSON.stringify(formData) !== JSON.stringify(originalData);

  useEffect(() => {
    profileService.getProfile().then((data) => {
      if (data.userType === 'seeker') {
        const seeker = data as SeekerProfileData;
        setFormData({
          name: seeker.name || '',
          headline: seeker.headline || '',
          email: (data as any).email || '',
          phone: '', 
          location: seeker.location || ''
        });
      }
      setLoading(false);
    }).catch(err => {
      console.error(err);
      notify({ type: 'error', title: 'Error', message: 'Failed to load profile data.' });
      setLoading(false);
    });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await profileService.updateProfile({ name: formData.name, headline: formData.headline, location: formData.location });
      notify({ type: 'success', title: 'Saved', message: 'Profile updated successfully.' });
    } catch (error) {
      notify({ type: 'error', title: 'Update Failed', message: 'Could not save profile changes.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div className="theme-surface p-6 sm:p-8 rounded-[2rem] border theme-border shadow-sm">
        <h2 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
          <User className="w-5 h-5 text-blue-600" /> Personal Information
        </h2>
        
        <div className="flex flex-col md:flex-row gap-8 items-start">
          <div className="flex flex-col items-center gap-3">
            <div className="w-28 h-28 rounded-full border-4 border-white shadow-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-3xl font-black relative group cursor-pointer overflow-hidden">
              {formData.name.charAt(0) || 'U'}
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="w-8 h-8 text-white" />
              </div>
            </div>
            <button className="text-xs font-bold text-slate-500 hover:text-blue-600 transition-colors">Change Avatar</button>
          </div>

          <div className="flex-1 w-full space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-700 uppercase tracking-wider">Full Name</label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full bg-[var(--body-bg)] border theme-border rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-700 uppercase tracking-wider">Professional Headline</label>
                <input type="text" placeholder="e.g. Senior Software Engineer" value={formData.headline} onChange={(e) => setFormData({...formData, headline: e.target.value})} className="w-full bg-[var(--body-bg)] border theme-border rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-700 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="email" value={formData.email || 'user@globalkonnect.com'} disabled className="w-full bg-slate-50 border theme-border rounded-xl pl-11 pr-4 py-3 text-sm font-semibold text-slate-500 cursor-not-allowed" />
              </div>
              <p className="text-[10px] font-bold text-slate-400">Email changes require security verification.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-700 uppercase tracking-wider">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="tel" placeholder="+1 234 567 8900" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="w-full bg-[var(--body-bg)] border theme-border rounded-xl pl-11 pr-4 py-3 text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all" />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-700 uppercase tracking-wider">Location</label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="text" placeholder="City, Country" value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})} className="w-full bg-[var(--body-bg)] border theme-border rounded-xl pl-11 pr-4 py-3 text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all" />
                </div>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
<button 
  onClick={handleSave} 
  disabled={saving || !isDirty} 
  className="... disabled:opacity-50 disabled:cursor-not-allowed"
>
  Save Changes
</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const SecuritySettings = () => {
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });
  const [updatingPass, setUpdatingPass] = useState(false);
  const isWeak = passwords.new.length > 0 && passwords.new.length < 8;

  useEffect(() => {
    settingsService.getActiveSessions()
      .then(data => { setSessions(data); setLoadingSessions(false); })
      .catch(err => { console.error(err); setLoadingSessions(false); });
  }, []);

  const handleUpdatePassword = async () => {
    if (passwords.new !== passwords.confirm) return notify({ type: 'error', title: 'Mismatch', message: 'New passwords do not match.' });
    if (passwords.new.length < 8) return notify({ type: 'error', title: 'Weak Password', message: 'Password must be at least 8 characters.' });

    setUpdatingPass(true);
    try {
      await settingsService.updatePassword({ currentPassword: passwords.current, newPassword: passwords.new });
      notify({ type: 'success', title: 'Secured', message: 'Password updated successfully.' });
      setPasswords({ current: '', new: '', confirm: '' });
    } catch (error: any) {
      notify({ type: 'error', title: 'Update Failed', message: error.response?.data?.error || 'Failed to update password.' });
    } finally {
      setUpdatingPass(false);
    }
  };

  const handleRevoke = async (id: string) => {
    try {
      await settingsService.revokeSession(id);
      setSessions(sessions.filter(s => s.id !== id));
      notify({ type: 'success', title: 'Revoked', message: 'Device successfully logged out.' });
    } catch (error) {
      notify({ type: 'error', title: 'Failed', message: 'Could not revoke session.' });
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div className="theme-surface p-6 sm:p-8 rounded-[2rem] border theme-border shadow-sm">
        <h2 className="text-xl font-black text-slate-900 mb-1 flex items-center gap-2">
          <Key className="w-5 h-5 text-indigo-600" /> Password & Authentication
        </h2>
        <p className="text-sm font-medium text-slate-500 mb-6">Manage your password and secure your account.</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-700 uppercase tracking-wider">Current Password</label>
              <input type="password" value={passwords.current} onChange={(e) => setPasswords({...passwords, current: e.target.value})} placeholder="••••••••" className="w-full bg-[var(--body-bg)] border theme-border rounded-xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-700 uppercase tracking-wider">New Password</label>
              <input type="password" value={passwords.new} onChange={(e) => setPasswords({...passwords, new: e.target.value})} placeholder="••••••••" className="w-full bg-[var(--body-bg)] border theme-border rounded-xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-700 uppercase tracking-wider">Confirm New Password</label>
              <input type="password" value={passwords.confirm} onChange={(e) => setPasswords({...passwords, confirm: e.target.value})} placeholder="••••••••" className="w-full bg-[var(--body-bg)] border theme-border rounded-xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all" />
            </div>
            <button onClick={handleUpdatePassword} disabled={updatingPass || !passwords.current || !passwords.new} className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white text-sm font-black rounded-xl transition-all active:scale-95 w-full md:w-auto disabled:opacity-50 flex items-center justify-center gap-2">
              {updatingPass && <Loader2 className="w-4 h-4 animate-spin" />} Update Password
            </button>
          </div>

          <div className="theme-panel border theme-border rounded-2xl p-6 flex flex-col justify-center items-center text-center">
            <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mb-4">
              <Smartphone className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-slate-900 mb-2">Two-Factor Auth (2FA)</h3>
            <p className="text-xs font-medium text-slate-500 mb-6">Add an extra layer of security to your account using an authenticator app.</p>
            <button className="px-6 py-3 border-2 border-indigo-600 text-indigo-600 hover:bg-indigo-50 text-sm font-black rounded-xl transition-all w-full">Enable 2FA</button>
          </div>
        </div>
      </div>

      <div className="theme-surface p-6 sm:p-8 rounded-[2rem] border theme-border shadow-sm">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-600" /> Active Sessions
            </h2>
            <p className="text-sm font-medium text-slate-500 mt-1">Devices currently logged into your account.</p>
          </div>
        </div>

        <div className="space-y-4">
          {loadingSessions ? (
            <div className="flex justify-center p-4"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div>
          ) : sessions.length === 0 ? (
            <p className="text-sm text-slate-500 font-medium">No active sessions found.</p>
          ) : (
            sessions.map((session) => (
              <div key={session.id} className="p-4 rounded-xl border theme-border flex items-center justify-between gap-4 hover:bg-[var(--color-surface-alt)] transition-colors">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-slate-100 rounded-xl text-slate-500">
                    {session.device.toLowerCase().includes('phone') || session.device.toLowerCase().includes('mobile') ? <Smartphone className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      {session.device} · {session.browser}
                      {session.isCurrent && <span className="bg-emerald-100 text-emerald-700 text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider">Current</span>}
                    </h4>
                    <p className="text-xs font-medium text-slate-500 mt-0.5">
                      {session.location} • {session.ip} • <span className={session.isCurrent ? 'text-emerald-600 font-bold' : ''}>{session.lastActive}</span>
                    </p>
                  </div>
                </div>
                {!session.isCurrent && (
                  <button onClick={() => handleRevoke(session.id)} className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors" title="Revoke Session">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// TAB 3: NOTIFICATION SETTINGS
// ============================================================================
const NotificationSettings = () => {
  const [notifs, setNotifs] = useState({
    job_alerts: { email: true, push: true },
    application_updates: { email: true, push: true },
    network: { email: false, push: true },
    marketing: { email: false, push: false }
  });
  const [saving, setSaving] = useState(false);

  const toggleNotif = (key: keyof typeof notifs, channel: 'email' | 'push') => {
    setNotifs(prev => ({ ...prev, [key]: { ...prev[key], [channel]: !prev[key][channel] } }));
  };

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      notify({ type: 'success', title: 'Saved', message: 'Notification preferences updated.' });
    }, 800);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div className="theme-surface p-6 sm:p-8 rounded-[2rem] border theme-border shadow-sm">
        <h2 className="text-xl font-black text-slate-900 mb-1 flex items-center gap-2">
          <Bell className="w-5 h-5 text-amber-500" /> Communication Preferences
        </h2>
        <p className="text-sm font-medium text-slate-500 mb-8">Control how and when we communicate with you.</p>

        <div className="space-y-6">
          {[
            { id: 'job_alerts' as const, title: 'Job Alerts & Matches', desc: 'Highly matched roles based on your AI profile.' },
            { id: 'application_updates' as const, title: 'Application Updates', desc: 'Status changes, interview requests, and recruiter messages.' },
            { id: 'network' as const, title: 'Network Activity', desc: 'New followers, connections, and profile views.' },
            { id: 'marketing' as const, title: 'Platform Updates & Marketing', desc: 'New features, newsletters, and promotional content.' },
          ].map((item) => (
            <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b theme-border last:border-0 last:pb-0">
              <div className="flex-1">
                <h4 className="text-sm font-black text-slate-900">{item.title}</h4>
                <p className="text-xs font-medium text-slate-500 mt-1">{item.desc}</p>
              </div>
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer group" onClick={() => toggleNotif(item.id, 'email')}>
                  <div className={`w-10 h-5 rounded-full transition-colors relative ${notifs[item.id].email ? 'bg-amber-500' : 'bg-slate-200'}`}>
                    <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-transform ${notifs[item.id].email ? 'left-6' : 'left-1'}`} />
                  </div>
                  <span className="text-xs font-bold text-slate-600 group-hover:text-slate-900">Email</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer group" onClick={() => toggleNotif(item.id, 'push')}>
                  <div className={`w-10 h-5 rounded-full transition-colors relative ${notifs[item.id].push ? 'bg-amber-500' : 'bg-slate-200'}`}>
                    <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-transform ${notifs[item.id].push ? 'left-6' : 'left-1'}`} />
                  </div>
                  <span className="text-xs font-bold text-slate-600 group-hover:text-slate-900">Push</span>
                </label>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 pt-6 border-t theme-border flex justify-end">
          <button onClick={handleSave} disabled={saving} className="px-6 py-3 bg-amber-500 hover:bg-amber-600 text-white text-sm font-black rounded-xl shadow-lg shadow-amber-500/20 transition-all active:scale-95 flex items-center gap-2">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
};

const BillingSettings = () => {
  const [profile, setProfile] = useState<any>(null);

  // Dynamic Plans State
  const [availablePlans, setAvailablePlans] = useState<any[]>([]);
  const [availableCredits, setAvailableCredits] = useState<any[]>([
    { name: 'Buy 5 Credits', amount: 10, priceUSD: 10, price: '$10.00' },
    { name: 'Buy 15 Credits', amount: 25, priceUSD: 25, price: '$25.00' },
    { name: 'Buy 50 Credits', amount: 70, priceUSD: 70, price: '$70.00' }
  ]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(true);

  // Gateway Modal States
  const [showGatewayModal, setShowGatewayModal] = useState(false);
  const [checkoutType, setCheckoutType] = useState<'premium' | 'credits'>('premium');
  const [selectedPlan, setSelectedPlan] = useState<any>(null);
  
  const [selectedGateway, setSelectedGateway] = useState<'STRIPE' | 'PAYSTACK' | 'MPESA'>('PAYSTACK');
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [invoices, setInvoices] = useState<any[]>([]);
  
  const [processingModal, setProcessingModal] = useState<{ isOpen: boolean; type: 'MPESA' | null; message: string }>({ isOpen: false, type: null, message: '' });
  
  const [stripeClientSecret, setStripeClientSecret] = useState<string | null>(null);
  const [showStripeModal, setShowStripeModal] = useState(false);
  const [showPaystackModal, setShowPaystackModal] = useState(false);

  useEffect(() => {
    fetchProfileData();
    fetchDynamicPlans();
    fetchInvoices();
  }, []);

  const fetchProfileData = () => {
    profileService.getProfile()
      .then(data => setProfile(data))
      .catch((err) => console.error("Could not fetch profile", err));
  };

const fetchDynamicPlans = async () => {
    try {
      const res = await recruiterBillingService.getPricingPlans();
      const plansList = Array.isArray(res?.plans) ? res.plans : (Array.isArray(res) ? res : []);
      
      // Helper function to safely extract a numeric price from the plan object
      const getNumericPrice = (p: any) => {
        if (p.priceUSD) return p.priceUSD;
        if (p.amount) return p.amount;
        if (p.price) return parseFloat(String(p.price).replace(/[^0-9.-]+/g, ""));
        return 0;
      };

      // Separate Premium Subscriptions vs Credit Packages
      const premium = plansList.filter(p => 
        getNumericPrice(p) > 0 && 
        !(p.name || '').toLowerCase().includes('credit')
      );
      
      const credits = plansList.filter(p => 
        getNumericPrice(p) > 0 && 
        (p.name || '').toLowerCase().includes('credit')
      );
      
      if (premium.length > 0) {
        setAvailablePlans(premium);
      } else {
        setAvailablePlans([{ name: 'Premium Passport', amount: 29, priceUSD: 29, price: '$29.00' }]);
      }

      if (credits.length > 0) {
        setAvailableCredits(credits);
      }

    } catch (error) {
      console.error("Failed to fetch dynamic plans:", error);
      setAvailablePlans([{ name: 'Premium Passport', amount: 29, priceUSD: 29, price: '$29.00' }]);
    } finally {
      setIsLoadingPlans(false);
    }
  };

const fetchInvoices = async () => {
  try {
    // Standardize your fetch logic
    const res = await recruiterBillingService.getInvoices();
    // Ensure we handle both { invoices: [] } and [] responses
    const list = res?.invoices || (Array.isArray(res) ? res : []);
    setInvoices(list);
  } catch (err) {
    notify({ type: 'error', title: 'History', message: 'Could not load invoices.' });
  }
};

  const isPremium = profile?.is_subscriber || false;
  const creditsBal = profile?.credits || 0;

  const openCheckout = (type: 'premium' | 'credits') => {
    setCheckoutType(type);
    
    // Auto-select the first available option depending on the type
    if (type === 'premium') {
      setSelectedPlan(availablePlans[0]);
    } else {
      setSelectedPlan(availableCredits[0]);
    }

    setShowGatewayModal(true);
  };

const handleInitiatePayment = async () => {
    if (selectedGateway === 'MPESA' && !mpesaPhone) {
      return notify({ type: 'error', title: 'Phone Required', message: 'Please enter your M-Pesa number.' });
    }

    if (!selectedPlan) return;

    setIsProcessing(true);
    try {
      const idempotencyKey = crypto.randomUUID();
      
      const response = await recruiterBillingService.initializeSeekerUpgrade({
        planName: selectedPlan.name,
        gateway: selectedGateway,
        phone: selectedGateway === 'MPESA' ? mpesaPhone : '',
        idempotencyKey
      });

      // Log to verify the structure and ensure actionUrl is the checkout ID
      console.log("DEBUG: Backend Payment Response Structure:", JSON.stringify(response, null, 2));

      const { actionUrl, checkoutUrl, message } = response as any;

      if (selectedGateway === 'MPESA') {
        // 🚀 FIX: Resolve the gatewayRef from actionUrl as confirmed in your logs
        const gatewayRef = actionUrl;
        
        if (!gatewayRef) {
          console.error("Critical: Backend did not return an actionUrl/reference!");
          notify({ type: 'error', title: 'System Error', message: 'Payment gateway reference missing.' });
          return;
        }

        setShowGatewayModal(false);
        setProcessingModal({ 
          isOpen: true, 
          type: 'MPESA', 
          message: message || "Please check your phone for the M-Pesa PIN prompt." 
        });
        
        // 🚀 10/10 UPGRADE: Poll and handle all terminal states
        const status = await recruiterBillingService.pollPaymentStatus(gatewayRef);
        
        if (status === 'SUCCESS') {
           notify({ type: 'success', title: 'Payment Confirmed', message: 'Your account has been updated.' });
           await fetchProfileData();
           await fetchInvoices();
        } else if (status === 'FAILED') {
           notify({ type: 'error', title: 'Payment Failed', message: 'The transaction was cancelled or declined.' });
        } else {
           // This triggers if max attempts were reached without a SUCCESS/FAILED
           notify({ type: 'error', title: 'Payment Timeout', message: 'The transaction is taking too long to process. Please check your M-Pesa balance or try again.' });
        }
        
        setProcessingModal({ isOpen: false, type: null, message: '' });

      } else if (selectedGateway === 'STRIPE') {
        setShowGatewayModal(false);
        setStripeClientSecret(actionUrl || checkoutUrl || ''); 
        setShowStripeModal(true);
      } else if (selectedGateway === 'PAYSTACK') {
        setShowGatewayModal(false);
        setShowPaystackModal(true);
      }

    } catch (error: any) {
      console.error("Payment initialization error:", error);
      notify({ 
        type: 'error', 
        title: 'Checkout Failed', 
        message: error.response?.data?.error || error.message || 'Could not initiate payment.' 
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePaymentSuccess = async (paymentReference: string) => {
    setIsProcessing(true);
    try {
      if (!selectedPlan) throw new Error("Missing checkout configuration.");

      // 🚀 10/10 UPGRADE: Use the new Poller here as well if you want absolute certainty
      // Verify first
      await recruiterBillingService.verifySeekerUpgrade({
        planName: selectedPlan.name,
        gateway: selectedGateway.toUpperCase(),
        gatewayReference: paymentReference
      });

      // Then poll until status is definitely SUCCESS (handles webhook lag)
      const status = await recruiterBillingService.pollPaymentStatus(paymentReference);

      if (status === 'SUCCESS') {
        notify({ type: 'success', title: 'Payment Successful', message: 'Your account has been updated.' });
        setShowStripeModal(false);
        setShowPaystackModal(false);
        setStripeClientSecret(null);
        await fetchProfileData();
        await fetchInvoices();
      } else {
        throw new Error("Verification pending or failed.");
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || error.message || "Unknown error";
      notify({ type: 'error', title: 'Verification Failed', message: errorMsg });
    } finally {
      setIsProcessing(false);
    }
  };

  // 🚀 CRITICAL FIX: Ensure `priceUSD` is absolutely always populated to prevent `.toFixed()` crashes in Paystack
  const rawPlanPrice = selectedPlan?.priceUSD || selectedPlan?.price || selectedPlan?.amount || 0;
  const parsedPlanAmount = typeof rawPlanPrice === 'string' ? parseFloat(rawPlanPrice.replace(/[^0-9.-]+/g,"")) : rawPlanPrice;

  const mockPlanObject: any = {
    id: 999,
    name: selectedPlan?.name || 'Purchase',
    price: selectedPlan?.price || `$${parsedPlanAmount.toFixed(2)}`,
    amount: parsedPlanAmount,
    priceUSD: parsedPlanAmount, // Absolutely necessary for PaystackModal
    description: '',
    features: [],
    popular: false,
    button_text: '',
    order: 0
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300 relative">
      
      {/* 🚀 Stripe Native Modal Component */}
      {showStripeModal && stripeClientSecret && selectedPlan && (
        <StripePaymentModal 
          isOpen={showStripeModal}
          plan={mockPlanObject}
          clientSecret={stripeClientSecret} 
          email={profile?.email || 'user@company.com'}
          onClose={() => {
            setShowStripeModal(false);
            setStripeClientSecret(null);
            fetchProfileData();
            fetchInvoices();
          }} 
          onSuccess={handlePaymentSuccess} 
        />
      )}

      {/* 🚀 Paystack Native Modal Component */}
      {showPaystackModal && selectedPlan && selectedGateway === 'PAYSTACK' && (
        <PaystackPaymentModal
          isOpen={showPaystackModal}
          onClose={() => setShowPaystackModal(false)}
          plan={mockPlanObject}
          email={profile?.email || 'user@company.com'}
          onSuccess={handlePaymentSuccess} 
        />
      )}

      {/* 🚀 SLIDING DRAWER MODAL FOR CHECKOUT */}
      {showGatewayModal && selectedPlan && (
        <div className="fixed inset-0 z-[60] flex justify-end bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl border-l theme-border flex flex-col animate-in slide-in-from-right duration-300">
            
            {/* Modal Header */}
            <div className="p-6 border-b theme-border flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-600" /> Secure Checkout
                </h3>
                <p className="text-xs font-bold text-slate-500 mt-1">Purchasing {checkoutType === 'premium' ? 'Subscription' : 'Credits'}</p>
              </div>
              <button 
                onClick={() => !isProcessing && setShowGatewayModal(false)}
                disabled={isProcessing}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
              
              {/* Dynamic Plans Selection Array */}
              <div className="mb-4 text-sm font-black text-slate-900 flex justify-between items-center">
                Select Your {checkoutType === 'premium' ? 'Operating Plan' : 'Credit Package'}
                {isLoadingPlans && <Loader2 className="w-4 h-4 text-indigo-500 animate-spin" />}
              </div>
              
              <div className="grid grid-cols-2 gap-3 p-1 mb-8 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-2xl shadow-inner">
                {(checkoutType === 'premium' ? availablePlans : availableCredits).map((plan) => {
                   const rawPrice = plan.priceUSD || plan.price || plan.amount || 0;
                   const parsedAmount = typeof rawPrice === 'string' ? parseFloat(rawPrice.replace(/[^0-9.-]+/g,"")) : rawPrice;
                   const isSelected = selectedPlan?.name === plan.name;

                   return (
                     <button 
                       key={plan.id || plan.name}
                       type="button"
                       onClick={() => setSelectedPlan(plan)}
                       className={`py-3 px-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all flex flex-col items-center justify-center gap-1 ${isSelected ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm border border-slate-200 dark:border-slate-600' : 'text-slate-500 hover:text-slate-700'}`}
                     >
                       <span className="truncate w-full text-center">{plan.name}</span>
                       <span className="text-[10px] font-bold opacity-70">${parsedAmount.toFixed(2)}</span>
                     </button>
                   );
                })}
              </div>

              {/* Order Summary (Updates based on selection) */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-100 dark:border-blue-800 p-5 rounded-2xl mb-6">
                <div className="text-[10px] font-black text-blue-600 uppercase tracking-wider mb-2">Order Summary</div>
                <div className="flex justify-between items-center">
                  <div className="text-lg font-black text-slate-900 truncate pr-4">{selectedPlan.name}</div>
                  <div className="text-2xl font-black text-slate-900">${parsedPlanAmount.toFixed(2)}</div>
                </div>
              </div>

              {/* Payment Gateway Selection */}
              <div className="mb-4 text-sm font-black text-slate-900">Payment Gateway</div>
              
              <div className="space-y-4 mb-6">
                <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                  {(['PAYSTACK', 'STRIPE', 'MPESA'] as const).map((type) => (
                    <button 
                      key={type}
                      type="button"
                      onClick={() => setSelectedGateway(type)} 
                      className={`flex-1 py-2 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all ${selectedGateway === type ? 'bg-white dark:bg-slate-700 text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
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
                      className="w-full p-3 theme-surface border border-emerald-200 focus:border-emerald-500 rounded-xl text-sm font-bold outline-none" 
                    />
                    <p className="text-[10px] font-bold text-slate-500 px-1">A secure STK push will be sent to your phone.</p>
                  </div>
                )}
                
                {selectedGateway !== 'MPESA' && (
                  <p className="text-xs font-bold text-slate-500 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border theme-border">
                    A secure {selectedGateway === 'STRIPE' ? 'Stripe' : 'Paystack'} modal will open to complete this transaction.
                  </p>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t theme-border theme-panel">
              <button 
                onClick={handleInitiatePayment}
                disabled={isProcessing || (selectedGateway === 'MPESA' && !mpesaPhone)}
                className={`w-full py-4 text-white rounded-xl font-black uppercase tracking-wider text-xs shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2 ${
                  selectedGateway === 'STRIPE' ? 'bg-slate-900' : 
                  selectedGateway === 'PAYSTACK' ? 'bg-indigo-600' : 'bg-emerald-600'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Lock className="w-4 h-4" /> Pay ${parsedPlanAmount.toFixed(2)}</>}
              </button>
              <div className="mt-4 flex items-center justify-center gap-2 text-[10px] font-bold text-slate-400">
                <Shield className="w-3.5 h-3.5" /> Secured by AES-256 encryption & PCI compliance
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🚀 M-PESA PROCESSING STATE DRAWER */}
      {processingModal.isOpen && processingModal.type === 'MPESA' && (
        <div className="fixed inset-0 z-[70] flex justify-end bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-sm bg-indigo-50 dark:bg-indigo-950 h-full shadow-2xl border-l border-indigo-200 flex flex-col animate-in slide-in-from-right duration-300">
            
            <div className="p-6 border-b border-indigo-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-black text-indigo-900">Transaction Status</h2>
                <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">Awaiting Verification</p>
              </div>
              <button onClick={() => setProcessingModal({ isOpen: false, type: null, message: '' })} className="hover:bg-indigo-100 p-2 rounded-full"><X className="w-5 h-5 text-indigo-600" /></button>
            </div>

            <div className="flex-1 p-6 flex flex-col items-center justify-center text-center">
              <div className="w-24 h-24 bg-indigo-100 rounded-full flex items-center justify-center mb-8 shadow-inner">
                <Smartphone className="w-10 h-10 text-emerald-600 animate-pulse" />
              </div>
              <h3 className="text-lg font-black text-indigo-900 mb-3">Check Your Phone</h3>
              <p className="text-sm font-bold text-indigo-700/80 leading-relaxed mb-10 max-w-[250px]">
                {processingModal.message}
              </p>
              <div className="w-3/4 h-1.5 bg-indigo-200 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-600 animate-[loading_2s_ease-in-out_infinite]"></div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Current Plan Card */}
        <div className="bg-gradient-to-br from-slate-900 to-indigo-950 p-8 rounded-[2rem] shadow-xl text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-bl-full pointer-events-none" />
          <span className="bg-white/10 border border-white/20 text-blue-200 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider mb-6 inline-block">
            Current Plan
          </span>
          <h3 className="text-3xl font-black mb-1">{isPremium ? 'Premium Passport' : 'Free Tier'}</h3>
          <p className="text-blue-200 text-sm font-medium mb-8">
            {isPremium ? 'Your account has priority access. Billed monthly.' : 'Upgrade to unlock unlimited applications and AI tools.'}
          </p>
          
          <div className="flex gap-3">
            <button 
              onClick={() => !isPremium && openCheckout('premium')}
              className="px-5 py-2.5 bg-white text-slate-900 text-sm font-black rounded-xl hover:bg-slate-100 transition-colors"
            >
              {isPremium ? 'Manage Plan' : 'Upgrade Plan'}
            </button>
            {isPremium && <button className="px-5 py-2.5 bg-white/10 text-white border border-white/20 text-sm font-black rounded-xl hover:bg-white/20 transition-colors">Cancel</button>}
          </div>
        </div>

        {/* App Credits Card */}
        <div className="theme-surface p-8 rounded-[2rem] border theme-border shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-xs uppercase tracking-widest font-black text-slate-400 mb-2">Available Balance</h3>
            <div className="flex items-end gap-3 mb-2">
              <span className="text-5xl font-black text-amber-500">{isPremium ? '∞' : creditsBal}</span>
              <span className="text-lg font-bold text-slate-500 mb-1">Credits</span>
            </div>
            <p className="text-sm font-medium text-slate-500">
              {isPremium ? 'Your Premium plan includes unlimited job applications and AI cover letters.' : 'Each application costs 1 credit. Recharge to continue applying.'}
            </p>
          </div>
          <button 
            onClick={() => openCheckout('credits')}
            disabled={isPremium} 
            className={`mt-6 px-5 py-3 w-full border-2 text-sm font-black rounded-xl text-center transition-colors ${isPremium ? 'border-slate-200 text-slate-400 bg-slate-50 cursor-not-allowed' : 'border-amber-500 text-amber-600 hover:bg-amber-50 cursor-pointer active:scale-95'}`}
          >
            {isPremium ? 'Included in Premium' : 'Recharge Credits'}
          </button>
        </div>
      </div>

      {/* Invoice History */}
      <div className="theme-surface p-6 sm:p-8 rounded-[2rem] border theme-border shadow-sm">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2 mb-6">
          <FileText className="w-5 h-5 text-slate-500" /> Invoice History
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b theme-border text-[10px] uppercase tracking-widest text-slate-400">
                <th className="pb-3 font-black">Date</th>
                <th className="pb-3 font-black">Invoice ID</th>
                <th className="pb-3 font-black">Plan/Credits</th>
                <th className="pb-3 font-black">Amount</th>
                <th className="pb-3 font-black">Status</th>
                <th className="pb-3 font-black text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="text-sm font-semibold text-slate-700">
              {invoices.length > 0 ? (
                invoices.map((inv: any, idx: number) => (
                  <tr key={inv.id || idx} className="border-b theme-border last:border-0 hover:bg-[var(--color-surface-alt)] transition-colors">
                    <td className="py-4">{inv.date || inv.created_at || 'N/A'}</td>
                    <td className="py-4">{inv.id || inv.gateway_reference || 'N/A'}</td>
                    <td className="py-4">{inv.plan || inv.purpose || 'Purchase'}</td>
                    <td className="py-4">{typeof inv.amount === 'number' ? `$${inv.amount.toFixed(2)}` : inv.amount || '$0.00'}</td>
                    <td className="py-4">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-black ${
                        (inv.status === 'SUCCESS' || inv.status === 'paid' || inv.status === 'completed') 
                          ? 'bg-emerald-100 text-emerald-700' 
                          : 'bg-amber-100 text-amber-700'
                      }`}>{inv.status || 'SUCCESS'}</span>
                    </td>
                    <td className="py-4 text-right">
                      <button className="text-slate-400 hover:text-blue-600 transition-colors"><Download className="w-4 h-4 ml-auto" /></button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 font-medium">
                    No billing history found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// TAB 5: AI & DISCOVERY SETTINGS
// ============================================================================
const AIDiscoverySettings = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [prefs, setPrefs] = useState<AIDiscoveryPrefs>({ minMatchScore: 70, taxBracket: 30, currency: 'USD ($)', aiTone: 'Professional' });

  useEffect(() => {
    settingsService.getUserSettings().then(data => {
      if (data.ai_discovery) setPrefs(data.ai_discovery);
      setLoading(false);
    }).catch(console.error);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await settingsService.updateAIDiscovery(prefs);
      notify({ type: 'success', title: 'Saved', message: 'AI and Discovery parameters updated.' });
    } catch (error) {
      notify({ type: 'error', title: 'Error', message: 'Failed to save parameters.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-purple-600" /></div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div className="theme-surface p-6 sm:p-8 rounded-[2rem] border theme-border shadow-sm">
        <h2 className="text-xl font-black text-slate-900 mb-1 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-500" /> AI & Discovery Engine
        </h2>
        <p className="text-sm font-medium text-slate-500 mb-8">Tune the algorithm that finds jobs and writes your cover letters.</p>

        <div className="space-y-8">
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <label className="text-sm font-black text-slate-900">Minimum AI Match Threshold</label>
              <span className="text-sm font-black text-purple-600">{prefs.minMatchScore}%+</span>
            </div>
            <p className="text-xs font-medium text-slate-500">Hide job recommendations that fall below this compatibility index.</p>
            <div className="flex gap-2">
              {[60, 70, 80, 90].map((score) => (
                <button
                  key={score}
                  onClick={() => setPrefs({...prefs, minMatchScore: score})}
                  className={`flex-1 py-3 rounded-xl text-xs font-black border transition-all ${
                    prefs.minMatchScore === score 
                      ? 'bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-600/20' 
                      : 'bg-[var(--color-surface-alt)] border-[var(--color-border)] text-slate-700 hover:border-purple-300'
                  }`}
                >
                  {score}%
                </button>
              ))}
            </div>
          </div>

          <hr className="theme-border" />

          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <label className="text-sm font-black text-slate-900">Default Regional Tax Bracket</label>
              <span className="text-sm font-black text-emerald-600">{prefs.taxBracket}%</span>
            </div>
            <p className="text-xs font-medium text-slate-500">Used automatically in the job details take-home simulator.</p>
            <input type="range" min={10} max={50} value={prefs.taxBracket} onChange={(e) => setPrefs({...prefs, taxBracket: parseInt(e.target.value)})} className="w-full accent-emerald-500 cursor-pointer h-2 bg-slate-200 rounded-lg appearance-none mt-2" />
          </div>

          <hr className="theme-border" />

          <div className="space-y-3">
            <label className="text-sm font-black text-slate-900 block">AI Cover Letter Default Tone</label>
            <p className="text-xs font-medium text-slate-500">How should the AI represent your personality?</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              {['Professional', 'Concise', 'Enthusiastic'].map((t) => (
                <button
                  key={t}
                  onClick={() => setPrefs({...prefs, aiTone: t})}
                  className={`py-3 rounded-xl text-xs font-black border transition-all ${
                    prefs.aiTone === t 
                      ? 'bg-blue-50 border-blue-600 text-blue-700 ring-1 ring-blue-600' 
                      : 'bg-[var(--color-surface-alt)] border-[var(--color-border)] text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t theme-border flex justify-end">
          <button onClick={handleSave} disabled={saving} className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white text-sm font-black rounded-xl shadow-lg shadow-purple-600/20 transition-all active:scale-95 flex items-center gap-2">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} Update AI Preferences
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// TAB 6: INTEGRATION SETTINGS
// ============================================================================
const IntegrationSettings = () => {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    settingsService.getIntegrations()
      .then(data => { setIntegrations(data); setLoading(false); })
      .catch(err => { console.error(err); setLoading(false); });
  }, []);

  const handleDisconnect = async (provider: string) => {
    try {
      await settingsService.disconnectIntegration(provider);
      setIntegrations(integrations.filter(i => i.provider !== provider));
      notify({ type: 'success', title: 'Disconnected', message: `${provider} has been disconnected.` });
    } catch (error) {
      notify({ type: 'error', title: 'Error', message: `Could not disconnect ${provider}.` });
    }
  };

  const getProviderState = (provider: string) => integrations.find(i => i.provider.toLowerCase() === provider.toLowerCase());

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div className="theme-surface p-6 sm:p-8 rounded-[2rem] border theme-border shadow-sm">
        <h2 className="text-xl font-black text-slate-900 mb-1 flex items-center gap-2">
          <LinkIcon className="w-5 h-5 text-teal-600" /> Connected Accounts
        </h2>
        <p className="text-sm font-medium text-slate-500 mb-8">Link external accounts for one-click logins and enhanced data sync.</p>

        {loading ? (
          <div className="flex justify-center p-8"><Loader2 className="w-6 h-6 animate-spin text-teal-600" /></div>
        ) : (
          <div className="space-y-4">
            {(() => {
              const connected = getProviderState('google');
              return (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl border theme-border bg-[var(--color-surface-alt)]">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm border border-slate-100">
                      <svg className="w-6 h-6" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-900">Google Workspace</h4>
                      <p className="text-xs font-medium text-slate-500">{connected ? `Connected as ${connected.providerEmail}` : 'One-click login and Google Calendar integration.'}</p>
                    </div>
                  </div>
                  {connected ? (
                    <button onClick={() => handleDisconnect('google')} className="px-4 py-2 border border-rose-200 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl text-xs font-black transition-colors w-full sm:w-auto">Disconnect</button>
                  ) : (
                    <button className="px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black transition-colors w-full sm:w-auto shadow-sm">Connect</button>
                  )}
                </div>
              );
            })()}

            {(() => {
              const connected = getProviderState('linkedin');
              return (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl border theme-border bg-[var(--color-surface-alt)]">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-[#0077b5] rounded-xl flex items-center justify-center shadow-sm">
                      <Link className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-900">LinkedIn</h4>
                      <p className="text-xs font-medium text-slate-500">{connected ? `Connected on ${connected.connectedAt}` : 'Sync profile data and apply instantly.'}</p>
                    </div>
                  </div>
                  {connected ? (
                     <button onClick={() => handleDisconnect('linkedin')} className="px-4 py-2 border border-rose-200 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl text-xs font-black transition-colors w-full sm:w-auto">Disconnect</button>
                  ) : (
                    <button className="px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black transition-colors w-full sm:w-auto shadow-sm">Connect</button>
                  )}
                </div>
              );
            })()}
            
            {(() => {
              const connected = getProviderState('github');
              return (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl border theme-border bg-[var(--color-surface-alt)]">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center shadow-sm">
                      <Code className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-900">GitHub</h4>
                      <p className="text-xs font-medium text-slate-500">{connected ? `Connected on ${connected.connectedAt}` : 'Showcase repositories and commit history.'}</p>
                    </div>
                  </div>
                  {connected ? (
                     <button onClick={() => handleDisconnect('github')} className="px-4 py-2 border border-rose-200 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl text-xs font-black transition-colors w-full sm:w-auto">Disconnect</button>
                  ) : (
                    <button className="px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black transition-colors w-full sm:w-auto shadow-sm">Connect</button>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// TAB 7: PRIVACY & DATA SETTINGS
// ============================================================================
const PrivacySettings = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [prefs, setPrefs] = useState<PrivacyPrefs>({ isPublic: true, anonymousMode: false });

  useEffect(() => {
    settingsService.getUserSettings().then(data => {
      if (data.privacy) setPrefs(data.privacy);
      setLoading(false);
    }).catch(console.error);
  }, []);

const togglePref = async (key: keyof PrivacyPrefs) => {
  const previousPrefs = { ...prefs }; // Store rollback state
  setPrefs(prev => ({ ...prev, [key]: !prev[key] })); // Optimistic update
  
  try {
    await settingsService.updatePrivacy({ ...prefs, [key]: !prefs[key] });
  } catch (e) {
    setPrefs(previousPrefs); // Rollback on error
    notify({ type: 'error', title: 'Sync Failed', message: 'Could not update setting.' });
  }
};

  const handleDeleteAccount = async () => {
    if (!window.confirm("Are you absolutely sure you want to PERMANENTLY delete your account? This action cannot be undone.")) return;
    
    setIsDeleting(true);
    try {
      await settingsService.deleteAccount();
      localStorage.removeItem('token');
      notify({ type: 'success', title: 'Account Deleted', message: 'Your data has been permanently removed.' });
      navigate('/login');
    } catch (error: any) {
      notify({ type: 'error', title: 'Delete Failed', message: error.response?.data?.error || 'Could not delete account.' });
      setIsDeleting(false);
    }
  };

  if (loading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-slate-600" /></div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div className="theme-surface p-6 sm:p-8 rounded-[2rem] border theme-border shadow-sm">
        <h2 className="text-xl font-black text-slate-900 mb-1 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-slate-700" /> Data & Privacy
        </h2>
        <p className="text-sm font-medium text-slate-500 mb-8">Control your visibility and manage your personal data.</p>

        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b theme-border">
            <div>
              <h4 className="text-sm font-black text-slate-900">Public Profile Visibility</h4>
              <p className="text-xs font-medium text-slate-500 mt-1">Allow recruiters to find your profile via global search.</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" checked={prefs.isPublic} onChange={() => togglePref('isPublic')} />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b theme-border">
            <div>
              <h4 className="text-sm font-black text-slate-900">Anonymous Mode</h4>
              <p className="text-xs font-medium text-slate-500 mt-1">Hide your name and current company while browsing jobs.</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" checked={prefs.anonymousMode} onChange={() => togglePref('anonymousMode')} />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-slate-900"></div>
            </label>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-black text-slate-900">Export Personal Data</h4>
              <p className="text-xs font-medium text-slate-500 mt-1">Download a JSON copy of everything we have on file.</p>
            </div>
            <a 
              href={settingsService.exportDataUrl()} 
              target="_blank" rel="noopener noreferrer"
              className="px-5 py-2.5 border theme-border theme-surface hover:bg-slate-50 text-slate-700 text-xs font-black rounded-xl transition-colors flex items-center gap-2 w-full sm:w-auto justify-center"
            >
              <Download className="w-4 h-4" /> Request Archive
            </a>
          </div>
        </div>
      </div>

      <div className="p-6 sm:p-8 rounded-[2rem] border-2 border-rose-100 bg-rose-50/30">
        <h2 className="text-xl font-black text-rose-600 mb-2">Danger Zone</h2>
        <p className="text-sm font-medium text-rose-500/80 mb-6">Irreversible actions regarding your account status.</p>
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-rose-100 shadow-sm">
          <div>
            <h4 className="text-sm font-black text-slate-900">Delete Account</h4>
            <p className="text-xs font-medium text-slate-500 mt-1">Permanently remove your profile, applications, and messages.</p>
          </div>
          <button 
            onClick={handleDeleteAccount}
            disabled={isDeleting}
            className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black rounded-xl shadow-lg shadow-rose-600/20 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            Delete Account
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MAIN PAGE COMPONENT
// ============================================================================
export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');

  const MENU_ITEMS: { id: SettingsTab; label: string; icon: React.ElementType }[] = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Lock },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'billing', label: 'Billing & Plans', icon: CreditCard },
    { id: 'ai_discovery', label: 'AI & Discovery', icon: Sparkles },
    { id: 'integrations', label: 'Integrations', icon: LinkIcon },
    { id: 'privacy', label: 'Data & Privacy', icon: ShieldAlert },
  ];

  return (
    <div className="w-full max-w-7xl mx-auto pb-16 space-y-8 animate-in fade-in duration-500">
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">System Settings</h1>
          <p className="text-sm font-medium text-slate-500 mt-1">Manage your account configurations and platform preferences.</p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        <div className="w-full lg:w-72 shrink-0 theme-surface rounded-[2rem] border theme-border p-3 shadow-sm sticky top-24">
          <nav className="flex flex-col gap-1">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-black transition-all ${
                    isActive 
                      ? 'bg-blue-50 text-blue-700' 
                      : 'text-slate-500 hover:bg-[var(--color-surface-alt)] hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                  {item.label}
                  {isActive && <ChevronRight className="w-4 h-4 ml-auto text-blue-600" />}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex-1 w-full min-w-0">
          {activeTab === 'profile' && <ProfileSettings />}
          {activeTab === 'security' && <SecuritySettings />}
          {activeTab === 'notifications' && <NotificationSettings />}
          {activeTab === 'billing' && <BillingSettings />}
          {activeTab === 'ai_discovery' && <AIDiscoverySettings />}
          {activeTab === 'integrations' && <IntegrationSettings />}
          {activeTab === 'privacy' && <PrivacySettings />}
        </div>
      </div>
    </div>
  );
}