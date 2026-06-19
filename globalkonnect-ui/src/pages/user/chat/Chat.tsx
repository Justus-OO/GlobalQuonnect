import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, Phone, Video, MoreVertical, 
  Send, Sparkles, Check, CheckCheck, 
  Briefcase, Calendar, Loader2, SquarePen, Users, X, Image as ImageIcon,
  CheckCircle2, MessageSquareText, ShieldCheck, Zap,
  Wand2, ArrowRightCircle
} from 'lucide-react';
import { messagesService } from '../../../api/messages.service';
import type { Conversation, Message } from '../../../api/messages.service';

interface ConnectionUser {
  id: string;
  name: string;
  role: string;
  avatarGradient: string;
}

export default function MessagingInterface() {
  // --- Current User Context ---
  const userRole = localStorage.getItem('role') || 'seeker';
  const isRecruiterOrAdmin = userRole === 'recruiter' || userRole === 'admin' || userRole === 'su';

  // --- Live Data States ---
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [connections, setConnections] = useState<ConnectionUser[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [activeMessages, setActiveMessages] = useState<Message[]>([]);
  
  // --- UI Control States ---
  const [isLoading, setIsLoading] = useState(true);
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [connectionSearch, setConnectionSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread' | 'ai'>('all');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  
  // --- AI Suggestion States ---
  const [aiDraft, setAiDraft] = useState<string>('');
  const [isDraftLoading, setIsDraftLoading] = useState(false);

  // --- Refs ---
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const activeChatIdRef = useRef<string | null>(null);

  // Sync ref with state so WebSocket closures can access the current active chat
  useEffect(() => {
    activeChatIdRef.current = activeChatId;
  }, [activeChatId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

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
      } catch (e) {
        console.error("Failed to load followed connections", e);
      } finally {
        setIsLoading(false);
      }
    };

    initializeData();

    // --- WEBSOCKET INITIALIZATION ---
    const token = localStorage.getItem('token');
    // Determine protocol based on current environment (wss for https, ws for http)
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    // Replace with your actual backend WS endpoint path
    const wsUrl = `${wsProtocol}//${window.location.host}/api/ws?token=${token}`; 

    try {
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          
          if (payload.Type === 'NEW_MESSAGE') {
            const incomingMessage = payload.Message;
            const targetConversationId = payload.ConversationID;

            // If the message belongs to the currently open chat, append it instantly
            if (activeChatIdRef.current === targetConversationId) {
              setActiveMessages((prev) => [...prev, incomingMessage]);
              scrollToBottom();
              
              // Optionally mark it as read immediately via API here
              // messagesService.markAsRead(targetConversationId);
            } 
            
            // Regardless of whether it's the active chat, refresh the left sidebar 
            // to update unread counts and move the conversation to the top
            fetchThreads(false);
          }
        } catch (err) {
          console.error("Failed to parse incoming WebSocket message:", err);
        }
      };

      wsRef.current.onclose = () => {
        console.warn("WebSocket disconnected. Implement reconnection logic if needed.");
      };

    } catch (err) {
      console.error("Failed to initialize WebSocket:", err);
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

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
    setAttachedImage(null);
    
    // We no longer need the setInterval polling here! 
    // The WebSocket will push new messages directly to the activeMessages state.
  }, [activeChatId]);

  // --- Image Simulated Attachment Trigger ---
  const handleSimulateAttachment = () => {
    setAttachedImage("https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600&auto=format&fit=crop");
  };

  // --- Context Handlers ---
  const handleSendMessage = async () => {
    if ((!messageInput.trim() && !attachedImage) || !activeChatId) return;
    
    const textToSend = messageInput;
    setMessageInput('');
    setAiDraft('');
    setAttachedImage(null);

    const tempMsg: Message = {
      id: Date.now().toString(),
      sender: 'me',
      text: attachedImage ? `[Sent an Image Attachment] ${textToSend}` : textToSend,
      time: 'Just now',
      status: 'delivered'
    };
    
    setActiveMessages(prev => [...prev, tempMsg]);
    scrollToBottom();

    try {
      await messagesService.sendMessage(activeChatId, tempMsg.text);
      // We don't fetch threads here because the WebSocket will ping us if the server alters the thread
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  const handleStartChatWithConnection = async (targetUserId: string) => {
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

  // --- Recruiter Action Trigger ---
  const handleInjectGuidance = (template: string) => {
    setMessageInput(template);
    // Optionally focus the input ref here if you add one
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
  
  // Advanced Multi-Segment Thread Filters
  const filteredConversations = conversations.filter(c => {
    const matchesSearch = c?.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          c?.company?.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (activeFilter === 'unread') return (c?.unreadCount ?? 0) > 0;
    if (activeFilter === 'ai') return c?.isAiChat;
    return true;
  });

  const filteredConnections = connections.filter(conn => 
    conn?.name?.toLowerCase().includes(connectionSearch.toLowerCase()) ||
    conn?.role?.toLowerCase().includes(connectionSearch.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-6rem)] min-h-[750px] w-full bg-[var(--body-bg)] rounded-3xl border border-slate-200/80 shadow-sm">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] w-full bg-[var(--body-bg)] rounded-3xl border border-slate-200/60 shadow-[0_12px_40px_rgba(0,0,0,0.03)] overflow-hidden font-sans antialiased">
      
      {/* =====================================================================
          LEFT PANE: ENHANCED CONVERSATION TIMELINES
         ===================================================================== */}
      <div className="w-full md:w-[340px] lg:w-[400px] flex flex-col border-r border-slate-200/80 bg-white shrink-0">
        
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
              className="w-full bg-slate-50 border border-slate-200/80 pl-11 pr-4 py-3 rounded-2xl outline-none focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 transition-all text-sm font-semibold text-slate-800 placeholder-slate-400"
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
                    : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Log Row Threads Container */}
        <div className="flex-1 overflow-y-auto custom-scrollbar px-3 pb-4 space-y-1 bg-slate-50/50 pt-2">
          {filteredConversations.map((chat) => {
            const isSelected = activeChatId === chat.id;
            return (
              <div 
                key={chat.id}
                onClick={() => setActiveChatId(chat.id)}
                className={`p-4 rounded-2xl cursor-pointer transition-all duration-200 flex gap-4 items-start relative border ${
                  isSelected 
                    ? 'bg-white shadow-md shadow-slate-200/50 border-slate-200/60 ring-1 ring-slate-100' 
                    : 'border-transparent hover:bg-white/60 hover:border-slate-200/30'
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
  
  {/* --- NEW: Show Linked Job Title if it exists, otherwise fallback to Company --- */}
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
        <div className="flex-1 flex flex-col bg-white min-w-0">
          
          {/* Header Action Row */}
          <div className="h-[80px] px-8 border-b border-slate-200/60 flex items-center justify-between shrink-0 bg-white/95 backdrop-blur-md z-10">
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
              <button className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 rounded-xl transition-all shadow-sm">
                <Phone className="w-4 h-4" />
              </button>
              <button className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 rounded-xl transition-all shadow-sm">
                <Video className="w-4 h-4" />
              </button>
              <div className="w-px h-6 bg-slate-200 mx-1"></div>
              <button className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all">
                <MoreVertical className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive Core Message List Stream */}
          <div className="flex-1 overflow-y-auto p-8 space-y-4 bg-slate-50/50 relative">
            {activeMessages.map((msg) => {
              const isMe = msg.sender === 'me';
              return (
                <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                  <div className={`max-w-[70%] xl:max-w-[55%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    
                    <div className={`p-4 text-[14px] font-medium leading-relaxed shadow-sm rounded-2xl relative group ${
                      isMe 
                        ? 'bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-tr-sm' 
                        : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm'
                    }`}>
                      {msg.text.includes("[Sent an Image Attachment]") ? (
                        <div className="space-y-2">
                          <img 
                            src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600&auto=format&fit=crop" 
                            alt="Attachment File" 
                            className="rounded-xl w-full max-h-40 object-cover border border-white/20 shadow-inner"
                          />
                          <p>{msg.text.replace("[Sent an Image Attachment]", "")}</p>
                        </div>
                      ) : (
                        msg.text
                      )}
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

            {/* Simulated Live Async Agent Typing Engine UI Bubble */}
            {isDraftLoading && (
              <div className="flex justify-start animate-pulse">
                <div className="bg-white border border-slate-200 p-4 rounded-2xl rounded-tl-sm shadow-sm flex items-center gap-2 text-xs font-bold text-slate-400">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-500" /> 
                  GlobalKonnect Engine indexing historical contexts...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Secure Interactive Prompt Block Footer */}
          <div className="p-6 bg-white border-t border-slate-200/80 shrink-0">
            
            {/* AI Assist Module Row Wrapper */}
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

            {/* Textarea Processing Box */}
            <div className="space-y-2">
              {attachedImage && (
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-2 rounded-xl w-fit relative animate-in slide-in-from-bottom-2">
                  <img src={attachedImage} alt="Simulated File" className="w-10 h-10 object-cover rounded-md" />
                  <span className="text-[11px] font-bold text-slate-500 pr-6">image_attachment.jpg</span>
                  <button onClick={() => setAttachedImage(null)} className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold">&times;</button>
                </div>
              )}

              <div className="flex items-end gap-3 bg-slate-50 border border-slate-200 p-2 pl-4 rounded-2xl focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/5 focus-within:border-blue-500 transition-all">
                <button 
                  onClick={handleSimulateAttachment}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-xl transition-colors mb-0.5"
                  title="Simulate Image Attachment"
                >
                  <ImageIcon className="w-5 h-5 text-blue-500" />
                </button>
                
                <textarea 
                  rows={1}
                  placeholder={`Send direct response to ${activeChat?.name?.split(' ')[0] ?? 'User'}...`}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-full max-h-32 bg-transparent outline-none resize-none py-3 text-slate-900 font-semibold text-sm placeholder-slate-400 custom-scrollbar"
                  style={{ minHeight: '40px' }}
                />
                
                <button 
                  onClick={handleSendMessage}
                  disabled={!messageInput.trim() && !attachedImage}
                  className={`p-2.5 rounded-xl shadow-sm transition-all mb-0.5 flex items-center justify-center ${
                    messageInput.trim().length > 0 || attachedImage
                      ? 'bg-blue-600 text-white hover:bg-blue-700 hover:scale-[1.03] active:scale-97' 
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Send className="w-4 h-4 ml-0.5" />
                </button>
              </div>
            </div>

            {aiDraft && (
              <div className="text-left pl-2 mt-2">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  💡 Hint: Press <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-slate-500 font-mono">Tab</kbd> to append instantly onto field
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center bg-white min-w-0 text-center p-8 border-r border-slate-100">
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
        <div className="hidden xl:flex w-[320px] flex-col border-l border-slate-200/80 bg-white shrink-0 overflow-y-auto custom-scrollbar animate-in slide-in-from-right-4 duration-300">
          <div className="relative pt-10 px-6 pb-6 flex flex-col items-center text-center border-b border-slate-100 bg-white overflow-hidden">
            <div className={`absolute top-0 right-0 w-64 h-64 bg-gradient-to-br ${activeChat.avatarGradient || 'from-slate-400 to-slate-500'} opacity-5 blur-3xl -mt-10 -mr-10 rounded-full pointer-events-none`}></div>
            
            <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${activeChat.avatarGradient || 'from-slate-400 to-slate-500'} flex items-center justify-center text-white font-black text-2xl shadow-md mb-4 z-10 border-4 border-white ring-1 ring-slate-100`}>
              {activeChat?.name?.charAt(0) ?? '?'}
            </div>
            
            <h3 className="text-base font-black text-slate-900 z-10 leading-snug">{activeChat.name}</h3>
            <p className="text-xs font-bold text-slate-400 mt-1 z-10 max-w-[200px] leading-normal">{activeChat.role}</p>
            
            <div className="mt-3 text-[10px] font-black uppercase text-slate-500 tracking-wider bg-slate-50 border border-slate-200/60 px-3 py-1 rounded-lg z-10">
              {activeChat.company}
            </div>
          </div>

          <div className="p-5 space-y-4">
            
            {/* --- RECRUITER / ADMIN ACTION PANEL --- */}
            {isRecruiterOrAdmin && (
              <div className="bg-blue-50/50 p-4 border border-blue-200/60 rounded-2xl space-y-3 shadow-sm">
                <h4 className="font-extrabold text-blue-900 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Wand2 className="w-3.5 h-3.5 text-blue-600" /> Guidance Toolkit
                </h4>
                <div className="grid grid-cols-1 gap-2">
                  <button 
                    onClick={() => handleInjectGuidance("Hi! Your profile looks great. Could you please send over an updated copy of your resume for our team to review?")}
                    className="flex items-center justify-between px-3 py-2 bg-white border border-blue-100 rounded-xl text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-colors text-left"
                  >
                    Request Resume <ArrowRightCircle className="w-3.5 h-3.5 text-blue-400" />
                  </button>
                  <button 
                    onClick={() => handleInjectGuidance("We would love to move you forward to the technical screening phase. Please let me know your availability for next week.")}
                    className="flex items-center justify-between px-3 py-2 bg-white border border-blue-100 rounded-xl text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-colors text-left"
                  >
                    Schedule Screen <ArrowRightCircle className="w-3.5 h-3.5 text-blue-400" />
                  </button>
                  <button 
                    onClick={() => handleInjectGuidance("Thank you for your time. At this moment we have decided to move forward with other candidates, but we will keep your profile on file.")}
                    className="flex items-center justify-between px-3 py-2 bg-white border border-blue-100 rounded-xl text-xs font-bold text-slate-700 hover:border-red-300 hover:text-red-600 transition-colors text-left"
                  >
                    Send Rejection <ArrowRightCircle className="w-3.5 h-3.5 text-red-400" />
                  </button>
                </div>
              </div>
            )}

            {/* Application Data Grid Panel Block */}
            {activeChat?.jobContext?.title && (
              <div className="bg-slate-50/50 p-4 border border-slate-200/60 rounded-2xl space-y-3.5">
                <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-blue-500" /> Role Sourcing Card
                </h4>
                <div className="text-xs font-bold text-slate-700 leading-snug bg-white border border-slate-200/40 p-2 rounded-xl shadow-inner mb-2">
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

            {/* Calendar Scheduling Actions */}
            {activeChat?.jobContext?.nextStep && (
              <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-200/60 shadow-sm space-y-3">
                <h4 className="font-extrabold text-amber-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-600" /> Next Milestone
                </h4>
                <p className="text-amber-800 font-bold text-xs leading-relaxed bg-white/80 p-2.5 border border-amber-200/40 rounded-xl shadow-inner">
                  {activeChat.jobContext.nextStep}
                </p>
                <button className="w-full bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-black py-2 rounded-xl transition-colors shadow-sm">
                  Synchronize Google Calendar
                </button>
              </div>
            )}

            {/* Compliance Assurance Box */}
            <div className="p-4 bg-slate-50 border border-slate-200/60 rounded-2xl flex gap-2.5 items-start text-slate-400 text-[11px] font-medium leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <p>End-to-end transport layer context tracking encryption is active across this direct communication tunnel frame.</p>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          NEW CHAT MULTI-ROW CONNECTION DIALOG OVERLAY
         ===================================================================== */}
      {showNewChatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/30 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[520px] animate-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 bg-slate-50/80 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600" />
                <h3 className="font-black text-slate-900 text-sm uppercase tracking-wide">Select Network Contact</h3>
              </div>
              <button 
                onClick={() => { setShowNewChatModal(false); setConnectionSearch(''); }}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100/80 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input 
                  type="text"
                  placeholder="Filter followers or connections..."
                  value={connectionSearch}
                  onChange={(e) => setConnectionSearch(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 pl-9 pr-4 py-2.5 rounded-xl outline-none focus:bg-white focus:border-blue-500 text-xs font-bold text-slate-800"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-1 bg-slate-50/40">
              {filteredConnections.length > 0 ? (
                filteredConnections.map(user => (
                  <div 
                    key={user.id}
                    onClick={() => handleStartChatWithConnection(user.id)}
                    className="flex items-center gap-3 p-3 rounded-xl hover:bg-white hover:shadow-sm hover:border-slate-200/60 cursor-pointer transition-all border border-transparent group"
                  >
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${user.avatarGradient} flex items-center justify-center text-white font-extrabold text-sm shadow-sm shrink-0`}>
                      {user?.name?.charAt(0) ?? '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-black text-slate-900 truncate group-hover:text-blue-600 transition-colors">{user.name}</h4>
                      <p className="text-[11px] font-bold text-slate-400 truncate mt-0.5 leading-none">{user.role}</p>
                    </div>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity pr-2">
                      <CheckCircle2 className="w-4 h-4 text-blue-500" />
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-slate-400 font-bold text-[11px] italic">
                  No unconnected user tracks matches your criteria.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}