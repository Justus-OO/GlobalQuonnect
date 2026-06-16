import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowLeft, Wand2, UploadCloud, Plus, Trash2, 
  MapPin, Briefcase, Link2, Save,
  CheckCircle2, Loader2, Sparkles, User, FileText , X
} from 'lucide-react';
import { profileService, type ProfileData } from '../../../api/profile.service';
import { useNavigate } from 'react-router-dom';

const DEFAULT_PROFILE: ProfileData = {
  name: '', headline: '', location: '', about: '',
  skills: [], experience: [], education: [],
  links: { linkedin: '', github: '', portfolio: '' }
};

export default function EditProfile() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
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

  // 2. Handle PDF Upload & Gemini Parsing
const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;

  // 1. Foolproof File Validation
  const MAX_SIZE_MB = 5;
  const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

  if (!validTypes.includes(file.type)) {
    alert("Invalid file type. Please upload a PDF or DOCX file.");
    return;
  }

  if (file.size > MAX_SIZE_MB * 1024 * 1024) {
    alert(`File is too large. Please upload a file smaller than ${MAX_SIZE_MB}MB.`);
    return;
  }

  setIsParsing(true);
  try {
    const parsedData = await profileService.parseCV(file);

    // 2. Defensive State Update
    setProfile(prev => ({
      ...prev,
      // Only overwrite if the AI actually returned data
      about: parsedData.about?.trim() || prev.about,
      
      // Combine skills carefully to avoid duplicates and handle undefined
      skills: parsedData.skills 
        ? Array.from(new Set([...(prev.skills || []), ...parsedData.skills])) 
        : prev.skills,
        
      experience: parsedData.experience?.length ? parsedData.experience : prev.experience,
      education: parsedData.education?.length ? parsedData.education : prev.education
    }));

    // Success Feedback
    console.log("Profile updated successfully from CV.");
  } catch (error: any) {
    // 3. User-Friendly Error Handling
    console.error("CV Parsing Error:", error);
    
    // Check for specific backend errors
    if (error.message.includes("Analysis is taking longer")) {
      alert("The AI is taking a bit too long. Your CV might be very detailed! Please try again in a moment.");
    } else {
      alert("Something went wrong during parsing. Please try another file.");
    }
  } finally {
    setIsParsing(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }
};
  // 3. Save Profile
  const handleSave = async () => {
    setIsSaving(true);
    try {
      await profileService.updateProfile(profile);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Failed to save profile", error);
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
    return <div className="flex h-screen items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-blue-600" /></div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-24 font-sans bg-[#f8fafc] animate-in fade-in duration-500 min-h-screen">
      
      {/* Hidden File Input for AI Resume Parsing */}
      <input 
        type="file" 
        accept="application/pdf" 
        className="hidden" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
      />

      {/* --- HEADER --- */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2.5 bg-white border border-slate-200 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors shadow-sm">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Edit Profile</h1>
            <p className="text-sm font-medium text-slate-500 mt-0.5">Update your professional identity.</p>
          </div>
        </div>
      </div>

      <div className="space-y-8">
        {/* --- AUTOMATION TOOL BANNER --- */}
        <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-blue-900 rounded-[2rem] p-8 shadow-xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-800">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/20 blur-3xl rounded-full pointer-events-none"></div>
          
          <div className="relative z-10">
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
              <Wand2 className="w-5 h-5 text-indigo-400" /> Auto-Fill with AI
            </h2>
            <p className="text-sm text-slate-300 font-medium mt-2 max-w-md leading-relaxed">
              Tired of typing? Upload your latest Resume/CV and our AI will extract your experience, skills, and education instantly.
            </p>
          </div>

          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isParsing}
            className={`relative z-10 px-6 py-3.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 shrink-0 ${isParsing ? 'bg-indigo-800 text-indigo-200 cursor-wait' : 'bg-white text-slate-900 hover:bg-indigo-50 shadow-[0_0_20px_rgba(255,255,255,0.15)] active:scale-95'}`}
          >
            {isParsing ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Parsing Document...</>
            ) : (
              <><UploadCloud className="w-4 h-4 text-blue-600" /> Upload PDF CV & Auto-Fill</>
            )}
          </button>
        </div>

        {/* --- SECTION 1: BASIC INFO --- */}
        <div className="bg-white rounded-[2rem] border border-slate-200/80 shadow-[0_4px_20px_rgb(0,0,0,0.02)] p-8">
          <h3 className="text-lg font-extrabold text-slate-900 mb-6 flex items-center gap-2">
            <User className="w-5 h-5 text-blue-500" /> Basic Information
          </h3>
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wider">Full Name</label>
                <input 
                  type="text" value={profile.name} onChange={e => setProfile({...profile, name: e.target.value})}
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium text-slate-900" 
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wider">Location</label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" value={profile.location} onChange={e => setProfile({...profile, location: e.target.value})}
                    className="w-full p-3.5 pl-10 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium text-slate-900" 
                  />
                </div>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wider">Professional Headline</label>
              <input 
                type="text" value={profile.headline} onChange={e => setProfile({...profile, headline: e.target.value})}
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium text-slate-900" 
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wider">About Me Summary</label>
              <textarea 
                rows={4} value={profile.about} onChange={e => setProfile({...profile, about: e.target.value})}
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium text-slate-900 resize-none custom-scrollbar leading-relaxed" 
              />
            </div>
          </div>
        </div>

        {/* --- SECTION 2: EXPERIENCE --- */}
        <div className="bg-white rounded-[2rem] border border-slate-200/80 shadow-[0_4px_20px_rgb(0,0,0,0.02)] p-8">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-emerald-500" /> Experience
            </h3>
            <button 
              onClick={() => setProfile({...profile, experience: [{id: Date.now(), role: '', company: '', dates: '', desc: ''}, ...profile.experience]})}
              className="text-xs font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Role
            </button>
          </div>
          
          <div className="space-y-6">
            {profile.experience.map((exp, index) => (
              <div key={exp.id || index} className="p-5 rounded-2xl border border-slate-100 bg-slate-50/50 relative group">
                <button 
                  onClick={() => setProfile({...profile, experience: profile.experience.filter((_, i) => i !== index)})}
                  className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-md transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 pr-8">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wider">Role Title</label>
                    <input 
                      type="text" value={exp.role} 
                      onChange={e => {
                        const newExp = [...profile.experience];
                        newExp[index].role = e.target.value;
                        setProfile({...profile, experience: newExp});
                      }}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-emerald-500 text-sm font-semibold text-slate-900" 
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wider">Company</label>
                    <input 
                      type="text" value={exp.company} 
                      onChange={e => {
                        const newExp = [...profile.experience];
                        newExp[index].company = e.target.value;
                        setProfile({...profile, experience: newExp});
                      }}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-emerald-500 text-sm font-semibold text-slate-900" 
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wider">Duration</label>
                    <input 
                      type="text" value={exp.dates} 
                      onChange={e => {
                        const newExp = [...profile.experience];
                        newExp[index].dates = e.target.value;
                        setProfile({...profile, experience: newExp});
                      }}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-emerald-500 text-sm font-semibold text-slate-900" 
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wider">Description & Achievements</label>
                  <textarea 
                    rows={2} value={exp.desc} 
                    onChange={e => {
                      const newExp = [...profile.experience];
                      newExp[index].desc = e.target.value;
                      setProfile({...profile, experience: newExp});
                    }}
                    className="w-full p-3 bg-white border border-slate-200 rounded-lg outline-none focus:border-emerald-500 text-sm font-medium text-slate-700 resize-none" 
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* --- SECTION 3: SKILLS & LINKS --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Skills */}
          <div className="bg-white rounded-[2rem] border border-slate-200/80 shadow-[0_4px_20px_rgb(0,0,0,0.02)] p-8">
            <h3 className="text-lg font-extrabold text-slate-900 mb-6 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" /> Skills
            </h3>
            <div className="relative mb-4">
              <input 
                type="text" placeholder="Type a skill and press Enter..." 
                value={newSkill} onChange={e => setNewSkill(e.target.value)} onKeyDown={handleAddSkill}
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none transition-all text-sm font-medium text-slate-900" 
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {profile.skills.map(skill => (
                <span key={skill} className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 animate-in zoom-in duration-200">
                  {skill}
                  <button onClick={() => handleRemoveSkill(skill)} className="hover:text-rose-400 transition-colors">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Links */}
          <div className="bg-white rounded-[2rem] border border-slate-200/80 shadow-[0_4px_20px_rgb(0,0,0,0.02)] p-8">
            <h3 className="text-lg font-extrabold text-slate-900 mb-6 flex items-center gap-2">
              <Link2 className="w-5 h-5 text-indigo-500" /> Social & Links
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">LinkedIn</label>
                <input type="text" value={profile.links?.linkedin || ''} onChange={e => setProfile({...profile, links: {...profile.links, linkedin: e.target.value}})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-indigo-500 text-sm font-medium text-slate-900" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">GitHub</label>
                <input type="text" value={profile.links?.github || ''} onChange={e => setProfile({...profile, links: {...profile.links, github: e.target.value}})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-indigo-500 text-sm font-medium text-slate-900" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Portfolio (URL)</label>
                <input type="text" placeholder="https://" value={profile.links?.portfolio || ''} onChange={e => setProfile({...profile, links: {...profile.links, portfolio: e.target.value}})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-indigo-500 text-sm font-medium text-slate-900" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* --- STICKY BOTTOM ACTION BAR --- */}
      <div className="fixed bottom-6 left-0 right-0 z-40 flex justify-center px-4 pointer-events-none">
        <div className="bg-white/90 backdrop-blur-xl rounded-2xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.12)] p-4 flex items-center justify-between w-full max-w-4xl pointer-events-auto animate-in slide-in-from-bottom-8 duration-500">
          <div className="flex items-center gap-3">
            {showSuccess ? (
              <span className="flex items-center gap-2 text-emerald-600 text-sm font-bold animate-in fade-in zoom-in px-2">
                <CheckCircle2 className="w-5 h-5" /> Profile updated successfully!
              </span>
            ) : (
              <span className="text-slate-500 text-sm font-medium px-2">
                {isParsing ? <span className="text-indigo-600 font-bold animate-pulse">AI is updating your profile...</span> : 'Unsaved changes will be lost.'}
              </span>
            )}
          </div>
          <div className="flex gap-3">
            <button onClick={() => navigate(-1)} className="px-5 py-2.5 text-slate-600 text-sm font-bold hover:bg-slate-50 rounded-xl transition-colors">
              Cancel
            </button>
            <button 
              onClick={handleSave}
              disabled={isSaving || isParsing}
              className="px-8 py-2.5 bg-slate-900 text-white text-sm font-bold rounded-xl shadow-md hover:bg-slate-800 transition-all flex items-center gap-2 active:scale-95 disabled:opacity-70"
            >
              {isSaving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : <Save className="w-4 h-4" />}
              {isSaving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}