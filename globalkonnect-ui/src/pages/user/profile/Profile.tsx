import React, { useEffect, useMemo, useState } from 'react';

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
  ExternalLink,
  Code,
  Link,
  Globe,
  UserCircle2,
  RefreshCcw,
  Building2,
  Mail,
  Phone,
} from 'lucide-react';

import {
  profileService,
  type ProfileData,
  type SeekerProfileData,
  type RecruiterProfileData,
  type NetworkUser,
} from '../../../api/profile.service';
import { notify, setLoading } from '../../../utils/ui';

type ActiveTab =
  | 'overview'
  | 'network'
  | 'premium';

const FALLBACK_NETWORK: NetworkUser[] = [
  {
    id: '1',
    name: 'Sarah Jenkins',
    role: 'Technical Recruiter',
    company: 'FinTech Global Ltd.',
    isFollowing: true,
    avatarInit: 'S',
    grad: 'from-pink-500 to-rose-500',
  },

  {
    id: '2',
    name: 'Marcus Thorne',
    role: 'VP Engineering',
    company: 'CloudScale Systems',
    isFollowing: false,
    avatarInit: 'M',
    grad: 'from-orange-400 to-amber-500',
  },

  {
    id: '3',
    name: 'Tyrone Kweli',
    role: 'Frontend Team Lead',
    company: 'Moonlight PMS',
    isFollowing: true,
    avatarInit: 'T',
    grad: 'from-emerald-400 to-teal-500',
  },

  {
    id: '4',
    name: 'Elena Rostova',
    role: 'Senior Architect',
    company: 'HealthSync Innovations',
    isFollowing: false,
    avatarInit: 'E',
    grad: 'from-purple-500 to-indigo-500',
  },
];

