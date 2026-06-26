import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Image as ImageIcon, FileText, Sparkles, 
  MoreHorizontal, ThumbsUp, MessageSquare, Repeat2, Send, 
  Globe, TrendingUp, UserPlus, Hash, BarChart2, CheckCircle2, Loader2, X, Plus, Search, Check,
  ChevronRight, Briefcase
} from 'lucide-react';
import { feedService, type Post, type SidebarData } from '../../../api/feed.service';
import { authService, type User } from '../../../api/auth.service';
import { notify, useTheme } from '../../../utils/ui';

// Extended Post interface
interface FeedPost extends Post {
  mediaUrl?: string | null;
  imageUrl?: string | null;
  image?: string | null;
  mediaPayload?: Record<string, unknown> | null;
  repostedBy?: string;
  commentsList?: Array<{ id: string; author: string; text: string; time: string; avatarGradient: string }>;
  isOptimistic?: boolean;
}

const isLikelySignedImageUrl = (candidateUrl: string): boolean => {
  if (!candidateUrl) return false;
  if (candidateUrl.startsWith('data:') || candidateUrl.startsWith('/')) return true;

  try {
    const parsedUrl = new URL(candidateUrl);
    const query = parsedUrl.searchParams.toString();
    return /(^|[?&])(X-Amz-|Signature|Expires|AWSAccessKeyId|token=)/i.test(query) || parsedUrl.origin === window.location.origin;
  } catch {
    return false;
  }
};

const isLikelyStorageImageUrl = (candidateUrl: string): boolean => {
  if (!candidateUrl) return false;

  try {
    const host = new URL(candidateUrl).hostname.toLowerCase();
    return host.includes('s3') || host.includes('backblazeb2') || host.includes('storage.googleapis.com') || host.includes('amazonaws.com') || host.includes('cloudfront.net');
  } catch {
    return false;
  }
};

const isSafeDirectImageUrl = (candidateUrl: string): boolean => {
  if (!candidateUrl) return false;
  if (candidateUrl.startsWith('data:') || candidateUrl.startsWith('/')) return true;
  return !isLikelyStorageImageUrl(candidateUrl) || isLikelySignedImageUrl(candidateUrl);
};

const getPostImageUrl = (post: FeedPost): string | null => {
  const nestedMedia = (post as FeedPost & { media?: Record<string, unknown> }).media;
  const candidateValues = [
    post.mediaUrl,
    post.imageUrl,
    post.image,
    post.mediaPayload?.mediaUrl,
    post.mediaPayload?.imageUrl,
    post.mediaPayload?.image,
    post.mediaPayload?.url,
    post.mediaPayload?.fileUrl,
    post.mediaPayload?.src,
    post.mediaPayload?.signedUrl,
    post.mediaPayload?.signed_url,
    post.mediaPayload?.presignedUrl,
    post.mediaPayload?.presigned_url,
    post.mediaPayload?.secureUrl,
    post.mediaPayload?.secure_url,
    post.mediaPayload?.fileKey,
    post.mediaPayload?.key,
    post.mediaPayload?.storageKey,
    post.mediaPayload?.path,
    nestedMedia?.mediaUrl,
    nestedMedia?.imageUrl,
    nestedMedia?.image,
    nestedMedia?.url,
    nestedMedia?.fileUrl,
    nestedMedia?.src,
    nestedMedia?.signedUrl,
    nestedMedia?.signed_url,
    nestedMedia?.presignedUrl,
    nestedMedia?.presigned_url,
    nestedMedia?.secureUrl,
    nestedMedia?.secure_url,
    nestedMedia?.fileKey,
    nestedMedia?.key,
    nestedMedia?.storageKey,
    nestedMedia?.path,
  ];

  return candidateValues.find((value): value is string => typeof value === 'string' && value.trim().length > 0) ?? null;
};

