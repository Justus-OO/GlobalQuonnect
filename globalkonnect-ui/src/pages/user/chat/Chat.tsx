import React, { useState } from 'react';
import { 
  Search, 
  Phone, 
  Video, 
  MoreVertical, 
  Paperclip, 
  Smile, 
  Send, 
  Sparkles, 
  Check, 
  CheckCheck, 
  Clock,
  Briefcase,
  MapPin,
  Building2,
  Calendar,
  FileText,
  ChevronRight,
  Filter
} from 'lucide-react';

// ============================================================================
// 1. EXTENSIVE MOCK DATA
// ============================================================================

const CONVERSATIONS = [
  {
    id: 'chat-1',
    name: 'Sarah Jenkins',
    role: 'Technical Recruiter',
    company: 'FinTech Global',
    avatarGradient: 'from-blue-500 to-cyan-500',
    isOnline: true,
    unreadCount: 2,
    lastMessage: 'Great! Let me send over the calendar link for the system design round.',
    timestamp: '10:42 AM',
    jobContext: {
      title: 'Senior Full-Stack Engineer',
      salary: '£85k - £110k',
      location: 'London, UK',
      status: 'Interviewing',
      nextStep: 'System Design Round (June 18)'
    },
    messages: [
      { id: 'm1', sender: 'them', text: 'Hi Justus! I was really impressed by your background in React and NestJS.', time: 'Yesterday, 2:15 PM', status: 'read' },
      { id: 'm2', sender: 'them', text: 'We have an opening for a Senior Full-Stack role that I think you would be perfect for. Are you open to a quick chat?', time: 'Yesterday, 2:16 PM', status: 'read' },
      { id: 'm3', sender: 'me', text: 'Hi Sarah, thanks for reaching out. Yes, I am currently exploring new opportunities and FinTech Global has been on my radar.', time: 'Yesterday, 3:30 PM', status: 'read' },
      { id: 'm4', sender: 'me', text: 'When would be a good time to connect?', time: 'Yesterday, 3:31 PM', status: 'read' },
      { id: 'm5', sender: 'them', text: 'How does tomorrow at 10 AM UK time sound?', time: 'Yesterday, 4:05 PM', status: 'read' },
      { id: 'm6', sender: 'me', text: 'That works perfectly for me.', time: '10:15 AM', status: 'read' },
      { id: 'm7', sender: 'them', text: 'Awesome, I just sent the invite.', time: '10:40 AM', status: 'read' },
      { id: 'm8', sender: 'them', text: 'Great! Let me send over the calendar link for the system design round.', time: '10:42 AM', status: 'delivered' }
    ]
  },
  {
    id: 'chat-2',
    name: 'Marcus Thorne',
    role: 'Engineering Manager',
    company: 'CloudScale Systems',
    avatarGradient: 'from-orange-400 to-rose-500',
    isOnline: false,
    unreadCount: 0,
    lastMessage: 'Looking forward to reviewing your technical assessment.',
    timestamp: 'Yesterday',
    jobContext: {
      title: 'DevOps & Platform Engineer',
      salary: '€75k - €95k',
      location: 'Amsterdam, NL',
      status: 'Technical Assessment',
      nextStep: 'Submit Kubernetes Project'
    },
    messages: [
      { id: 'c2-m1', sender: 'them', text: 'Justus, great chatting with you earlier.', time: 'Tuesday, 11:00 AM', status: 'read' },
      { id: 'c2-m2', sender: 'them', text: 'I have attached the take-home assessment instructions to your portal. Let me know if you have any questions.', time: 'Tuesday, 11:05 AM', status: 'read' },
      { id: 'c2-m3', sender: 'me', text: 'Thanks Marcus. I will get started on this right away and aim to have it submitted by Thursday.', time: 'Tuesday, 11:45 AM', status: 'read' },
      { id: 'c2-m4', sender: 'them', text: 'Looking forward to reviewing your technical assessment.', time: 'Yesterday, 9:00 AM', status: 'read' }
    ]
  },
  {
    id: 'chat-3',
    name: 'GlobalKonnect AI',
    role: 'Application Assistant',
    company: 'System',
    avatarGradient: 'from-indigo-500 to-purple-500',
    isOnline: true,
    unreadCount: 0,
    lastMessage: 'Your cover letter for HealthSync has been optimized.',
    timestamp: 'Monday',
    jobContext: {
      title: 'Platform Navigation',
      salary: 'N/A',
      location: 'Global',
      status: 'Active',
      nextStep: 'Complete Profile (92%)'
    },
    messages: [
      { id: 'c3-m1', sender: 'them', text: 'I have analyzed your resume against the HealthSync role.', time: 'Monday, 8:00 AM', status: 'read' },
      { id: 'c3-m2', sender: 'them', text: 'Your cover letter for HealthSync has been optimized. Would you like me to submit the application?', time: 'Monday, 8:05 AM', status: 'read' }
    ]
  }
];

