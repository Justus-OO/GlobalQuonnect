import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Wand2, UploadCloud, Plus, Trash2, 
  MapPin, Briefcase, Link2, Save,
  CheckCircle2, Loader2, Sparkles, User, X, ArrowRight 
} from 'lucide-react';
import { profileService, type ProfileData } from '../../../api/profile.service';
import { notify } from '../../../utils/ui';

const DEFAULT_PROFILE: ProfileData = {
  name: '', headline: '', location: '', about: '',
  skills: [], experience: [], education: [],
  links: { linkedin: '', github: '', portfolio: '' }
};

export default function EditProfile() {
  const navigate = useNavigate();
  const location = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Detect if the user is here right after registering/first login
  const queryParams = new URLSearchParams(location.search);
  const isOnboarding = queryParams.get('onboarding') === 'true';
  
  const [profile, setProfile] = useState<ProfileData>(DEFAULT_PROFILE);
  const [isLoading, setIsLoading] = useState(true);
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [newSkill, setNewSkill] = useState('');

  // 1. Fetch Profile on Mount
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await profileService.getProfile();
        setProfile(data || DEFAULT_PROFILE);
      } catch (error) {
        console.error("Failed to load profile", error);
      } finally {
        setIsLoading(false);
      }
    };
    loadProfile();
  }, []);

  // 2. Handle PDF Upload & AI Parsing
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsing(true);
    try {
      const parsedData = await profileService.parseCV(file);
      setProfile(prev => ({
        ...prev,
        about: parsedData.about || prev.about,
        skills: parsedData.skills ? [...new Set([...prev.skills, ...parsedData.skills])] : prev.skills,
        experience: parsedData.experience || prev.experience,
        education: parsedData.education || prev.education
      }));
      notify({ type: 'success', title: 'Parse Complete', message: 'Your profile has been auto-filled.' });
    } catch (error) {
      console.error("Failed to parse CV", error);
      notify({ type: 'error', title: 'Parse failed', message: 'AI Parsing failed. Please ensure the file is a readable PDF.' });
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // 3. Save Profile & Route Flow
  const handleSave = async () => {
    setIsSaving(true);
    try {
      await profileService.updateProfile(profile);
      setShowSuccess(true);
      
      // FLOW SYNC: If they are onboarding, push them to the dashboard automatically
      if (isOnboarding) {
        notify({ type: 'success', title: 'Profile Complete', message: 'Welcome to GlobalKonnect!' });
        setTimeout(() => navigate('/app/dashboard'), 1500);
      } else {
        setTimeout(() => setShowSuccess(false), 3000);
      }
    } catch (error) {
      console.error("Failed to save profile", error);
      notify({ type: 'error', title: 'Save Failed', message: 'We could not save your changes. Try again.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddSkill = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && newSkill.trim()) {
      e.preventDefault();
      if (!profile.skills.includes(newSkill.trim())) {
        setProfile({ ...profile, skills: [...profile.skills, newSkill.trim()] });
      }
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setProfile({ ...profile, skills: profile.skills.filter(s => s !== skillToRemove) });
  };

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center bg-slate-50"><Loader2 className="w-10 h-10 animate-spin text-blue-600" /></div>;
  }

  return (
    <div className="w-full px-6 md:px-12 pt-12 pb-32 font-sans bg-slate-50 min-h-screen">
      
      {/* Hidden File Input for AI Resume Parsing */}
      <input 
        type="file" accept="application/pdf" className="hidden" 
        ref={fileInputRef} onChange={handleFileChange} 
      />

      <div className="max-w-5xl mx-auto">
        {/* --- HEADER --- */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
          <div className="flex items-center gap-4">
            {!isOnboarding && (
              <button onClick={() => navigate(-1)} className="p-3 bg-white border border-slate-200 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shadow-sm">
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                {isOnboarding ? 'Complete Your Profile' : 'Edit Profile'}
              </h1>
              <p className="text-sm font-bold text-slate-500 mt-1">
                {isOnboarding ? "Let's get you set up so the AI can start matching you." : "Update your professional identity."}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          
          {/* --- AUTOMATION TOOL BANNER --- */}
          <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-blue-900 rounded-3xl p-8 shadow-xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-800">
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/20 blur-3xl rounded-full pointer-events-none"></div>
            
            <div className="relative z-10 w-full md:w-2/3">
              <h2 className="text-xl font-black text-white flex items-center gap-2 tracking-wide">
                <Wand2 className="w-5 h-5 text-indigo-400" /> Auto-Fill with AI
              </h2>
              <p className="text-sm text-slate-300 font-medium mt-2 leading-relaxed">
                Tired of typing? Upload your latest Resume/CV and our AI will extract your experience, skills, and education instantly.
              </p>
            </div>

            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={isParsing}
              className={`relative z-10 px-6 py-4 rounded-xl font-black uppercase tracking-widest text-xs transition-all flex items-center justify-center gap-2 shrink-0 w-full md:w-auto ${isParsing ? 'bg-indigo-800 text-indigo-200 cursor-wait' : 'bg-white text-slate-900 hover:bg-indigo-50 shadow-[0_0_20px_rgba(255,255,255,0.15)] active:scale-95'}`}
            >
              {isParsing ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Parsing Document...</>
              ) : (
                <><UploadCloud className="w-4 h-4 text-blue-600" /> Upload PDF CV</>
              )}
            </button>
          </div>

          {/* --- SECTION 1: BASIC INFO --- */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
            <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2 uppercase tracking-wide">
              <User className="w-5 h-5 text-blue-600" /> Basic Information
            </h3>
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">Full Name</label>
                  <input 
                    type="text" value={profile.name} onChange={e => setProfile({...profile, name: e.target.value})}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm font-bold text-slate-900" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">Location</label>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-4 w-5 h-5 text-slate-400" />
                    <input 
                      type="text" value={profile.location} onChange={e => setProfile({...profile, location: e.target.value})}
                      placeholder="e.g. Remote, US"
                      className="w-full p-4 pl-12 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm font-bold text-slate-900" 
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">Professional Headline</label>
                <input 
                  type="text" value={profile.headline} onChange={e => setProfile({...profile, headline: e.target.value})}
                  placeholder="e.g. Senior Full Stack Engineer at TechCorp"
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm font-bold text-slate-900" 
                />
              </div>
              <div>
                <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">About Me Summary</label>
                <textarea 
                  rows={4} value={profile.about} onChange={e => setProfile({...profile, about: e.target.value})}
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm font-bold text-slate-900 resize-none leading-relaxed" 
                />
              </div>
            </div>
          </div>

          {/* --- SECTION 2: EXPERIENCE --- */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                <Briefcase className="w-5 h-5 text-emerald-500" /> Experience
              </h3>
              <button 
                onClick={() => setProfile({...profile, experience: [{id: Date.now(), role: '', company: '', dates: '', desc: ''}, ...profile.experience]})}
                className="text-xs font-black uppercase tracking-widest text-emerald-600 bg-emerald-50 hover:bg-emerald-100 px-4 py-2 rounded-xl transition-colors flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add Role
              </button>
            </div>
            
            <div className="space-y-6">
              {profile.experience.map((exp, index) => (
                <div key={exp.id || index} className="p-6 rounded-2xl border border-slate-200 bg-slate-50 relative group">
                  <button 
                    onClick={() => setProfile({...profile, experience: profile.experience.filter((_, i) => i !== index)})}
                    className="absolute top-4 right-4 p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5 pr-10">
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 mb-1.5 uppercase tracking-widest">Role Title</label>
                      <input 
                        type="text" value={exp.role} 
                        onChange={e => {
                          const newExp = [...profile.experience];
                          newExp[index].role = e.target.value;
                          setProfile({...profile, experience: newExp});
                        }}
                        className="w-full p-3 bg-white border border-slate-200 rounded-xl outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-sm font-bold text-slate-900" 
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 mb-1.5 uppercase tracking-widest">Company</label>
                      <input 
                        type="text" value={exp.company} 
                        onChange={e => {
                          const newExp = [...profile.experience];
                          newExp[index].company = e.target.value;
                          setProfile({...profile, experience: newExp});
                        }}
                        className="w-full p-3 bg-white border border-slate-200 rounded-xl outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-sm font-bold text-slate-900" 
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-black text-slate-400 mb-1.5 uppercase tracking-widest">Duration</label>
                      <input 
                        type="text" value={exp.dates} 
                        onChange={e => {
                          const newExp = [...profile.experience];
                          newExp[index].dates = e.target.value;
                          setProfile({...profile, experience: newExp});
                        }}
                        placeholder="e.g. Jan 2022 - Present"
                        className="w-full p-3 bg-white border border-slate-200 rounded-xl outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-sm font-bold text-slate-900" 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 mb-1.5 uppercase tracking-widest">Description & Achievements</label>
                    <textarea 
                      rows={3} value={exp.desc} 
                      onChange={e => {
                        const newExp = [...profile.experience];
                        newExp[index].desc = e.target.value;
                        setProfile({...profile, experience: newExp});
                      }}
                      className="w-full p-4 bg-white border border-slate-200 rounded-xl outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-sm font-medium text-slate-700 resize-none" 
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* --- SECTION 3: SKILLS & LINKS --- */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Skills */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
              <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2 uppercase tracking-wide">
                <Sparkles className="w-5 h-5 text-amber-500" /> Skills
              </h3>
              <div className="relative mb-6">
                <input 
                  type="text" placeholder="Type a skill and press Enter..." 
                  value={newSkill} onChange={e => setNewSkill(e.target.value)} onKeyDown={handleAddSkill}
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all text-sm font-bold text-slate-900" 
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.skills.map(skill => (
                  <span key={skill} className="px-3.5 py-2 bg-slate-900 text-white rounded-xl text-xs font-black tracking-wide flex items-center gap-2 animate-in zoom-in duration-200">
                    {skill}
                    <button onClick={() => handleRemoveSkill(skill)} className="hover:text-rose-400 transition-colors">
                      <X className="w-4 h-4" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Links */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
              <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2 uppercase tracking-wide">
                <Link2 className="w-5 h-5 text-indigo-500" /> Social & Links
              </h3>
              <div className="space-y-5">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 mb-1.5 uppercase tracking-widest">LinkedIn Profile</label>
                  <input type="text" value={profile.links?.linkedin || ''} onChange={e => setProfile({...profile, links: {...profile.links, linkedin: e.target.value}})} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-bold text-slate-900" />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 mb-1.5 uppercase tracking-widest">GitHub URL</label>
                  <input type="text" value={profile.links?.github || ''} onChange={e => setProfile({...profile, links: {...profile.links, github: e.target.value}})} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-bold text-slate-900" />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 mb-1.5 uppercase tracking-widest">Portfolio / Website</label>
                  <input type="text" placeholder="https://" value={profile.links?.portfolio || ''} onChange={e => setProfile({...profile, links: {...profile.links, portfolio: e.target.value}})} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-bold text-slate-900" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* --- STICKY BOTTOM ACTION BAR --- */}
      <div className="fixed bottom-6 left-0 right-0 z-40 flex justify-center px-6 pointer-events-none">
        <div className="bg-white/90 backdrop-blur-xl rounded-2xl border border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.12)] p-4 flex items-center justify-between w-full max-w-5xl pointer-events-auto animate-in slide-in-from-bottom-8 duration-500">
          <div className="flex items-center gap-3">
            {showSuccess ? (
              <span className="flex items-center gap-2 text-emerald-600 text-sm font-black uppercase tracking-widest animate-in fade-in zoom-in px-2">
                <CheckCircle2 className="w-5 h-5" /> Profile Saved
              </span>
            ) : (
              <span className="text-slate-500 text-sm font-bold px-2">
                {isParsing ? <span className="text-indigo-600 animate-pulse">AI is updating your profile...</span> : 'Unsaved changes will be lost.'}
              </span>
            )}
          </div>
          <div className="flex gap-3">
            {!isOnboarding && (
              <button onClick={() => navigate(-1)} className="px-6 py-3 text-slate-600 text-xs font-black uppercase tracking-widest hover:bg-slate-100 rounded-xl transition-colors">
                Cancel
              </button>
            )}
            <button 
              onClick={handleSave}
              disabled={isSaving || isParsing}
              className="px-8 py-3 bg-blue-600 text-white text-xs font-black uppercase tracking-widest rounded-xl shadow-lg hover:bg-blue-700 transition-all flex items-center gap-2 active:scale-95 disabled:opacity-70"
            >
              {isSaving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : (
                isOnboarding ? <ArrowRight className="w-4 h-4" /> : <Save className="w-4 h-4" />
              )}
              {isSaving ? 'Saving...' : (isOnboarding ? 'Complete Setup' : 'Save Profile')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}