export default function ProfessionalFeed() {
  const navigate = useNavigate();
  
  // --- Data State ---
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [sidebar, setSidebar] = useState<SidebarData | null>(null);
  const [followedTags, setFollowedTags] = useState<string[]>([]);
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});
  const [resolvedImageUrls, setResolvedImageUrls] = useState<Record<string, string>>({});
  const [imageLoadErrors, setImageLoadErrors] = useState<Record<string, boolean>>({});
  
  // --- UI State ---
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('Recent');
  const [visibleCount, setVisibleCount] = useState(10);
  const [showAllTrending, setShowAllTrending] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');
  
  // --- Modal & Compose State ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [postInput, setPostInput] = useState('');
  const [isDrafting, setIsDrafting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [showPollBuilder, setShowPollBuilder] = useState(false);
  const [pollOptions, setPollOptions] = useState(['', '']);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // --- Comment & Share State ---
  const [activeCommentPost, setActiveCommentPost] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState('');
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [postToShare, setPostToShare] = useState<FeedPost | null>(null);
  const [shareSearch, setShareSearch] = useState('');
  const [selectedShareUsers, setSelectedShareUsers] = useState<string[]>([]);
  const [shareMessage, setShareMessage] = useState('');

  // --- Initial Data Fetch ---
  useEffect(() => {
    const fetchAllData = async () => {
      setIsLoading(true);
      try {
        const [userRes, feedRes, sidebarRes, tagsRes] = await Promise.all([
          authService.getMe().catch(() => null),
          feedService.getFeed(activeFilter),
          feedService.getSidebar(),
          feedService.getFollowedTags()
        ]);
        
        if (userRes) setCurrentUser(userRes.user);
        setPosts(feedRes || []);
        setFollowedTags(tagsRes || []);
        setVisibleCount(10);
        
        const gradients = ['theme-primary-gradient', 'from-amber-400 to-orange-500', 'from-emerald-400 to-teal-500'];
        if (sidebarRes) {
          sidebarRes.suggestions = sidebarRes.suggestions?.map((s, i) => ({
            ...s,
            gradient: s.gradient || gradients[i % gradients.length]
          })) || [];
          
          if (sidebarRes.trending && sidebarRes.trending.length < 5) {
            sidebarRes.trending.push(
              { topic: 'Remote Work Trends 2026', readers: '5k', trend: 'up' },
              { topic: 'Data Science Salaries', readers: '3.2k', trend: 'neutral' },
              { topic: 'Tech Layoffs Update', readers: '8k', trend: 'down' }
            );
          }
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

  // --- Infinite Scroll Logic ---
  useEffect(() => {
    const handleScroll = () => {
      if (window.innerHeight + document.documentElement.scrollTop >= document.documentElement.offsetHeight - 500) {
        setVisibleCount(prev => prev + 5);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // --- Modal & File Handlers ---
  const handleOpenModal = (type: 'text' | 'media' | 'poll' = 'text') => {
    setIsModalOpen(true);
    if (type === 'poll') setShowPollBuilder(true);
    if (type === 'media' && fileInputRef.current) fileInputRef.current.click();
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setPostInput('');
    setSelectedFile(null);
    setMediaPreview(null);
    setShowPollBuilder(false);
    setPollOptions(['', '']);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setMediaPreview(URL.createObjectURL(file));
      setShowPollBuilder(false); 
      setIsModalOpen(true);
    }
  };

  const removeMedia = () => {
    setSelectedFile(null);
    setMediaPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePollOptionChange = (index: number, value: string) => {
    const newOptions = [...pollOptions];
    newOptions[index] = value;
    setPollOptions(newOptions);
  };

  const addPollOption = () => {
    if (pollOptions.length < 4) setPollOptions([...pollOptions, '']);
  };

  // --- Core Feed Actions ---
  const handleCreatePost = async () => {
    const finalContent = postInput.trim();
    const finalFile = selectedFile;
    const finalType = showPollBuilder ? 'poll' : 'text';
    const finalPollOptions = pollOptions.filter(o => o.trim());

    if (!finalContent && !finalFile && finalPollOptions.length === 0) return;

    setIsModalOpen(false); 
    
    // Structure the payload explicitly for polls so backend receives options
    const mediaPayload = showPollBuilder ? {
      options: finalPollOptions.map(o => ({ text: o, percentage: 0 })),
      totalVotes: 0
    } : undefined;

    const optimisticPostId = `temp-${Date.now()}`;
    const optimisticPost: FeedPost = {
      id: optimisticPostId,
      author: {
        id: currentUser?.id || 'local-user',
        name: currentUser?.full_name || 'You',
        headline: currentUser?.role || 'Tech Professional',
        time: 'Just now',
        avatarGradient: 'theme-primary-gradient',
      },
      content: finalContent,
      type: finalType,
      tags: [],
      mediaUrl: mediaPreview,
      metrics: { likes: 0, comments: 0, reposts: 0 },
      isLiked: false,
      commentsList: [],
      isOptimistic: true,
      poll: showPollBuilder ? { 
        options: finalPollOptions.map(o => ({ text: o, percentage: 0 })), 
        totalVotes: 0, 
        userVoted: false 
      } : undefined
    };

    setPosts(prev => [optimisticPost, ...prev]);

    setPostInput('');
    setSelectedFile(null);
    setMediaPreview(null);
    setShowPollBuilder(false);
    setPollOptions(['', '']);

    try {
      // Pass the mediaPayload down so `feed.service.ts` can send it
      await feedService.createPost({ 
        content: finalContent, 
        postType: finalType, 
        tags: [],
        file: finalFile,
        mediaPayload: mediaPayload 
      });
      
      const feedRes = await feedService.getFeed(activeFilter);
      if (feedRes) {
         setPosts(feedRes.map(p => p.content === finalContent ? { ...p, mediaUrl: p.mediaUrl || optimisticPost.mediaUrl, commentsList: [] } : p));
      }
      notify({ type: 'success', title: 'Post Published', message: 'Your post is now live.' });
    } catch (error) {
      setPosts(prev => prev.filter(p => p.id !== optimisticPostId)); 
      notify({ type: 'error', title: 'Upload Failed', message: 'Please try again.' });
    }
  };

  const handleVotePoll = async (postId: string, optionIdx: number) => {
    const previousPosts = [...posts];
    setPosts(currentPosts => currentPosts.map(post => {
      if (post.id === postId && post.poll && !post.poll.userVoted) {
        const currentOptions = [...(post.poll.options || [])];
        const oldTotalVotes = post.poll.totalVotes || 0;
        const newTotalVotes = oldTotalVotes + 1;

        const updatedOptions = currentOptions.map((opt, idx) => {
          const approxOldVotes = Math.round(((opt.percentage || 0) / 100) * oldTotalVotes);
          const currentVotes = idx === optionIdx ? approxOldVotes + 1 : approxOldVotes;
          return { ...opt, percentage: newTotalVotes > 0 ? Math.round((currentVotes / newTotalVotes) * 100) : 0 };
        });

        return { ...post, poll: { ...post.poll, options: updatedOptions, totalVotes: newTotalVotes, userVoted: true, selectedOptionIdx: optionIdx } };
      }
      return post;
    }));

    try { await feedService.votePoll(postId, optionIdx); } 
    catch { setPosts(previousPosts); }
  };

  const handleToggleLike = async (postId: string) => {
    setPosts(currentPosts => currentPosts.map(post => {
      if (post.id === postId) {
        const isCurrentlyLiked = !!post.isLiked;
        return {
          ...post, isLiked: !isCurrentlyLiked,
          metrics: { ...post.metrics, likes: isCurrentlyLiked ? (post.metrics?.likes || 1) - 1 : (post.metrics?.likes || 0) + 1 }
        };
      }
      return post;
    }));
    try { await feedService.toggleLike(postId); } catch {}
  };

  const handleRepost = async (originalPost: FeedPost) => {
    setPosts(current => current.map(p => p.id === originalPost.id ? { ...p, metrics: { ...p.metrics, reposts: (p.metrics?.reposts || 0) + 1 } } : p));
    const repost: FeedPost = {
      ...originalPost,
      id: `repost-${Date.now()}`,
      repostedBy: currentUser?.full_name || 'You',
      metrics: { likes: 0, comments: 0, reposts: 0 },
      isLiked: false,
      commentsList: [],
    };
    setPosts(current => [repost, ...current]);
    notify({ type: 'success', title: 'Reposted', message: 'Added to your feed.' });

    try {
      await feedService.repost(originalPost.id);
    } catch (e) {
      console.error("Failed to repost", e);
    }
  };

  const submitComment = async (postId: string) => {
    if (!commentInput.trim()) return;
    const text = commentInput.trim();
    setCommentInput('');

    const newComment = {
      id: Date.now().toString(),
      author: currentUser?.full_name || 'You',
      text: text,
      time: 'Just now',
      avatarGradient: 'theme-primary-gradient'
    };

    setPosts(prev => prev.map(p => p.id === postId ? { 
      ...p, 
      metrics: { ...p.metrics, comments: (p.metrics?.comments || 0) + 1 },
      commentsList: [...(p.commentsList || []), newComment]
    } : p));

    try {
      await feedService.addComment(postId, text);
    } catch (e) {
      console.error("Failed to post comment", e);
    }
  };

  const handleToggleFollowTag = async (tag: string) => {
    setFollowedTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
    try {
      await feedService.toggleFollowTag(tag);
    } catch (e) {
      setFollowedTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
    }
  };

  const handleAddTagSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagInput.trim()) return;
    const cleanTag = newTagInput.trim().replace(/^#+/, ''); // Remove all starting hashes
    
    if (!followedTags.includes(cleanTag)) {
      setFollowedTags(prev => [...prev, cleanTag]);
      try {
        await feedService.toggleFollowTag(cleanTag);
      } catch (e) {
        setFollowedTags(prev => prev.filter(t => t !== cleanTag));
      }
    }
    setNewTagInput('');
  };

  const openShareModal = (post: FeedPost) => {
    setPostToShare(post);
    setShareSearch('');
    setSelectedShareUsers([]);
    setShareMessage('');
    setShareModalOpen(true);
  };

  const handleSendShare = () => {
    if (selectedShareUsers.length === 0) return;
    notify({ type: 'success', title: 'Sent Successfully', message: `Post shared with ${selectedShareUsers.length} connection(s).` });
    setShareModalOpen(false);
    setPostToShare(null);
  };

  const handleToggleFollow = async (userId: string) => {
    setLoadingStates(prev => ({ ...prev, [userId]: true }));
    try {
      await feedService.toggleFollow(userId);
      setSidebar(prev => prev ? { ...prev, suggestions: prev.suggestions.filter(s => s.id !== userId) } : null);
      notify({ type: 'success', title: 'Following', message: "You're now following this profile." });
    } catch {
      notify({ type: 'error', title: 'Connection Failed', message: "Unable to follow right now." });
    } finally {
      setLoadingStates(prev => ({ ...prev, [userId]: false }));
    }
  };

  const handleAiDraft = async () => {
    if (!postInput.trim()) {
      notify({ type: 'warning', title: 'Context Needed', message: 'Type a few words first to guide the AI.' });
      return;
    }
    setIsDrafting(true);
    try {
      const response = await feedService.draftAiPost(postInput);
      setPostInput(response.draft);
    } catch {
      notify({ type: 'error', title: 'Draft failed', message: 'AI drafting failed.' });
    } finally {
      setIsDrafting(false);
    }
  };

  const colors = useTheme();

  useEffect(() => {
    const pendingLoads = posts.filter((post) => {
      const candidateUrl = getPostImageUrl(post);
      const hasAttemptedLoad = Object.prototype.hasOwnProperty.call(resolvedImageUrls, post.id) || Boolean(imageLoadErrors[post.id]);
      return Boolean(candidateUrl) && !hasAttemptedLoad;
    });

    pendingLoads.forEach((post) => {
      const candidateUrl = getPostImageUrl(post);
      if (!candidateUrl) return;

      const resolveImage = async () => {
        if (isSafeDirectImageUrl(candidateUrl)) {
          setResolvedImageUrls((current) => ({ ...current, [post.id]: candidateUrl }));
          return;
        }

        try {
          const signedUrl = await feedService.resolveMediaUrl(candidateUrl);
          if (signedUrl) {
            setResolvedImageUrls((current) => ({ ...current, [post.id]: signedUrl }));
            return;
          }
        } catch {
          // Ignore resolution errors and fall back to an empty image state.
        }

        setResolvedImageUrls((current) => ({ ...current, [post.id]: '' }));
        setImageLoadErrors((current) => ({ ...current, [post.id]: true }));
      };

      void resolveImage();
    });
  }, [posts, resolvedImageUrls, imageLoadErrors]);

  return (
    <div className="w-full h-full font-sans pb-12 overflow-x-hidden" style={{ backgroundColor: colors.background }}>
      
      {/* Hidden Global File Input */}
      <input id="feed-file-input" name="feed-file-input" type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*,.pdf,.doc,.docx" />

      {/* --- SHARE / SEND MODAL --- */}
      {shareModalOpen && postToShare && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200">
          <div className="theme-surface w-full max-w-md rounded-3xl shadow-2xl flex flex-col max-h-[85vh] border theme-border animate-in zoom-in-95">
            <div className="flex justify-between items-center p-5 border-b theme-border">
              <h3 className="font-extrabold theme-text text-lg">Send Post</h3>
              <button onClick={() => setShareModalOpen(false)} className="text-(--color-muted) hover:text-(--color-text) hover:bg-(--color-surface-alt) p-2 rounded-full transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 flex-1 overflow-y-auto custom-scrollbar">
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-(--color-muted)" />
                <input 
                  id="share-search"
                  name="share-search"
                  type="text" 
                  placeholder="Search connections..." 
                  value={shareSearch}
                  onChange={e => setShareSearch(e.target.value)}
                  className="w-full bg-(--color-surface-alt) border border-transparent focus:border-(--color-primary) rounded-xl py-3 pl-10 pr-4 text-sm font-medium outline-none text-(--color-text) transition-colors"
                />
              </div>
              <textarea 
                id="share-message"
                name="share-message"
                rows={2}
                placeholder="Add an optional message..."
                value={shareMessage}
                onChange={e => setShareMessage(e.target.value)}
                className="w-full bg-transparent border theme-border rounded-xl px-4 py-3 outline-none focus:border-(--color-primary) text-sm font-medium placeholder-(--color-muted) resize-none mb-4"
              />
              <div className="space-y-2">
                <p className="text-xs font-bold text-(--color-muted) uppercase tracking-wider mb-3">Suggested</p>
                {sidebar?.suggestions?.filter(s => s.name.toLowerCase().includes(shareSearch.toLowerCase())).map(person => {
                  const isSelected = selectedShareUsers.includes(person.id);
                  return (
                    <div 
                      key={person.id} 
                      onClick={() => setSelectedShareUsers(prev => isSelected ? prev.filter(id => id !== person.id) : [...prev, person.id])}
                      className="flex items-center justify-between p-2 hover:bg-(--color-surface-alt) rounded-xl cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${person.gradient} flex items-center justify-center text-white font-extrabold text-sm`}>
                          {person.name.charAt(0)}
                        </div>
                        <div>
                          <h4 className="text-sm font-extrabold theme-text leading-tight">{person.name}</h4>
                          <p className="text-[11px] font-medium text-(--color-muted)">{person.role}</p>
                        </div>
                      </div>
                      <div className={`w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${isSelected ? 'bg-(--color-primary) border-(--color-primary)' : 'border-(--color-border)'}`}>
                        {isSelected && <Check className="w-4 h-4 text-white" />}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="p-4 border-t theme-border flex justify-end bg-(--color-surface-alt)/30 rounded-b-3xl">
              <button 
                onClick={handleSendShare}
                disabled={selectedShareUsers.length === 0}
                className={`px-6 py-2.5 rounded-full font-bold text-sm transition-all ${selectedShareUsers.length > 0 ? 'theme-btn-primary shadow-lg shadow-(--color-primary)/20 active:scale-95' : 'bg-(--color-surface-alt) text-(--color-muted) cursor-not-allowed border theme-border'}`}
              >
                Send {selectedShareUsers.length > 0 ? `(${selectedShareUsers.length})` : ''}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- POST CREATION MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200">
          <div className="theme-surface w-full max-w-2xl rounded-3xl shadow-2xl flex flex-col max-h-[90vh] border theme-border animate-in zoom-in-95 relative overflow-hidden">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center p-5 border-b theme-border bg-gradient-to-r from-transparent via-(--color-primary-bg) to-transparent opacity-95">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full theme-primary-gradient flex items-center justify-center text-white font-extrabold shadow-md ring-2 ring-(--color-surface)">
                  {currentUser?.full_name?.charAt(0) || 'U'}
                </div>
                <div>
                  <h3 className="font-extrabold theme-text text-sm">{currentUser?.full_name || 'You'}</h3>
                  <span className="text-[10px] font-bold text-(--color-primary) bg-(--color-primary-bg) px-2 py-0.5 rounded-full flex items-center gap-1 mt-0.5">
                    <Globe className="w-3 h-3" /> Posting to Anyone
                  </span>
                </div>
              </div>
              <button onClick={handleCloseModal} className="text-(--color-muted) hover:text-(--color-text) hover:bg-(--color-surface-alt) p-2 rounded-full transition-colors bg-(--color-surface) shadow-sm border theme-border">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
              <textarea 
                id="post-compose"
                name="post-compose"
                rows={5}
                placeholder="What do you want to talk about?"
                value={postInput}
                onChange={(e) => setPostInput(e.target.value)}
                className="w-full bg-transparent border-none text-(--color-text) outline-none text-lg resize-none placeholder-(--color-muted) font-medium"
                autoFocus
              />

              {/* Dynamic Image Preview */}
              {mediaPreview && (
                <div className="relative mt-4 rounded-3xl overflow-hidden border theme-border group shadow-sm bg-(--body-bg) animate-in fade-in">
                  <img src={mediaPreview} alt="Upload preview" className="w-full max-h-[400px] object-contain" />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors"></div>
                  <button onClick={removeMedia} className="absolute top-4 right-4 bg-slate-900/80 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-all hover:bg-black hover:scale-105 active:scale-95 shadow-lg backdrop-blur-sm">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Dynamic Poll Builder */}
              {showPollBuilder && (
                <div className="mt-4 border theme-border rounded-3xl p-5 space-y-4 bg-(--color-surface-alt) shadow-inner animate-in fade-in slide-in-from-bottom-2">
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="text-sm font-extrabold theme-text flex items-center gap-2"><BarChart2 className="w-4 h-4 theme-primary" /> Create a Poll</h4>
                    <button onClick={() => setShowPollBuilder(false)} className="text-(--color-muted) hover:text-(--color-danger) bg-(--color-surface) p-1.5 rounded-full shadow-sm"><X className="w-4 h-4" /></button>
                  </div>
                  {pollOptions.map((opt, index) => (
                    <div className="relative group" key={index}>
                      <input 
                        id={`poll-option-${index + 1}`}
                        name={`poll-option-${index + 1}`}
                        type="text"
                        placeholder={`Option ${index + 1}`}
                        value={opt}
                        onChange={(e) => handlePollOptionChange(index, e.target.value)}
                        className="w-full bg-(--color-surface) border theme-border text-sm font-bold text-(--color-text) rounded-2xl px-4 py-3.5 outline-none focus:border-(--color-primary) focus:ring-4 focus:ring-(--color-primary-bg) transition-all shadow-sm"
                      />
                    </div>
                  ))}
                  {pollOptions.length < 4 && (
                    <button onClick={addPollOption} className="text-sm font-extrabold text-(--color-primary) flex items-center gap-1.5 hover:bg-(--color-primary-bg) px-4 py-2 rounded-xl transition-colors mt-2">
                      <Plus className="w-4 h-4" /> Add Option
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer Controls */}
            <div className="p-4 border-t theme-border flex items-center justify-between bg-(--color-surface-alt)/50 rounded-b-3xl">
              <div className="flex items-center gap-1">
                <button onClick={() => handleOpenModal('media')} className="p-3 rounded-full hover:bg-(--color-surface) text-(--color-muted) hover:text-(--color-primary) transition-colors tooltip" title="Add Image">
                  <ImageIcon className="w-5 h-5" />
                </button>
                <button onClick={() => handleOpenModal('poll')} className="p-3 rounded-full hover:bg-(--color-surface) text-(--color-muted) hover:text-(--color-warning) transition-colors tooltip" title="Add Poll">
                  <BarChart2 className="w-5 h-5" />
                </button>
                <button onClick={() => handleOpenModal('media')} className="p-3 rounded-full hover:bg-(--color-surface) text-(--color-muted) hover:text-(--color-success) transition-colors tooltip" title="Add Document">
                  <FileText className="w-5 h-5" />
                </button>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={handleAiDraft}
                  disabled={isDrafting}
                  className="flex items-center gap-2 px-4 py-2.5 bg-(--color-primary-bg) text-(--color-primary) hover:opacity-80 rounded-2xl text-sm font-extrabold transition-colors disabled:opacity-50"
                >
                  {isDrafting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} 
                  {isDrafting ? 'Drafting...' : 'AI Draft'}
                </button>
                <button 
                  onClick={handleCreatePost}
                  disabled={!postInput.trim() && !mediaPreview && (!showPollBuilder || !pollOptions[0])}
                  className={`px-8 py-2.5 rounded-full font-bold text-sm transition-all ${postInput.trim().length > 0 || mediaPreview || (showPollBuilder && pollOptions[0]) ? 'theme-btn-primary shadow-lg shadow-(--color-primary)/20 active:scale-95' : 'bg-(--color-surface-alt) text-(--color-muted) cursor-not-allowed border theme-border'}`}
                >
                  Post
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MAIN 2-COLUMN LAYOUT --- */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 px-4 sm:px-6 lg:px-8 pt-8 animate-in fade-in duration-500">
        
        {/* MAIN FEED COLUMN (8 Columns) */}
        <div className="lg:col-span-8 space-y-6 lg:space-y-8">
          
          {/* INLINE COMPOSER TRIGGER */}
          <div className="theme-surface rounded-3xl border theme-border shadow-md hover:shadow-lg transition-all p-5 sm:p-6 relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-r from-(--color-primary-bg) to-transparent opacity-0 group-hover:opacity-50 transition-opacity duration-500 pointer-events-none"></div>
            <div className="flex gap-4 items-center relative z-10">
              <div className="w-12 h-12 rounded-full theme-primary-gradient flex items-center justify-center text-white font-extrabold text-lg shrink-0 shadow-md cursor-pointer hover:scale-105 transition-transform ring-4 ring-(--color-surface)">
                {currentUser?.full_name?.charAt(0) || 'U'}
              </div>
              <button 
                onClick={() => handleOpenModal('text')}
                className="flex-1 bg-(--body-bg) border border-(--color-border) hover:border-(--color-primary)/30 text-left px-6 py-4 rounded-full text-[15px] font-semibold text-(--color-muted) hover:text-(--color-primary) transition-all outline-none shadow-inner"
              >
                Share your technical insights, updates, or photos...
              </button>
            </div>
            
            <div className="flex items-center justify-around mt-5 pt-4 border-t theme-border relative z-10">
              <button onClick={() => handleOpenModal('media')} className="flex items-center gap-2.5 px-5 py-2.5 rounded-2xl transition-colors text-sm font-bold text-(--color-muted) hover:bg-(--color-surface-alt) hover:text-(--color-primary) group/btn">
                <ImageIcon className="w-5 h-5 theme-primary group-hover/btn:scale-110 transition-transform" /> <span className="hidden sm:inline">Media</span>
              </button>
              <button onClick={() => handleOpenModal('poll')} className="flex items-center gap-2.5 px-5 py-2.5 rounded-2xl transition-colors text-sm font-bold text-(--color-muted) hover:bg-(--color-surface-alt) hover:text-(--color-warning) group/btn">
                <BarChart2 className="w-5 h-5 text-(--color-warning) group-hover/btn:scale-110 transition-transform" /> <span className="hidden sm:inline">Poll</span>
              </button>
              <button onClick={() => handleOpenModal('media')} className="flex items-center gap-2.5 px-5 py-2.5 rounded-2xl transition-colors text-sm font-bold text-(--color-muted) hover:bg-(--color-surface-alt) hover:text-(--color-success) group/btn">
                <FileText className="w-5 h-5 text-(--color-success) group-hover/btn:scale-110 transition-transform" /> <span className="hidden sm:inline">Document</span>
              </button>
            </div>
          </div>

          {/* SORT HEADER */}
          <div className="flex items-center gap-4 py-1">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-(--color-border) to-transparent opacity-50"></div>
            <div className="flex items-center gap-2 text-xs font-bold text-(--color-muted)">
              Sort by: 
              <select 
                id="feed-sort"
                name="feed-sort"
                value={activeFilter}
                onChange={(e) => setActiveFilter(e.target.value)}
                className="bg-transparent text-(--color-text) font-extrabold outline-none cursor-pointer hover:text-(--color-primary) transition-colors"
              >
                <option value="Recent">Recent</option>
                <option value="Top">Top</option>
              </select>
            </div>
            <div className="flex-1 h-px bg-gradient-to-l from-transparent via-(--color-border) to-transparent opacity-50"></div>
          </div>

          {/* LOADING STATE */}
          {isLoading && (
            <div className="flex flex-col items-center justify-center p-16 text-(--color-muted)">
              <Loader2 className="w-10 h-10 animate-spin theme-primary mb-4" />
              <p className="font-bold text-sm tracking-wide">Fetching latest posts...</p>
            </div>
          )}

          {/* POSTS LIST */}
          {!isLoading && posts.slice(0, visibleCount).map((post) => (
            <div key={post.id} className={`relative theme-surface rounded-3xl border theme-border shadow-sm hover:shadow-md transition-all overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500 ${post.isOptimistic ? 'opacity-90 scale-[0.99] pointer-events-none' : ''}`}>
              
              {/* PUBLISHING OVERLAY - EXTREMELY IMPORTANT FOR UX */}
              {post.isOptimistic && (
                <div className="absolute inset-0 z-50 bg-(--color-surface)/60 backdrop-blur-[2px] flex flex-col items-center justify-center rounded-3xl">
                   <div className="bg-(--body-bg) border theme-border px-6 py-4 rounded-2xl shadow-xl flex items-center gap-4 animate-pulse">
                     <Loader2 className="w-6 h-6 animate-spin theme-primary" />
                     <span className="font-black text-sm theme-text tracking-wide uppercase">Publishing Post...</span>
                   </div>
                </div>
              )}

              {/* REPOST HEADER */}
              {post.repostedBy && (
                <div className="px-6 pt-5 pb-1 flex items-center gap-2 text-xs font-bold text-(--color-muted)">
                  <Repeat2 className="w-4 h-4 text-(--color-primary)" /> {post.repostedBy} reposted this
                </div>
              )}

              <div className="p-6 flex justify-between items-start">
                <div className="flex gap-4 items-center">
                  <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-linear-to-br ${post.author?.avatarGradient || 'theme-primary-gradient'} flex items-center justify-center text-white font-extrabold text-xl shadow-md cursor-pointer hover:scale-105 transition-transform`}>
                    {post.author?.name?.charAt(0) || 'U'}
                  </div>
                  <div>
                    <h3 className="font-black theme-text hover:text-(--color-primary) text-base cursor-pointer transition-colors leading-tight flex items-center gap-1.5">
                      {post.author?.name}
                      {post.author?.isAi && <Sparkles className="w-4 h-4 theme-primary" aria-label="AI Agent" />}
                    </h3>
                    <p className="text-xs font-semibold text-(--color-muted) mt-1 truncate max-w-[250px] sm:max-w-md">{post.author?.headline}</p>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-(--color-muted) mt-1 bg-(--color-surface-alt) w-fit px-2 py-0.5 rounded-full">
                      {post.author?.time} • <Globe className="w-3 h-3" />
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleToggleFollow(post.author?.id || '')} className="hidden sm:flex text-(--color-primary) font-extrabold text-sm hover:bg-(--color-primary-bg) px-4 py-2 rounded-full transition-colors items-center gap-1.5 border border-transparent hover:border-(--color-primary)/20">
                    <UserPlus className="w-4 h-4" /> Follow
                  </button>
                  <button className="text-(--color-muted) hover:bg-(--color-surface-alt) p-2 rounded-full transition-colors">
                    <MoreHorizontal className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* POST CONTENT */}
              {post.content && (
                <div className="px-6 pb-4 text-[15px] theme-text font-medium leading-relaxed whitespace-pre-wrap">
                  {post.content}
                </div>
              )}

              {/* IMAGE / MEDIA RENDERING */}
              {(() => {
                const postImageUrl = getPostImageUrl(post);
                const resolvedImageUrl = postImageUrl ? resolvedImageUrls[post.id] || postImageUrl : '';
                const shouldRenderImage = Boolean(postImageUrl) && Boolean(resolvedImageUrl) && !imageLoadErrors[post.id];

                return postImageUrl ? (
                  <div className="px-5 pb-5">
                    <div className="rounded-2xl overflow-hidden border theme-border shadow-sm bg-(--color-surface-alt)">
                      {shouldRenderImage ? (
                        <img 
                          src={resolvedImageUrl}
                          alt="Post media"
                          loading="lazy"
                          onError={() => {
                            setResolvedImageUrls((current) => ({ ...current, [post.id]: '' }));
                            setImageLoadErrors((current) => ({ ...current, [post.id]: true }));
                          }}
                          className="w-full object-cover max-h-[600px] hover:scale-[1.02] transition-transform duration-700 cursor-pointer"
                        />
                      ) : (
                        <div className="flex min-h-[220px] items-center justify-center px-6 py-8 text-center text-sm font-semibold text-(--color-muted)">
                          Media unavailable for this post.
                        </div>
                      )}
                    </div>
                  </div>
                ) : null;
              })()}
              
              {/* TAGS */}
              {post.tags && post.tags.length > 0 && (
                <div className="px-6 pb-5 flex gap-2 flex-wrap">
                  {post.tags.map(tag => {
                    const displayTag = tag.replace(/^#+/, '');
                    return (
                      <span key={tag} className="text-sm font-extrabold text-(--color-primary) hover:bg-(--color-primary-bg) px-2 py-0.5 rounded-md cursor-pointer transition-colors">
                        #{displayTag}
                      </span>
                    )
                  })}
                </div>
              )}

              {/* JOB CARD */}
              {post.type === 'job' && post.jobCard && (
                <div className="mx-6 mb-5 p-5 border theme-border rounded-2xl bg-(--body-bg) hover:shadow-md transition-shadow group">
                  <div className="flex justify-between items-start mb-3">
                    <h4 className="font-extrabold text-lg theme-text group-hover:text-(--color-primary) transition-colors flex items-center gap-2">
                      <Briefcase className="w-5 h-5 theme-primary" /> {post.jobCard.title}
                    </h4>
                    <span className="bg-(--color-success-bg) text-(--color-success) text-xs font-black px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-sm border border-(--color-success)/20">
                      <Sparkles className="w-3.5 h-3.5" /> {post.jobCard.match || 90}% Match
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-(--color-muted) mb-4">{post.jobCard.location}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black theme-text bg-(--color-surface) px-3 py-1.5 border theme-border rounded-xl shadow-sm">{post.jobCard.salary}</span>
                    <button 
                      onClick={() => navigate(`/dashboard/jobs?selected=${post.id}`)}
                      className="text-sm font-black text-white bg-(--color-primary) hover:bg-(--color-primary-strong) px-5 py-2.5 rounded-xl transition-colors shadow-md shadow-(--color-primary)/20 active:scale-95 flex items-center gap-2"
                    >
                      View Role <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* POLL */}
              {post.type === 'poll' && post.poll && post.poll.options && (
                <div className="mx-6 mb-5 p-6 border theme-border rounded-3xl bg-(--color-surface-alt) shadow-inner">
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
                          <div className={`w-full h-11 rounded-2xl overflow-hidden relative border transition-all duration-300 ${
                            isSelected ? 'border-(--color-primary) ring-2 ring-(--color-primary)/20' : 
                            hasVoted ? 'border-(--color-border)' : 'border-(--color-border) bg-(--color-surface) hover:border-(--color-primary) hover:bg-(--color-primary-bg)'
                          }`}>
                            
                            {hasVoted && (
                              <div 
                                className={`absolute left-0 top-0 h-full transition-all duration-1000 ease-out ${isSelected ? 'theme-primary-bg' : 'bg-(--color-border)'}`} 
                                style={{ width: `${opt.percentage || 0}%` }}
                              />
                            )}
                            
                            <div className="absolute inset-0 flex items-center justify-between px-5 z-10">
                              <span className={`font-bold text-sm ${isSelected ? 'text-(--color-primary-strong)' : 'text-(--color-text)'}`}>
                                {opt.text}
                              </span>
                              {hasVoted && (
                                <span className={`font-extrabold text-sm ${isSelected ? 'text-(--color-primary-strong)' : 'text-(--color-muted)'}`}>
                                  {opt.percentage || 0}%
                                </span>
                              )}
                            </div>
                            
                            {isSelected && (
                              <div className="absolute right-5 top-1/2 -translate-y-1/2 z-10">
                                <CheckCircle2 className="w-5 h-5 text-(--color-primary)" />
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <p className="text-xs font-bold text-(--color-muted) mt-4 flex items-center gap-1.5 bg-(--color-surface) w-fit px-3 py-1 rounded-full border theme-border">
                    {post.poll?.totalVotes?.toLocaleString() || 0} votes 
                    {post.poll?.userVoted && (
                      <>
                        <span>•</span>
                        <span className="text-(--color-primary)">You voted</span>
                      </>
                    )}
                  </p>
                </div>
              )}

              {/* ENGAGEMENT METRICS */}
              <div className="px-6 py-3.5 flex items-center justify-between border-t border-(--color-border)">
                <div className="flex items-center gap-2 cursor-pointer hover:underline group">
                  <div className="flex -space-x-1.5">
                    <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center border-2 border-(--color-surface) shadow-sm group-hover:-translate-y-0.5 transition-transform"><ThumbsUp className="w-3 h-3 text-white" /></div>
                    <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center border-2 border-(--color-surface) shadow-sm group-hover:-translate-y-0.5 transition-transform delay-75"><Sparkles className="w-3 h-3 text-white" /></div>
                  </div>
                  <span className="text-xs font-bold text-(--color-muted) ml-1">{post.metrics?.likes || 0}</span>
                </div>
                <div className="flex gap-4 text-xs font-bold text-(--color-muted)">
                  <span onClick={() => setActiveCommentPost(activeCommentPost === post.id ? null : post.id)} className="hover:text-(--color-primary) cursor-pointer hover:underline transition-colors">{post.metrics?.comments || 0} comments</span>
                  <span className="hover:text-(--color-primary) cursor-pointer hover:underline transition-colors">{post.metrics?.reposts || 0} reposts</span>
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div className="px-3 py-2 flex items-center justify-between border-t border-(--color-border) bg-(--color-surface-alt)/30">
                <button 
                  onClick={() => handleToggleLike(post.id)}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-[13px] transition-all active:scale-95 ${post.isLiked ? 'text-(--color-primary) bg-(--color-primary-bg)' : 'text-(--color-muted) hover:bg-(--color-surface) hover:text-(--color-text)'}`}
                >
                  <ThumbsUp className={`w-5 h-5 ${post.isLiked ? 'fill-current transform -rotate-12 scale-110 transition-transform' : 'transition-transform'}`} /> <span className="hidden sm:inline">Like</span>
                </button>
                <button 
                  onClick={() => setActiveCommentPost(activeCommentPost === post.id ? null : post.id)} 
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-[13px] transition-all active:scale-95 ${activeCommentPost === post.id ? 'text-(--color-primary) bg-(--color-primary-bg)' : 'text-(--color-muted) hover:bg-(--color-surface) hover:text-(--color-text)'}`}
                >
                  <MessageSquare className="w-5 h-5" /> <span className="hidden sm:inline">Comment</span>
                </button>
                <button 
                  onClick={() => handleRepost(post)} 
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-[13px] text-(--color-muted) hover:bg-(--color-surface) hover:text-(--color-success) transition-all active:scale-95"
                >
                  <Repeat2 className="w-5 h-5" /> <span className="hidden sm:inline">Repost</span>
                </button>
                <button 
                  onClick={() => openShareModal(post)} 
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-[13px] text-(--color-muted) hover:bg-(--color-surface) hover:text-(--color-primary) transition-all active:scale-95"
                >
                  <Send className="w-5 h-5" /> <span className="hidden sm:inline">Send</span>
                </button>
              </div>

              {/* INLINE COMMENT SECTION */}
              {activeCommentPost === post.id && (
                <div className="px-6 py-5 border-t border-(--color-border) bg-(--color-surface-alt)/50 animate-in fade-in slide-in-from-top-2">
                  <div className="flex gap-3 mb-6">
                    <div className="w-10 h-10 rounded-full theme-primary-gradient flex items-center justify-center text-white font-extrabold text-sm shrink-0 shadow-sm">
                      {currentUser?.full_name?.charAt(0) || 'U'}
                    </div>
                    <div className="flex-1 relative">
                      <input 
                        id={`comment-${post.id}`}
                        name={`comment-${post.id}`}
                        type="text" 
                        placeholder="Add a professional comment..." 
                        value={commentInput}
                        onChange={(e) => setCommentInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && submitComment(post.id)}
                        className="w-full bg-(--color-surface) border theme-border rounded-full px-5 py-3 pr-12 text-sm font-medium text-(--color-text) outline-none focus:border-(--color-primary) shadow-sm focus:ring-4 focus:ring-(--color-primary-bg) transition-all"
                        autoFocus
                      />
                      <button 
                        onClick={() => submitComment(post.id)}
                        disabled={!commentInput.trim()}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 text-white bg-(--color-primary) disabled:bg-(--color-surface-alt) disabled:text-(--color-muted) rounded-full transition-colors hover:scale-105 active:scale-95"
                      >
                        <Send className="w-3.5 h-3.5 ml-0.5" />
                      </button>
                    </div>
                  </div>
                  
                  {/* Render Existing Comments */}
                  <div className="space-y-5">
                    {post.commentsList?.map(comment => (
                      <div key={comment.id} className="flex gap-3 animate-in fade-in">
                        <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${comment.avatarGradient} flex items-center justify-center text-white font-extrabold text-xs shrink-0 shadow-sm`}>
                          {comment.author.charAt(0)}
                        </div>
                        <div className="flex-1">
                          <div className="bg-(--color-surface) border theme-border rounded-2xl rounded-tl-sm p-4 shadow-sm inline-block max-w-[90%]">
                            <div className="flex justify-between items-center gap-4 mb-1.5">
                              <h4 className="text-sm font-extrabold theme-text">{comment.author}</h4>
                              <span className="text-[10px] font-bold text-(--color-muted)">{comment.time}</span>
                            </div>
                            <p className="text-sm font-medium text-(--color-text) leading-relaxed">{comment.text}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          ))}

          {/* INFINITE SCROLL LOADER */}
          {!isLoading && visibleCount < posts.length && (
            <div className="flex justify-center py-8">
              <div className="bg-(--color-surface) p-3 rounded-full shadow-md border theme-border">
                <Loader2 className="w-6 h-6 animate-spin theme-primary" />
              </div>
            </div>
          )}
          {!isLoading && visibleCount >= posts.length && posts.length > 0 && (
            <div className="text-center py-10">
              <span className="bg-(--color-surface-alt) border theme-border text-(--color-muted) text-sm font-bold px-5 py-2.5 rounded-full shadow-sm">
                You've caught up! Waiting for new posts...
              </span>
            </div>
          )}
        </div>

        {/* RIGHT SIDEBAR COLUMN (4 Columns) */}
        <div className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24 space-y-6">
          
          {/* Dynamic Followed Topics */}
          <div className="theme-surface rounded-3xl border theme-border shadow-sm p-6 hover:shadow-md transition-shadow">
            <h3 className="text-base font-black theme-text mb-4 flex items-center gap-2">
              <Hash className="w-5 h-5 theme-primary" /> Your Topics
            </h3>
            <div className="flex flex-wrap gap-2.5">
              {followedTags.map(tag => {
                const displayTag = tag.replace(/^#+/, '');
                return (
                  <span 
                    key={tag} 
                    onClick={() => handleToggleFollowTag(tag)}
                    className="px-3.5 py-1.5 rounded-xl bg-(--color-surface-alt) hover:bg-(--color-danger)/10 text-(--color-text) hover:text-(--color-danger) text-[13px] font-bold transition-all cursor-pointer border border-transparent group flex items-center gap-1.5 shadow-sm hover:shadow-none"
                    title="Click to unfollow"
                  >
                    #{displayTag} <X className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </span>
                )
              })}
              
              {/* Add New Topic Inline Form */}
              <form onSubmit={handleAddTagSubmit} className="flex items-center px-3.5 py-1.5 rounded-xl border border-dashed theme-border focus-within:border-(--color-primary) transition-colors bg-(--body-bg)">
                <span className="text-(--color-muted) font-bold mr-1">#</span>
                <input 
                  id="follow-tag-input"
                  name="follow-tag-input"
                  value={newTagInput} 
                  onChange={e => setNewTagInput(e.target.value)} 
                  placeholder="Add topic" 
                  className="bg-transparent outline-none text-[13px] font-bold w-20 text-(--color-text) placeholder-(--color-muted)" 
                />
              </form>
            </div>
          </div>
          
          {/* Trending */}
          <div className="theme-surface rounded-3xl border theme-border shadow-sm p-6 transition-all duration-300 hover:shadow-md">
            <h3 className="text-base font-black theme-text mb-5 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 theme-primary" /> Career News
            </h3>
            <div className="space-y-4">
              {(showAllTrending ? sidebar?.trending : sidebar?.trending?.slice(0, 3))?.map((news, idx) => (
                <div key={idx} className="cursor-pointer group flex items-start gap-3 animate-in fade-in">
                  <div className="mt-1.5">
                    {news.trend === 'up' && <div className="w-2 h-2 rounded-full bg-(--color-success) shadow-[0_0_8px_var(--color-success)]"></div>}
                    {news.trend === 'down' && <div className="w-2 h-2 rounded-full bg-(--color-danger) shadow-[0_0_8px_var(--color-danger)]"></div>}
                    {news.trend === 'neutral' && <div className="w-2 h-2 rounded-full bg-(--color-muted)"></div>}
                  </div>
                  <div>
                    <h4 className="text-[13px] font-bold theme-text group-hover:text-(--color-primary) transition-colors leading-snug">
                      {news.topic}
                    </h4>
                    <p className="text-[11px] font-bold text-(--color-muted) mt-1 uppercase tracking-wider">
                      {news.readers} readers
                    </p>
                  </div>
                </div>
              ))}
            </div>
            {sidebar?.trending && sidebar.trending.length > 3 && (
              <button 
                onClick={() => setShowAllTrending(!showAllTrending)}
                className="mt-6 w-full text-[13px] font-extrabold text-(--color-primary) bg-(--color-surface-alt) hover:bg-(--color-primary-bg) py-2.5 rounded-xl transition-colors flex items-center justify-center gap-1 border border-transparent hover:border-(--color-primary)/20 shadow-sm"
              >
                {showAllTrending ? 'Show less' : 'Show all news'} <ChevronRight className={`w-4 h-4 transition-transform ${showAllTrending ? 'rotate-90' : ''}`} />
              </button>
            )}
          </div>

          {/* Suggestions */}
          <div className="theme-surface rounded-3xl border theme-border shadow-sm p-6 hover:shadow-md transition-shadow">
            <h3 className="text-base font-black theme-text mb-5 flex items-center gap-2">
              <UserPlus className="w-5 h-5 theme-primary" /> Expand Network
            </h3>
            <div className="space-y-5">
              {(sidebar?.suggestions || []).length > 0 ? (
                sidebar?.suggestions?.map((person) => (
                  <div key={person.id} className="flex gap-3 items-center group">
                    <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${person.gradient} flex items-center justify-center text-white font-extrabold text-lg shrink-0 shadow-sm cursor-pointer group-hover:scale-105 transition-transform`}>
                      {person.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-extrabold theme-text hover:text-(--color-primary) cursor-pointer transition-colors truncate">
                        {person.name}
                      </h4>
                      <p className="text-[11px] font-semibold text-(--color-muted) mt-0.5 truncate">
                        {person.role}
                      </p>
                    </div>
                    <button 
                      onClick={() => handleToggleFollow(person.id)}
                      disabled={loadingStates[person.id]}
                      className={`shrink-0 w-8 h-8 rounded-full border flex items-center justify-center transition-all shadow-sm ${
                        loadingStates[person.id] 
                          ? 'bg-(--color-surface-alt) text-(--color-muted) border-transparent cursor-not-allowed' 
                          : 'text-(--color-text) border-(--color-border) bg-(--color-surface) hover:bg-(--color-primary) hover:text-white hover:border-(--color-primary)'
                      }`}
                      title="Connect"
                    >
                      {loadingStates[person.id] ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Plus className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                ))
              ) : (
                <div className="text-center py-5 bg-(--color-surface-alt) rounded-2xl border border-dashed theme-border">
                  <p className="text-sm text-(--color-muted) font-bold">You're connected with everyone!</p>
                </div>
              )}
            </div>
          </div>

          {/* Footer Links */}
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 px-6 text-[11px] font-bold text-(--color-muted)">
            <a href="#" className="hover:text-(--color-primary) transition-colors">About</a>
            <a href="#" className="hover:text-(--color-primary) transition-colors">Privacy</a>
            <a href="#" className="hover:text-(--color-primary) transition-colors">Terms</a>
            <a href="#" className="hover:text-(--color-primary) transition-colors">Help Center</a>
            <div className="w-full text-center mt-2 flex items-center justify-center gap-1.5">
              <span className="w-4 h-4 rounded theme-primary-gradient text-white flex items-center justify-center text-[8px] font-black shadow-sm">GQ</span>
              GlobalQuonnect © 2026
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}