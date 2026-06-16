import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Sparkles,
  Plus,
  CheckCircle2,
  FileText,
  Grid,
  Check,
  Users,
  CreditCard,
  ChevronRight,
  MapPin,
  Settings,
} from 'lucide-react';

import {
  profileService,
  type ProfileData,
 type NetworkUser,
} from '../../../api/profile.service';

export default function MasterProfileRoute() {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'network' | 'premium'
  >('overview');

  const [profile, setProfile] =
    useState<ProfileData | null>(null);

  const [connections, setConnections] =
    useState<NetworkUser[]>([]);

  const [loading, setLoading] = useState(true);

  // ======================================================
  // LOAD PROFILE + NETWORK
  // ======================================================

  useEffect(() => {
    const loadData = async () => {
      try {
        const [profileData, networkData] =
          await Promise.all([
            profileService.getProfile(),
            profileService.getNetwork(),
          ]);

        setProfile(profileData);

        setConnections(networkData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // ======================================================
  // TOGGLE FOLLOW
  // ======================================================

  const toggleFollow = async (id: string) => {
    try {
      const result =
        await profileService.toggleFollow(id);

      setConnections((prev) =>
        prev.map((conn) =>
          conn.id === id
            ? {
                ...conn,
                isFollowing:
                  result.isFollowing,
              }
            : conn
        )
      );
    } catch (err) {
      console.error(err);
    }
  };

  // ======================================================
  // PREMIUM UPGRADE
  // ======================================================

  const handleUpgrade = async () => {
    try {
      const result =
        await profileService.upgradePremium();

      console.log(result.message);
    } catch (err) {
      console.error(err);
    }
  };

  // ======================================================
  // LOADING
  // ======================================================

  if (loading || !profile) {
    return (
      <div className="p-10 text-center text-slate-500 font-semibold">
        Loading profile...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 pb-16 font-sans bg-[#f8fafc]">
      {/* ====================================================== */}
      {/* COVER */}
      {/* ====================================================== */}

      <div className="bg-white rounded-[2.5rem] border border-slate-200/80 shadow-sm overflow-hidden relative">
        <div className="h-40 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 relative">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_1px]"></div>
        </div>

        <div className="px-8 pb-8 relative flex flex-col md:flex-row justify-between items-start md:items-end gap-6 -mt-12 z-10">
          <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-end">
            <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-extrabold text-4xl shadow-xl ring-4 ring-white">
              {profile.name?.charAt(0)}
            </div>

            <div className="space-y-1 mb-2">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  {profile.name}
                </h1>
              </div>

              <p className="text-slate-500 text-sm font-medium leading-relaxed max-w-xl">
                {profile.headline}
              </p>

              <div className="flex items-center text-slate-400 text-xs font-semibold gap-1 pt-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {profile.location}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 mb-2 w-full sm:w-auto shrink-0">
            <button className="flex-1 sm:flex-initial px-5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-700 font-bold text-sm hover:bg-slate-50 transition-all shadow-sm flex items-center justify-center gap-2">
              <Settings className="w-4 h-4 text-slate-400" />
              Edit Profile
            </button>

            <button
              onClick={() =>
                setActiveTab('premium')
              }
              className="flex-1 sm:flex-initial px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold text-sm rounded-xl hover:opacity-95 transition-all shadow-md flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-amber-200 fill-amber-200" />
              Upgrade to Premium
            </button>
          </div>
        </div>

        {/* ====================================================== */}
        {/* TABS */}
        {/* ====================================================== */}

        <div className="flex border-t border-slate-100 px-8 bg-slate-50/50">
          {[
            {
              id: 'overview',
              label: 'Overview',
              icon: Grid,
            },
            {
              id: 'network',
              label: 'Network & Following',
              icon: Users,
            },
            {
              id: 'premium',
              label: 'Premium & Billing',
              icon: CreditCard,
            },
          ].map((tab) => {
            const Icon = tab.icon;

            const isActive =
              activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() =>
                  setActiveTab(tab.id as any)
                }
                className={`py-4 px-4 font-bold text-sm flex items-center gap-2 border-b-2 transition-all relative ${
                  isActive
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    isActive
                      ? 'text-blue-600'
                      : 'text-slate-400'
                  }`}
                />

                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ====================================================== */}
      {/* OVERVIEW */}
      {/* ====================================================== */}

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {/* EXPERIENCE */}

            <div className="bg-white p-6 rounded-[2rem] border border-slate-200/80 shadow-sm space-y-6">
              <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-slate-400" />
                Professional Experience
              </h3>

              <div className="space-y-6 border-l border-slate-100 pl-4 ml-2">
                {profile.experience?.map(
                  (exp, i) => (
                    <div
                      key={i}
                      className="relative space-y-1"
                    >
                      <div className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 bg-blue-600 rounded-full ring-4 ring-blue-50"></div>

                      <h4 className="font-extrabold text-slate-900 text-base">
                        {exp.role}
                      </h4>

                      <p className="text-xs font-bold text-blue-600">
                        {exp.company} •{' '}
                        <span className="text-slate-400 font-medium">
                          {exp.dates}
                        </span>
                      </p>

                      <p className="text-sm font-medium text-slate-500 pt-1 leading-relaxed">
                        {exp.desc}
                      </p>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* SKILLS */}

            <div className="bg-white p-6 rounded-[2rem] border border-slate-200/80 shadow-sm">
              <h3 className="text-lg font-extrabold text-slate-900 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-slate-400" />
                Technical Competencies
              </h3>

              <div className="flex flex-wrap gap-2">
                {profile.skills?.map((skill) => (
                  <span
                    key={skill}
                    className="px-3.5 py-1.5 bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-sm font-bold shadow-sm"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* ANALYTICS */}

          <div className="space-y-6">
            <div className="bg-white p-6 rounded-[2rem] border border-slate-200/80 shadow-sm space-y-4">
              <h3 className="text-sm font-extrabold text-slate-400 uppercase tracking-wider">
                Analytics Overview
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <p className="text-2xl font-black text-slate-900">
                    {profile.views}
                  </p>

                  <p className="text-xs font-bold text-slate-400 mt-0.5">
                    Profile Views
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <p className="text-2xl font-black text-blue-600">
                    {profile.ats_matches}%
                  </p>

                  <p className="text-xs font-bold text-slate-400 mt-0.5">
                    ATS Pipeline Match
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================== */}
      {/* NETWORK */}
      {/* ====================================================== */}

      {activeTab === 'network' && (
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200/80 shadow-sm space-y-6">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Your Professional Ecosystem
            </h2>

            <p className="text-slate-500 text-sm font-medium mt-0.5">
              Follow and build bridges with
              industry peers and recruiters.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {connections.map((person) => (
              <div
                key={person.id}
                className="p-4 rounded-2xl border border-slate-200/70 hover:border-slate-300 bg-white transition-all flex items-center justify-between gap-4 group"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-xl bg-gradient-to-br ${person.grad} flex items-center justify-center text-white font-bold text-lg shadow-sm shrink-0`}
                  >
                    {person.avatarInit}
                  </div>

                  <div className="min-w-0">
                    <h4 className="font-extrabold text-slate-900 text-sm truncate">
                      {person.name}
                    </h4>

                    <p className="text-xs font-medium text-slate-500 truncate">
                      {person.role}
                    </p>

                    <p className="text-[11px] font-bold text-slate-400 truncate mt-0.5">
                      {person.company}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() =>
                    toggleFollow(person.id)
                  }
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm shrink-0 flex items-center gap-1 ${
                    person.isFollowing
                      ? 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200'
                      : 'bg-slate-950 text-white hover:bg-slate-800'
                  }`}
                >
                  {person.isFollowing ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}

                  {person.isFollowing
                    ? 'Following'
                    : 'Follow'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================== */}
      {/* PREMIUM */}
      {/* ====================================================== */}

      {activeTab === 'premium' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6 bg-white p-8 rounded-[2.5rem] border border-slate-200/80 shadow-sm">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                Unlock Elite Market Velocity
              </h2>

              <p className="text-slate-500 text-sm font-medium mt-0.5">
                Gain priority pipelines and AI
                optimization systems.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {[
                'Unlimited AI Cover Letters',
                'Priority ATS Sourcing',
                'Global Visa Tracking',
                'Direct Recruiter Access',
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl border border-slate-100 bg-slate-50/50 flex gap-3"
                >
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />

                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">
                      {item}
                    </h4>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gradient-to-b from-slate-900 to-indigo-950 text-white p-8 rounded-[2.5rem] shadow-xl relative overflow-hidden flex flex-col justify-between border border-slate-800">
            <div className="space-y-6">
              <div>
                <span className="bg-white/10 text-blue-300 border border-white/10 text-[10px] font-extrabold px-2.5 py-1 rounded-md uppercase tracking-wider">
                  PREMIUM PASSPORT
                </span>

                <h3 className="text-2xl font-black tracking-tight mt-3">
                  All-Access Hub
                </h3>
              </div>

              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-black tracking-tight">
                  $29
                </span>

                <span className="text-xs text-slate-400 font-bold">
                  / month
                </span>
              </div>

              <div className="space-y-3 pt-2 text-sm font-semibold text-slate-300">
                <p className="flex items-center gap-2">
                  <Check
                    className="w-4 h-4 text-blue-400"
                    strokeWidth={3}
                  />
                  Cancel securely anytime
                </p>

                <p className="flex items-center gap-2">
                  <Check
                    className="w-4 h-4 text-blue-400"
                    strokeWidth={3}
                  />
                  Direct ATS integration
                </p>

                <p className="flex items-center gap-2">
                  <Check
                    className="w-4 h-4 text-blue-400"
                    strokeWidth={3}
                  />
                  Verified candidate badge
                </p>
              </div>
            </div>

            <button
              onClick={handleUpgrade}
              className="mt-8 w-full py-3.5 bg-white text-slate-900 font-extrabold text-sm rounded-xl hover:bg-slate-50 transition-all flex items-center justify-center gap-1 shadow-md"
            >
              Initialize Secure Checkout

              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

