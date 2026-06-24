import React, { useState, useMemo } from 'react';
import { 
  LifeBuoy, Search, Filter, MessageSquare, AlertTriangle, 
  CheckCircle2, Clock, UserX, ShieldAlert, Send, User,
  Building2, Lock, AlertOctagon, Terminal, ArrowRight, X,
  FileText, Zap, ChevronDown, UserCheck, Shield
} from 'lucide-react';
import { notify } from '../../../utils/ui';

// ============================================================================
// 1. TYPES & MOCK DATA
// ============================================================================

interface Message {
  id: string;
  sender: 'User' | 'Admin' | 'System';
  name: string;
  text: string;
  timestamp: string;
}

interface Ticket {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  company?: string;
  subject: string;
  category: 'Billing' | 'Bug Report' | 'Account Appeal' | 'General';
  status: 'Open' | 'In Progress' | 'Waiting on User' | 'Resolved';
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  createdAt: string;
  lastUpdated: string;
  messages: Message[];
}

const MOCK_TICKETS: Ticket[] = [
  {
    id: 'TKT-7701', userId: 'USR-8024', userName: 'Elena Rodriguez', userEmail: 'elena.hr@neural.sys', company: 'Neural Systems',
    subject: 'Appeal: Urgent Account Suspension', category: 'Account Appeal', status: 'Open', priority: 'Critical',
    createdAt: 'Today, 08:30 AM', lastUpdated: '10 mins ago',
    messages: [
      { id: 'm1', sender: 'System', name: 'Trust Engine', text: 'Account auto-suspended due to AI Spam Flag (Confidence: 91%).', timestamp: 'Today, 08:00 AM' },
      { id: 'm2', sender: 'User', name: 'Elena Rodriguez', text: 'Hello, my account was just suspended while I was trying to post a new machine learning role. We are a verified enterprise partner. Please lift this restriction immediately as we have candidates waiting.', timestamp: 'Today, 08:30 AM' }
    ]
  },
  {
    id: 'TKT-7702', userId: 'USR-8021', userName: 'Justus Onyiego', userEmail: 'justus.dev@gmail.com',
    subject: 'Cannot upload PDF resume', category: 'Bug Report', status: 'In Progress', priority: 'High',
    createdAt: 'Yesterday, 02:15 PM', lastUpdated: 'Yesterday, 04:00 PM',
    messages: [
      { id: 'm1', sender: 'User', name: 'Justus Onyiego', text: 'Every time I try to upload my updated CV, the modal spins forever and then crashes. I am using Safari on macOS.', timestamp: 'Yesterday, 02:15 PM' },
      { id: 'm2', sender: 'Admin', name: 'Sarah Jenkins', text: 'Hi Justus, sorry about that! I am looking into the Safari compatibility logs now. Could you confirm the file size of your PDF?', timestamp: 'Yesterday, 04:00 PM' }
    ]
  },
  {
    id: 'TKT-7703', userId: 'USR-8022', userName: 'Sarah Jenkins', userEmail: 's.jenkins@fintechdynamics.com', company: 'FinTech Dynamics',
    subject: 'Double charged for Premium Listing', category: 'Billing', status: 'Waiting on User', priority: 'Medium',
    createdAt: 'Jun 14, 2026', lastUpdated: 'Jun 15, 2026',
    messages: [
      { id: 'm1', sender: 'User', name: 'Sarah Jenkins', text: 'My corporate card was billed twice for the Senior React Engineer posting.', timestamp: 'Jun 14, 2026, 10:00 AM' },
      { id: 'm2', sender: 'Admin', name: 'David Kim', text: 'Hi Sarah, I see the duplicate charge (TXN-9902 and TXN-9903). I have initiated a refund for the second charge. Can you confirm if you see it pending on your bank statement?', timestamp: 'Jun 15, 2026, 09:30 AM' }
    ]
  },
  {
    id: 'TKT-7704', userId: 'USR-8030', userName: 'Michael Chen', userEmail: 'mchen.engineer@outlook.com',
    subject: 'How do I change my location preference?', category: 'General', status: 'Resolved', priority: 'Low',
    createdAt: 'Jun 10, 2026', lastUpdated: 'Jun 11, 2026',
    messages: [
      { id: 'm1', sender: 'User', name: 'Michael Chen', text: 'I recently moved to Toronto and want to update my job feed.', timestamp: 'Jun 10, 2026' }
    ]
  }
];

// ============================================================================
// 2. MAIN COMPONENT
// ============================================================================