export default function MasterProfileRoute() {
  const [activeTab, setActiveTab] =
    useState<ActiveTab>('overview');

  const [profile, setProfile] =
    useState<ProfileData | null>(null);

  const [connections, setConnections] =
    useState<NetworkUser[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  // ======================================================
  // LOAD PROFILE + NETWORK
  // ======================================================

  const loadData = async () => {
    try {
      setRefreshing(true);

      const [profileData, networkData] =
        await Promise.all([
          profileService.getProfile(),
          profileService.getNetwork(),
        ]);

      setProfile(profileData);

      if (
        Array.isArray(networkData) &&
        networkData.length > 0
      ) {
        setConnections(networkData);
      } else {
        setConnections(FALLBACK_NETWORK);
      }
    } catch (err) {
      console.error(err);

      setConnections(FALLBACK_NETWORK);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ======================================================
  // FOLLOW / UNFOLLOW
  // ======================================================

  const toggleFollow = async (
    id: string
  ) => {
    try {
      const result =
        await profileService.toggleFollow(
          id
        );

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
  // PREMIUM
  // ======================================================

  const handleUpgrade = async () => {
    try {
      setLoading(true);
      const result = await profileService.upgradePremium();
      notify({
        type: 'success',
        title: 'Premium Upgrade',
        message: result.message || 'Your premium upgrade is starting now.',
      });
    } catch (err) {
      console.error(err);
      notify({
        type: 'error',
        title: 'Upgrade failed',
        message: 'Could not start premium upgrade. Please try again later.',
      });
    } finally {
      setLoading(false);
    }
  };

  // ======================================================
  // METRICS
  // ======================================================

  const followingCount = useMemo(
    () =>
      connections.filter(
        (c) => c.isFollowing
      ).length,
    [connections]
  );

  // ======================================================
  // LOADING
  // ======================================================

  if (loading || !profile) {
    return (
      <div className="w-full min-h-[50vh] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-14 h-14 rounded-full border-4 theme-border border-t-blue-600 animate-spin mx-auto"></div>

          <p className="text-slate-500 font-semibold">
            Loading profile...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full pb-16 space-y-8 animate-in fade-in duration-500">
      {/* ================================================= */}
      {/* HEADER */}
      {/* ================================================= */}

      <div className="theme-surface rounded-[2.5rem] border theme-border overflow-hidden shadow-sm">
        {/* COVER */}

        <div className="h-40 bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 relative">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(var(--color-surface)_1px,transparent_1px)] [background-size:16px_16px]"></div>
        </div>

        {/* PROFILE */}

        <div className="px-8 pb-8 -mt-12 relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-end">
            <div className="w-28 h-28 rounded-3xl bg-linear-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-4xl font-black ring-4 ring-white shadow-xl">
              {profile.userType === 'seeker'
                ? (profile as SeekerProfileData).name?.charAt(0)
                : (profile as RecruiterProfileData).companyName?.charAt(0)
              }
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                  {profile.userType === 'seeker'
                    ? (profile as SeekerProfileData).name
                    : (profile as RecruiterProfileData).companyName
                  }
                </h1>

                <span className="px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-700 border border-blue-200">
                  {profile.userType === 'seeker' ? 'Candidate' : 'Recruiter'}
                </span>
              </div>

              <p className="text-slate-600 font-medium max-w-2xl">
                {profile.userType === 'seeker'
                  ? (profile as SeekerProfileData).headline
                  : (profile as RecruiterProfileData).companyTagline
                }
              </p>

              <div className="flex items-center gap-2 text-slate-400 text-sm font-semibold">
                <MapPin className="w-4 h-4" />

                {profile.userType === 'seeker'
                  ? (profile as SeekerProfileData).location
                  : (profile as RecruiterProfileData).companyLocation
                }
              </div>

              {/* LINKS */}

              <div className="flex flex-wrap gap-3 pt-2">
                {profile.userType === 'seeker' && (
                  <>
                    {(profile as SeekerProfileData).links?.linkedin && (
                      <a
                        href={
                          (profile as SeekerProfileData).links.linkedin
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 px-3 py-2 rounded-xl theme-panel border theme-border text-slate-700 text-sm font-bold hover:theme-input transition-all"
                      >
                        <Link className="w-4 h-4 text-blue-600" />

                        LinkedIn
                      </a>
                    )}

                    {(profile as SeekerProfileData).links?.github && (
                      <a
                        href={(profile as SeekerProfileData).links.github}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 px-3 py-2 rounded-xl theme-panel border theme-border text-slate-700 text-sm font-bold hover:theme-input transition-all"
                      >
                        <Code className="w-4 h-4" />

                        GitHub
                      </a>
                    )}

                    {(profile as SeekerProfileData).links?.portfolio && (
                      <a
                        href={
                          (profile as SeekerProfileData).links.portfolio
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 px-3 py-2 rounded-xl theme-panel border theme-border text-slate-700 text-sm font-bold hover:theme-input transition-all"
                      >
                        <Globe className="w-4 h-4 text-emerald-600" />

                        Portfolio

                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </>
                )}

                {profile.userType === 'recruiter' && (
                  <>
                    {(profile as RecruiterProfileData).companyWebsite && (
                      <a
                        href={(profile as RecruiterProfileData).companyWebsite}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 px-3 py-2 rounded-xl theme-panel border theme-border text-slate-700 text-sm font-bold hover:theme-input transition-all"
                      >
                        <Globe className="w-4 h-4 text-emerald-600" />
                        Visit Website
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}

                    {(profile as RecruiterProfileData).socialLinks?.linkedin && (
                      <a
                        href={(profile as RecruiterProfileData).socialLinks!.linkedin}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 px-3 py-2 rounded-xl theme-panel border theme-border text-slate-700 text-sm font-bold hover:theme-input transition-all"
                      >
                        <Link className="w-4 h-4 text-blue-600" />
                        LinkedIn
                      </a>
                    )}

                    {(profile as RecruiterProfileData).socialLinks?.twitter && (
                      <a
                        href={(profile as RecruiterProfileData).socialLinks!.twitter}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 px-3 py-2 rounded-xl theme-panel border theme-border text-slate-700 text-sm font-bold hover:theme-input transition-all"
                      >
                        <Globe className="w-4 h-4" />
                        Twitter
                      </a>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* ACTIONS */}

          <div className="flex flex-wrap gap-3">
            <button className="px-5 py-3 rounded-xl border theme-border theme-surface hover:theme-panel text-slate-700 text-sm font-bold flex items-center gap-2 transition-all shadow-sm">
              <Settings className="w-4 h-4 text-slate-400" />

              Edit Profile
            </button>

            <button
              onClick={() =>
                setActiveTab('premium')
              }
              className="px-5 py-3 rounded-xl bg-linear-to-r from-amber-500 to-orange-600 text-white text-sm font-black shadow-lg hover:opacity-95 flex items-center gap-2 transition-all"
            >
              <Sparkles className="w-4 h-4 fill-amber-200 text-amber-200" />

              Upgrade Premium
            </button>
          </div>
        </div>

        {/* TABS */}

        <div className="flex border-t theme-border px-6 theme-panel/50 overflow-x-auto">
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
                  setActiveTab(
                    tab.id as ActiveTab
                  )
                }
                className={`px-5 py-4 border-b-2 font-bold text-sm flex items-center gap-2 transition-all whitespace-nowrap ${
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

      {/* ================================================= */}
      {/* OVERVIEW */}
      {/* ================================================= */}

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* LEFT */}

          <div className="lg:col-span-2 space-y-8">
            
            {/* SEEKER PROFILE CONTENT */}
            {profile.userType === 'seeker' && (
              <>
                {/* ABOUT */}
                <div className="theme-surface p-6 rounded-[2rem] border theme-border shadow-sm">
                  <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-4">
                    <UserCircle2 className="w-5 h-5 text-slate-400" />
                    About
                  </h3>
                  <p className="text-slate-600 leading-relaxed font-medium">
                    {(profile as SeekerProfileData).about}
                  </p>
                </div>

                {/* EXPERIENCE */}
                <div className="theme-surface p-6 rounded-[2rem] border theme-border shadow-sm">
                  <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-6">
                    <Briefcase className="w-5 h-5 text-slate-400" />
                    Professional Experience
                  </h3>
                  <div className="space-y-7 border-l theme-border pl-5 ml-2">
                    {(profile as SeekerProfileData).experience?.map(
                      (exp, i) => (
                        <div key={i} className="relative">
                          <div className="absolute -left-[27px] top-1.5 w-3 h-3 rounded-full bg-blue-600 ring-4 ring-blue-50"></div>
                          <h4 className="font-black text-slate-900">{exp.role}</h4>
                          <p className="text-blue-600 text-sm font-bold">
                            {exp.company}
                            <span className="text-slate-400 font-semibold"> • {exp.dates}</span>
                          </p>
                          <p className="text-slate-500 text-sm leading-relaxed mt-2 font-medium">
                            {exp.desc}
                          </p>
                        </div>
                      )
                    )}
                  </div>
                </div>

                {/* SKILLS */}
                <div className="theme-surface p-6 rounded-[2rem] border theme-border shadow-sm">
                  <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-5">
                    <FileText className="w-5 h-5 text-slate-400" />
                    Technical Competencies
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    {(profile as SeekerProfileData).skills?.map(
                      (skill) => (
                        <span
                          key={skill}
                          className="px-4 py-2 rounded-xl theme-panel border theme-border text-slate-700 font-bold text-sm shadow-sm"
                        >
                          {skill}
                        </span>
                      )
                    )}
                  </div>
                </div>
              </>
            )}

            {/* RECRUITER PROFILE CONTENT */}
            {profile.userType === 'recruiter' && (
              <>
                {/* COMPANY INFO */}
                <div className="theme-surface p-6 rounded-[2rem] border theme-border shadow-sm">
                  <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-4">
                    <Building2 className="w-5 h-5 text-slate-400" />
                    Company Overview
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-bold text-slate-500 mb-1">Tagline</p>
                      <p className="text-slate-900 font-semibold text-lg">{(profile as RecruiterProfileData).companyTagline}</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-500 mb-1">About</p>
                      <p className="text-slate-600 leading-relaxed font-medium">
                        {(profile as RecruiterProfileData).companyAbout}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      {(profile as RecruiterProfileData).companySize && (
                        <div>
                          <p className="text-sm font-bold text-slate-500 mb-1">Company Size</p>
                          <p className="text-slate-900 font-semibold">{(profile as RecruiterProfileData).companySize}</p>
                        </div>
                      )}
                      {(profile as RecruiterProfileData).companyIndustry && (
                        <div>
                          <p className="text-sm font-bold text-slate-500 mb-1">Industry</p>
                          <p className="text-slate-900 font-semibold">{(profile as RecruiterProfileData).companyIndustry}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* OFFICE LOCATIONS */}
                {(profile as RecruiterProfileData).companyOffices && (profile as RecruiterProfileData).companyOffices!.length > 0 && (
                  <div className="theme-surface p-6 rounded-[2rem] border theme-border shadow-sm">
                    <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-5">
                      <MapPin className="w-5 h-5 text-slate-400" />
                      Office Locations
                    </h3>
                    <div className="flex flex-wrap gap-3">
                      {(profile as RecruiterProfileData).companyOffices?.map(
                        (office, idx) => (
                          <span
                            key={idx}
                            className="px-4 py-2 rounded-xl theme-panel border theme-border text-slate-700 font-bold text-sm shadow-sm"
                          >
                            {office}
                          </span>
                        )
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* RIGHT */}

          <div className="space-y-6">
            {/* ANALYTICS FOR SEEKERS */}
            {profile.userType === 'seeker' && (
              <div className="theme-surface p-6 rounded-[2rem] border theme-border shadow-sm">
                <h3 className="text-xs uppercase tracking-wider font-black text-slate-400 mb-4">
                  Analytics Overview
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-5 rounded-2xl theme-panel border theme-border">
                    <p className="text-3xl font-black text-slate-900">
                      {(profile as SeekerProfileData).views || 0}
                    </p>
                    <p className="text-xs text-slate-400 font-bold mt-1">Profile Views</p>
                  </div>
                  <div className="p-5 rounded-2xl theme-panel border theme-border">
                    <p className="text-3xl font-black text-blue-600">
                      {(profile as SeekerProfileData).ats_matches || 0}%
                    </p>
                    <p className="text-xs text-slate-400 font-bold mt-1">ATS Match</p>
                  </div>
                  <div className="p-5 rounded-2xl theme-panel border theme-border">
                    <p className="text-3xl font-black text-emerald-600">
                      {connections.length}
                    </p>
                    <p className="text-xs text-slate-400 font-bold mt-1">Connections</p>
                  </div>
                  <div className="p-5 rounded-2xl theme-panel border theme-border">
                    <p className="text-3xl font-black text-orange-600">
                      {followingCount}
                    </p>
                    <p className="text-xs text-slate-400 font-bold mt-1">Following</p>
                  </div>
                </div>
              </div>
            )}

            {/* COMPANY CONTACT FOR RECRUITERS */}
            {profile.userType === 'recruiter' && (
              <div className="theme-surface p-6 rounded-[2rem] border theme-border shadow-sm">
                <h3 className="text-xs uppercase tracking-wider font-black text-slate-400 mb-4">
                  Contact Information
                </h3>
                <div className="space-y-4">
                  {(profile as RecruiterProfileData).supportEmail && (
                    <div className="flex items-start gap-3">
                      <Mail className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs text-slate-400 font-bold">Email</p>
                        <a
                          href={`mailto:${(profile as RecruiterProfileData).supportEmail}`}
                          className="text-slate-900 font-semibold hover:text-blue-600 transition-colors"
                        >
                          {(profile as RecruiterProfileData).supportEmail}
                        </a>
                      </div>
                    </div>
                  )}
                  {(profile as RecruiterProfileData).supportPhone && (
                    <div className="flex items-start gap-3">
                      <Phone className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs text-slate-400 font-bold">Phone</p>
                        <p className="text-slate-900 font-semibold">{(profile as RecruiterProfileData).supportPhone}</p>
                      </div>
                    </div>
                  )}
                  {(profile as RecruiterProfileData).companyWebsite && (
                    <div className="flex items-start gap-3">
                      <Globe className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs text-slate-400 font-bold">Website</p>
                        <a
                          href={(profile as RecruiterProfileData).companyWebsite}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 font-semibold hover:underline transition-colors"
                        >
                          Visit Website
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================= */}
      {/* NETWORK */}
      {/* ================================================= */}

      {activeTab === 'network' && (
        <div className="theme-surface p-8 rounded-[2.5rem] border theme-border shadow-sm">
          {/* HEADER */}

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                Your Professional Ecosystem
              </h2>

              <p className="text-slate-500 text-sm font-medium mt-1">
                Connect with recruiters,
                engineers, founders and
                global hiring teams.
              </p>
            </div>

            <button
              onClick={loadData}
              className="px-4 py-2 rounded-xl border theme-border theme-surface hover:theme-panel text-slate-700 font-bold text-sm flex items-center gap-2 transition-all"
            >
              <RefreshCcw
                className={`w-4 h-4 ${
                  refreshing
                    ? 'animate-spin'
                    : ''
                }`}
              />

              Refresh
            </button>
          </div>

          {/* EMPTY */}

          {connections.length === 0 && (
            <div className="py-20 text-center">
              <Users className="w-14 h-14 text-slate-300 mx-auto mb-4" />

              <h3 className="text-lg font-black text-slate-700">
                No connections found
              </h3>

              <p className="text-slate-400 text-sm mt-1">
                Your professional network
                will appear here.
              </p>
            </div>
          )}

          {/* NETWORK GRID */}

          {connections.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {connections.map((person) => (
                <div
                  key={person.id}
                  className="p-5 rounded-3xl border theme-border hover:border-slate-300 theme-surface transition-all flex items-center justify-between gap-5 group shadow-sm"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`w-14 h-14 rounded-2xl bg-linear-to-br ${person.grad} flex items-center justify-center text-white text-lg font-black shadow-md shrink-0`}
                    >
                      {person.avatarInit}
                    </div>

                    <div className="min-w-0">
                      <h4 className="font-black text-slate-900 truncate group-hover:text-blue-600 transition-colors">
                        {person.name}
                      </h4>

                      <p className="text-sm text-slate-500 font-semibold truncate">
                        {person.role}
                      </p>

                      <p className="text-xs text-slate-400 font-bold truncate mt-1">
                        {person.company}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      toggleFollow(person.id)
                    }
                    className={`px-4 py-2 rounded-xl text-xs font-black transition-all shadow-sm shrink-0 flex items-center gap-2 ${
                      person.isFollowing
                        ? 'theme-input text-slate-700 border theme-border hover:bg-[var(--color-surface-alt)]'
                        : 'bg-slate-950 text-white hover:bg-slate-800'
                    }`}
                  >
                    {person.isFollowing ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />

                        Following
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />

                        Follow
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================================================= */}
      {/* PREMIUM */}
      {/* ================================================= */}

      {activeTab === 'premium' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* FEATURES */}

          <div className="lg:col-span-2 theme-surface p-8 rounded-[2.5rem] border theme-border shadow-sm">
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                Unlock Elite Market Velocity
              </h2>

              <p className="text-slate-500 text-sm font-medium mt-1">
                Premium tools for global
                opportunities and accelerated
                hiring.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-8">
              {[
                'Unlimited AI Cover Letters',
                'Priority ATS Sourcing',
                'Global Visa Tracking',
                'Direct Recruiter Access',
              ].map((item) => (
                <div
                  key={item}
                  className="p-5 rounded-2xl border theme-border theme-panel flex gap-3"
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

          {/* CARD */}

          <div className="bg-linear-to-b from-slate-900 to-indigo-950 text-white p-8 rounded-[2.5rem] shadow-xl flex flex-col justify-between">
            <div>
              <span className="theme-surface/10 border border-white/10 text-blue-300 px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-wider">
                PREMIUM PASSPORT
              </span>

              <h3 className="text-3xl font-black mt-4">
                All-Access Hub
              </h3>

              <div className="flex items-end gap-1 mt-6">
                <span className="text-5xl font-black">
                  $29
                </span>

                <span className="text-slate-400 font-bold text-sm mb-1">
                  / month
                </span>
              </div>

              <div className="space-y-4 mt-8 text-sm font-semibold text-slate-300">
                <p className="flex items-center gap-2">
                  <Check
                    className="w-4 h-4 text-blue-400"
                    strokeWidth={3}
                  />

                  Cancel anytime
                </p>

                <p className="flex items-center gap-2">
                  <Check
                    className="w-4 h-4 text-blue-400"
                    strokeWidth={3}
                  />

                  ATS integrations
                </p>

                <p className="flex items-center gap-2">
                  <Check
                    className="w-4 h-4 text-blue-400"
                    strokeWidth={3}
                  />

                  Verified profile badge
                </p>
              </div>
            </div>

            <button
              onClick={handleUpgrade}
              className="mt-10 w-full py-4 rounded-2xl theme-surface text-slate-900 font-black text-sm hover:theme-input transition-all flex items-center justify-center gap-2"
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