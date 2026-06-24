import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, Phone, Video, MoreVertical, 
  Send, Sparkles, Check, CheckCheck, 
  Briefcase, Calendar, Loader2, SquarePen, Users, X, Image as ImageIcon,
  CheckCircle2, MessageSquareText, ShieldCheck, Zap,
  Wand2, ArrowRightCircle, FileText, Paperclip, FileText as PdfIcon, BarChart2, Plus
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
      <div className="flex items-center justify-center h-[calc(100vh-6rem)] min-h-[750px] w-full bg-[var(--body-bg)] rounded-3xl border theme-border/80 shadow-sm">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] w-full bg-[var(--body-bg)] rounded-3xl border theme-border/60 shadow-[0_12px_40px_rgba(0,0,0,0.03)] overflow-hidden font-sans antialiased">
      
      {/* Hidden File Input for Real Uploads */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        style={{ display: 'none' }} 
      />

      {/* =====================================================================
          LEFT PANE: ENHANCED CONVERSATION TIMELINES
         ===================================================================== */}
      <div className="w-full md:w-[340px] lg:w-[400px] flex flex-col border-r theme-border/80 theme-surface shrink-0">
        
        {/* Workspace Brand Block */}
        <div className="p-6 pb-4 shrink-0 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                Inbox <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">{conversations.length}</span>
              </h2>
            </div>
            <button 
              onClick={() => setShowNewChatModal(true)}
              className="p-3 bg-gradient-to-tr from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-2xl shadow-md shadow-blue-500/10 hover:scale-[1.02] active:scale-98 transition-all"
            >
              <SquarePen className="w-4 h-4" />
            </button>
          </div>
          
          {/* Slick Search Bar Widget */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-blue-600 transition-colors" />
            <input 
              type="text" 
              placeholder="Search conversations..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full theme-panel border theme-border/80 pl-11 pr-4 py-3 rounded-2xl outline-none focus:theme-surface focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 transition-all text-sm font-semibold text-slate-800 placeholder-slate-400"
            />
          </div>

          {/* Micro Filter Chips Row */}
          <div className="flex gap-1.5 pt-1 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: 'All Chats' },
              { id: 'unread', label: 'Unread' },
              { id: 'ai', label: 'AI Agents' }
            ].map(chip => (
              <button
                key={chip.id}
                onClick={() => setActiveFilter(chip.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap border ${
                  activeFilter === chip.id 
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm' 
                    : 'theme-panel text-slate-500 theme-border hover:theme-input hover:text-slate-900'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Log Row Threads Container */}
        <div className="flex-1 overflow-y-auto custom-scrollbar px-3 pb-4 space-y-1 theme-panel/50 pt-2">
          {filteredConversations.map((chat) => {
            const isSelected = activeChatId === chat.id;
            return (
              <div 
                key={chat.id}
                onClick={() => setActiveChatId(chat.id)}
                className={`p-4 rounded-2xl cursor-pointer transition-all duration-200 flex gap-4 items-start relative border ${
                  isSelected 
                    ? 'theme-surface shadow-md shadow-slate-200/50 theme-border/60 ring-1 ring-slate-100' 
                    : 'border-transparent hover:theme-surface/60 hover:theme-border/30'
                }`}
              >
                {isSelected && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-10 bg-blue-600 rounded-r-full shadow-md shadow-blue-500/50"></div>
                )}

                <div className="relative shrink-0 mt-0.5">
                  <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${chat.avatarGradient || 'from-slate-400 to-slate-500'} flex items-center justify-center text-white font-extrabold text-base shadow-sm`}>
                    {chat?.name?.charAt(0) ?? '?'}
                  </div>
                  {chat.isOnline && (
                    <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full"></div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-0.5">
                    <h3 className={`font-extrabold truncate text-sm flex items-center gap-1.5 ${isSelected ? 'text-blue-600' : 'text-slate-800'}`}>
                      {chat.name} {chat.isAiChat && <Zap className="w-3 h-3 text-purple-500 fill-purple-500 shrink-0" />}
                    </h3>
                    <span className={`text-[11px] font-bold shrink-0 ml-2 ${(chat?.unreadCount ?? 0) > 0 ? 'text-blue-600' : 'text-slate-400'}`}>
                      {chat.timestamp}
                    </span>
                  </div>
                  
                  {chat.jobContext?.title ? (
                    <div className="flex items-center gap-1 mb-1">
                      <Briefcase className="w-3 h-3 text-indigo-500" />
                      <p className="text-[10px] font-bold text-indigo-600 truncate uppercase tracking-wider bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100 w-fit">
                        {chat.jobContext.title}
                      </p>
                    </div>
                  ) : (
                    <p className="text-[10px] font-bold text-slate-400 mb-1 truncate uppercase tracking-wider">
                      {chat.company}
                    </p>
                  )}

                  <p className={`text-xs truncate leading-relaxed ${(chat?.unreadCount ?? 0) > 0 ? 'font-black text-slate-900' : 'font-medium text-slate-500'}`}>
                    {chat.lastMessage}
                  </p>
                </div>

                {(chat?.unreadCount ?? 0) > 0 && (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 bg-blue-600 text-white text-[10px] font-black rounded-xl flex items-center justify-center shadow-sm">
                    {chat.unreadCount}
                  </div>
                )}
              </div>
            );
          })}
          {filteredConversations.length === 0 && (
            <div className="text-center py-12 text-slate-400 font-bold text-xs p-6">
              No messaging channels found matching filter settings.
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          MIDDLE PANE: ACTIVE WORKSPACE FEED FLOW
         ===================================================================== */}
      {activeChat ? (
        <div className="flex-1 flex flex-col theme-surface min-w-0">
          
          <div className="h-[80px] px-8 border-b theme-border/60 flex items-center justify-between shrink-0 theme-surface/95 backdrop-blur-md z-10">
            <div className="flex items-center gap-4">
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${activeChat.avatarGradient || 'from-slate-400 to-slate-500'} flex items-center justify-center text-white font-black text-base shadow-sm`}>
                {activeChat?.name?.charAt(0) ?? '?'}
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900 leading-tight flex items-center gap-1.5">
                  {activeChat.name} {activeChat.isAiChat && <Sparkles className="w-3.5 h-3.5 text-purple-500" />}
                </h2>
                <p className="text-xs font-semibold text-slate-400 mt-1 flex items-center gap-1">
                  {activeChat.role} at <span className="font-extrabold text-slate-600">{activeChat.company}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 border theme-border rounded-xl transition-all shadow-sm">
                <Phone className="w-4 h-4" />
              </button>
              <button className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 border theme-border rounded-xl transition-all shadow-sm">
                <Video className="w-4 h-4" />
              </button>
              <div className="w-px h-6 bg-[var(--color-surface-alt)] mx-1"></div>
              <button className="p-2 text-slate-400 hover:text-slate-900 hover:theme-panel rounded-xl transition-all">
                <MoreVertical className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-8 space-y-4 theme-panel/50 relative">
            {activeMessages.map((msg) => {
              const isMe = msg.sender === 'me';
              
              return (
                <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                  <div className={`max-w-[70%] xl:max-w-[55%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    
                    <div className={`text-[14px] font-medium leading-relaxed shadow-sm rounded-2xl relative group ${
                      isMe 
                        ? 'bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-tr-sm' 
                        : 'theme-surface border theme-border text-slate-800 rounded-tl-sm'
                    }`}>
                      
                      <div className="p-4 space-y-2">
                        {msg.attachment?.type === 'image' && (
                          <div className="overflow-hidden rounded-xl border border-white/20 shadow-inner">
                            <img src={msg.attachment.url} alt="Attached Media" className="w-full max-h-60 object-cover hover:scale-105 transition-transform duration-500 cursor-pointer" />
                          </div>
                        )}
                        
                        {msg.attachment?.type === 'pdf' && (
                          <div className={`flex items-center gap-3 p-3 rounded-xl border ${isMe ? 'bg-black/10 border-white/20' : 'bg-slate-50 border-slate-200'}`}>
                            <div className={`p-2 rounded-lg ${isMe ? 'bg-white/20' : 'bg-red-100 text-red-600'}`}>
                              <PdfIcon className="w-6 h-6" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-sm truncate">{msg.attachment.fileName}</p>
                              <p className={`text-[10px] uppercase font-bold ${isMe ? 'text-blue-100' : 'text-slate-400'}`}>{msg.attachment.fileSize} • Document</p>
                            </div>
                          </div>
                        )}

                        {msg.attachment?.type === 'poll' && msg.attachment.pollData && (
                          <div className={`p-4 rounded-xl border w-full min-w-[250px] ${isMe ? 'bg-black/10 border-white/20' : 'bg-slate-50 border-slate-200'}`}>
                            <div className="flex items-center gap-2 mb-3">
                              <BarChart2 className="w-4 h-4" />
                              <h4 className="font-bold text-sm">{msg.attachment.pollData.question}</h4>
                            </div>
                            <div className="space-y-2">
                              {msg.attachment.pollData.options.map(opt => (
                                <button key={opt.id} className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-semibold transition-all border ${
                                  isMe ? 'bg-white/10 hover:bg-white/20 border-white/20' : 'bg-white hover:bg-slate-100 border-slate-200 hover:border-blue-300'
                                }`}>
                                  {opt.text}
                                </button>
                              ))}
                            </div>
                            <p className={`text-[10px] font-bold mt-3 text-right ${isMe ? 'text-blue-100' : 'text-slate-400'}`}>
                              {msg.attachment.pollData.totalVotes} votes
                            </p>
                          </div>
                        )}

                        {msg.text && (
                          <p className={msg.attachment ? "pt-2" : ""}>{msg.text}</p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-1.5 mt-1.5 px-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {msg.time}
                      {isMe && (
                        <span className="ml-0.5">
                          {msg.status === 'read' ? <CheckCheck className="w-3.5 h-3.5 text-blue-500" /> : <Check className="w-3.5 h-3.5" />}
                        </span>
                      )}
                    </div>

                  </div>
                </div>
              );
            })}

            {isDraftLoading && (
              <div className="flex justify-start animate-pulse">
                <div className="theme-surface border theme-border p-4 rounded-2xl rounded-tl-sm shadow-sm flex items-center gap-2 text-xs font-bold text-slate-400">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-500" /> 
                  GlobalKonnect Engine indexing historical contexts...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-6 theme-surface border-t theme-border/80 shrink-0">
            
            {!stagedAttachment && !isDraftingPoll && (
              <div className="mb-3 flex items-center gap-2 h-8">
                {!aiDraft && !activeChat.isAiChat && (
                  <button 
                    onClick={handleGenerateDraft}
                    disabled={isDraftLoading}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200/60 text-xs font-bold rounded-xl transition-colors disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5 fill-purple-200" /> Generate AI Smart Draft
                  </button>
                )}
                {aiDraft && (
                  <button 
                    onClick={() => { setMessageInput(aiDraft); setAiDraft(''); }}
                    className="flex items-center gap-2 px-3 py-1 bg-indigo-600 text-white text-xs font-bold rounded-full hover:bg-indigo-700 transition-colors shadow-sm animate-in zoom-in-95"
                  >
                    <Zap className="w-3 h-3 fill-white" /> Apply Autocomplete Chip: "{aiDraft.length > 40 ? aiDraft.substring(0, 40) + '...' : aiDraft}"
                  </button>
                )}
              </div>
            )}

            {isDraftingPoll && (
              <div className="mb-3 p-4 theme-panel border theme-border rounded-2xl animate-in slide-in-from-bottom-2 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5"><BarChart2 className="w-4 h-4 text-blue-500"/> Create Poll</h4>
                  <button onClick={() => setIsDraftingPoll(false)} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4"/></button>
                </div>
                <input 
                  type="text" placeholder="Ask a question..." value={pollDraft.question} onChange={e => setPollDraft({...pollDraft, question: e.target.value})}
                  className="w-full text-sm p-2 rounded-xl border theme-border outline-none focus:border-blue-500 bg-white"
                />
                <div className="flex gap-2">
                  <input type="text" placeholder="Option 1" value={pollDraft.opt1} onChange={e => setPollDraft({...pollDraft, opt1: e.target.value})} className="w-1/2 text-sm p-2 rounded-xl border theme-border outline-none focus:border-blue-500 bg-white" />
                  <input type="text" placeholder="Option 2" value={pollDraft.opt2} onChange={e => setPollDraft({...pollDraft, opt2: e.target.value})} className="w-1/2 text-sm p-2 rounded-xl border theme-border outline-none focus:border-blue-500 bg-white" />
                </div>
                <button onClick={savePollDraft} className="w-full bg-blue-600 text-white text-xs font-bold py-2 rounded-xl hover:bg-blue-700 transition-colors">Queue Poll</button>
              </div>
            )}

            <div className="space-y-2">
              
              {stagedAttachment && (
                <div className="flex items-center gap-3 theme-panel border theme-border p-2 pr-4 rounded-xl w-fit relative animate-in slide-in-from-bottom-2 mb-2">
                  {stagedAttachment.type === 'image' && <img src={stagedAttachment.url} alt="Staged" className="w-10 h-10 object-cover rounded-md" />}
                  {stagedAttachment.type === 'pdf' && <div className="w-10 h-10 bg-red-50 text-red-500 rounded-md flex items-center justify-center"><PdfIcon className="w-5 h-5"/></div>}
                  {stagedAttachment.type === 'poll' && <div className="w-10 h-10 bg-blue-50 text-blue-500 rounded-md flex items-center justify-center"><BarChart2 className="w-5 h-5"/></div>}
                  
                  <div className="flex flex-col">
                    <span className="text-[11px] font-bold text-slate-700">
                      {stagedAttachment.fileName || (stagedAttachment.type === 'poll' ? 'Interactive Poll' : 'Media')}
                    </span>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{stagedAttachment.type} Ready {stagedAttachment.fileSize ? `(${stagedAttachment.fileSize})` : ''}</span>
                  </div>
                  <button onClick={() => setStagedAttachment(null)} className="ml-4 text-slate-400 hover:text-slate-600"><X className="w-4 h-4"/></button>
                </div>
              )}

              <div className="flex items-end gap-3 theme-panel border theme-border p-2 pl-2 rounded-2xl focus-within:theme-surface focus-within:ring-4 focus-within:ring-blue-500/5 focus-within:border-blue-500 transition-all relative">
                
                <div className="relative" ref={attachmentMenuRef}>
                  <button 
                    onClick={() => setShowAttachmentMenu(!showAttachmentMenu)}
                    className={`p-2 rounded-xl transition-colors mb-0.5 ${showAttachmentMenu ? 'bg-blue-50 text-blue-600' : 'text-slate-400 hover:text-slate-600 hover:bg-[var(--color-surface-alt)]/60'}`}
                  >
                    <Plus className={`w-5 h-5 transition-transform ${showAttachmentMenu ? 'rotate-45' : ''}`} />
                  </button>

                  {showAttachmentMenu && (
                    <div className="absolute bottom-full left-0 mb-2 w-48 bg-white border theme-border rounded-2xl shadow-xl overflow-hidden z-50 animate-in slide-in-from-bottom-2 zoom-in-95">
                      <div className="p-1">
                        <button onClick={() => triggerFileUpload('image')} className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-blue-600 rounded-xl transition-colors">
                          <ImageIcon className="w-4 h-4" /> Upload Image
                        </button>
                        <button onClick={() => triggerFileUpload('pdf')} className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-red-500 rounded-xl transition-colors">
                          <PdfIcon className="w-4 h-4" /> Document / PDF
                        </button>
                        <button onClick={handleStartPollDraft} className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-indigo-600 rounded-xl transition-colors">
                          <BarChart2 className="w-4 h-4" /> Create Poll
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
                  className="w-full max-h-32 bg-transparent outline-none resize-none py-3 text-slate-900 font-semibold text-sm placeholder-slate-400 custom-scrollbar"
                  style={{ minHeight: '40px' }}
                />
                
                <button 
                  onClick={handleSendMessage}
                  disabled={!messageInput.trim() && !stagedAttachment}
                  className={`p-2.5 rounded-xl shadow-sm transition-all mb-0.5 flex items-center justify-center ${
                    messageInput.trim().length > 0 || stagedAttachment
                      ? 'bg-blue-600 text-white hover:bg-blue-700 hover:scale-[1.03] active:scale-97' 
                      : 'bg-[var(--color-surface-alt)] text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Send className="w-4 h-4 ml-0.5" />
                </button>
              </div>
            </div>

            {aiDraft && (
              <div className="text-left pl-2 mt-2">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  💡 Hint: Press <kbd className="px-1.5 py-0.5 theme-input border theme-border rounded text-slate-500 font-mono">Tab</kbd> to append instantly onto field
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
        <div className="hidden xl:flex w-[320px] flex-col border-l theme-border/80 theme-surface shrink-0 overflow-y-auto custom-scrollbar animate-in slide-in-from-right-4 duration-300">
          <div className="relative pt-10 px-6 pb-6 flex flex-col items-center text-center border-b theme-border theme-surface overflow-hidden">
            <div className={`absolute top-0 right-0 w-64 h-64 bg-gradient-to-br ${activeChat.avatarGradient || 'from-slate-400 to-slate-500'} opacity-5 blur-3xl -mt-10 -mr-10 rounded-full pointer-events-none`}></div>
            
            <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${activeChat.avatarGradient || 'from-slate-400 to-slate-500'} flex items-center justify-center text-white font-black text-2xl shadow-md mb-4 z-10 border-4 border-white ring-1 ring-slate-100`}>
              {activeChat?.name?.charAt(0) ?? '?'}
            </div>
            
            <h3 className="text-base font-black text-slate-900 z-10 leading-snug">{activeChat.name}</h3>
            <p className="text-xs font-bold text-slate-400 mt-1 z-10 max-w-[200px] leading-normal">{activeChat.role}</p>
            
            <div className="mt-3 text-[10px] font-black uppercase text-slate-500 tracking-wider theme-panel border theme-border/60 px-3 py-1 rounded-lg z-10">
              {activeChat.company}
            </div>
          </div>

          <div className="p-5 space-y-4">
            
            {isRecruiterOrAdmin && (
              <div className="bg-blue-50/50 p-4 border border-blue-200/60 rounded-2xl space-y-3 shadow-sm">
                <h4 className="font-extrabold text-blue-900 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Wand2 className="w-3.5 h-3.5 text-blue-600" /> Guidance Toolkit
                </h4>
                <div className="grid grid-cols-1 gap-2">
                  <button 
                    onClick={() => handleInjectGuidance("Hi! Your profile looks great. Could you please send over an updated copy of your resume for our team to review?")}
                    className="flex items-center justify-between px-3 py-2 theme-surface border border-blue-100 rounded-xl text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-colors text-left"
                  >
                    Request Resume <ArrowRightCircle className="w-3.5 h-3.5 text-blue-400" />
                  </button>
                  <button 
                    onClick={() => handleInjectGuidance("We would love to move you forward to the technical screening phase. Please let me know your availability for next week.")}
                    className="flex items-center justify-between px-3 py-2 theme-surface border border-blue-100 rounded-xl text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-colors text-left"
                  >
                    Schedule Screen <ArrowRightCircle className="w-3.5 h-3.5 text-blue-400" />
                  </button>
                  <button 
                    onClick={() => handleInjectGuidance("Thank you for your time. At this moment we have decided to move forward with other candidates, but we will keep your profile on file.")}
                    className="flex items-center justify-between px-3 py-2 theme-surface border border-blue-100 rounded-xl text-xs font-bold text-slate-700 hover:border-red-300 hover:text-red-600 transition-colors text-left"
                  >
                    Send Rejection <ArrowRightCircle className="w-3.5 h-3.5 text-red-400" />
                  </button>
                </div>
              </div>
            )}

            {activeChat?.jobContext?.title && (
              <div className="theme-panel/50 p-4 border theme-border/60 rounded-2xl space-y-3.5">
                <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-blue-500" /> Role Sourcing Card
                </h4>
                <div className="text-xs font-bold text-slate-700 leading-snug theme-surface border theme-border/40 p-2 rounded-xl shadow-inner mb-2">
                  {activeChat.jobContext.title}
                </div>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-400">Pipeline Status</span>
                  <span className="font-extrabold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                    {activeChat.jobContext.status || 'Discussions'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-400">Salary Target</span>
                  <span className="font-bold text-slate-800">{activeChat.jobContext.salary || 'Competitive'}</span>
                </div>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-400">Work Setup</span>
                  <span className="font-bold text-slate-800">{activeChat.jobContext.location || 'Distributed'}</span>
                </div>
              </div>
            )}

            {activeChat?.jobContext?.nextStep && (
              <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-200/60 shadow-sm space-y-3">
                <h4 className="font-extrabold text-amber-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-600" /> Next Milestone
                </h4>
                <p className="text-amber-800 font-bold text-xs leading-relaxed theme-surface/80 p-2.5 border border-amber-200/40 rounded-xl shadow-inner">
                  {activeChat.jobContext.nextStep}
                </p>
                <button className="w-full bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-black py-2 rounded-xl transition-colors shadow-sm">
                  Synchronize Google Calendar
                </button>
              </div>
            )}

            <div className="p-4 theme-panel border theme-border/60 rounded-2xl flex gap-2.5 items-start text-slate-400 text-[11px] font-medium leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <p>End-to-end transport layer context tracking encryption is active across this direct communication tunnel frame.</p>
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