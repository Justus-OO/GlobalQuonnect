import React, { useState } from 'react';
import { 
  Image as ImageIcon, 
  Video, 
  Calendar, 
  FileText, 
  Sparkles, 
  MoreHorizontal, 
  ThumbsUp, 
  MessageSquare, 
  Repeat2, 
  Send, 
  Globe, 
  TrendingUp, 
  UserPlus, 
  Briefcase,
  Hash,
  BarChart2,
  CheckCircle2
} from 'lucide-react';

// ============================================================================
// 1. EXTENSIVE MOCK DATA
// ============================================================================

const CURRENT_USER = {
  name: 'Justus Onyiego',
  headline: 'Full-Stack Software Developer | React & NestJS',
  avatarGradient: 'from-blue-600 to-indigo-600',
  stats: { views: 342, impressions: 1205 }
};

const TRENDING_NEWS = [
  { id: 1, topic: 'Tech Hiring 2026', readers: '14,230', trend: 'up' },
  { id: 2, topic: 'European Blue Card Updates', readers: '9,420', trend: 'up' },
  { id: 3, topic: 'Next.js 16 Released', readers: '6,102', trend: 'neutral' },
  { id: 4, topic: 'Remote Work Compensation', readers: '4,890', trend: 'down' },
];

const SUGGESTED_CONNECTIONS = [
  { id: 1, name: 'Sarah Jenkins', role: 'Tech Recruiter at FinTech Global', gradient: 'from-pink-500 to-rose-500' },
  { id: 2, name: 'Marcus Thorne', role: 'VP Engineering @ CloudScale', gradient: 'from-orange-400 to-amber-500' },
  { id: 3, name: 'Elena Rostova', role: 'Senior React Developer', gradient: 'from-emerald-400 to-teal-500' },
];

const FEED_POSTS = [
  {
    id: 'post-1',
    author: {
      name: 'Elena Rostova',
      headline: 'Senior React Developer | Relocated to Berlin 🇩🇪',
      avatarGradient: 'from-emerald-400 to-teal-500',
      time: '2h'
    },
    content: "Just hit my 1-year anniversary working in Berlin! 🚀 \n\nFor anyone looking to make the jump to the EU market, my biggest piece of advice: don't sleep on your system design fundamentals. The technical interviews here are rigorous but fair. Big shoutout to GlobalKonnect for making the visa process seamless.\n\nWhat is your dream city to relocate to?",
    tags: ['#TechCareers', '#Relocation', '#BerlinTech'],
    metrics: { likes: 248, comments: 56, reposts: 12 },
    isLiked: true,
    type: 'text'
  },
  {
    id: 'post-2',
    author: {
      name: 'FinTech Global Careers',
      headline: 'Building the future of cross-border payments',
      avatarGradient: 'from-blue-500 to-cyan-500',
      time: '5h'
    },
    content: "We are actively hiring Senior Full-Stack Engineers to join our London team! We offer full Tier 2 Visa sponsorship and a comprehensive relocation package. Know someone who would be a great fit? Tag them below! 👇",
    jobCard: {
      title: 'Senior Full-Stack Engineer (React/Node)',
      location: 'London, UK (Hybrid)',
      salary: '£85k - £110k + Equity',
      match: 98
    },
    metrics: { likes: 892, comments: 124, reposts: 45 },
    isLiked: false,
    type: 'job'
  },
  {
    id: 'post-3',
    author: {
      name: 'Marcus Thorne',
      headline: 'VP Engineering @ CloudScale | Hiring DevOps ☁️',
      avatarGradient: 'from-orange-400 to-amber-500',
      time: '1d'
    },
    content: "Controversial take: Leetcode is no longer the best way to assess Senior Engineers. We just completely revamped our interview process to focus on real-world architecture reviews. \n\nWhat do you prefer?",
    poll: {
      options: [
        { text: 'Take-home projects', votes: 45, percentage: 45 },
        { text: 'Live architecture design', votes: 35, percentage: 35 },
        { text: 'Standard Algorithms/Leetcode', votes: 10, percentage: 10 },
        { text: 'Paid trial days', votes: 10, percentage: 10 }
      ],
      totalVotes: 1240
    },
    metrics: { likes: 1204, comments: 342, reposts: 89 },
    isLiked: false,
    type: 'poll'
  }
];

