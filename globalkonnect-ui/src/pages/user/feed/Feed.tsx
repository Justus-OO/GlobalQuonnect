import React, { useState, useEffect } from 'react';
import { 
  Image as ImageIcon, Video, Calendar, FileText, Sparkles, 
  MoreHorizontal, ThumbsUp, MessageSquare, Repeat2, Send, 
  Globe, TrendingUp, UserPlus, Hash, BarChart2, CheckCircle2, Loader2
} from 'lucide-react';
import { feedService,  type Post, type SidebarData } from '../../../api/feed.service';
import { authService, type User } from '../../../api/auth.service';
import { notify } from '../../../utils/ui';

export default function ProfessionalFeed() {
  // --- Data State ---
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [sidebar, setSidebar] = useState<SidebarData | null>(null);
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});
  
  // --- UI State ---
  const [isLoading, setIsLoading] = useState(true);
  const [postInput, setPostInput] = useState('');
  const [activeFilter, setActiveFilter] = useState('Recent'); // Changed default to 'Recent'
  const [isDrafting, setIsDrafting] = useState(false);
  
  // --- Infinite Scroll State ---
  const [visibleCount, setVisibleCount] = useState(10); // Start by showing 10 posts

  // --- Initial Data Fetch ---
  useEffect(() => {
    const fetchAllData = async () => {
      setIsLoading(true);
      try {
        const [userRes, feedRes, sidebarRes] = await Promise.all([
          authService.getMe().catch(() => null),
          feedService.getFeed(activeFilter),
          feedService.getSidebar()
        ]);
        
        if (userRes) setCurrentUser(userRes.user);
        setPosts(feedRes || []);
        setVisibleCount(10); // Reset visible count on filter change
        
        const gradients = ['from-pink-500 to-rose-500', 'from-orange-400 to-amber-500', 'from-emerald-400 to-teal-500'];
        if (sidebarRes) {
          sidebarRes.suggestions = sidebarRes.suggestions.map((s, i) => ({
            ...s,
            gradient: s.gradient || gradients[i % gradients.length]
          }));
          setSidebar(sidebarRes);
        }
      } catch (error) {
        console.error("Failed to load feed data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAllData();
  }, [activeFilter]);

  // --- Background Polling for Live Feed Updates ---
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const freshPosts = await feedService.getFeed(activeFilter);
        
        if (freshPosts && freshPosts.length > 0) {
          setPosts(currentPosts => {
            // Intelligent Merge:
            // 1. Update metrics (likes/comments) for posts we already have.
            // 2. Add brand new posts to the top of the feed.
            // 3. Keep older posts at the bottom so infinite scroll isn't ruined.
            
            const currentMap = new Map(currentPosts.map(p => [p.id, p]));
            
            const updatedFresh = freshPosts.map(fp => {
              const existing = currentMap.get(fp.id);
              // Preserve local "liked" state so it doesn't flicker while polling
              if (existing) return { ...fp, isLiked: existing.isLiked }; 
              return fp;
            });

            const freshIds = new Set(updatedFresh.map(p => p.id));
            const olderPosts = currentPosts.filter(p => !freshIds.has(p.id));

            return [...updatedFresh, ...olderPosts];
          });
        }
      } catch (err) {
        console.error("Failed to background refresh feed", err);
      }
    }, 10000); 

    return () => clearInterval(interval);
  }, [activeFilter]);

  // --- Infinite Scroll Logic ---
  useEffect(() => {
    const handleScroll = () => {
      // If the user scrolls near the bottom of the page, increase the visible post count
      if (
        window.innerHeight + document.documentElement.scrollTop >= 
        document.documentElement.offsetHeight - 500
      ) {
        setVisibleCount(prevCount => prevCount + 5); // Load 5 more posts
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // --- Actions ---
  const handleCreatePost = async () => {
    if (!postInput.trim()) return;
    try {
      await feedService.createPost({
        content: postInput,
        postType: 'text',
        tags: [] 
      });
      setPostInput('');
      const feedRes = await feedService.getFeed(activeFilter);
      setPosts(feedRes);
    } catch (error) {
      console.error("Failed to create post:", error);
    }
  };
const handleVotePoll = async (postId: string, optionIdx: number) => {
    // 1. Save a snapshot of the current posts for a rollback if the API call fails
    const previousPosts = [...posts];

    // 2. OPTIMISTIC UPDATE: Update the state locally for instant visual feedback
    setPosts(currentPosts => currentPosts.map(post => {
      if (post.id === postId && post.poll && !post.poll.userVoted) {
        const currentOptions = [...post.poll.options];
        const oldTotalVotes = post.poll.totalVotes || 0;
        const newTotalVotes = oldTotalVotes + 1;

        // Recalculate percentages optimistically for the bars to animate instantly
        const updatedOptions = currentOptions.map((opt, idx) => {
          // Approximate the previous absolute votes for this option
          const approxOldVotes = Math.round((opt.percentage / 100) * oldTotalVotes);
          const currentVotes = idx === optionIdx ? approxOldVotes + 1 : approxOldVotes;
          
          return {
            ...opt,
            percentage: newTotalVotes > 0 ? Math.round((currentVotes / newTotalVotes) * 100) : 0
          };
        });

        return {
          ...post,
          poll: {
            ...post.poll,
            options: updatedOptions,
            totalVotes: newTotalVotes,
            userVoted: true,
            selectedOptionIdx: optionIdx, // Mark checkmark on frontend
          }
        };
      }
      return post;
    }));

    // 3. PERSISTENCE LAYER: Fire payload silently to the Go backend
    try {
      await feedService.votePoll(postId, optionIdx);
    } catch (error) {
      console.error("Failed to submit poll vote to database:", error);
      // Roll back to the previous state if the database rejects the request (e.g., duplicate vote)
      setPosts(previousPosts);
      notify({
        type: 'error',
        title: 'Vote failed',
        message: 'Your vote was not saved. You may have already voted.',
      });
    }
  };



  const handleToggleLike = async (postId: string) => {
    setPosts(currentPosts => currentPosts.map(post => {
      if (post.id === postId) {
        const isCurrentlyLiked = post.isLiked;
        return {
          ...post,
          isLiked: !isCurrentlyLiked,
          metrics: {
            ...post.metrics,
            likes: isCurrentlyLiked ? post.metrics.likes - 1 : post.metrics.likes + 1
          }
        };
      }
      return post;
    }));

    try {
      await feedService.toggleLike(postId);
    } catch (error) {
      console.error("Failed to toggle like:", error);
    }
  };

  const handleToggleFollow = async (userId: string) => {
    setLoadingStates(prev => ({ ...prev, [userId]: true }));
    
    try {
      await feedService.toggleFollow(userId);
      
      setSidebar(prev => {
          if (!prev) return null;
          return {
              ...prev,
              suggestions: prev.suggestions.filter(s => s.id !== userId)
          };
      });
  
      setTimeout(async () => {
          const updatedSidebar = await feedService.getSidebar();
          const gradients = ['from-pink-500 to-rose-500', 'from-orange-400 to-amber-500', 'from-emerald-400 to-teal-500'];
          updatedSidebar.suggestions = updatedSidebar.suggestions.map((s, i) => ({
            ...s,
            gradient: s.gradient || gradients[i % gradients.length]
          }));
          setSidebar(updatedSidebar);
          setLoadingStates(prev => ({ ...prev, [userId]: false }));
      }, 100);
  
    } catch (err) {
      console.error("Connection failed", err);
      setLoadingStates(prev => ({ ...prev, [userId]: false }));
    }
  };

  const handleAiDraft = async () => {
    if (!postInput.trim()) {
      notify({
        type: 'warning',
        title: 'Enter a prompt',
        message: 'Please enter a short topic in the text box before drafting.',
      });
      return;
    }
    
    setIsDrafting(true);
    try {
      const response = await feedService.draftAiPost(postInput);
      setPostInput(response.draft);
    } catch (error) {
      console.error("Failed to draft post:", error);
      notify({
        type: 'error',
        title: 'Draft failed',
        message: 'AI drafting failed. Please try again.',
      });
    } finally {
      setIsDrafting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--body-bg)] font-sans pb-12">
      <div className="w-full px-4 sm:px-6 lg:px-8 pt-8 grid grid-cols-1 md:grid-cols-12 gap-6 animate-in fade-in duration-500">
        
        {/* LEFT COLUMN: SHORTCUTS */}
        <div className="hidden md:block md:col-span-4 lg:col-span-3 space-y-6">
          <div className="sticky top-20 space-y-6">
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

        {/* MIDDLE COLUMN: MAIN FEED */}
        <div className="col-span-1 md:col-span-8 lg:col-span-6 space-y-6">
          
          {/* CREATE POST WIDGET */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5">
            <div className="flex gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-extrabold text-lg shrink-0 shadow-sm">
                {currentUser?.full_name?.charAt(0) || 'U'}
              </div>
              <div className="flex-1">
                <textarea 
                  rows={3}
                  placeholder="Share your technical insights or job updates..."
                  value={postInput}
                  onChange={(e) => setPostInput(e.target.value)}
                  className="w-full bg-[var(--body-bg)] border border-slate-200 rounded-2xl px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all text-[15px] font-medium placeholder-slate-400 resize-none custom-scrollbar"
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
                <button 
                  onClick={handleAiDraft}
                  disabled={isDrafting}
                  className="flex items-center gap-1.5 px-3 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-extrabold transition-colors disabled:opacity-50"
                >
                  {isDrafting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />} 
                  {isDrafting ? 'Drafting...' : 'AI Draft'}
                </button>
                <button 
                  onClick={handleCreatePost}
                  disabled={!postInput.trim()}
                  className={`px-5 py-2 rounded-full font-bold text-sm transition-all ${postInput.trim().length > 0 ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20 active:scale-95' : 'bg-slate-100 text-slate-400'}`}
                >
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
                <option value="Recent">Recent</option>
                <option value="Top">Top</option>
              </select>
            </div>
          </div>

          {/* LOADING SKELETON */}
          {isLoading && (
            <div className="flex flex-col items-center justify-center p-12 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-4" />
              <p className="font-medium text-sm">Loading feed...</p>
            </div>
          )}

          {/* POSTS ITERATION (Sliced for Infinite Scroll) */}
          {!isLoading && posts.slice(0, visibleCount).map((post) => (
            <div key={post.id} className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4">
              
              <div className="p-5 flex justify-between items-start">
                <div className="flex gap-3 items-center">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${post.author.avatarGradient || 'from-slate-400 to-slate-500'} flex items-center justify-center text-white font-extrabold text-lg shadow-sm cursor-pointer`}>
                    {post.author.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 hover:text-blue-600 cursor-pointer transition-colors leading-tight flex items-center gap-1.5">
                      {post.author.name}
                      {post.author.isAi && <Sparkles className="w-3.5 h-3.5 text-purple-500" title="AI Agent" />}
                    </h3>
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

              <div className="px-5 pb-3 text-[15px] text-slate-800 font-medium leading-relaxed whitespace-pre-wrap">
                {post.content}
              </div>

              {post.tags && post.tags.length > 0 && (
                <div className="px-5 pb-4 flex gap-2 flex-wrap">
                  {post.tags.map(tag => (
                    <span key={tag} className="text-sm font-extrabold text-blue-600 hover:underline cursor-pointer">{tag}</span>
                  ))}
                </div>
              )}

              {/* Rich Media: Job Card */}
              {post.type === 'job' && post.jobCard && (
                <div className="mx-5 mb-4 p-4 border border-slate-200 rounded-2xl bg-[var(--body-bg)] hover:bg-white hover:shadow-md transition-all cursor-pointer group">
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
                    {post.poll.options.map((opt, idx) => {
                      const hasVoted = post.poll?.userVoted;
                      const isSelected = post.poll?.selectedOptionIdx === idx;

                      return (
                        <div 
                          key={idx} 
                          onClick={() => !hasVoted && handleVotePoll(post.id, idx)}
                          className={`relative group ${hasVoted ? 'cursor-default' : 'cursor-pointer'}`}
                        >
                          <div className={`w-full h-10 rounded-xl overflow-hidden relative border transition-all duration-300 ${
                            isSelected 
                              ? 'border-blue-500 ring-1 ring-blue-500' 
                              : hasVoted 
                                ? 'border-slate-200' 
                                : 'border-slate-300 bg-white hover:border-blue-400 hover:bg-blue-50'
                          }`}>
                            
                            {/* The Progress Bar - ONLY shows if they have voted */}
                            {hasVoted && (
                              <div 
                                className={`absolute left-0 top-0 h-full transition-all duration-1000 ease-out ${
                                  isSelected ? 'bg-blue-100' : 'bg-slate-100'
                                }`} 
                                style={{ width: `${opt.percentage}%` }}
                              />
                            )}
                            
                            {/* Text and Percentage */}
                            <div className="absolute inset-0 flex items-center justify-between px-4 z-10">
                              <span className={`font-bold text-sm ${isSelected ? 'text-blue-800' : 'text-slate-700'}`}>
                                {opt.text}
                              </span>
                              {hasVoted && (
                                <span className={`font-extrabold text-sm ${isSelected ? 'text-blue-800' : 'text-slate-500'}`}>
                                  {opt.percentage}%
                                </span>
                              )}
                            </div>
                            
                            {/* Selected Checkmark Icon */}
                            {isSelected && (
                              <div className="absolute right-12 top-1/2 -translate-y-1/2 z-10">
                                <CheckCircle2 className="w-4 h-4 text-blue-600" />
                              </div>
                            )}

                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-xs font-bold text-slate-400 mt-4 flex items-center gap-1.5">
                    {post.poll?.totalVotes?.toLocaleString() || 0} votes 
                    {post.poll?.userVoted && (
                      <>
                        <span>•</span>
                        <span className="text-blue-600">You voted</span>
                      </>
                    )}
                  </p>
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
                <button 
                  onClick={() => handleToggleLike(post.id)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm transition-colors ${post.isLiked ? 'text-blue-600 bg-blue-50' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
                >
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

          {/* End of Feed Indicator / Loader */}
          {!isLoading && visibleCount < posts.length && (
            <div className="flex justify-center py-6">
              <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
            </div>
          )}
          {!isLoading && visibleCount >= posts.length && posts.length > 0 && (
            <div className="text-center py-8 text-sm font-bold text-slate-400">
              You've caught up! Waiting for new posts...
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: TRENDING & SUGGESTIONS */}
        <div className="hidden lg:block lg:col-span-3 space-y-6">
          <div className="sticky top-20 space-y-6">
            
            {/* Trending News */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6">
              <h3 className="text-base font-extrabold text-slate-900 mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-500" /> Career News
              </h3>
              <div className="space-y-4">
                {sidebar?.trending?.map((news, idx) => (
                  <div key={idx} className="cursor-pointer group">
                    <h4 className="text-sm font-bold text-slate-800 group-hover:text-blue-600 transition-colors leading-tight">
                      {news.topic}
                    </h4>
                    <p className="text-xs font-semibold text-slate-500 mt-1 flex items-center gap-1.5">
                      {news.trend === 'up' && <span className="block w-1.5 h-1.5 rounded-full bg-emerald-500"></span>}
                      {news.trend === 'down' && <span className="block w-1.5 h-1.5 rounded-full bg-rose-500"></span>}
                      {news.trend === 'neutral' && <span className="block w-1.5 h-1.5 rounded-full bg-slate-400"></span>}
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
                {sidebar?.suggestions?.length > 0 ? (
                  sidebar.suggestions.map((person) => (
                    <div key={person.id} className="flex gap-3">
                      <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${person.gradient} flex items-center justify-center text-white font-extrabold text-lg shrink-0 shadow-sm cursor-pointer`}>
                        {person.name.charAt(0)}
                      </div>
                      <div>
                        <h4 className="text-sm font-extrabold text-slate-900 hover:text-blue-600 cursor-pointer transition-colors leading-tight">
                          {person.name}
                        </h4>
                        <p className="text-xs font-medium text-slate-500 mt-0.5 leading-snug">
                          {person.role}
                        </p>
                        <button 
                          onClick={() => handleToggleFollow(person.id)}
                          disabled={loadingStates[person.id]}
                          className={`mt-2 text-xs font-extrabold border px-4 py-1.5 rounded-full transition-all flex items-center gap-1 ${
                            loadingStates[person.id] 
                              ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed' 
                              : 'text-slate-700 border-slate-300 hover:bg-slate-50 hover:border-slate-400'
                          }`}
                        >
                          {loadingStates[person.id] ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <>
                              <UserPlus className="w-3.5 h-3.5" /> Connect
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-400 font-medium italic">No new suggestions available.</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 text-xs font-semibold text-slate-400">
              <a href="#" className="hover:text-blue-600 hover:underline">About</a>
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