export default function SupportEscalations() {
  const [tickets, setTickets] = useState<Ticket[]>(MOCK_TICKETS);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  
  // Drawer States
  const [focusedTicket, setFocusedTicket] = useState<Ticket | null>(null);
  const [replyText, setReplyText] = useState('');
  
  // Security Impersonation States
  const [isImpersonating, setIsImpersonating] = useState(false);
  const [showImpersonateWarning, setShowImpersonateWarning] = useState(false);

  // --- Derived State ---
  const filteredTickets = useMemo(() => {
    return tickets.filter(t => {
      const matchesSearch = t.userName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            t.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            t.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [tickets, searchQuery, statusFilter]);

  // --- Handlers ---
  const handleSendReply = () => {
    if (!replyText.trim() || !focusedTicket) return;
    
    const newMessage: Message = {
      id: Date.now().toString(),
      sender: 'Admin',
      name: 'Current Admin',
      text: replyText,
      timestamp: 'Just now'
    };

    const updatedTicket = {
      ...focusedTicket,
      status: 'Waiting on User' as const,
      messages: [...focusedTicket.messages, newMessage]
    };

    setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t));
    setFocusedTicket(updatedTicket);
    setReplyText('');
  };

  const handleImpersonate = () => {
    setShowImpersonateWarning(false);
    setIsImpersonating(true);
    // Simulate loading the user session
    setTimeout(() => {
      notify({ type: 'info', title: 'Security audit', message: `Successfully connected to session for ${focusedTicket?.userId}. Actions are being logged.` });
    }, 800);
  };

  // --- Render Helpers ---
  const renderStatusBadge = (status: Ticket['status']) => {
    const styles = {
      'Open': 'bg-red-50 text-red-700 border-red-200',
      'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
      'Waiting on User': 'bg-amber-50 text-amber-700 border-amber-200',
      'Resolved': 'bg-emerald-50 text-emerald-700 border-emerald-200'
    };
    return (
      <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded-md border w-max ${styles[status]}`}>
        {status}
      </span>
    );
  };

  const renderPriorityBadge = (priority: Ticket['priority']) => {
    const colors = {
      'Critical': 'text-red-600 bg-red-100',
      'High': 'text-orange-600 bg-orange-100',
      'Medium': 'text-blue-600 bg-blue-100',
      'Low': 'text-slate-600 theme-input'
    };
    return (
      <span className={`px-2 py-0.5 text-[10px] font-bold rounded flex items-center gap-1 ${colors[priority]}`}>
        <AlertTriangle className="w-3 h-3" /> {priority}
      </span>
    );
  };

  return (
    <div className="flex-1 h-[calc(100vh-4rem)] overflow-hidden flex flex-col bg-(--body-bg) font-sans relative">
      
      {/* --- ACTIVE IMPERSONATION BANNER --- */}
      {isImpersonating && focusedTicket && (
        <div className="shrink-0 bg-red-600 text-white px-6 py-2 flex justify-between items-center z-50 animate-in slide-in-from-top-4 shadow-md">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 animate-pulse" />
            <p className="text-sm font-bold">
              SECURITY OVERRIDE ACTIVE: You are currently navigating the platform as <span className="font-black bg-red-800 px-2 py-0.5 rounded">{focusedTicket.userName}</span>
            </p>
          </div>
          <button 
            onClick={() => setIsImpersonating(false)}
            className="px-4 py-1.5 theme-surface text-red-600 text-xs font-black uppercase tracking-wider rounded-lg hover:bg-red-50 transition-colors shadow-sm"
          >
            End Session Override
          </button>
        </div>
      )}

      {/* --- HEADER & KPIs --- */}
      <div className="shrink-0 p-6 lg:px-8 border-b theme-border theme-surface z-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <LifeBuoy className="w-6 h-6 text-blue-600" /> Support & Escalations
            </h1>
            <p className="text-sm font-bold text-slate-400 mt-1">Resolve user issues, review appeals, and access the secure impersonation diagnostic tool.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Open Escalations', val: '14', icon: AlertOctagon, color: 'text-red-600 bg-red-50' },
            { label: 'Avg Response Time', val: '1h 12m', icon: Clock, color: 'text-blue-600 bg-blue-50' },
            { label: 'Active Impersonations', val: isImpersonating ? '1' : '0', icon: UserCheck, color: 'text-indigo-600 bg-indigo-50' },
            { label: 'Tickets Resolved (24h)', val: '89', icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
          ].map((m, i) => (
            <div key={i} className="p-4 rounded-2xl border theme-border theme-panel/50 flex flex-col justify-between hover:shadow-sm transition-all">
              <div className={`p-2.5 rounded-lg w-max mb-3 ${m.color}`}><m.icon className="w-5 h-5" /></div>
              <div>
                <p className="text-2xl font-black text-slate-900 tracking-tight">{m.val}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">{m.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* --- TOOLBAR --- */}
      <div className="shrink-0 theme-surface border-b theme-border px-6 lg:px-8 py-4 flex flex-col md:flex-row justify-between gap-4 z-10">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input 
            type="text" placeholder="Search by ticket ID, user, or subject..."
            value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 theme-panel border theme-border rounded-xl text-sm font-semibold outline-none focus:theme-surface focus:border-blue-500 transition-all"
          />
        </div>
        <div className="flex items-center theme-panel border theme-border rounded-xl px-3 py-2 shrink-0">
          <Filter className="w-4 h-4 text-slate-400 mr-2" />
          <select 
            value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-transparent text-sm font-bold text-slate-700 outline-none cursor-pointer appearance-none pr-4"
          >
            <option value="All">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Waiting on User">Waiting on User</option>
            <option value="Resolved">Resolved</option>
          </select>
          <ChevronDown className="w-3 h-3 text-slate-400 absolute right-3 pointer-events-none" />
        </div>
      </div>

      {/* --- SCROLLABLE DATA GRID --- */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-6 lg:p-8">
        <div className="theme-surface border theme-border rounded-3xl shadow-sm overflow-hidden min-w-[900px]">
          <table className="w-full text-left border-collapse">
            <thead className="theme-panel border-b theme-border">
              <tr>
                <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Ticket Info</th>
                <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Reporter</th>
                <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Priority</th>
                <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Last Activity</th>
                <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTickets.map((ticket) => (
                <tr key={ticket.id} onClick={() => setFocusedTicket(ticket)} className="hover:theme-panel transition-colors cursor-pointer group">
                  <td className="px-6 py-4">
                    <p className="text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors mb-0.5">{ticket.subject}</p>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{ticket.id} • {ticket.category}</p>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full theme-input flex items-center justify-center text-slate-500 font-bold shrink-0">{ticket.userName.charAt(0)}</div>
                      <div>
                        <p className="text-sm font-bold text-slate-700">{ticket.userName}</p>
                        {ticket.company && <p className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1"><Building2 className="w-3 h-3" /> {ticket.company}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">{renderPriorityBadge(ticket.priority)}</td>
                  <td className="px-6 py-4">{renderStatusBadge(ticket.status)}</td>
                  <td className="px-6 py-4 text-xs font-semibold text-slate-500">{ticket.lastUpdated}</td>
                  <td className="px-6 py-4 text-right">
                    <button className="px-4 py-2 theme-surface border theme-border text-slate-700 text-xs font-bold rounded-lg shadow-sm group-hover:border-blue-300 transition-colors">
                      Open Ticket
                    </button>
                  </td>
                </tr>
              ))}
              {filteredTickets.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 text-sm font-bold">
                    No tickets found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ============================================================================
          TICKET DETAIL & IMPERSONATION DRAWER
          ============================================================================ */}
      
      {focusedTicket && (
        <>
          <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-sm z-40 transition-opacity" onClick={() => { setFocusedTicket(null); setShowImpersonateWarning(false); }}></div>
          
          <div className="fixed top-0 right-0 h-full w-full max-w-4xl theme-surface shadow-2xl z-50 flex flex-col animate-in slide-in-from-right-8 duration-300">
            
            {/* Drawer Header */}
            <div className="p-6 border-b theme-border theme-panel flex justify-between items-start shrink-0">
              <div className="flex gap-4 items-start">
                <div className="p-3 theme-surface border theme-border rounded-xl shadow-sm text-blue-600">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{focusedTicket.id}</span>
                    {renderStatusBadge(focusedTicket.status)}
                    {renderPriorityBadge(focusedTicket.priority)}
                  </div>
                  <h2 className="text-xl font-black text-slate-900 leading-tight">{focusedTicket.subject}</h2>
                </div>
              </div>
              <button onClick={() => { setFocusedTicket(null); setShowImpersonateWarning(false); }} className="p-2 text-slate-400 hover:bg-[var(--color-surface-alt)] rounded-full transition-all"><X className="w-5 h-5" /></button>
            </div>
            
            {/* Drawer Layout: 2 Columns */}
            <div className="flex-1 flex overflow-hidden">
              
              {/* Left Col: Chat Thread */}
              <div className="flex-1 flex flex-col bg-(--body-bg) border-r theme-border">
                <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                  {focusedTicket.messages.map((msg) => {
                    const isSystem = msg.sender === 'System';
                    const isAdmin = msg.sender === 'Admin';
                    
                    if (isSystem) {
                      return (
                        <div key={msg.id} className="flex justify-center">
                          <div className="bg-[var(--color-surface-alt)]/50 border theme-border px-4 py-2 rounded-xl flex items-center gap-2 max-w-sm text-center">
                            <Bot className="w-4 h-4 text-slate-500 shrink-0" />
                            <p className="text-xs font-bold text-slate-600">{msg.text}</p>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={msg.id} className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}>
                        <div className="flex items-center gap-2 mb-1 px-1">
                          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">{msg.name}</span>
                          <span className="text-[10px] font-semibold text-slate-400">{msg.timestamp}</span>
                        </div>
                        <div className={`p-4 rounded-2xl max-w-[85%] text-sm leading-relaxed shadow-sm border ${
                          isAdmin ? 'bg-blue-600 text-white border-blue-700 rounded-tr-sm' : 'theme-surface text-slate-800 theme-border rounded-tl-sm'
                        }`}>
                          {msg.text}
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                {/* Chat Input */}
                <div className="p-4 theme-surface border-t theme-border shrink-0">
                  <div className="relative">
                    <textarea 
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Type your reply to the user here..."
                      rows={3}
                      className="w-full p-4 pr-16 theme-panel border theme-border rounded-2xl text-sm font-medium outline-none focus:theme-surface focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all resize-none custom-scrollbar"
                    ></textarea>
                    <button 
                      onClick={handleSendReply}
                      disabled={!replyText.trim()}
                      className="absolute bottom-4 right-4 p-2.5 bg-blue-600 text-white rounded-xl shadow-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Col: User Context & Impersonation */}
              <div className="w-80 theme-surface flex flex-col shrink-0 overflow-y-auto custom-scrollbar">
                
                <div className="p-6 border-b theme-border">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-4">User Identity Context</h3>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-full bg-linear-to-br from-slate-700 to-slate-900 flex items-center justify-center text-white font-bold text-xl shadow-sm shrink-0">
                      {focusedTicket.userName.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-black text-slate-900">{focusedTicket.userName}</p>
                      <p className="text-xs font-semibold text-slate-500">{focusedTicket.userEmail}</p>
                    </div>
                  </div>
                  {focusedTicket.company && (
                    <div className="theme-panel p-3 rounded-xl border theme-border mb-2">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Organization</p>
                      <p className="text-sm font-bold text-slate-800 flex items-center gap-1.5 mt-0.5"><Building2 className="w-3.5 h-3.5 text-slate-400" /> {focusedTicket.company}</p>
                    </div>
                  )}
                  <div className="theme-panel p-3 rounded-xl border theme-border">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Internal ID</p>
                    <p className="text-xs font-mono font-bold text-slate-800 mt-0.5">{focusedTicket.userId}</p>
                  </div>
                </div>

                {/* IMPERSONATION TOOL */}
                <div className="p-6">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                    <Shield className="w-4 h-4" /> Diagnostic Tools
                  </h3>
                  
                  {!showImpersonateWarning ? (
                    <button 
                      onClick={() => setShowImpersonateWarning(true)}
                      className="w-full py-3 bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-xs rounded-xl hover:bg-indigo-100 transition-colors flex items-center justify-center gap-2 shadow-sm"
                    >
                      <UserX className="w-4 h-4" /> Authenticate as User
                    </button>
                  ) : (
                    <div className="bg-red-50 border border-red-200 p-4 rounded-2xl animate-in zoom-in-95 duration-200">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="w-5 h-5 text-red-600" />
                        <h4 className="text-sm font-black text-red-900">Security Override</h4>
                      </div>
                      <p className="text-xs font-semibold text-red-800 leading-relaxed mb-4">
                        You are about to generate a secure session token and log into the frontend UI as <strong>{focusedTicket.userName}</strong>. 
                        <br/><br/>
                        All actions performed during this session are strictly audited, permanently logged, and tied to your admin credentials.
                      </p>
                      <div className="flex gap-2">
                        <button onClick={() => setShowImpersonateWarning(false)} className="flex-1 py-2 theme-surface text-slate-600 border theme-border font-bold text-xs rounded-lg hover:theme-panel transition-colors">Cancel</button>
                        <button onClick={handleImpersonate} className="flex-1 py-2 bg-red-600 text-white font-bold text-xs rounded-lg shadow-md hover:bg-red-700 transition-all flex items-center justify-center gap-1.5">
                          <Lock className="w-3.5 h-3.5" /> Confirm
                        </button>
                      </div>
                    </div>
                  )}

                  <p className="text-[10px] font-semibold text-slate-400 mt-4 leading-relaxed text-center">
                    Impersonation bypasses the password requirement but does not bypass 2FA if strictly enforced by the user's entity.
                  </p>
                </div>

              </div>
            </div>
          </div>
        </>
      )}

    </div>
  );
}