// ============================================================================
// 2. MAIN COMPONENT
// ============================================================================

export default function MessagingInterface() {
  const [activeChatId, setActiveChatId] = useState(CONVERSATIONS[0].id);
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const activeChat = CONVERSATIONS.find(c => c.id === activeChatId) || CONVERSATIONS[0];

  const filteredConversations = CONVERSATIONS.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.company.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex h-[calc(100vh-6rem)] min-h-[750px] max-w-[1600px] mx-auto bg-white rounded-3xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden animate-in fade-in duration-500 font-sans">
      
      {/* =====================================================================
          LEFT PANE: CONVERSATION THREADS
          ===================================================================== */}
      <div className="w-full md:w-[320px] lg:w-[380px] flex flex-col border-r border-slate-100 bg-[#f8fafc]/50 shrink-0">
        
        {/* Header & Search */}
        <div className="p-6 pb-4 shrink-0">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Messages</h2>
            <button className="p-2 bg-white border border-slate-200 rounded-full text-slate-500 hover:text-slate-900 hover:border-slate-300 shadow-sm transition-all tooltip" title="Filter Unread">
              <Filter className="w-4 h-4" />
            </button>
          </div>
          
          <div className="relative group">
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-blue-600 transition-colors" />
            <input 
              type="text" 
              placeholder="Search messages..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-slate-200 pl-11 pr-4 py-3 rounded-2xl outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all text-sm font-medium placeholder-slate-400 shadow-sm"
            />
          </div>
        </div>

        {/* Thread List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar px-3 pb-4 space-y-1">
          {filteredConversations.map((chat) => (
            <div 
              key={chat.id}
              onClick={() => setActiveChatId(chat.id)}
              className={`p-4 rounded-2xl cursor-pointer transition-all duration-300 flex gap-4 items-start relative group ${
                activeChatId === chat.id 
                  ? 'bg-white shadow-md border border-slate-200/80 ring-1 ring-blue-500/10' 
                  : 'border border-transparent hover:bg-slate-100 hover:border-slate-200/60'
              }`}
            >
              {activeChatId === chat.id && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-12 bg-blue-600 rounded-r-full shadow-[0_0_8px_rgba(37,99,235,0.5)]"></div>
              )}

              <div className="relative shrink-0 mt-1">
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${chat.avatarGradient} flex items-center justify-center text-white font-bold text-lg shadow-sm`}>
                  {chat.name.charAt(0)}
                </div>
                {chat.isOnline && (
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full"></div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline mb-0.5">
                  <h3 className={`font-bold truncate text-sm ${activeChatId === chat.id ? 'text-blue-900' : 'text-slate-900'}`}>
                    {chat.name}
                  </h3>
                  <span className={`text-xs font-semibold shrink-0 ml-2 ${chat.unreadCount > 0 ? 'text-blue-600' : 'text-slate-400'}`}>
                    {chat.timestamp}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-500 mb-1 truncate">{chat.company}</p>
                <p className={`text-sm truncate ${chat.unreadCount > 0 ? 'font-bold text-slate-800' : 'font-medium text-slate-500'}`}>
                  {chat.lastMessage}
                </p>
              </div>

              {chat.unreadCount > 0 && (
                <div className="absolute right-4 bottom-4 w-5 h-5 bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-md">
                  {chat.unreadCount}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* =====================================================================
          MIDDLE PANE: ACTIVE CHAT HISTORY
          ===================================================================== */}
      <div className="flex-1 flex flex-col bg-white min-w-0">
        
        {/* Chat Header */}
        <div className="h-[88px] px-8 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white/80 backdrop-blur-md z-10">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${activeChat.avatarGradient} flex items-center justify-center text-white font-bold text-lg shadow-sm`}>
              {activeChat.name.charAt(0)}
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 leading-tight">{activeChat.name}</h2>
              <p className="text-sm font-medium text-slate-500 flex items-center gap-1.5 mt-0.5">
                {activeChat.role} at <span className="font-bold text-slate-700">{activeChat.company}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="p-3 text-slate-400 hover:text-blue-600 hover:bg-blue-50 bg-slate-50 border border-slate-200 rounded-xl transition-all shadow-sm">
              <Phone className="w-5 h-5" />
            </button>
            <button className="p-3 text-slate-400 hover:text-blue-600 hover:bg-blue-50 bg-slate-50 border border-slate-200 rounded-xl transition-all shadow-sm">
              <Video className="w-5 h-5" />
            </button>
            <div className="w-px h-8 bg-slate-200 mx-1"></div>
            <button className="p-3 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all">
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-8 space-y-6 bg-[url('https://www.transparenttextures.com/patterns/noisy.png')] bg-repeat">
          {activeChat.messages.map((msg, index) => {
            const isMe = msg.sender === 'me';
            return (
              <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[70%] xl:max-w-[60%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                  
                  <div className={`p-4 text-[15px] leading-relaxed shadow-sm relative group
                    ${isMe 
                      ? 'bg-blue-600 text-white rounded-2xl rounded-tr-sm' 
                      : 'bg-white border border-slate-200 text-slate-800 rounded-2xl rounded-tl-sm'
                    }`}
                  >
                    {msg.text}
                    
                    {/* Timestamp overlay on hover */}
                    <div className={`absolute top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity text-xs font-bold text-slate-400 whitespace-nowrap ${isMe ? '-left-20' : '-right-20'}`}>
                      {msg.time.split(', ')[1] || msg.time}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-1.5 mt-1.5 px-1 text-[11px] font-bold text-slate-400">
                    {msg.time}
                    {isMe && (
                      <span className="ml-1">
                        {msg.status === 'read' ? <CheckCheck className="w-3.5 h-3.5 text-blue-500" /> : <Check className="w-3.5 h-3.5" />}
                      </span>
                    )}
                  </div>

                </div>
              </div>
            );
          })}
        </div>

        {/* Input Area */}
        <div className="p-6 bg-white border-t border-slate-100 shrink-0">
          
          {/* AI Suggestion Chip */}
          {activeChat.unreadCount > 0 && activeChat.sender !== 'me' && (
            <div className="mb-4 flex items-center gap-2">
              <button className="flex items-center gap-2 px-4 py-2 bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold rounded-full hover:bg-indigo-100 transition-colors shadow-sm">
                <Sparkles className="w-3.5 h-3.5" /> AI Draft: "Yes, 10 AM works. Looking forward..."
              </button>
            </div>
          )}

          <div className="flex items-end gap-3 bg-[#f8fafc] border border-slate-200 p-2 pl-4 rounded-3xl shadow-inner focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10 focus-within:border-blue-500 transition-all">
            <button className="p-2.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 rounded-full transition-colors mb-0.5">
              <Paperclip className="w-5 h-5" />
            </button>
            
            <textarea 
              rows={1}
              placeholder={`Reply to ${activeChat.name.split(' ')[0]}...`}
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              className="w-full max-h-32 bg-transparent outline-none resize-none py-3.5 text-slate-900 placeholder-slate-400 font-medium text-[15px] custom-scrollbar"
              style={{ minHeight: '48px' }}
            />
            
            <button className="p-2.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 rounded-full transition-colors mb-0.5">
              <Smile className="w-5 h-5" />
            </button>
            <button 
              className={`p-3.5 rounded-full shadow-md transition-all mb-0.5 flex items-center justify-center
                ${messageInput.trim().length > 0 
                  ? 'bg-blue-600 text-white hover:bg-blue-700 hover:scale-105' 
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
            >
              <Send className="w-5 h-5 ml-0.5" />
            </button>
          </div>
          <div className="text-center mt-3">
            <p className="text-[11px] font-bold text-slate-400 flex items-center justify-center gap-1">
              <Sparkles className="w-3 h-3 text-indigo-400" /> Press <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-slate-500 font-sans mx-1">Tab</kbd> to autocomplete with AI
            </p>
          </div>
        </div>

      </div>

      {/* =====================================================================
          RIGHT PANE: JOB & CONTEXT DETAILS
          ===================================================================== */}
      <div className="hidden xl:flex w-[340px] flex-col border-l border-slate-100 bg-slate-50/50 shrink-0 overflow-y-auto custom-scrollbar">
        
        {/* Decorative Background for the top section */}
        <div className="relative pt-10 px-8 pb-8 flex flex-col items-center text-center border-b border-slate-200/60 bg-white overflow-hidden">
          <div className={`absolute top-0 right-0 w-64 h-64 bg-gradient-to-br ${activeChat.avatarGradient} opacity-5 blur-3xl -mt-10 -mr-10 rounded-full pointer-events-none`}></div>
          
          <div className={`w-20 h-20 rounded-3xl bg-gradient-to-br ${activeChat.avatarGradient} flex items-center justify-center text-white font-extrabold text-3xl shadow-lg ring-4 ring-white mb-4 z-10`}>
            {activeChat.company.charAt(0)}
          </div>
          <h3 className="text-lg font-extrabold text-slate-900 z-10">{activeChat.company}</h3>
          <p className="text-sm font-semibold text-blue-600 bg-blue-50 px-3 py-1 rounded-full mt-2 z-10 border border-blue-100">
            {activeChat.jobContext.title}
          </p>
        </div>

        <div className="p-6 space-y-6">
          
          {/* Quick Context Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h4 className="font-bold text-slate-900 text-sm uppercase tracking-wider mb-2 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-slate-400" /> Application Details
            </h4>
            
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-500">Status</span>
              <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md">{activeChat.jobContext.status}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-500">Salary</span>
              <span className="font-bold text-slate-900">{activeChat.jobContext.salary}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-500">Location</span>
              <span className="font-bold text-slate-900">{activeChat.jobContext.location}</span>
            </div>
          </div>

          {/* Next Steps Card */}
          <div className="bg-amber-50 p-5 rounded-2xl border border-amber-200 shadow-sm">
            <h4 className="font-bold text-amber-900 text-sm uppercase tracking-wider mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-600" /> Next Scheduled Step
            </h4>
            <p className="text-amber-800 font-semibold">{activeChat.jobContext.nextStep}</p>
            <button className="mt-3 w-full bg-white text-amber-700 border border-amber-200 text-sm font-bold py-2 rounded-xl hover:bg-amber-100 transition-colors shadow-sm">
              Add to Google Calendar
            </button>
          </div>

          {/* Shared Documents */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <h4 className="font-bold text-slate-900 text-sm uppercase tracking-wider mb-4 flex items-center justify-between">
              <span className="flex items-center gap-2"><FileText className="w-4 h-4 text-slate-400" /> Shared Files</span>
              <span className="text-blue-600 text-xs cursor-pointer hover:underline">View All</span>
            </h4>
            
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-xl cursor-pointer transition-colors border border-transparent hover:border-slate-100">
                <div className="w-10 h-10 bg-red-50 text-red-600 rounded-lg flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-700 truncate">Justus_CV_Tech.pdf</p>
                  <p className="text-xs font-semibold text-slate-400">Sent Jun 10 • 2.4 MB</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-xl cursor-pointer transition-colors border border-transparent hover:border-slate-100">
                <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-700 truncate">System_Design_Prep.docx</p>
                  <p className="text-xs font-semibold text-slate-400">Received Today • 1.1 MB</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}