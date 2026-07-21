import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Wand2, UploadCloud, Plus, Trash2,
  MapPin, Briefcase, Link2, Save,
  Sparkles, User, X,
  Globe, Mail, Building2
} from 'lucide-react';
import { profileService, type ProfileData, type SeekerProfileData, type RecruiterProfileData } from '../../../api/profile.service';
import { notify } from '../../../utils/ui';

const DEFAULT_SEEKER: SeekerProfileData = {
  userType: 'seeker',
  name: '', headline: '', location: '', about: '',
  skills: [], experience: [], education: [],
  links: { linkedin: '', github: '', portfolio: '' }
};

const DEFAULT_RECRUITER: RecruiterProfileData = {
  userType: 'recruiter',
  companyName: '', companyTagline: '', companyLocation: '', companyAbout: '',
  companyWebsite: '', companyLogo: '', companySize: '', companyIndustry: '',
  companyHQ: '', companyOffices: [], supportEmail: '', supportPhone: '',
  socialLinks: { linkedin: '', twitter: '', github: '' }
};

type ProfileTab = 'setup' | 'details';

export default function EditProfile() {
  const navigate = useNavigate();
  const location = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const queryParams = new URLSearchParams(location.search);
  const isOnboarding = queryParams.get('onboarding') === 'true';
  const userType = (queryParams.get('type') as 'seeker' | 'recruiter') || 'seeker';

  const [profile, setProfile] = useState<ProfileData>(userType === 'recruiter' ? DEFAULT_RECRUITER : DEFAULT_SEEKER);
  const [isLoading, setIsLoading] = useState(true);
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [newSkill, setNewSkill] = useState('');
  const [newOffice, setNewOffice] = useState('');
  const [activeTab, setActiveTab] = useState<ProfileTab>(isOnboarding ? 'setup' : 'details');

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await profileService.getProfile();
        setProfile(data || (userType === 'recruiter' ? DEFAULT_RECRUITER : DEFAULT_SEEKER));
      } catch (error) {
        console.error("Failed to load profile", error);
      } finally {
        setIsLoading(false);
      }
    };
    loadProfile();
  }, [userType]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || profile.userType !== 'seeker') return;

    setIsParsing(true);
    try {
      const parsedData = await profileService.parseCV(file);
      const seekerProfile = profile as SeekerProfileData;
      const parsedFields = parsedData as Partial<SeekerProfileData>;
      setProfile({
        ...seekerProfile,
        about: parsedFields.about || seekerProfile.about,
        skills: parsedFields.skills ? [...new Set([...seekerProfile.skills, ...parsedFields.skills])] : seekerProfile.skills,
        experience: parsedFields.experience || seekerProfile.experience,
        education: parsedFields.education || seekerProfile.education
      });
      setActiveTab('details');
      notify({ type: 'success', title: 'Parse Complete', message: 'Your profile has been auto-filled.' });
    } catch (error) {
      console.error("Failed to parse CV", error);
      notify({ type: 'error', title: 'Parse failed', message: 'AI Parsing failed. Please ensure the file is a readable PDF.' });
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await profileService.updateProfile(profile);

      if (isOnboarding) {
        notify({ type: 'success', title: 'Profile Complete', message: 'Welcome to GlobalKonnect!' });
        setTimeout(() => navigate('/app/dashboard'), 1500);
      } else {
        notify({ type: 'success', title: 'Profile saved', message: 'Your changes have been saved.' });
      }
    } catch (error) {
      console.error("Failed to save profile", error);
      notify({ type: 'error', title: 'Save Failed', message: 'We could not save your changes. Try again.' });
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) return null;

  const isSeekerProfile = profile.userType === 'seeker';
  const seekerSetupComplete = Boolean((profile as SeekerProfileData).headline || (profile as SeekerProfileData).about || (profile as SeekerProfileData).skills.length || (profile as SeekerProfileData).experience.length || (profile as SeekerProfileData).education.length);
  const recruiterSetupComplete = Boolean((profile as RecruiterProfileData).companyName || (profile as RecruiterProfileData).companyTagline || (profile as RecruiterProfileData).companyIndustry || (profile as RecruiterProfileData).companyAbout || (profile as RecruiterProfileData).supportEmail);

  return (
    <div className="w-full px-6 md:px-12 pt-12 pb-32 font-sans bg-slate-50 min-h-screen">
      <input type="file" accept="application/pdf" className="hidden" ref={fileInputRef} onChange={handleFileChange} />

      <div className="max-w-5xl mx-auto">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
          <div className="flex items-center gap-4">
            {!isOnboarding && (
              <button onClick={() => navigate(-1)} className="p-3 bg-white border border-slate-200 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shadow-sm">
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                {isOnboarding ? 'Complete Your Profile' : 'Edit Profile'} {!isSeekerProfile && '(Recruiter)'}
              </h1>
              <p className="text-sm font-bold text-slate-500 mt-1">
                {isSeekerProfile ? "Update your professional identity." : "Manage your company information and connect it to public pages."}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          <button
            onClick={() => setActiveTab('setup')}
            className={`px-4 py-2 rounded-full text-sm font-black uppercase tracking-widest transition-all ${activeTab === 'setup' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:border-blue-300 hover:text-blue-600'}`}
          >
            {isSeekerProfile ? 'Resume Setup' : 'Company Setup'}
          </button>
          <button
            onClick={() => setActiveTab('details')}
            className={`px-4 py-2 rounded-full text-sm font-black uppercase tracking-widest transition-all ${activeTab === 'details' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:border-blue-300 hover:text-blue-600'}`}
          >
            {isSeekerProfile ? 'Profile Details' : 'Company Details'}
          </button>
        </div>

        <div className="space-y-8">
          {activeTab === 'setup' && isSeekerProfile && (
            <div className="space-y-6">
              <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-blue-900 rounded-3xl p-8 shadow-xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-800">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/20 blur-3xl rounded-full pointer-events-none"></div>
                <div className="relative z-10 w-full md:w-2/3">
                  <h2 className="text-xl font-black text-white flex items-center gap-2 tracking-wide">
                    <Wand2 className="w-5 h-5 text-indigo-400" /> Auto-Fill with AI
                  </h2>
                  <p className="text-sm text-slate-300 font-medium mt-2 leading-relaxed">
                    Upload your latest Resume/CV and our AI will extract your experience, skills, and education instantly.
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

              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
                <div className="flex items-center justify-between gap-4 mb-5">
                  <div>
                    <h3 className="text-lg font-black text-slate-900">Profile Completion Checklist</h3>
                    <p className="text-sm text-slate-500 mt-1">Upload a CV to pre-fill your profile, then complete the rest below.</p>
                  </div>
                  <div className="rounded-full bg-blue-50 px-3 py-1 text-xs font-black uppercase tracking-widest text-blue-700">
                    {seekerSetupComplete ? 'Nearly Ready' : 'In Progress'}
                  </div>
                </div>
                <div className="grid gap-3 md:grid-cols-3">
                  <div className={`rounded-2xl border p-4 ${seekerSetupComplete ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-slate-50'}`}>
                    <p className="text-xs font-black uppercase tracking-widest text-slate-500">Step 1</p>
                    <p className="mt-2 text-sm font-bold text-slate-900">Upload a CV</p>
                  </div>
                  <div className={`rounded-2xl border p-4 ${(profile as SeekerProfileData).headline || (profile as SeekerProfileData).about ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-slate-50'}`}>
                    <p className="text-xs font-black uppercase tracking-widest text-slate-500">Step 2</p>
                    <p className="mt-2 text-sm font-bold text-slate-900">Add your summary</p>
                  </div>
                  <div className={`rounded-2xl border p-4 ${(profile as SeekerProfileData).skills.length || (profile as SeekerProfileData).experience.length ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-slate-50'}`}>
                    <p className="text-xs font-black uppercase tracking-widest text-slate-500">Step 3</p>
                    <p className="mt-2 text-sm font-bold text-slate-900">Add experience and skills</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'setup' && !isSeekerProfile && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-black text-slate-900">Quick company setup</h3>
                  <p className="text-sm text-slate-500 mt-1">Answer a few guided prompts and we’ll build your recruiter profile in minutes.</p>
                </div>
                <div className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black uppercase tracking-widest text-emerald-700">
                  {recruiterSetupComplete ? 'Ready' : 'In progress'}
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest">1. What is your company called?</label>
                  <input type="text" value={(profile as RecruiterProfileData).companyName} onChange={e => setProfile({ ...profile, companyName: e.target.value } as ProfileData)} className="w-full p-3 bg-white border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-sm font-bold text-slate-900" />
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest">2. Which industry are you in?</label>
                  <input type="text" value={(profile as RecruiterProfileData).companyIndustry || ''} onChange={e => setProfile({ ...profile, companyIndustry: e.target.value } as ProfileData)} className="w-full p-3 bg-white border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-sm font-bold text-slate-900" />
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest">3. How big is your team?</label>
                  <input type="text" value={(profile as RecruiterProfileData).companySize || ''} onChange={e => setProfile({ ...profile, companySize: e.target.value } as ProfileData)} placeholder="e.g. 100-500 employees" className="w-full p-3 bg-white border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-sm font-bold text-slate-900" />
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest">4. Where are you based?</label>
                  <input type="text" value={(profile as RecruiterProfileData).companyLocation || ''} onChange={e => setProfile({ ...profile, companyLocation: e.target.value } as ProfileData)} className="w-full p-3 bg-white border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-sm font-bold text-slate-900" />
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest">5. In one line, what makes your company stand out?</label>
                <input type="text" value={(profile as RecruiterProfileData).companyTagline || ''} onChange={e => setProfile({ ...profile, companyTagline: e.target.value } as ProfileData)} placeholder="e.g. Connecting global talent to borderless opportunities" className="w-full p-3 bg-white border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-sm font-bold text-slate-900" />
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest">6. Tell candidates what your team is about</label>
                <textarea rows={4} value={(profile as RecruiterProfileData).companyAbout || ''} onChange={e => setProfile({ ...profile, companyAbout: e.target.value } as ProfileData)} className="w-full p-3 bg-white border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-sm font-medium text-slate-700 resize-none" />
              </div>
            </div>
          )}

          {/* SEEKER PROFILE FORM */}
          {activeTab === 'details' && isSeekerProfile && (
            <>
              {/* BASIC INFO */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
                <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2 uppercase tracking-wide">
                  <User className="w-5 h-5 text-blue-600" /> Basic Information
                </h3>
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">Full Name</label>
                      <input
                        type="text"
                        value={(profile as SeekerProfileData).name}
                        onChange={e => setProfile({ ...profile, name: e.target.value } as ProfileData)}
                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">Location</label>
                      <div className="relative">
                        <MapPin className="absolute left-4 top-4 w-5 h-5 text-slate-400" />
                        <input
                          type="text"
                          value={(profile as SeekerProfileData).location}
                          onChange={e => setProfile({ ...profile, location: e.target.value } as ProfileData)}
                          placeholder="e.g. Remote, US"
                          className="w-full p-4 pl-12 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm font-bold text-slate-900"
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">Professional Headline</label>
                    <input
                      type="text"
                      value={(profile as SeekerProfileData).headline}
                      onChange={e => setProfile({ ...profile, headline: e.target.value } as ProfileData)}
                      placeholder="e.g. Senior Full Stack Engineer"
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">About Me Summary</label>
                    <textarea
                      rows={4}
                      value={(profile as SeekerProfileData).about}
                      onChange={e => setProfile({ ...profile, about: e.target.value } as ProfileData)}
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm font-bold text-slate-900 resize-none leading-relaxed"
                    />
                  </div>
                </div>
              </div>

              {/* EXPERIENCE */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                    <Briefcase className="w-5 h-5 text-emerald-500" /> Experience
                  </h3>
                  <button
                    onClick={() => setProfile({
                      ...profile,
                      experience: [{ id: Date.now(), role: '', company: '', dates: '', desc: '' }, ...(profile as SeekerProfileData).experience]
                    } as ProfileData)}
                    className="text-xs font-black uppercase tracking-widest text-emerald-600 bg-emerald-50 hover:bg-emerald-100 px-4 py-2 rounded-xl transition-colors flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> Add Role
                  </button>
                </div>
                <div className="space-y-6">
                  {(profile as SeekerProfileData).experience.map((exp, index) => (
                    <div key={exp.id || index} className="p-6 rounded-2xl border border-slate-200 bg-slate-50 relative group">
                      <button
                        onClick={() => setProfile({
                          ...profile,
                          experience: (profile as SeekerProfileData).experience.filter((_, i) => i !== index)
                        } as ProfileData)}
                        className="absolute top-4 right-4 p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5 pr-10">
                        <div>
                          <label className="block text-[10px] font-black text-slate-400 mb-1.5 uppercase tracking-widest">Role Title</label>
                          <input
                            type="text"
                            value={exp.role}
                            onChange={e => {
                              const newExp = [...(profile as SeekerProfileData).experience];
                              newExp[index].role = e.target.value;
                              setProfile({ ...profile, experience: newExp } as ProfileData);
                            }}
                            className="w-full p-3 bg-white border border-slate-200 rounded-xl outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-sm font-bold text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-slate-400 mb-1.5 uppercase tracking-widest">Company</label>
                          <input
                            type="text"
                            value={exp.company}
                            onChange={e => {
                              const newExp = [...(profile as SeekerProfileData).experience];
                              newExp[index].company = e.target.value;
                              setProfile({ ...profile, experience: newExp } as ProfileData);
                            }}
                            className="w-full p-3 bg-white border border-slate-200 rounded-xl outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-sm font-bold text-slate-900"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-black text-slate-400 mb-1.5 uppercase tracking-widest">Duration</label>
                          <input
                            type="text"
                            value={exp.dates}
                            onChange={e => {
                              const newExp = [...(profile as SeekerProfileData).experience];
                              newExp[index].dates = e.target.value;
                              setProfile({ ...profile, experience: newExp } as ProfileData);
                            }}
                            placeholder="e.g. Jan 2022 - Present"
                            className="w-full p-3 bg-white border border-slate-200 rounded-xl outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-sm font-bold text-slate-900"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 mb-1.5 uppercase tracking-widest">Description & Achievements</label>
                        <textarea
                          rows={3}
                          value={exp.desc}
                          onChange={e => {
                            const newExp = [...(profile as SeekerProfileData).experience];
                            newExp[index].desc = e.target.value;
                            setProfile({ ...profile, experience: newExp } as ProfileData);
                          }}
                          className="w-full p-4 bg-white border border-slate-200 rounded-xl outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-sm font-medium text-slate-700 resize-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* SKILLS & LINKS */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
                  <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2 uppercase tracking-wide">
                    <Sparkles className="w-5 h-5 text-amber-500" /> Skills
                  </h3>
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newSkill}
                        onChange={e => setNewSkill(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter' && newSkill.trim()) {
                            e.preventDefault();
                            if (!(profile as SeekerProfileData).skills.includes(newSkill.trim())) {
                              setProfile({ ...profile, skills: [...(profile as SeekerProfileData).skills, newSkill.trim()] } as ProfileData);
                            }
                            setNewSkill('');
                          }
                        }}
                        placeholder="Add a skill..."
                        className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 text-sm font-medium"
                      />
                      <button
                        onClick={() => {
                          if (newSkill.trim() && !(profile as SeekerProfileData).skills.includes(newSkill.trim())) {
                            setProfile({ ...profile, skills: [...(profile as SeekerProfileData).skills, newSkill.trim()] } as ProfileData);
                            setNewSkill('');
                          }
                        }}
                        className="px-4 py-3 bg-amber-50 hover:bg-amber-100 text-amber-600 rounded-xl font-bold transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(profile as SeekerProfileData).skills.map((skill, index) => (
                        <div
                          key={index}
                          className="px-4 py-2 bg-amber-100 text-amber-900 rounded-full text-xs font-bold flex items-center gap-2 group hover:bg-rose-100"
                        >
                          {skill}
                          <button
                            onClick={() => setProfile({
                              ...profile,
                              skills: (profile as SeekerProfileData).skills.filter((_, i) => i !== index)
                            } as ProfileData)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="w-3 h-3 text-amber-700 hover:text-rose-600" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
                  <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2 uppercase tracking-wide">
                    <Link2 className="w-5 h-5 text-purple-500" /> Links
                  </h3>
                  <div className="space-y-4">
                    {['linkedin', 'github', 'portfolio'].map(link => {
                      const seekerProfile = profile as SeekerProfileData;
                      const linkValue = seekerProfile.links[link as 'linkedin' | 'github' | 'portfolio'] || '';
                      return (
                        <div key={link}>
                          <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest">{link.charAt(0).toUpperCase() + link.slice(1)} URL</label>
                          <input
                            type="url"
                            value={linkValue}
                            onChange={e => setProfile({
                              ...profile,
                              links: { ...seekerProfile.links, [link]: e.target.value }
                            } as ProfileData)}
                            placeholder={`https://${link}.com/...`}
                            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 text-sm font-medium text-slate-900"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* RECRUITER PROFILE FORM */}
          {activeTab === 'details' && !isSeekerProfile && (
            <>
              {/* COMPANY BASIC INFO */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
                <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2 uppercase tracking-wide">
                  <Building2 className="w-5 h-5 text-blue-600" /> Company Information
                </h3>
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">Company Name</label>
                      <input
                        type="text"
                        value={(profile as RecruiterProfileData).companyName}
                        onChange={e => setProfile({ ...profile, companyName: e.target.value } as ProfileData)}
                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">Company Size</label>
                      <input
                        type="text"
                        value={(profile as RecruiterProfileData).companySize || ''}
                        onChange={e => setProfile({ ...profile, companySize: e.target.value } as ProfileData)}
                        placeholder="e.g. 100-500 employees"
                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm font-bold text-slate-900"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">Company Tagline</label>
                    <input
                      type="text"
                      value={(profile as RecruiterProfileData).companyTagline}
                      onChange={e => setProfile({ ...profile, companyTagline: e.target.value } as ProfileData)}
                      placeholder="e.g. Connecting global talent to borderless opportunities"
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">Company About</label>
                    <textarea
                      rows={4}
                      value={(profile as RecruiterProfileData).companyAbout}
                      onChange={e => setProfile({ ...profile, companyAbout: e.target.value } as ProfileData)}
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm font-bold text-slate-900 resize-none leading-relaxed"
                    />
                  </div>
                </div>
              </div>

              {/* COMPANY LOCATIONS */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                    <MapPin className="w-5 h-5 text-emerald-500" /> Office Locations
                  </h3>
                  <button
                    onClick={() => {
                      if (newOffice.trim()) {
                        setProfile({
                          ...profile,
                          companyOffices: [...((profile as RecruiterProfileData).companyOffices || []), newOffice.trim()]
                        } as ProfileData);
                        setNewOffice('');
                      }
                    }}
                    className="text-xs font-black uppercase tracking-widest text-emerald-600 bg-emerald-50 hover:bg-emerald-100 px-4 py-2 rounded-xl transition-colors flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> Add Office
                  </button>
                </div>
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newOffice}
                      onChange={e => setNewOffice(e.target.value)}
                      placeholder="e.g. San Francisco, CA"
                      className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-sm font-medium"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {((profile as RecruiterProfileData).companyOffices || []).map((office, index) => (
                      <div
                        key={index}
                        className="px-4 py-2 bg-emerald-100 text-emerald-900 rounded-full text-xs font-bold flex items-center gap-2 group hover:bg-rose-100"
                      >
                        {office}
                        <button
                          onClick={() => setProfile({
                            ...profile,
                            companyOffices: ((profile as RecruiterProfileData).companyOffices || []).filter((_, i) => i !== index)
                          } as ProfileData)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-3 h-3 text-emerald-700 hover:text-rose-600" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* CONTACT INFO */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
                <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2 uppercase tracking-wide">
                  <Mail className="w-5 h-5 text-orange-500" /> Contact Information
                </h3>
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">Support Email</label>
                      <input
                        type="email"
                        value={(profile as RecruiterProfileData).supportEmail || ''}
                        onChange={e => setProfile({ ...profile, supportEmail: e.target.value } as ProfileData)}
                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all text-sm font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">Support Phone</label>
                      <input
                        type="tel"
                        value={(profile as RecruiterProfileData).supportPhone || ''}
                        onChange={e => setProfile({ ...profile, supportPhone: e.target.value } as ProfileData)}
                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all text-sm font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">Headquarters</label>
                      <input
                        type="text"
                        value={(profile as RecruiterProfileData).companyHQ || ''}
                        onChange={e => setProfile({ ...profile, companyHQ: e.target.value } as ProfileData)}
                        placeholder="e.g. San Francisco, CA"
                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all text-sm font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-slate-400 mb-2 uppercase tracking-widest">Website</label>
                      <input
                        type="url"
                        value={(profile as RecruiterProfileData).companyWebsite || ''}
                        onChange={e => setProfile({ ...profile, companyWebsite: e.target.value } as ProfileData)}
                        placeholder="https://company.com"
                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all text-sm font-bold text-slate-900"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* SOCIAL LINKS */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
                <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2 uppercase tracking-wide">
                  <Globe className="w-5 h-5 text-purple-500" /> Social Links
                </h3>
                <div className="space-y-4">
                  {['linkedin', 'twitter', 'github'].map(social => {
                    const recruiterProfile = profile as RecruiterProfileData;
                    const socialValue = ((recruiterProfile.socialLinks || {})[social as 'linkedin' | 'twitter' | 'github']) || '';
                    return (
                      <div key={social}>
                        <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest">{social.charAt(0).toUpperCase() + social.slice(1)} URL</label>
                        <input
                          type="url"
                          value={socialValue}
                          onChange={e => setProfile({
                            ...profile,
                            socialLinks: { ...((recruiterProfile.socialLinks || {})), [social]: e.target.value }
                          } as ProfileData)}
                          placeholder={`https://${social}.com/...`}
                          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 text-sm font-medium text-slate-900"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* SAVE BUTTON */}
          <div className="flex gap-4 justify-end">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className={`px-8 py-4 rounded-xl font-black uppercase tracking-widest text-xs transition-all flex items-center justify-center gap-2 ${
                isSaving
                  ? 'bg-slate-200 text-slate-400 cursor-wait'
                  : 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95 shadow-lg'
              }`}
            >
              {isSaving ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
              ) : (
                <><Save className="w-4 h-4" /> Save Changes</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}