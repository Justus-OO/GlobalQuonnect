import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, Phone, Video, MoreVertical, 
  Send, Sparkles, Check, CheckCheck, 
  Briefcase, Calendar, Loader2, SquarePen, Users, X, Image as ImageIcon,
  MessageSquareText, ShieldCheck, Zap,
  Wand2, ArrowRightCircle, FileText, FileText as PdfIcon, BarChart2, Plus
} from 'lucide-react';
import { messagesService } from '../../../api/messages.service';
import type { Conversation, Message as BaseMessage } from '../../../api/messages.service';

export interface ConnectionUser {
  id: string;
  name: string;
  role: string;
  avatarGradient: string;
}

// Extended types to support rich media payloads
export interface AttachmentData {
  type: 'image' | 'pdf' | 'poll';
  url?: string;
  fileName?: string;
  fileSize?: string;
  file?: File; // Store the actual file for backend upload
  pollData?: {
    question: string;
    options: { id: string; text: string; votes: number }[];
    totalVotes: number;
  };
}

export interface EnhancedMessage extends BaseMessage {
  attachment?: AttachmentData;
}

export default function MessagingInterface() {
  // --- Current User Context ---
  const userRole = localStorage.getItem('role') || 'seeker';
  const isRecruiterOrAdmin = userRole === 'recruiter' || userRole === 'admin' || userRole === 'su';

  // --- Live Data States ---
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [connections, setConnections] = useState<ConnectionUser[]>([]);
  const [applicants, setApplicants] = useState<ConnectionUser[]>([]); 
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [activeMessages, setActiveMessages] = useState<EnhancedMessage[]>([]);
  
  // --- UI Control States ---
  const [isLoading, setIsLoading] = useState(true);
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [modalTab, setModalTab] = useState<'network' | 'applicants'>('network');
  const [connectionSearch, setConnectionSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread' | 'ai'>('all');
  
  // --- Enhanced Attachment States ---
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);
  const [stagedAttachment, setStagedAttachment] = useState<AttachmentData | null>(null);
  const [uploadType, setUploadType] = useState<'image' | 'pdf' | null>(null);
  
  // Poll Creation Draft State
  const [isDraftingPoll, setIsDraftingPoll] = useState(false);
  const [pollDraft, setPollDraft] = useState({ question: '', opt1: '', opt2: '' });

  // --- AI Suggestion States ---
  const [aiDraft, setAiDraft] = useState<string>('');
  const [isDraftLoading, setIsDraftLoading] = useState(false);

  // --- Refs ---
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const activeChatIdRef = useRef<string | null>(null);
  const attachmentMenuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null); // Ref for real file uploads

  // Sync ref with state so WebSocket closures can access the current active chat
  useEffect(() => {
    activeChatIdRef.current = activeChatId;
  }, [activeChatId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Cleanup object URLs to avoid memory leaks
  useEffect(() => {
    return () => {
      if (stagedAttachment?.url && stagedAttachment.url.startsWith('blob:')) {
        URL.revokeObjectURL(stagedAttachment.url);
      }
    };
  }, [stagedAttachment]);

  // Close attachment menus when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (attachmentMenuRef.current && !attachmentMenuRef.current.contains(event.target as Node)) {
        setShowAttachmentMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // --- Initial Synchronous Pipeline ---
  const fetchThreads = async (selectFirst = false) => {
    try {
      const data = await messagesService.getConversations();
      setConversations(data || []);
      if (data && data.length > 0 && (selectFirst || !activeChatIdRef.current)) {
        setActiveChatId(data[0].id);
      }
    } catch (error) {
      console.error("Failed to load conversations:", error);
    }
  };

  useEffect(() => {
    const initializeData = async () => {
      setIsLoading(true);
      await fetchThreads(true);
      try {
        const connData = await messagesService.getAvailableConnections();
        setConnections(connData || []);

        if (isRecruiterOrAdmin && messagesService.getMessageableApplicants) {
          const appData = await messagesService.getMessageableApplicants();
          setApplicants(appData || []);
        }
      } catch (e) {
        console.error("Failed to load networking/ATS data", e);
      } finally {
        setIsLoading(false);
      }
    };

    initializeData();

// --- WEBSOCKET INITIALIZATION ---
    const token = localStorage.getItem('token');
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${wsProtocol}//localhost:8080/ws?token=${token}`;  

    // Guard: Only initialize if the ref is currently null
    if (!wsRef.current) {
      try {
        const socket = new WebSocket(wsUrl);

        socket.onopen = () => {
          console.log("WebSocket connection established successfully.");
          wsRef.current = socket;
        };

        socket.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            
            if (payload.Type === 'NEW_MESSAGE') {
              const incomingMessage = payload.Message;
              const targetConversationId = payload.ConversationID;

              // Use the ref to ensure we compare against the most recent state
              if (activeChatIdRef.current === targetConversationId) {
                setActiveMessages((prev) => [...prev, incomingMessage]);
                scrollToBottom();
              } 
              
              // Refresh thread list to update unread counts/last message
              fetchThreads(false);
            }
          } catch (err) {
            console.error("Failed to parse incoming WebSocket message:", err);
          }
        };

        socket.onerror = (error) => {
          console.error("WebSocket Error:", error);
        };

        socket.onclose = () => {
          console.warn("WebSocket connection closed.");
          wsRef.current = null; // Reset the ref so it can be re-initialized if needed
        };

      } catch (err) {
        console.error("Failed to initialize WebSocket:", err);
      }
    }

    // Cleanup function: Only close the connection if this is the final unmount
    return () => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };

  }, [isRecruiterOrAdmin]);

  // --- Active Chat History Fetching ---
  useEffect(() => {
    if (!activeChatId) return;

    const fetchHistory = async () => {
      try {
        const data = await messagesService.getChatHistory(activeChatId);
        setActiveMessages(data || []);
        scrollToBottom();
      } catch (error) {
        console.error("Failed to load chat history:", error);
      }
    };

    fetchHistory();
    setAiDraft('');
    setStagedAttachment(null);
    setIsDraftingPoll(false);
  }, [activeChatId]);

  // --- REAL Attachment Handlers ---
  const triggerFileUpload = (type: 'image' | 'pdf') => {
    setUploadType(type);
    setShowAttachmentMenu(false);
    if (fileInputRef.current) {
      // Set accept type dynamically
      fileInputRef.current.accept = type === 'image' ? 'image/*' : 'application/pdf';
      fileInputRef.current.click();
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadType) return;

    // Create a local preview URL for images
    const localUrl = uploadType === 'image' ? URL.createObjectURL(file) : undefined;

    setStagedAttachment({
      type: uploadType,
      url: localUrl,
      fileName: file.name,
      fileSize: formatFileSize(file.size),
      file: file // Store the actual file to send to the backend
    });

    // Reset input so the same file can be selected again if removed
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setUploadType(null);
  };

  const handleStartPollDraft = () => {
    setIsDraftingPoll(true);
    setShowAttachmentMenu(false);
  };

  const savePollDraft = () => {
    if (!pollDraft.question || !pollDraft.opt1 || !pollDraft.opt2) return;
    setStagedAttachment({
      type: 'poll',
      pollData: {
        question: pollDraft.question,
        options: [
          { id: '1', text: pollDraft.opt1, votes: 0 },
          { id: '2', text: pollDraft.opt2, votes: 0 }
        ],
        totalVotes: 0
      }
    });
    setIsDraftingPoll(false);
    setPollDraft({ question: '', opt1: '', opt2: '' });
  };

  // --- Context Handlers ---
  const handleSendMessage = async () => {
    if ((!messageInput.trim() && !stagedAttachment) || !activeChatId) return;
    
    const textToSend = messageInput;
    const attachmentToSend = stagedAttachment;
    
    setMessageInput('');
    setAiDraft('');
    setStagedAttachment(null);

    const tempMsg: EnhancedMessage = {
      id: Date.now().toString(),
      sender: 'me',
      text: textToSend,
      time: 'Just now',
      status: 'delivered',
      attachment: attachmentToSend || undefined
    };
    
    setActiveMessages(prev => [...prev, tempMsg]);
    scrollToBottom();

    try {
      // NOTE: For real files, you typically need to use FormData
      // Example:
      // const formData = new FormData();
      // formData.append('text', textToSend);
      // if (attachmentToSend?.file) formData.append('file', attachmentToSend.file);
      // await messagesService.sendMessageFormData(activeChatId, formData);
      
      await messagesService.sendMessage(activeChatId, tempMsg.text, tempMsg.attachment);
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  const handleStartChatWithUser = async (targetUserId: string) => {
    try {
      const res = await messagesService.startNewConversation(targetUserId);
      setShowNewChatModal(false);
      setConnectionSearch('');
      await fetchThreads(false);
      setActiveChatId(res.conversationId);
    } catch (e) {
      console.error("Could not construct chat pathway:", e);
    }
  };

  const handleGenerateDraft = async () => {
    if (!activeChatId) return;
    setIsDraftLoading(true);
    try {
      const response = await messagesService.getAiDraft(activeChatId);
      setAiDraft(response.draft);
    } catch (error) {
      console.error("Failed to generate draft:", error);
    } finally {
      setIsDraftLoading(false);
    }
  };

  const handleInjectGuidance = (template: string) => {
    setMessageInput(template);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
    if (e.key === 'Tab' && aiDraft) {
      e.preventDefault();
      setMessageInput(aiDraft);
      setAiDraft('');
    }
  };

  const activeChat = conversations.find(c => c.id === activeChatId);
  
  const filteredConversations = conversations.filter(c => {
    const matchesSearch = c?.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          c?.company?.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (activeFilter === 'unread') return (c?.unreadCount ?? 0) > 0;
    if (activeFilter === 'ai') return c?.isAiChat;
    return true;
  });

  const activeModalList = modalTab === 'network' ? connections : applicants;
  const filteredModalUsers = activeModalList.filter(user => 
    user?.name?.toLowerCase().includes(connectionSearch.toLowerCase()) ||
    user?.role?.toLowerCase().includes(connectionSearch.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-6rem)] min-h-[750px] w-full items-center justify-center rounded-[32px] border theme-border bg-[linear-gradient(135deg,var(--color-surface),var(--color-surface-alt))] shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
        <div className="flex items-center gap-3 rounded-2xl border theme-border bg-[var(--color-surface)]/90 px-4 py-3 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--color-primary)]" />
          <span className="text-sm font-semibold theme-muted">Loading conversations…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] w-full overflow-hidden rounded-[32px] border theme-border bg-[var(--color-surface)] shadow-[0_24px_80px_rgba(15,23,42,0.10)] font-sans antialiased">
      
      {/* Hidden File Input for Real Uploads */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        style={{ display: 'none' }} 
      />

      {/* =====================================================================
          LEFT PANE: CONVERSATION LIST
         ===================================================================== */}
      <div className="flex w-full shrink-0 flex-col border-r theme-border bg-[linear-gradient(180deg,var(--color-surface),var(--color-surface-alt))] md:w-[320px] lg:w-[360px]">
        <div className="shrink-0 space-y-4 border-b theme-border p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.28em] theme-muted">Inbox</p>
              <h2 className="mt-1 flex items-center gap-2 text-xl font-black tracking-tight theme-text">
                Messages
                <span className="rounded-full border border-[var(--color-primary)]/20 bg-[var(--color-primary-bg)] px-2 py-0.5 text-[11px] font-black text-[var(--color-primary)]">
                  {conversations.length}
                </span>
              </h2>
            </div>
            <button
              onClick={() => setShowNewChatModal(true)}
              className="rounded-2xl bg-[var(--color-primary)] p-3 text-white shadow-lg shadow-[var(--color-primary)]/20 transition-all hover:-translate-y-0.5"
            >
              <SquarePen className="h-4 w-4" />
            </button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 theme-muted" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-2xl border theme-border bg-[var(--color-surface)] py-3 pl-11 pr-4 text-sm font-semibold outline-none transition-all focus:border-[var(--color-primary)] focus:ring-4 focus:ring-[var(--color-primary)]/8"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto">
            {[
              { id: 'all', label: 'All chats' },
              { id: 'unread', label: 'Unread' },
              { id: 'ai', label: 'AI' }
            ].map((chip) => (
              <button
                key={chip.id}
                onClick={() => setActiveFilter(chip.id as any)}
                className={`whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${activeFilter === chip.id ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white shadow-sm' : 'border-[var(--color-border)] bg-[var(--color-surface)] theme-muted hover:theme-text'}`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto px-3 py-3 custom-scrollbar">
          {filteredConversations.map((chat) => {
            const isSelected = activeChatId === chat.id;
            return (
              <div
                key={chat.id}
                onClick={() => setActiveChatId(chat.id)}
                className={`relative flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-all ${isSelected ? 'border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_10px_25px_rgba(15,23,42,0.05)]' : 'border-transparent hover:bg-[var(--color-surface)]/70'}`}
              >
                <div className="relative mt-0.5 shrink-0">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${chat.avatarGradient || 'from-slate-400 to-slate-500'} text-base font-black text-white shadow-sm`}>
                    {chat?.name?.charAt(0) ?? '?'}
                  </div>
                  {chat.isOnline && <div className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-success)]" />}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="mb-0.5 flex items-baseline justify-between gap-2">
                    <h3 className={`truncate text-sm font-black ${isSelected ? 'theme-text' : 'theme-text'}`}>
                      {chat.name}
                      {chat.isAiChat && <Zap className="ml-1.5 inline h-3 w-3 shrink-0 text-[var(--color-primary)]" />}
                    </h3>
                    <span className={`shrink-0 text-[11px] font-bold ${ (chat?.unreadCount ?? 0) > 0 ? 'text-[var(--color-primary)]' : 'theme-muted'}`}>
                      {chat.timestamp}
                    </span>
                  </div>

                  {chat.jobContext?.title ? (
                    <div className="mb-1 flex items-center gap-1">
                      <Briefcase className="h-3 w-3 text-[var(--color-primary)]" />
                      <p className="w-fit truncate rounded border border-[var(--color-primary)]/15 bg-[var(--color-primary-bg)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--color-primary)]">
                        {chat.jobContext.title}
                      </p>
                    </div>
                  ) : (
                    <p className="mb-1 truncate text-[10px] font-bold uppercase tracking-[0.2em] theme-muted">
                      {chat.company}
                    </p>
                  )}

                  <p className={`truncate text-xs leading-relaxed ${ (chat?.unreadCount ?? 0) > 0 ? 'font-black theme-text' : 'font-medium theme-muted'}`}>
                    {chat.lastMessage}
                  </p>
                </div>

                {(chat?.unreadCount ?? 0) > 0 && (
                  <div className="flex h-5 w-5 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[10px] font-black text-white shadow-sm">
                    {chat.unreadCount}
                  </div>
                )}
              </div>
            );
          })}
          {filteredConversations.length === 0 && (
            <div className="rounded-2xl border border-dashed theme-border p-6 text-center text-xs font-bold italic theme-muted">
              No messaging channels found matching filter settings.
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          MIDDLE PANE: ACTIVE WORKSPACE FEED FLOW
         ===================================================================== */}
      {activeChat ? (
        <div className="flex min-w-0 flex-1 flex-col bg-[linear-gradient(180deg,var(--color-surface),var(--color-surface-alt))]">
          <div className="z-10 flex h-[82px] shrink-0 items-center justify-between border-b theme-border bg-[var(--color-surface)]/95 px-6 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${activeChat.avatarGradient || 'from-slate-400 to-slate-500'} text-base font-black text-white shadow-sm`}>
                {activeChat?.name?.charAt(0) ?? '?'}
              </div>
              <div>
                <h2 className="flex items-center gap-1.5 text-base font-black theme-text">
                  {activeChat.name}
                  {activeChat.isAiChat && <Sparkles className="h-3.5 w-3.5 text-[var(--color-primary)]" />}
                </h2>
                <p className="mt-1 flex items-center gap-1 text-xs font-semibold theme-muted">
                  {activeChat.role} at <span className="font-extrabold theme-text">{activeChat.company}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button className="rounded-2xl border theme-border bg-[var(--color-surface)] p-2.5 text-[var(--color-muted)] shadow-sm transition-all hover:text-[var(--color-primary)]">
                <Phone className="h-4 w-4" />
              </button>
              <button className="rounded-2xl border theme-border bg-[var(--color-surface)] p-2.5 text-[var(--color-muted)] shadow-sm transition-all hover:text-[var(--color-primary)]">
                <Video className="h-4 w-4" />
              </button>
              <button className="rounded-2xl border theme-border bg-[var(--color-surface)] p-2 text-[var(--color-muted)] shadow-sm transition-all hover:theme-text">
                <MoreVertical className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="relative flex-1 overflow-y-auto bg-[radial-gradient(circle_at_top,left,rgba(59,130,246,0.08),transparent_35%)] p-6 sm:p-8">
            <div className="mx-auto flex max-w-3xl flex-col gap-3">
              {activeMessages.map((msg) => {
                const isMe = msg.sender === 'me';

                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                    <div className={`flex max-w-[78%] flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                      <div className={`rounded-[22px] px-4 py-3 text-[14px] font-medium leading-relaxed shadow-[0_10px_25px_rgba(15,23,42,0.06)] ${isMe ? 'rounded-br-md bg-[linear-gradient(135deg,var(--color-primary),var(--color-primary-strong))] text-white' : 'rounded-bl-md border theme-border bg-[var(--color-surface)] theme-text'}`}>
                        <div className="space-y-2">
                          {msg.attachment?.type === 'image' && (
                            <div className="overflow-hidden rounded-2xl border border-white/20">
                              <img src={msg.attachment.url} alt="Attached media" className="max-h-72 w-full object-cover transition-transform duration-500 hover:scale-105" />
                            </div>
                          )}

                          {msg.attachment?.type === 'pdf' && (
                            <div className={`flex items-center gap-3 rounded-2xl border p-3 ${isMe ? 'border-white/20 bg-black/10' : 'border-[var(--color-border)] bg-[var(--color-surface-alt)]'}`}>
                              <div className={`rounded-xl p-2 ${isMe ? 'bg-white/20' : 'bg-red-100 text-red-600'}`}>
                                <PdfIcon className="h-6 w-6" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold">{msg.attachment.fileName}</p>
                                <p className={`text-[10px] font-bold uppercase tracking-[0.16em] ${isMe ? 'text-blue-100' : 'theme-muted'}`}>{msg.attachment.fileSize} • Document</p>
                              </div>
                            </div>
                          )}

                          {msg.attachment?.type === 'poll' && msg.attachment.pollData && (
                            <div className={`min-w-[250px] rounded-2xl border p-4 ${isMe ? 'border-white/20 bg-black/10' : 'border-[var(--color-border)] bg-[var(--color-surface-alt)]'}`}>
                              <div className="mb-3 flex items-center gap-2">
                                <BarChart2 className="h-4 w-4" />
                                <h4 className="text-sm font-bold">{msg.attachment.pollData.question}</h4>
                              </div>
                              <div className="space-y-2">
                                {msg.attachment.pollData.options.map((opt) => (
                                  <button key={opt.id} className={`w-full rounded-xl border px-4 py-2.5 text-left text-sm font-semibold transition-all ${isMe ? 'border-white/20 bg-white/10 hover:bg-white/20' : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]/30 hover:bg-[var(--color-primary-bg)]'}`}>
                                    {opt.text}
                                  </button>
                                ))}
                              </div>
                              <p className={`mt-3 text-right text-[10px] font-bold ${isMe ? 'text-blue-100' : 'theme-muted'}`}>
                                {msg.attachment.pollData.totalVotes} votes
                              </p>
                            </div>
                          )}

                          {msg.text && <p className={msg.attachment ? 'pt-1' : ''}>{msg.text}</p>}
                        </div>
                      </div>

                      <div className="mt-1.5 flex items-center gap-1.5 px-1 text-[10px] font-bold uppercase tracking-[0.16em] theme-muted">
                        {msg.time}
                        {isMe && <span>{msg.status === 'read' ? <CheckCheck className="h-3.5 w-3.5 text-[var(--color-primary)]" /> : <Check className="h-3.5 w-3.5" />}</span>}
                      </div>
                    </div>
                  </div>
                );
              })}

              {isDraftLoading && (
                <div className="flex justify-start animate-pulse">
                  <div className="flex items-center gap-2 rounded-[22px] border theme-border bg-[var(--color-surface)] px-4 py-3 text-xs font-bold theme-muted shadow-sm">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--color-primary)]" />
                    GlobalKonnect Engine indexing historical contexts...
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          <div className="shrink-0 border-t theme-border bg-[var(--color-surface)]/95 p-4 sm:p-6">
            {!stagedAttachment && !isDraftingPoll && (
              <div className="mb-3 flex h-8 items-center gap-2">
                {!aiDraft && !activeChat.isAiChat && (
                  <button
                    onClick={handleGenerateDraft}
                    disabled={isDraftLoading}
                    className="flex items-center gap-1.5 rounded-xl border border-[var(--color-primary)]/20 bg-[var(--color-primary-bg)] px-3 py-1.5 text-xs font-bold text-[var(--color-primary)] transition-colors disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Generate AI draft
                  </button>
                )}
                {aiDraft && (
                  <button
                    onClick={() => { setMessageInput(aiDraft); setAiDraft(''); }}
                    className="flex items-center gap-2 rounded-full bg-[var(--color-primary)] px-3 py-1 text-xs font-bold text-white shadow-sm transition-colors"
                  >
                    <Zap className="h-3 w-3" /> Apply AI suggestion
                  </button>
                )}
              </div>
            )}

            {isDraftingPoll && (
              <div className="mb-3 space-y-3 rounded-2xl border theme-border bg-[var(--color-surface-alt)] p-4">
                <div className="flex items-center justify-between">
                  <h4 className="flex items-center gap-1.5 text-xs font-black theme-text"><BarChart2 className="h-4 w-4 text-[var(--color-primary)]" /> Create poll</h4>
                  <button onClick={() => setIsDraftingPoll(false)} className="theme-muted hover:theme-text"><X className="h-4 w-4" /></button>
                </div>
                <input type="text" placeholder="Ask a question..." value={pollDraft.question} onChange={(e) => setPollDraft({ ...pollDraft, question: e.target.value })} className="w-full rounded-xl border theme-border bg-[var(--color-surface)] p-2.5 text-sm outline-none focus:border-[var(--color-primary)]" />
                <div className="flex gap-2">
                  <input type="text" placeholder="Option 1" value={pollDraft.opt1} onChange={(e) => setPollDraft({ ...pollDraft, opt1: e.target.value })} className="w-1/2 rounded-xl border theme-border bg-[var(--color-surface)] p-2.5 text-sm outline-none focus:border-[var(--color-primary)]" />
                  <input type="text" placeholder="Option 2" value={pollDraft.opt2} onChange={(e) => setPollDraft({ ...pollDraft, opt2: e.target.value })} className="w-1/2 rounded-xl border theme-border bg-[var(--color-surface)] p-2.5 text-sm outline-none focus:border-[var(--color-primary)]" />
                </div>
                <button onClick={savePollDraft} className="w-full rounded-xl bg-[var(--color-primary)] py-2 text-xs font-black text-white transition-colors hover:bg-[var(--color-primary-strong)]">Queue poll</button>
              </div>
            )}

            <div className="space-y-2">
              {stagedAttachment && (
                <div className="mb-2 flex w-fit items-center gap-3 rounded-2xl border theme-border bg-[var(--color-surface-alt)] p-2 pr-4 shadow-sm">
                  {stagedAttachment.type === 'image' && <img src={stagedAttachment.url} alt="Staged" className="h-10 w-10 rounded-lg object-cover" />}
                  {stagedAttachment.type === 'pdf' && <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-500"><PdfIcon className="h-5 w-5" /></div>}
                  {stagedAttachment.type === 'poll' && <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-primary-bg)] text-[var(--color-primary)]"><BarChart2 className="h-5 w-5" /></div>}
                  <div className="flex flex-col">
                    <span className="text-[11px] font-bold theme-text">{stagedAttachment.fileName || (stagedAttachment.type === 'poll' ? 'Interactive poll' : 'Media')}</span>
                    <span className="text-[9px] font-bold uppercase tracking-[0.18em] theme-muted">{stagedAttachment.type} ready {stagedAttachment.fileSize ? `(${stagedAttachment.fileSize})` : ''}</span>
                  </div>
                  <button onClick={() => setStagedAttachment(null)} className="ml-4 theme-muted hover:theme-text"><X className="h-4 w-4" /></button>
                </div>
              )}

              <div className="flex items-end gap-3 rounded-[24px] border theme-border bg-[var(--color-surface-alt)] p-2 shadow-[0_10px_25px_rgba(15,23,42,0.04)]">
                <div className="relative" ref={attachmentMenuRef}>
                  <button
                    onClick={() => setShowAttachmentMenu(!showAttachmentMenu)}
                    className={`mb-0.5 rounded-xl p-2.5 transition-all ${showAttachmentMenu ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface)] text-[var(--color-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-primary)]'}`}
                  >
                    <Plus className={`h-5 w-5 transition-transform ${showAttachmentMenu ? 'rotate-45' : ''}`} />
                  </button>

                  {showAttachmentMenu && (
                    <div className="absolute bottom-full left-0 z-50 mb-2 w-48 overflow-hidden rounded-2xl border theme-border bg-[var(--color-surface)] shadow-xl">
                      <div className="p-1">
                        <button onClick={() => triggerFileUpload('image')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold theme-text transition-colors hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-primary)]">
                          <ImageIcon className="h-4 w-4" /> Upload image
                        </button>
                        <button onClick={() => triggerFileUpload('pdf')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold theme-text transition-colors hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-primary)]">
                          <PdfIcon className="h-4 w-4" /> Document / PDF
                        </button>
                        <button onClick={handleStartPollDraft} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold theme-text transition-colors hover:bg-[var(--color-surface-alt)] hover:text-[var(--color-primary)]">
                          <BarChart2 className="h-4 w-4" /> Create poll
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <textarea
                  rows={1}
                  placeholder={`Message ${activeChat?.name?.split(' ')[0] ?? 'User'}...`}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-full max-h-32 resize-none bg-transparent py-3 text-sm font-semibold outline-none custom-scrollbar"
                  style={{ minHeight: '40px' }}
                />

                <button
                  onClick={handleSendMessage}
                  disabled={!messageInput.trim() && !stagedAttachment}
                  className={`mb-0.5 flex items-center justify-center rounded-xl p-2.5 shadow-sm transition-all ${messageInput.trim().length > 0 || stagedAttachment ? 'bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-strong)]' : 'cursor-not-allowed bg-[var(--color-surface)] text-[var(--color-muted)]'}`}
                >
                  <Send className="ml-0.5 h-4 w-4" />
                </button>
              </div>
            </div>

            {aiDraft && (
              <div className="mt-2 pl-2 text-left">
                <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.16em] theme-muted">
                  💡 Hint: Press <kbd className="rounded border theme-border bg-[var(--color-surface)] px-1.5 py-0.5 font-mono theme-text">Tab</kbd> to append instantly
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center theme-surface min-w-0 text-center p-8 border-r theme-border">
          <MessageSquareText className="w-12 h-12 text-slate-200 mb-3" />
          <p className="text-slate-900 font-extrabold text-base tracking-tight">Your Communication Workspace</p>
          <p className="text-slate-400 font-medium text-xs max-w-xs mt-1 leading-relaxed">
            Select an unread channel log row from the left panel column context layout or create a clean thread vector structure frame with a connection.
          </p>
        </div>
      )}

      {/* =====================================================================
          RIGHT PANE: DYNAMIC RESOLVED TARGET CONTEXT META
         ===================================================================== */}
      {activeChat && (
        <div className="hidden w-[320px] shrink-0 flex-col border-l theme-border bg-[linear-gradient(180deg,var(--color-surface),var(--color-surface-alt))] xl:flex">
          <div className="flex flex-col items-center overflow-hidden border-b theme-border px-6 pb-6 pt-8 text-center">
            <div className={`mb-4 flex h-20 w-20 items-center justify-center rounded-[24px] bg-gradient-to-br ${activeChat.avatarGradient || 'from-slate-400 to-slate-500'} border-4 border-[var(--color-surface)] text-2xl font-black text-white shadow-lg`}>
              {activeChat?.name?.charAt(0) ?? '?'}
            </div>
            <h3 className="text-base font-black theme-text">{activeChat.name}</h3>
            <p className="mt-1 max-w-[200px] text-xs font-bold leading-normal theme-muted">{activeChat.role}</p>
            <div className="mt-3 rounded-xl border theme-border bg-[var(--color-surface)] px-3 py-1 text-[10px] font-black uppercase tracking-[0.24em] theme-muted">
              {activeChat.company}
            </div>
          </div>

          <div className="space-y-4 overflow-y-auto p-5 custom-scrollbar">
            {isRecruiterOrAdmin && (
              <div className="space-y-3 rounded-[24px] border border-[var(--color-primary)]/15 bg-[var(--color-primary-bg)] p-4 shadow-sm">
                <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.24em] text-[var(--color-primary)]">
                  <Wand2 className="h-3.5 w-3.5" /> Guidance toolkit
                </h4>
                <div className="grid grid-cols-1 gap-2">
                  <button onClick={() => handleInjectGuidance('Hi! Your profile looks great. Could you please send over an updated copy of your resume for our team to review?')} className="flex items-center justify-between rounded-xl border border-[var(--color-primary)]/15 bg-[var(--color-surface)] px-3 py-2 text-left text-xs font-bold theme-text transition-colors hover:border-[var(--color-primary)]/30 hover:text-[var(--color-primary)]">
                    Request resume <ArrowRightCircle className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                  </button>
                  <button onClick={() => handleInjectGuidance('We would love to move you forward to the technical screening phase. Please let me know your availability for next week.')} className="flex items-center justify-between rounded-xl border border-[var(--color-primary)]/15 bg-[var(--color-surface)] px-3 py-2 text-left text-xs font-bold theme-text transition-colors hover:border-[var(--color-primary)]/30 hover:text-[var(--color-primary)]">
                    Schedule screen <ArrowRightCircle className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                  </button>
                  <button onClick={() => handleInjectGuidance('Thank you for your time. At this moment we have decided to move forward with other candidates, but we will keep your profile on file.')} className="flex items-center justify-between rounded-xl border border-[var(--color-danger)]/15 bg-[var(--color-surface)] px-3 py-2 text-left text-xs font-bold theme-text transition-colors hover:border-[var(--color-danger)]/30 hover:text-[var(--color-danger)]">
                    Send rejection <ArrowRightCircle className="h-3.5 w-3.5 text-[var(--color-danger)]" />
                  </button>
                </div>
              </div>
            )}

            {activeChat?.jobContext?.title && (
              <div className="space-y-3.5 rounded-[24px] border theme-border bg-[var(--color-surface)] p-4 shadow-sm">
                <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.24em] theme-muted">
                  <Briefcase className="h-3.5 w-3.5 text-[var(--color-primary)]" /> Role card
                </h4>
                <div className="rounded-xl border theme-border bg-[var(--color-surface-alt)] p-2 text-xs font-bold leading-snug theme-text">
                  {activeChat.jobContext.title}
                </div>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="theme-muted">Pipeline status</span>
                  <span className="rounded-md border border-[var(--color-primary)]/15 bg-[var(--color-primary-bg)] px-2 py-0.5 text-[var(--color-primary)]">{activeChat.jobContext.status || 'Discussions'}</span>
                </div>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="theme-muted">Salary target</span>
                  <span className="theme-text">{activeChat.jobContext.salary || 'Competitive'}</span>
                </div>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="theme-muted">Work setup</span>
                  <span className="theme-text">{activeChat.jobContext.location || 'Distributed'}</span>
                </div>
              </div>
            )}

            {activeChat?.jobContext?.nextStep && (
              <div className="space-y-3 rounded-[24px] border border-[var(--color-warning)]/15 bg-[var(--color-warning-bg)] p-4 shadow-sm">
                <h4 className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.24em] text-[var(--color-warning)]">
                  <Calendar className="h-3.5 w-3.5" /> Next milestone
                </h4>
                <p className="rounded-xl border border-[var(--color-warning)]/15 bg-[var(--color-surface)] p-2.5 text-xs font-bold leading-relaxed theme-text">
                  {activeChat.jobContext.nextStep}
                </p>
                <button className="w-full rounded-xl bg-[var(--color-warning)] px-3 py-2 text-[11px] font-black text-white transition-colors hover:bg-[var(--color-warning)]/90">
                  Sync calendar
                </button>
              </div>
            )}

            <div className="flex items-start gap-2.5 rounded-[24px] border theme-border bg-[var(--color-surface)] p-4 text-[11px] font-medium leading-relaxed theme-muted">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]" />
              <p>End-to-end transport layer encryption and context tracking are active across this conversation tunnel.</p>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          NEW CHAT MULTI-ROW CONNECTION DIALOG OVERLAY (ATS SUPPORTED)
         ===================================================================== */}
      {showNewChatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/30 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="theme-surface rounded-3xl border theme-border shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[600px] animate-in zoom-in-95 duration-150">
            
            <div className="p-5 border-b theme-border theme-panel/80 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600" />
                <h3 className="font-black text-slate-900 text-sm uppercase tracking-wide">Start Conversation</h3>
              </div>
              <button 
                onClick={() => { setShowNewChatModal(false); setConnectionSearch(''); }} 
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:theme-input/80 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isRecruiterOrAdmin && (
              <div className="flex border-b theme-border px-4 pt-3 gap-6 bg-[var(--color-surface-alt)]/30">
                <button 
                  onClick={() => setModalTab('network')} 
                  className={`pb-2.5 text-xs font-black transition-colors ${modalTab === 'network' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500 hover:text-slate-800 border-b-2 border-transparent'}`}
                >
                  My Network
                </button>
                <button 
                  onClick={() => setModalTab('applicants')} 
                  className={`pb-2.5 text-xs font-black transition-colors flex items-center gap-1.5 ${modalTab === 'applicants' ? 'border-b-2 border-emerald-600 text-emerald-600' : 'text-slate-500 hover:text-slate-800 border-b-2 border-transparent'}`}
                >
                  <FileText className="w-3.5 h-3.5" /> Job Applicants
                </button>
              </div>
            )}

            <div className="p-4 border-b theme-border shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input 
                  type="text" 
                  placeholder={`Search ${modalTab === 'applicants' ? 'applicants...' : 'network connections...'}`}
                  value={connectionSearch} 
                  onChange={(e) => setConnectionSearch(e.target.value)}
                  className="w-full theme-panel border theme-border pl-9 pr-4 py-2.5 rounded-xl outline-none focus:theme-surface focus:border-blue-500 text-xs font-bold text-slate-800"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-1 theme-panel/40 min-h-[250px]">
              {filteredModalUsers.length > 0 ? (
                filteredModalUsers.map(user => (
                  <div 
                    key={user.id} 
                    onClick={() => handleStartChatWithUser(user.id)}
                    className="flex items-center gap-3 p-3 rounded-xl hover:theme-surface hover:shadow-sm hover:theme-border/60 cursor-pointer transition-all border border-transparent group"
                  >
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${user.avatarGradient || 'from-slate-400 to-slate-600'} flex items-center justify-center text-white font-extrabold text-sm shadow-sm shrink-0`}>
                      {user?.name?.charAt(0) ?? '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-black text-slate-900 truncate group-hover:text-blue-600 transition-colors">{user.name}</h4>
                      <p className={`text-[11px] font-bold truncate mt-0.5 leading-none ${modalTab === 'applicants' ? 'text-emerald-600 bg-emerald-50 w-fit px-1.5 py-0.5 rounded border border-emerald-100' : 'text-slate-400'}`}>
                        {user.role}
                      </p>
                    </div>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity pr-2">
                      <MessageSquareText className="w-4 h-4 text-blue-500" />
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-slate-400 font-bold text-[11px] italic">
                  No {modalTab === 'applicants' ? 'applicants' : 'connections'} match your search criteria.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}