// ============================================================================
// 2. MAIN COMPONENT
// ============================================================================

export default function ProfessionalFeed() {
  const [postInput, setPostInput] = useState('');
  const [activeFilter, setActiveFilter] = useState('Top');

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 grid grid-cols-1 md:grid-cols-12 gap-6 animate-in fade-in duration-500">
        
        {/* =====================================================================
            LEFT COLUMN: SHORTCUTS (Sticky)
            ===================================================================== */}
        <div className="hidden md:block md:col-span-4 lg:col-span-3 space-y-6">
          <div className="sticky top-20 space-y-6">

            {/* Pinned Hashtags */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6">
              <h3 className="text-sm font-extrabold text-slate-900 mb-4">Followed Topics</h3>
              <div className="space-y-3">
                {['ReactJS', 'SystemDesign', 'EUVisas', 'TechInterviews'].map(tag => (
                  <div key={tag} className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600 cursor-pointer transition-colors">
                    <Hash className="w-4 h-4 text-slate-400" /> {tag}
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* =====================================================================
            MIDDLE COLUMN: MAIN FEED
            ===================================================================== */}
        <div className="col-span-1 md:col-span-8 lg:col-span-6 space-y-6">
          
          {/* CREATE POST WIDGET */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5">
            <div className="flex gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-extrabold text-lg shrink-0 shadow-sm">
                {CURRENT_USER.name.charAt(0)}
              </div>
              <div className="flex-1">
                <textarea 
                  rows={2}
                  placeholder="Share your technical insights or job updates..."
                  value={postInput}
                  onChange={(e) => setPostInput(e.target.value)}
                  className="w-full bg-[#f8fafc] border border-slate-200 rounded-2xl px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all text-[15px] font-medium placeholder-slate-400 resize-none custom-scrollbar"
                />
              </div>
            </div>
            
            <div className="flex flex-wrap items-center justify-between mt-4 pl-16">
              <div className="flex gap-1 sm:gap-2">
                <button className="flex items-center gap-2 p-2 hover:bg-slate-50 rounded-xl text-slate-500 font-bold text-sm transition-colors tooltip" title="Add Media">
                  <ImageIcon className="w-5 h-5 text-blue-500" /> <span className="hidden sm:inline">Media</span>
                </button>
                <button className="flex items-center gap-2 p-2 hover:bg-slate-50 rounded-xl text-slate-500 font-bold text-sm transition-colors tooltip" title="Create Poll">
                  <BarChart2 className="w-5 h-5 text-amber-500" /> <span className="hidden sm:inline">Poll</span>
                </button>
                <button className="flex items-center gap-2 p-2 hover:bg-slate-50 rounded-xl text-slate-500 font-bold text-sm transition-colors tooltip" title="Add Document">
                  <FileText className="w-5 h-5 text-emerald-500" /> <span className="hidden sm:inline">Document</span>
                </button>
              </div>
              
              <div className="flex items-center gap-3">
                <button className="flex items-center gap-1.5 px-3 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-extrabold transition-colors">
                  <Sparkles className="w-3.5 h-3.5" /> AI Draft
                </button>
                <button className={`px-5 py-2 rounded-full font-bold text-sm transition-all ${postInput.trim().length > 0 ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' : 'bg-slate-100 text-slate-400'}`}>
                  Post
                </button>
              </div>
            </div>
          </div>

          {/* FEED DIVIDER & SORT */}
          <div className="flex items-center gap-4 py-2">
            <div className="flex-1 h-px bg-slate-200"></div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              Sort by: 
              <select 
                value={activeFilter}
                onChange={(e) => setActiveFilter(e.target.value)}
                className="bg-transparent text-slate-900 font-extrabold outline-none cursor-pointer"
              >
                <option>Top</option>
                <option>Recent</option>
              </select>
            </div>
          </div>

          {/* POSTS ITERATION */}
          <div className="space-y-6">
            {FEED_POSTS.map((post) => (
              <div key={post.id} className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
                
                {/* Post Header */}
                <div className="p-5 flex justify-between items-start">
                  <div className="flex gap-3 items-center">
                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${post.author.avatarGradient} flex items-center justify-center text-white font-extrabold text-lg shadow-sm cursor-pointer`}>
                      {post.author.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-extrabold text-slate-900 hover:text-blue-600 cursor-pointer transition-colors leading-tight">{post.author.name}</h3>
                      <p className="text-xs font-medium text-slate-500 mt-0.5 truncate max-w-[250px] sm:max-w-xs">{post.author.headline}</p>
                      <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400 mt-0.5">
                        {post.author.time} • <Globe className="w-3 h-3" />
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button className="text-blue-600 font-extrabold text-sm hover:bg-blue-50 px-3 py-1.5 rounded-full transition-colors flex items-center gap-1">
                      <UserPlus className="w-4 h-4" /> Follow
                    </button>
                    <button className="text-slate-400 hover:bg-slate-50 p-1.5 rounded-full transition-colors">
                      <MoreHorizontal className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Post Body text */}
                <div className="px-5 pb-3 text-[15px] text-slate-800 font-medium leading-relaxed whitespace-pre-wrap">
                  {post.content}
                </div>

                {/* Tags */}
                {post.tags && (
                  <div className="px-5 pb-4 flex gap-2">
                    {post.tags.map(tag => (
                      <span key={tag} className="text-sm font-extrabold text-blue-600 hover:underline cursor-pointer">{tag}</span>
                    ))}
                  </div>
                )}

                {/* Rich Media: Job Card */}
                {post.type === 'job' && post.jobCard && (
                  <div className="mx-5 mb-4 p-4 border border-slate-200 rounded-2xl bg-[#f8fafc] hover:bg-white hover:shadow-md transition-all cursor-pointer group">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-extrabold text-lg text-slate-900 group-hover:text-blue-600 transition-colors">{post.jobCard.title}</h4>
                      <span className="bg-emerald-100 text-emerald-700 text-[10px] font-extrabold px-2 py-1 rounded-md flex items-center gap-1 whitespace-nowrap">
                        <Sparkles className="w-3 h-3" /> {post.jobCard.match}% Match
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-600 mb-3">{post.jobCard.location}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-extrabold text-slate-900 bg-white px-2 py-1 border border-slate-200 rounded-lg shadow-sm">{post.jobCard.salary}</span>
                      <button className="text-sm font-extrabold text-white bg-slate-900 px-4 py-2 rounded-xl hover:bg-slate-800 transition-colors">View Role</button>
                    </div>
                  </div>
                )}

                {/* Rich Media: Poll */}
                {post.type === 'poll' && post.poll && (
                  <div className="mx-5 mb-4 p-5 border border-slate-200 rounded-2xl bg-white shadow-sm">
                    <div className="space-y-3">
                      {post.poll.options.map((opt, idx) => (
                        <div key={idx} className="relative group cursor-pointer">
                          <div className="w-full bg-slate-100 h-10 rounded-xl overflow-hidden relative border border-slate-200/60">
                            <div className="bg-blue-100 h-full transition-all duration-1000" style={{ width: `${opt.percentage}%` }}></div>
                            <div className="absolute inset-0 flex items-center justify-between px-4">
                              <span className="font-bold text-slate-800 text-sm">{opt.text}</span>
                              <span className="font-extrabold text-slate-600 text-sm">{opt.percentage}%</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs font-bold text-slate-400 mt-4">{post.poll.totalVotes.toLocaleString()} votes • Poll closed</p>
                  </div>
                )}

                {/* Engagement Metrics */}
                <div className="px-5 py-3 flex items-center justify-between border-t border-slate-100/60">
                  <div className="flex items-center gap-1.5 cursor-pointer hover:underline">
                    <div className="flex -space-x-1">
                      <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center border border-white"><ThumbsUp className="w-3 h-3 text-white" /></div>
                      <div className="w-5 h-5 rounded-full bg-rose-500 flex items-center justify-center border border-white"><Sparkles className="w-3 h-3 text-white" /></div>
                    </div>
                    <span className="text-xs font-semibold text-slate-500 ml-1">{post.metrics.likes}</span>
                  </div>
                  <div className="flex gap-3 text-xs font-semibold text-slate-500">
                    <span className="hover:text-blue-600 cursor-pointer hover:underline">{post.metrics.comments} comments</span>
                    <span className="hover:text-blue-600 cursor-pointer hover:underline">{post.metrics.reposts} reposts</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="px-2 py-1.5 flex items-center justify-between border-t border-slate-100">
                  <button className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm transition-colors ${post.isLiked ? 'text-blue-600 bg-blue-50' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}>
                    <ThumbsUp className={`w-5 h-5 ${post.isLiked ? 'fill-current' : ''}`} /> <span className="hidden sm:inline">Like</span>
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors">
                    <MessageSquare className="w-5 h-5" /> <span className="hidden sm:inline">Comment</span>
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors">
                    <Repeat2 className="w-5 h-5" /> <span className="hidden sm:inline">Repost</span>
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors">
                    <Send className="w-5 h-5" /> <span className="hidden sm:inline">Send</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

        </div>

        {/* =====================================================================
            RIGHT COLUMN: TRENDING & SUGGESTIONS (Sticky)
            ===================================================================== */}
        <div className="hidden lg:block lg:col-span-3 space-y-6">
          <div className="sticky top-20 space-y-6">
            
            {/* Trending News */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6">
              <h3 className="text-base font-extrabold text-slate-900 mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-500" /> Career News
              </h3>
              <div className="space-y-4">
                {TRENDING_NEWS.map((news) => (
                  <div key={news.id} className="cursor-pointer group">
                    <h4 className="text-sm font-bold text-slate-800 group-hover:text-blue-600 transition-colors leading-tight">
                      {news.topic}
                    </h4>
                    <p className="text-xs font-semibold text-slate-500 mt-1 flex items-center gap-1.5">
                      {news.trend === 'up' && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>}
                      {news.trend === 'down' && <div className="w-1.5 h-1.5 rounded-full bg-rose-500"></div>}
                      {news.trend === 'neutral' && <div className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>}
                      {news.readers} readers
                    </p>
                  </div>
                ))}
              </div>
              <button className="mt-5 text-sm font-bold text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors -ml-3">
                Show more
              </button>
            </div>

            {/* Suggested Connections */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6">
              <h3 className="text-base font-extrabold text-slate-900 mb-4">Add to your network</h3>
              <div className="space-y-5">
                {SUGGESTED_CONNECTIONS.map((person) => (
                  <div key={person.id} className="flex gap-3">
                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${person.gradient} flex items-center justify-center text-white font-extrabold text-lg shrink-0 shadow-sm cursor-pointer`}>
                      {person.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900 hover:text-blue-600 cursor-pointer transition-colors leading-tight">{person.name}</h4>
                      <p className="text-xs font-medium text-slate-500 mt-0.5 leading-snug">{person.role}</p>
                      <button className="mt-2 text-xs font-extrabold text-slate-700 border border-slate-300 hover:bg-slate-50 hover:border-slate-400 px-4 py-1.5 rounded-full transition-all flex items-center gap-1">
                        <UserPlus className="w-3.5 h-3.5" /> Connect
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Links */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 text-xs font-semibold text-slate-400">
              <a href="#" className="hover:text-blue-600 hover:underline">About</a>
              <a href="#" className="hover:text-blue-600 hover:underline">Accessibility</a>
              <a href="#" className="hover:text-blue-600 hover:underline">Help Center</a>
              <a href="#" className="hover:text-blue-600 hover:underline">Privacy & Terms</a>
              <div className="w-full text-center mt-2 flex items-center justify-center gap-1">
                GlobalKonnect © 2026
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}